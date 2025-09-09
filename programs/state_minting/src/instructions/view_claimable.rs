use crate::*;

// It is not signed becouse it is view method
#[derive(Accounts)]
pub struct ViewClaim<'info> {   
    // Global state
    #[account(
        seeds = [GLOBAL_SEED],
        bump,       
    )]
    pub global_state: Account<'info, GlobalState>,    
    #[account(        
        seeds = [user.key().as_ref()],
        bump,       
    )]
    pub user_state: Account<'info, UserState>,
    /// CHECK:  Don't needed couse State is not changing
    pub user: AccountInfo<'info>,    

    //Black list state account
    #[account(
        seeds = [BLACKLIST_SEED],
        bump,
        constraint = black_list.beckend_authority == global_state.beckend_authority
    )]
    pub black_list: Account<'info, BlackListState>,
    pub clock: Sysvar<'info, Clock>   
}

impl ViewClaim<'_> {

pub fn process_instruction(
    ctx: Context<Self>,
   
) -> Result<u64> {  

    // Check accounts bumps
    require!(
        ctx.accounts.global_state.bumps.global_state_bump
            == *ctx.bumps.get("global_state").unwrap(),
        MintingError::WrongGlobalStateAccount
    );
    require!(
        ctx.accounts.user_state.user_bump
            == *ctx.bumps.get("user_state").unwrap(),
        MintingError::WrongUserStateAccount
    );    

    // black list check
    require!(
        ctx.accounts.black_list.bump
            == *ctx.bumps.get("black_list").unwrap(),
        MintingError::WrongBlackListAccount
    );


    //Check user is in black list
    if is_in_blacklist(ctx.accounts.user.key, &ctx.accounts.black_list.blocked_users) {
        return Ok(0);
    }

    let claim_amount = get_claimable_amount(ctx.accounts.clock.unix_timestamp,
        &ctx.accounts.global_state.stages_conditions,
        &ctx.accounts.user_state);
    
    Ok(claim_amount)
}    
}

