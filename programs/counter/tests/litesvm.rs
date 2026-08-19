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

    // Increment three times — the third should be a no-op because the
    // counter has already reached its end (2).
    for _ in 0..3 {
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

        let result = ctx.execute_instruction(ix, &[&user]).unwrap();
        result.assert_success();
    }

    let counter_account: CounterAccount = ctx.get_account(&counter_pda).unwrap();
    assert_eq!(counter_account.counter_current_index, counter_end);
}
