use crate::*;

#[derive(Accounts)]
pub struct InitBlackList<'info> {
    #[account(mut)]
    pub admin: Signer<'info>,   
    //  Blacklist state
    #[account(
        init,
        space = BlackListState::SIZE,
        seeds = [BLACKLIST_SEED],
        bump,
        payer = admin
    )]
    pub black_list: Account<'info, BlackListState>,
    
    //  Needed to init new account
    pub system_program: Program<'info, System>,
    // Rent progrsmm to init new account
    pub rent: Sysvar<'info, Rent>,    
}

impl InitBlackList<'_> {
    pub fn process_instruction(
        ctx: Context<Self>,
        backend_authority:Pubkey,       
     ) -> Result<()> { 

        let black_list_bump = *ctx.bumps.get("black_list").unwrap() ;         

        let black_list = &mut ctx.accounts.black_list;
        
        black_list.beckend_authority = backend_authority;
        black_list.bump=black_list_bump;
        black_list.blocked_users=vec![];

        Ok(())
    }
}

