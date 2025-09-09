use crate::*;
use anchor_spl::token::{Mint, Token, TokenAccount};

#[derive(Accounts)]
pub struct Initialize<'info> {
    #[account(mut)]
    pub admin: Signer<'info>,   
    //  Global state
    #[account(
        init,
        space = GlobalState::SIZE,
        seeds = [GLOBAL_SEED],
        bump,
        payer = admin
    )]
    pub global_state: Account<'info, GlobalState>,
    // Contract vault
    #[account(
        init,
        payer = admin,
        token::mint=mint,
        token::authority=vault_authority,
        seeds = [TOKEN_VAULT_SEED],
        bump
    )]
    vault_token_account: Account<'info, TokenAccount>,   
    // Contrsct vault authority
    #[account(
        seeds = [TOKEN_AUTHORITY_SEED],
        bump
    )]
    vault_authority: SystemAccount<'info>,    
    // Mint for token
    #[account(constraint = mint.is_initialized == true)]
    pub mint: Account<'info, Mint>,
    //  Needed to init new account
    pub system_program: Program<'info, System>,
    // Rent progrsmm to init new account
    pub rent: Sysvar<'info, Rent>,
    // Token programm to init vault
    pub token_program: Program<'info, Token>,    
}

impl Initialize<'_> {
    pub fn process_instruction(
        ctx: Context<Self>,
        backend_authority:Pubkey,
        stages: Vec<Stage>
     ) -> Result<()> { 

        let global_state_bump = *ctx.bumps.get("global_state").unwrap() ;
        let vault_authority_bump = *ctx.bumps.get("vault_authority").unwrap();
        let vault_token_account_bump = *ctx.bumps.get("vault_token_account").unwrap();
        let bumps = Bumps {
            global_state_bump: global_state_bump,
            vault_authority: vault_authority_bump,
            vault_token_account: vault_token_account_bump,           
        };

        require!(stages.len()<=NUM_STAGES, MintingError::StagesNumber);              

        let global_state = &mut ctx.accounts.global_state;

        //  initialize global state
        
        global_state.token_vault= ctx.accounts.vault_token_account.key();
        global_state.token_authority =ctx.accounts.vault_authority.key();
        global_state.beckend_authority = backend_authority;
        global_state.bumps=bumps;
        global_state.stages_conditions = stages;


        Ok(())
    }
}

