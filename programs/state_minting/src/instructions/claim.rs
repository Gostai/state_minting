use anchor_spl::token::{transfer, Token, TokenAccount, Transfer};

use crate::*;

//It is signed by the user
#[derive(Accounts)]
pub struct Claim<'info> {   
    // Global state
    #[account(
        seeds = [GLOBAL_SEED],
        bump,        
    )]
    pub global_state: Account<'info, GlobalState>,
    #[account(
        mut,
        seeds = [user.key().as_ref()],
        bump,        
    )]
    pub user_state: Account<'info, UserState>,    
    #[account(mut)]
    pub user: Signer<'info>,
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
    // Users account to claim tokens into
    #[account(mut)]
    pub user_token_account: Account<'info, TokenAccount>,    
   
    //Black list state account
    #[account(
        seeds = [BLACKLIST_SEED],
        bump,
        constraint = black_list.beckend_authority == global_state.beckend_authority
    )]
    pub black_list: Account<'info, BlackListState>,


    pub clock: Sysvar<'info, Clock>,
    pub token_program: Program<'info, Token>,    
}

impl Claim<'_> {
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
            ctx.accounts.user_state.user_bump
                == *ctx.bumps.get("user_state").unwrap(),
            MintingError::WrongUserStateAccount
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

        // black list check
        require!(
            ctx.accounts.black_list.bump
                == *ctx.bumps.get("black_list").unwrap(),
            MintingError::WrongBlackListAccount
        );        

        //Chek user is in blacklist
        require!(!is_in_blacklist(ctx.accounts.user.key, &ctx.accounts.black_list.blocked_users), MintingError::UserIsInBlacklist );
        
        //Check user token account
        require!(ctx.accounts.user_token_account.owner == *ctx.accounts.user.key, MintingError::WrongUserAccount );  

        let claim_amount = get_claimable_amount(ctx.accounts.clock.unix_timestamp,
            &ctx.accounts.global_state.stages_conditions,
            &ctx.accounts.user_state);

        if claim_amount == 0 {
            return Ok(());
        }
        
         //Check that contract have enouph tokens for transfer
        require!(ctx.accounts.vault_token_account.amount >= claim_amount, MintingError::InsuficientContractFunds);        

        // Transfer tokens to user         
        let vault_seeds = &[&TOKEN_AUTHORITY_SEED[..],
            &[ctx.accounts.global_state.bumps.vault_authority]];
        let vault_signer = &[&vault_seeds[..]];
        let cpi_ctx = CpiContext::new_with_signer(
            ctx.accounts.token_program.to_account_info().clone(),
            Transfer {
                from: ctx.accounts.vault_token_account.to_account_info(),
                to: ctx.accounts.user_token_account.to_account_info(),
                authority: ctx.accounts.vault_authority.to_account_info(),
            },
            vault_signer,
        );
        transfer(cpi_ctx, claim_amount )?;    

        ctx.accounts.user_state.claimed+= claim_amount;         
        
        Ok(())
    }        
}