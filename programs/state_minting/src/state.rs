use crate::*;

/**
 * Stores global state of the program
 */
#[account]
#[derive(Default)]
pub struct GlobalState {
    pub token_vault: Pubkey,
    pub token_authority: Pubkey,
    pub beckend_authority: Pubkey,
    pub bumps: Bumps,
    pub stages_conditions: Vec<Stage>,
}

impl GlobalState {
    pub const NUM_STAGES: usize = NUM_STAGES;
    pub const SIZE: usize = 8 + //Discriminator
    32 +32 + 32 +// token_vault, token_authority, beckend
    (1 + 1 + 1)+ //bumps
     4 + (Stage::SIZE) * GlobalState::NUM_STAGES; //Vec + (stage) * num_stages
}

#[derive(AnchorSerialize, AnchorDeserialize, Default, Clone)]
pub struct Bumps {
    pub global_state_bump: u8,
    pub vault_authority: u8,
    pub vault_token_account: u8,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone)]
pub struct Stage {
    pub index: u8,
    pub tge_timestamp: u64,
    pub percent: u8,
    pub cliff_duration: u64,
    pub vesting_duration: u64,
}

impl Stage {
    pub const SIZE: usize = 1 + 8 + 1 + 8 + 8;
}

/**
 * Stores user state
 */
#[account]
#[derive(Default)]
pub struct UserState {
    /// bump
    pub user_bump: u8,
    /// The stages
    pub stages: Vec<UserStage>,
    /// Claimed amount
    pub claimed: u64,
}

impl UserState {
    pub const NUM_STAGES: usize = NUM_STAGES;
    pub const SIZE: usize = 8 + //Discriminator    
    1 + //bump
    4 + (UserStage::SIZE) * UserState::NUM_STAGES + //Vec + (stage) * num_stages
    8; //claimed amount
}

#[derive(AnchorSerialize, AnchorDeserialize, Default, Clone)]
pub struct UserStage {
    pub index: u8,
    pub amount: u64,
}

impl UserStage {
    pub const SIZE: usize = 1 + 8;
}


#[account]
#[derive(Default)]
pub struct BlackListState {           
    pub bump: u8,
    pub beckend_authority: Pubkey,
    pub blocked_users: Vec<Pubkey>,   
}

impl BlackListState {
    pub const MAX_BLOCKED_USERS: usize = 100;
    pub const SIZE: usize = 8 + //Discriminator    
    1 + //bump
    32 + //beckend_authority
    4 + 32 * BlackListState::MAX_BLOCKED_USERS; //Vec + (account) * max_blocked_users
}
