use crate::*;
use std::cmp::min;

pub fn get_stage_unlocked_amount(    
    unix_timestamp: i64,
    user_stage: &UserStage,
    system_stage: &Stage,
) -> u64 {
    if (unix_timestamp as u64) < system_stage.tge_timestamp {
        return 0;
    }
    let stage_tge_amount: u64 = user_stage.amount * system_stage.percent as u64 / 100;

    let vesting_start = system_stage.tge_timestamp + system_stage.cliff_duration;

    if (unix_timestamp as u64) < vesting_start {
        return stage_tge_amount;
    }
    let total_vested_amount = user_stage.amount - stage_tge_amount;

    let elapsed = min(
        (unix_timestamp as u64) - vesting_start,
        system_stage.vesting_duration,
    );

    
    let accuracy: u64 = 100;
    let part_time_x_accuracy = part_time_calulation_x_accuracy(&elapsed, &system_stage.vesting_duration, &accuracy);
    let stage_vested_amount = part_time_x_accuracy * total_vested_amount/accuracy;

    stage_tge_amount + stage_vested_amount
}

pub fn get_unlocked_amount(
    unix_timestamp: i64,
    user_stage: &Vec<UserStage>,
    stages: &Vec<Stage>,
) -> u64 {
    let mut amount: u64 = 0;

    for (i, system_stage) in stages.iter().enumerate() {
        amount += get_stage_unlocked_amount(unix_timestamp, &user_stage[i], system_stage);
    }

    amount
}

pub fn get_claimable_amount(
    unix_timestamp: i64,
    stages_conditions: &Vec<Stage>,
    user_state: &UserState,
) -> u64 {
    return get_unlocked_amount(unix_timestamp, &user_state.stages, stages_conditions)
        - user_state.claimed;
}

fn part_time_calulation_x_accuracy (    
    part_time: &u64,
    all_time: &u64,
    accuracy: &u64,
)-> u64 {
    let mut part = part_time * accuracy / all_time;
    let reminder = part_time * accuracy % all_time;
    if reminder!=0 {
        if (part*10/reminder)>4 {
            part+=1;
        }
    }    
    part
}

pub fn is_in_blacklist (user: &Pubkey, black_list: &Vec<Pubkey>) -> bool {
    let mut found = false;
    for blacklist_user in black_list.iter() {
        if user == blacklist_user {
            found = true;
            break;
        }
    }

    found
}