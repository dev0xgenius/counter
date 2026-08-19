use anchor_lang::prelude::*;

declare_id!("9aKU8N2yLf2CiaooSCwuJvJnaJYRheGAPSKGTtZABAMZ");

#[program]
pub mod counter {
    use super::*;

    pub fn init_counter(
        ctx: Context<InitCounter>,
        name: String,
        description: String,
        end: u64,
    ) -> Result<()> {
        let counter = &mut ctx.accounts.counter_account;
        counter.counter_name = name;
        counter.counter_description = description;
        counter.counter_end = end;
        counter.counter_current_index = 0;

        Ok(())
    }

    /// Increment the counter by one. Intentionally permissionless — any signer
    /// can increment any counter. The `_name` parameter is only used for PDA
    /// seed derivation via the `#[instruction]` macro.
    pub fn increment(ctx: Context<Count>, _name: String) -> Result<()> {
        let counter_account = &mut ctx.accounts.counter_account;

        if counter_account.counter_current_index != counter_account.counter_end {
            counter_account.counter_current_index += 1;
        }

        Ok(())
    }
}

#[derive(Accounts)]
#[instruction(name: String)]
pub struct InitCounter<'info> {
    #[account(mut)]
    pub signer: Signer<'info>,

    #[account(
        init,
        payer = signer,
        seeds = [b"counter".as_ref(), name.as_ref()],
        bump,
        space = 8 + CounterAccount::INIT_SPACE,
    )]
    pub counter_account: Account<'info, CounterAccount>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(name: String)]
pub struct Count<'info> {
    #[account(mut)]
    pub signer: Signer<'info>,

    #[account(
        mut,
        seeds = [b"counter".as_ref(), name.as_ref()],
        bump,
    )]
    pub counter_account: Account<'info, CounterAccount>,
}

#[account]
#[derive(InitSpace)]
pub struct CounterAccount {
    #[max_len(32)]
    pub counter_name: String,
    #[max_len(64)]
    pub counter_description: String,
    pub counter_end: u64,
    pub counter_current_index: u64,
}
