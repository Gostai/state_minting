use anchor_lang::prelude::*;

pub mod constant;
pub mod error;
pub mod instructions;
pub mod state;
pub mod utils;
use constant::*;
use error::*;
use instructions::*;
use state::*;
use utils::*;

declare_id!("Fg6PaFpoGXkYsidMpWTK6W2BeZ7FEfcYkg476zPFsLnS");

#[program]
pub mod state_minting {
    use super::*;

    pub fn initialize(
        ctx: Context<Initialize>,
        beckend_authority: Pubkey,
        stages: Vec<Stage>,
    ) -> Result<()> {
        Initialize::process_instruction(ctx, beckend_authority, stages)
    }

    pub fn append_user(
        ctx: Context<AppendUser>,
        user_stages: Vec<UserStage>,
        nonce: u8,
    ) -> Result<()> {
        AppendUser::process_instruction(ctx, user_stages, nonce)
    }

    pub fn claim(ctx: Context<Claim>) -> Result<()> {
        Claim::process_instruction(ctx)
    }

    pub fn view_claimable(ctx: Context<ViewClaim>) -> Result<u64> {
        ViewClaim::process_instruction(ctx)
    }

    pub fn append_users(
        ctx: Context<AppendUsers>,
        user1_stage: Vec<UserStage>,
        user2_stage: Vec<UserStage>,
        user3_stage: Vec<UserStage>,
        user4_stage: Vec<UserStage>,
        
        nonce1: u8,
        nonce2: u8,
        nonce3: u8,
        nonce4: u8,
       
    ) -> Result<()> {
        AppendUsers::process_instruction(
            ctx,
            user1_stage,
            user2_stage,
            user3_stage,
            user4_stage,
           
            nonce1,
            nonce2,
            nonce3,
            nonce4,
           
            )
    }

    pub fn get_tokens_back(ctx: Context<TokensBack>) -> Result<()> {
        TokensBack::process_instruction(ctx)
    }

    pub fn init_blacklist(
        ctx: Context<InitBlackList>,
        beckend_authority: Pubkey,
        //stages: Vec<Stage>,
    ) -> Result<()> {
        InitBlackList::process_instruction(ctx, beckend_authority)
    }

    pub fn append_blacklist(
        ctx: Context<AppendBlacklist>,
        // user_stages: Vec<UserStage>,
        // nonce: u8,
        user: Pubkey,
    ) -> Result<()> {
        AppendBlacklist::process_instruction(ctx, user)
    }

    pub fn delete_from_blacklist(
        ctx: Context<DeleteFromBlacklist>,
        // user_stages: Vec<UserStage>,
        // nonce: u8,
        user: Pubkey,
    ) -> Result<()> {
        DeleteFromBlacklist::process_instruction(ctx, user)
    }


}
