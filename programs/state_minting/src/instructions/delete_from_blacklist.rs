use crate::*;

// It it signed by beckend to delete from black list
#[derive(Accounts)]
pub struct DeleteFromBlacklist<'info> {
    //Global state account
    #[account(
        mut,
        seeds = [BLACKLIST_SEED],
        bump,
        constraint = black_list.beckend_authority == *beckend.key
    )]
    pub black_list: Account<'info, BlackListState>,
    /// The user account
    #[account(mut)]
    pub beckend: Signer<'info>,
}

impl DeleteFromBlacklist<'_> {
    pub fn process_instruction(ctx: Context<Self>, user: Pubkey) -> Result<()> {
        // Check accounts bump
        require!(
            ctx.accounts.black_list.bump == *ctx.bumps.get("black_list").unwrap(),
            MintingError::WrongBlackListAccount
        );

        let black_list = &mut ctx.accounts.black_list;

        let mut current_i = 0;
        let mut found = false;

        for (i, blacklist_user) in black_list.blocked_users.iter().enumerate() {
            if blacklist_user == &user {
                current_i = i;
                found = true;
                break;
            }
        }

        require!(found, MintingError::UserNotInBlackList);
        ctx.accounts.black_list.blocked_users.swap_remove(current_i);

        Ok(())
    }
}
