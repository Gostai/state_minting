use anchor_spl::token::{transfer, Token, TokenAccount, Transfer};

use crate::*;

//It is signed by the user
#[derive(Accounts)]
pub struct TokensBack<'info> {   
    // Global state
    #[account(
        seeds = [GLOBAL_SEED],
        bump,        
    )]
    pub global_state: Account<'info, GlobalState>,    
    #[account(mut)]
    pub beckend_authority: Signer<'info>,
    // Contract vault account
    #[account( 
        mut,      
        seeds = [TOKEN_VAULT_SEED],
        bump
    )]
    pub vault_token_account: Account<'info, TokenAccount>,  
    //Contract vault authority
    #[account(
        seeds = [TOKEN_AUTHORITY_SEED],
        bump
    )]
    vault_authority: SystemAccount<'info>,    
    // Admins account to get tokens into
    #[account(mut)]
    pub admin_token_account: Account<'info, TokenAccount>,       
    pub token_program: Program<'info, Token>,    
}

impl TokensBack<'_> {
    pub fn process_instruction(
        ctx: Context<Self>        
    ) -> Result<()> {  
        // Check accounts bumps
        require!(
            ctx.accounts.global_state.bumps.global_state_bump
                == *ctx.bumps.get("global_state").unwrap(),
            MintingError::WrongGlobalStateAccount
        );        
        require!(
            ctx.accounts.global_state.bumps.vault_token_account
                == *ctx.bumps.get("vault_token_account").unwrap(),
            MintingError::WrongVaultTokenAccount
        );
        require!(
            ctx.accounts.global_state.bumps.vault_authority
                == *ctx.bumps.get("vault_authority").unwrap(),
            MintingError::WrongVaultAuthorityAccount
        );      

        //Check beckend account
        require!(*ctx.accounts.beckend_authority.key == ctx.accounts.global_state.beckend_authority, MintingError::WrongBackendAccount );          
       
        let amount = ctx.accounts.vault_token_account.amount;

        // Transfer tokens to user         
        let vault_seeds = &[&TOKEN_AUTHORITY_SEED[..],
            &[ctx.accounts.global_state.bumps.vault_authority]];
        let vault_signer = &[&vault_seeds[..]];
        let cpi_ctx = CpiContext::new_with_signer(
            ctx.accounts.token_program.to_account_info().clone(),
            Transfer {
                from: ctx.accounts.vault_token_account.to_account_info(),
                to: ctx.accounts.admin_token_account.to_account_info(),
                authority: ctx.accounts.vault_authority.to_account_info(),
            },
            vault_signer,
        );
        transfer(cpi_ctx, amount )?;            
        
        Ok(())
    }        
}