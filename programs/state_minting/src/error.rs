use crate::*;

#[error_code]
pub enum MintingError {
    #[msg("The provided stage number is more than needed")]
    StagesNumber,
    #[msg("The provided user stages number is not as expected")]
    UserStagesNumber,
    #[msg("The contact has not enouph token amount for claim")]
    InsuficientContractFunds,
    #[msg("Provided wrong global state account")]
    WrongGlobalStateAccount,
    #[msg("Provided wrong user state account")]
    WrongUserStateAccount,
    #[msg("Provided wrong vault token account")]
    WrongVaultTokenAccount,
    #[msg("Provided wrong vault authority account")]
    WrongVaultAuthorityAccount,
    #[msg("Provided wrong user token account")]
    WrongUserAccount,
    #[msg("Provided wrong backend account")]
    WrongBackendAccount,
    #[msg("Provided wrong black list account")]
    WrongBlackListAccount,
    #[msg("User is already in black list")]
    UserAlreadyInBlackList,
    #[msg("User is not in black list")]    
    UserNotInBlackList,
    #[msg("User is in black list")]    
    UserIsInBlacklist,
    #[msg("Max number of blocked users exceeded")] 
    BlacklistMaxUsersExceeded
}
