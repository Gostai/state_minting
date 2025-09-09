use crate::*;

// It it signed by beckend to provide right stages for user
#[derive(Accounts)]
pub struct AppendUser<'info> {
    //Global state account
    #[account(
        seeds = [GLOBAL_SEED],
        bump,
        constraint = global_state.beckend_authority == *beckend.key
    )]
    pub global_state: Account<'info, GlobalState>,
    /// The user account
    #[account(mut)]
    pub beckend: Signer<'info>,
    #[account(
        init,
        space = UserState::SIZE,
        seeds = [user.key().as_ref()],
        bump,
        payer = beckend
    )]
    pub user_state: Account<'info, UserState>,
    /// CHECK: Method is signed by beckend signer, account must be checked by beckend
    pub user: AccountInfo<'info>, 
    //  Needed to init new account
    pub system_program: Program<'info, System>,    
}

impl AppendUser<'_> {
    pub fn process_instruction(
        ctx: Context<Self>,       
        user_stages: Vec<UserStage>,
        nonce: u8
    ) -> Result<()> {
        // Check users stages
        require!(user_stages.len() == NUM_STAGES, MintingError::UserStagesNumber);
        // Check accounts bumps
        require!(
            ctx.accounts.global_state.bumps.global_state_bump
                == *ctx.bumps.get("global_state").unwrap(),
            MintingError::WrongGlobalStateAccount
        );
        require!(
            nonce
                == *ctx.bumps.get("user_state").unwrap(),
            MintingError::WrongUserStateAccount
        );
        let user_state = &mut ctx.accounts.user_state;        
        user_state.user_bump = *ctx.bumps.get("user_state").unwrap();
        user_state.stages = user_stages;
        user_state.claimed =0;

        Ok(())
    }    
}

