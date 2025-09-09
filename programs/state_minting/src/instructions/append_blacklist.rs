use crate::*;

// It it signed by beckend to add to blacklist
#[derive(Accounts)]
pub struct AppendBlacklist<'info> {
    //Black list state account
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

impl AppendBlacklist<'_> {
    pub fn process_instruction(ctx: Context<Self>, user: Pubkey) -> Result<()> {
        // Check accounts bump
        require!(
            ctx.accounts.black_list.bump == *ctx.bumps.get("black_list").unwrap(),
            MintingError::WrongBlackListAccount
        );

        let black_list = &mut ctx.accounts.black_list;

        let found = is_in_blacklist(&user, &black_list.blocked_users);

        require!(!found, MintingError::UserAlreadyInBlackList);

        require!(
            black_list.blocked_users.len() < BlackListState::MAX_BLOCKED_USERS,
            MintingError::BlacklistMaxUsersExceeded
        );

        black_list.blocked_users.push(user);

        Ok(())
    }
}
