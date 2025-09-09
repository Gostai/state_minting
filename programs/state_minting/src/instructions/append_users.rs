use crate::*;

// It it signed by beckend to provide right stages for user
#[derive(Accounts)]
pub struct AppendUsers<'info> {
    //Global state account
    #[account(
        seeds = [GLOBAL_SEED],
        bump,
        constraint = global_state.beckend_authority == *beckend.key
    )]
    pub global_state: Box<Account<'info, GlobalState>>,
    /// The beckend account
    #[account(mut)]
    pub beckend: Signer<'info>,
    #[account(
        init,
        space = UserState::SIZE,
        seeds = [user1.key().as_ref()],
        bump,
        payer = beckend
    )]
    pub user1_state: Box<Account<'info, UserState>>,
    /// CHECK: Method is signed by beckend signer, account must be checked by beckend
    pub user1: AccountInfo<'info>,
    #[account(
        init,
        space = UserState::SIZE,
        seeds = [user2.key().as_ref()],
        bump,
        payer = beckend
    )]
    pub user2_state: Box<Account<'info, UserState>>,
    /// CHECK: Method is signed by beckend signer, account must be checked by beckend
    pub user2: AccountInfo<'info>,
    #[account(
        init,
        space = UserState::SIZE,
        seeds = [user3.key().as_ref()],
        bump,
        payer = beckend
    )]
    pub user3_state: Box<Account<'info, UserState>>,
    /// CHECK: Method is signed by beckend signer, account must be checked by beckend
    pub user3: AccountInfo<'info>,
    #[account(
        init,
        space = UserState::SIZE,
        seeds = [user4.key().as_ref()],
        bump,
        payer = beckend
    )]
    pub user4_state: Box<Account<'info, UserState>>,
    /// CHECK: Method is signed by beckend signer, account must be checked by beckend
    pub user4: AccountInfo<'info>,
   
    //  Needed to init new account
    pub system_program: Program<'info, System>,
}

impl AppendUsers<'_> {
    pub fn process_instruction(
        ctx: Context<Self>,
        user1_stage: Vec<UserStage>,
        user2_stage: Vec<UserStage>,
        user3_stage: Vec<UserStage>,
        user4_stage: Vec<UserStage>,
        
        nonce1: u8,
        nonce2: u8,
        nonce3: u8,
        nonce4: u8,
        
    ) -> Result<()> {
        // Check users stages
        require!(
            user1_stage.len() == NUM_STAGES,
            MintingError::UserStagesNumber
        );
        require!(
            user2_stage.len() == NUM_STAGES,
            MintingError::UserStagesNumber
        );
        require!(
            user3_stage.len() == NUM_STAGES,
            MintingError::UserStagesNumber
        );
        require!(
            user4_stage.len() == NUM_STAGES,
            MintingError::UserStagesNumber
        );
        
        // Check accounts bumps
        require!(
            ctx.accounts.global_state.bumps.global_state_bump
                == *ctx.bumps.get("global_state").unwrap(),
            MintingError::WrongGlobalStateAccount
        );
        require!(nonce1 == *ctx.bumps.get("user1_state").unwrap(), MintingError::WrongUserStateAccount);
        require!(nonce2 == *ctx.bumps.get("user2_state").unwrap(), MintingError::WrongUserStateAccount);
        require!(nonce3 == *ctx.bumps.get("user3_state").unwrap(), MintingError::WrongUserStateAccount);
        require!(nonce4 == *ctx.bumps.get("user4_state").unwrap(), MintingError::WrongUserStateAccount);
        
        ctx.accounts.user1_state.user_bump = *ctx.bumps.get("user1_state").unwrap();
        ctx.accounts.user2_state.user_bump = *ctx.bumps.get("user2_state").unwrap();
        ctx.accounts.user3_state.user_bump = *ctx.bumps.get("user3_state").unwrap();
        ctx.accounts.user4_state.user_bump = *ctx.bumps.get("user4_state").unwrap();
        

        ctx.accounts.user1_state.stages = user1_stage;
        ctx.accounts.user2_state.stages = user2_stage;
        ctx.accounts.user3_state.stages = user3_stage;
        ctx.accounts.user4_state.stages = user4_stage;
        

        ctx.accounts.user1_state.claimed = 0;
        ctx.accounts.user2_state.claimed = 0;
        ctx.accounts.user3_state.claimed = 0;
        ctx.accounts.user4_state.claimed = 0;
        

        Ok(())
    }
}
