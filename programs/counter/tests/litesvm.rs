use anchor_lang::declare_program;
use anchor_lang::prelude::*;
use anchor_litesvm::{AnchorLiteSVM, AssertionHelpers, Pubkey, Signer, TestHelpers};

declare_program!(counter);

use self::counter::accounts::CounterAccount;
use self::counter::client::{accounts, args};

const PROGRAM_BYTES: &[u8] = include_bytes!("../../../target/deploy/counter.so");

fn get_counter_pda(name: &str) -> Pubkey {
    Pubkey::find_program_address(&[b"counter".as_ref(), name.as_ref()], &self::counter::ID).0
}

#[test]
fn test_init_counter() {
    let mut ctx = AnchorLiteSVM::build_with_program(self::counter::ID, PROGRAM_BYTES);
    let user = ctx.svm.create_funded_account(10_000_000).unwrap();

    let counter_name = "BTC HALVING";
    let counter_description =
        "The event for slicing Bitcoin in halve by burning a percentage of it's supply";
    let counter_end = 5;

    let counter_pda = get_counter_pda(counter_name);

    let ix = ctx
        .program()
        .accounts(accounts::InitCounter {
            signer: user.pubkey(),
            counter_account: counter_pda,
            system_program: anchor_lang::system_program::ID,
        })
        .args(args::InitCounter {
            name: counter_name.to_string(),
            description: counter_description.to_string(),
            end: counter_end,
        })
        .instruction()
        .unwrap();

    let result = ctx.execute_instruction(ix, &[&user]).unwrap();
    result.assert_success();

    ctx.svm.assert_account_exists(&counter_pda);
    let counter_account: CounterAccount = ctx.get_account(&counter_pda).unwrap();
    assert_eq!(counter_account.counter_name, counter_name);
    assert_eq!(counter_account.counter_description, counter_description);
    assert_eq!(counter_account.counter_end, counter_end);
    assert_eq!(counter_account.counter_current_index, 0);
    assert_eq!(counter_account.authority, user.pubkey());
}

#[test]
fn test_increment_as_owner_succeeds() {
    let mut ctx = AnchorLiteSVM::build_with_program(self::counter::ID, PROGRAM_BYTES);
    let owner = ctx.svm.create_funded_account(10_000_000).unwrap();
    let other = ctx.svm.create_funded_account(10_000_000).unwrap();

    let counter_name = "OWNER TEST";
    let counter_description = "owned counter";
    let counter_end = 5;
    let counter_pda = get_counter_pda(counter_name);

    let ix_0 = ctx
        .program()
        .accounts(accounts::InitCounter {
            signer: owner.pubkey(),
            counter_account: counter_pda,
            system_program: anchor_lang::system_program::ID,
        })
        .args(args::InitCounter {
            name: counter_name.to_string(),
            description: counter_description.to_string(),
            end: counter_end,
        })
        .instruction()
        .unwrap();

    let result = ctx.execute_instruction(ix_0, &[&owner]).unwrap();
    result.assert_success();

    // Owner increments successfully.
    let ix = ctx
        .program()
        .accounts(accounts::Increment {
            signer: owner.pubkey(),
            counter_account: counter_pda,
        })
        .args(args::Increment {
            _name: counter_name.to_string(),
        })
        .instruction()
        .unwrap();

    let result = ctx.execute_instruction(ix, &[&owner]).unwrap();
    result.assert_success();

    let counter_account: CounterAccount = ctx.get_account(&counter_pda).unwrap();
    assert_eq!(counter_account.counter_current_index, 1);
    assert_eq!(counter_account.authority, owner.pubkey());
}

#[test]
fn test_increment_as_non_owner_fails_with_unauthorized() {
    let mut ctx = AnchorLiteSVM::build_with_program(self::counter::ID, PROGRAM_BYTES);
    let owner = ctx.svm.create_funded_account(10_000_000).unwrap();
    let attacker = ctx.svm.create_funded_account(10_000_000).unwrap();

    let counter_name = "ATTACK TEST";
    let counter_description = "owned counter";
    let counter_end = 5;
    let counter_pda = get_counter_pda(counter_name);

    let ix_0 = ctx
        .program()
        .accounts(accounts::InitCounter {
            signer: owner.pubkey(),
            counter_account: counter_pda,
            system_program: anchor_lang::system_program::ID,
        })
        .args(args::InitCounter {
            name: counter_name.to_string(),
            description: counter_description.to_string(),
            end: counter_end,
        })
        .instruction()
        .unwrap();

    let result = ctx.execute_instruction(ix_0, &[&owner]).unwrap();
    result.assert_success();

    // Attacker (not the owner) tries to increment — must fail.
    let ix = ctx
        .program()
        .accounts(accounts::Increment {
            signer: attacker.pubkey(),
            counter_account: counter_pda,
        })
        .args(args::Increment {
            _name: counter_name.to_string(),
        })
        .instruction()
        .unwrap();

    let result = ctx.execute_instruction(ix, &[&attacker]).unwrap();
    result.assert_anchor_error("Unauthorized");

    // Counter is unchanged.
    let counter_account: CounterAccount = ctx.get_account(&counter_pda).unwrap();
    assert_eq!(counter_account.counter_current_index, 0);
}

#[test]
fn test_increment_permissionless_for_legacy_counter() {
    let mut ctx = AnchorLiteSVM::build_with_program(self::counter::ID, PROGRAM_BYTES);
    let creator = ctx.svm.create_funded_account(10_000_000).unwrap();

    let counter_name = "LEGACY TEST";
    let counter_description = "legacy counter";
    let counter_end = 5;
    let counter_pda = get_counter_pda(counter_name);

    let ix_0 = ctx
        .program()
        .accounts(accounts::InitCounter {
            signer: creator.pubkey(),
            counter_account: counter_pda,
            system_program: anchor_lang::system_program::ID,
        })
        .args(args::InitCounter {
            name: counter_name.to_string(),
            description: counter_description.to_string(),
            end: counter_end,
        })
        .instruction()
        .unwrap();

    let result = ctx.execute_instruction(ix_0, &[&creator]).unwrap();
    result.assert_success();

    // Simulate a legacy counter by zeroing the authority. On-chain this is
    // how accounts created before the upgrade would (already) appear.
    let mut account = ctx.svm.get_account(&counter_pda).unwrap();
    {
        // CounterAccount layout (Borsh): discriminator(8) + name(str) +
        // description(str) + end(u64) + current_index(u64) + authority(32).
        // Strings are u32 length-prefixed, and the account data is zero-padded
        // up to INIT_SPACE, so parse the prefixes to locate the authority.
        let data = &mut account.data;
        let mut off = 8; // discriminator
        let name_len = u32::from_le_bytes(data[off..off + 4].try_into().unwrap()) as usize;
        off += 4 + name_len;
        let desc_len = u32::from_le_bytes(data[off..off + 4].try_into().unwrap()) as usize;
        off += 4 + desc_len;
        off += 8 + 8; // end + current_index
        for b in &mut data[off..off + 32] {
            *b = 0;
        }
    }
    ctx.svm.set_account(counter_pda, account).unwrap();

    let counter_account: CounterAccount = ctx.get_account(&counter_pda).unwrap();
    assert_eq!(counter_account.authority, Pubkey::default());

    // A different signer can now increment the legacy (authorityless) counter.
    let interloper = ctx.svm.create_funded_account(10_000_000).unwrap();
    let ix = ctx
        .program()
        .accounts(accounts::Increment {
            signer: interloper.pubkey(),
            counter_account: counter_pda,
        })
        .args(args::Increment {
            _name: counter_name.to_string(),
        })
        .instruction()
        .unwrap();

    let result = ctx.execute_instruction(ix, &[&interloper]).unwrap();
    result.assert_success();

    let counter_account: CounterAccount = ctx.get_account(&counter_pda).unwrap();
    assert_eq!(counter_account.counter_current_index, 1);
}

#[test]
fn test_increment_counter() {
    let mut ctx = AnchorLiteSVM::build_with_program(self::counter::ID, PROGRAM_BYTES);
    let user = ctx.svm.create_funded_account(10_000_000).unwrap();

    let counter_name = "BTC HALVING";
    let counter_description =
        "The event for slicing Bitcoin in halve by burning a percentage of it's supply";
    let counter_end = 5;

    let counter_pda = get_counter_pda(counter_name);

    let ix_0 = ctx
        .program()
        .accounts(accounts::InitCounter {
            signer: user.pubkey(),
            counter_account: counter_pda,
            system_program: anchor_lang::system_program::ID,
        })
        .args(args::InitCounter {
            name: counter_name.to_string(),
            description: counter_description.to_string(),
            end: counter_end,
        })
        .instruction()
        .unwrap();

    let ix = ctx
        .program()
        .accounts(accounts::Increment {
            signer: user.pubkey(),
            counter_account: counter_pda,
        })
        .args(args::Increment {
            _name: counter_name.to_string(),
        })
        .instruction()
        .unwrap();

    let results = ctx.execute_instructions(vec![ix_0, ix], &[&user]).unwrap();
    results.assert_success();

    ctx.svm.assert_account_exists(&counter_pda);
    let counter_account: CounterAccount = ctx.get_account(&counter_pda).unwrap();
    assert_eq!(counter_account.counter_name, counter_name);
    assert_eq!(counter_account.counter_description, counter_description);
    assert_eq!(counter_account.counter_end, counter_end);
    assert_eq!(counter_account.counter_current_index, 1);
}

#[test]
fn test_increment_at_max_is_noop() {
    let mut ctx = AnchorLiteSVM::build_with_program(self::counter::ID, PROGRAM_BYTES);
    let user = ctx.svm.create_funded_account(10_000_000).unwrap();

    let counter_name = "TINY";
    let counter_description = "A counter that reaches its end quickly";
    let counter_end: u64 = 2;

    let counter_pda = get_counter_pda(counter_name);

    // Init the counter.
    let ix_init = ctx
        .program()
        .accounts(accounts::InitCounter {
            signer: user.pubkey(),
            counter_account: counter_pda,
            system_program: anchor_lang::system_program::ID,
        })
        .args(args::InitCounter {
            name: counter_name.to_string(),
            description: counter_description.to_string(),
            end: counter_end,
        })
        .instruction()
        .unwrap();

    let result = ctx.execute_instruction(ix_init, &[&user]).unwrap();
    result.assert_success();

    // Increment three times in a single transaction — the third should be a
    // no-op because the counter has already reached its end (2). Executing
    // identical transactions separately would be rejected as duplicates.
    let ix = ctx
        .program()
        .accounts(accounts::Increment {
            signer: user.pubkey(),
            counter_account: counter_pda,
        })
        .args(args::Increment {
            _name: counter_name.to_string(),
        })
        .instruction()
        .unwrap();
    let results = ctx
        .execute_instructions(vec![ix.clone(), ix.clone(), ix], &[&user])
        .unwrap();
    results.assert_success();

    let counter_account: CounterAccount = ctx.get_account(&counter_pda).unwrap();
    assert_eq!(counter_account.counter_current_index, counter_end);
}
