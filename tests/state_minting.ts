import * as anchor from "@coral-xyz/anchor";
import { AnchorError, Program } from "@coral-xyz/anchor";

import { StateMinting } from "../target/types/state_minting";
import { GLOBAL_SEED, TOKEN_VAULT_SEED, LAMPORTS_PER_SOL, TOKEN_AMOUNT, TRANSFER_TOKEN_AMOUNT, month, MAX_USERS, TOKEN_AUTHORITY_SEED, BATCH_MAX, NUM_STAGES, BLACKLIST_SEED } from "./constant";
import {
  Keypair, PublicKey,
  Transaction,
  sendAndConfirmTransaction,
  ConfirmOptions,
  SystemProgram
} from "@solana/web3.js";

import { assert, expect } from "chai";
import { createMint, getOrCreateAssociatedTokenAccount, mintTo, createTransferInstruction, TOKEN_PROGRAM_ID } from "@solana/spl-token";


describe("state_minting", () => {
  // Read the provider from the configured environmnet.
  const provider = anchor.AnchorProvider.env();
  // Configure the client to use the local cluster.
  anchor.setProvider(provider);
  //Read program Idl
  const program = anchor.workspace.StateMinting as Program<StateMinting>;
  const airdropAmount = 500_000 * LAMPORTS_PER_SOL;
  const confirmOptions: ConfirmOptions = { commitment: "confirmed" };

  //Create reypairs 
  const admin = Keypair.generate();
  const tokenMint = Keypair.generate();
  // Test token Asociated Token Accounts
  let adminAta = null;
  let userAta = null;

  // Authority for beckend to use contact methods
  let beckendAuthority = Keypair.generate();

  //Generate stages for TGE and Vesting
  const min = 1 * 1000 * 60;
  //Create stages conditions with some test params 
  const STAGES = [
    { index: 1, tgeTimestamp: new anchor.BN(Date.now() / 1000 - 30 + 0 * min), percent: 3, cliffDuration: new anchor.BN(10), vestingDuration: new anchor.BN(20) },
    { index: 2, tgeTimestamp: new anchor.BN(Date.now() / 1000 - 20 + 0 * min), percent: 3, cliffDuration: new anchor.BN(10), vestingDuration: new anchor.BN(20) },
    { index: 3, tgeTimestamp: new anchor.BN(Date.now() / 1000 - 10 * min), percent: 4, cliffDuration: new anchor.BN(10), vestingDuration: new anchor.BN(20) },
    { index: 4, tgeTimestamp: new anchor.BN(Date.now() / 1000 + 0 * min), percent: 4, cliffDuration: new anchor.BN(10), vestingDuration: new anchor.BN(20) },
    { index: 5, tgeTimestamp: new anchor.BN(Date.now() / 1000 + 5 * min), percent: 5, cliffDuration: new anchor.BN(2 * month), vestingDuration: new anchor.BN(9 * month) },
    { index: 6, tgeTimestamp: new anchor.BN(Date.now() / 1000 + 6 * min), percent: 5, cliffDuration: new anchor.BN(1 * month), vestingDuration: new anchor.BN(9 * month) },
    { index: 7, tgeTimestamp: new anchor.BN(Date.now() / 1000 + 7 * min), percent: 6, cliffDuration: new anchor.BN(1 * month), vestingDuration: new anchor.BN(8 * month) },
    { index: 8, tgeTimestamp: new anchor.BN(Date.now() / 1000 + 8 * min), percent: 6, cliffDuration: new anchor.BN(1 * month), vestingDuration: new anchor.BN(8 * month) },
    { index: 9, tgeTimestamp: new anchor.BN(Date.now() / 1000 + 9 * min), percent: 7, cliffDuration: new anchor.BN(1 * month), vestingDuration: new anchor.BN(8 * month) },
    { index: 10, tgeTimestamp: new anchor.BN(Date.now() / 1000 + 10 * min), percent: 7, cliffDuration: new anchor.BN(0 * month), vestingDuration: new anchor.BN(7 * month) },
    { index: 11, tgeTimestamp: new anchor.BN(Date.now() / 1000 + 11 * min), percent: 8, cliffDuration: new anchor.BN(0 * month), vestingDuration: new anchor.BN(7 * month) },
    { index: 12, tgeTimestamp: new anchor.BN(Date.now() / 1000 + 12 * min), percent: 9, cliffDuration: new anchor.BN(0 * month), vestingDuration: new anchor.BN(7 * month) },
    { index: 13, tgeTimestamp: new anchor.BN(Date.now() / 1000 + 13 * min), percent: 10, cliffDuration: new anchor.BN(0 * month), vestingDuration: new anchor.BN(6 * month) },

  ]
  //Create types to provide stages to contact
  //Stage type for array
  type UserStage = {
    index: number,
    amount: anchor.BN,
  }

  let user = Keypair.generate();

  //Generate stages array for users state
  let userStages: UserStage[] = [];

  for (let i = 0; i < NUM_STAGES; i++) {
    userStages.push({
      index: i + 1,
      amount: new anchor.BN(100)
    });
  }

  //Find PDA for contact state
  const [globalStateAddr, _g] = PublicKey.findProgramAddressSync(
    [Buffer.from(GLOBAL_SEED)],
    program.programId
  );

  //Find PDA for user state
  const [userStateAddr, _u] = PublicKey.findProgramAddressSync(
    [user.publicKey.toBuffer()],
    program.programId
  );

  //Find PDA for contract token vault
  const [vaultPDA, _v] = PublicKey.findProgramAddressSync(
    [Buffer.from(TOKEN_VAULT_SEED)],
    program.programId
  );

  //Find PDA for contract signer
  const [vaultSigner, _s] = PublicKey.findProgramAddressSync(
    [Buffer.from(TOKEN_AUTHORITY_SEED)],
    program.programId
  );

  //Find PDA for contact black list
  const [blackListStateAddr, _bl] = PublicKey.findProgramAddressSync(
    [Buffer.from(BLACKLIST_SEED)],
    program.programId
  );




  // Prepare averything to contract init
  before(async () => {
    console.log(`Airdrop ${airdropAmount} lamports to admin`);

    const airdropAdmTx = await provider.connection.requestAirdrop(
      admin.publicKey,
      50 * LAMPORTS_PER_SOL
    );
    await provider.connection.confirmTransaction(airdropAdmTx, "confirmed");

    console.log(`Airdrop ${airdropAmount} lamports to beckend`);
    const airdropBeckTx = await provider.connection.requestAirdrop(
      beckendAuthority.publicKey,
      50 * LAMPORTS_PER_SOL
    );
    await provider.connection.confirmTransaction(airdropBeckTx, "confirmed");

    console.log(`Airdrop ${airdropAmount} lamports to user`);
    const airdropUserTx = await provider.connection.requestAirdrop(
      user.publicKey,
      50 * LAMPORTS_PER_SOL
    );
    await provider.connection.confirmTransaction(airdropUserTx, "confirmed");

    //Create test Token Mint
    await createMint(
      provider.connection,
      admin, // payer
      admin.publicKey, // mint authority
      null, // freeze authority
      6, // decimals
      tokenMint // address of the mint
    );

    // Create Token ATA for admin to provide tokens to contract vault
    adminAta = await getOrCreateAssociatedTokenAccount(
      provider.connection,
      admin, //payer
      tokenMint.publicKey,
      admin.publicKey //owner
    );
    // Create token ATA to user to claim
    userAta = await getOrCreateAssociatedTokenAccount(
      provider.connection,
      user, //payer
      tokenMint.publicKey,
      user.publicKey //owner
    );

    // Mint Tokens to admin
    await mintTo(
      provider.connection,
      admin, //payer
      tokenMint.publicKey,
      adminAta.address,
      admin, //authority
      TOKEN_AMOUNT,
      []
    );
    //Check admin Balance
    const adminBalance = (await provider.connection.getTokenAccountBalance(adminAta.address))
      .value.amount;
    console.log(`Minted Token amount: ${adminBalance} `);
  });

  it("Is initialized!", async () => {
    // Initialize contract state and Vault Token account, beckend account, stages conditions
    const tx = await program.methods
      .initialize(
        beckendAuthority.publicKey,
        STAGES
      )
      .accounts({
        admin: admin.publicKey,
        mint: tokenMint.publicKey,
        globalState: globalStateAddr,
        vaultTokenAccount: vaultPDA,
        vaultAuthority: vaultSigner,
      })
      .signers([admin])
      .rpc();

    const globalStateAccount = await program.account.globalState.fetch(
      globalStateAddr
    );

    assert.isTrue(globalStateAccount.beckendAuthority.equals(beckendAuthority.publicKey));

    const balanceInit = (await provider.connection.getTokenAccountBalance(vaultPDA))
      .value.amount;

    console.log("Token Vault Balance after init", balanceInit);

    // Admin transfers some Tokens to Vault
    const transaction = new Transaction().add(
      createTransferInstruction(
        adminAta.address,
        vaultPDA,
        admin.publicKey,
        TRANSFER_TOKEN_AMOUNT,
      ),
    );

    // Sign transaction, broadcast, and confirm
    await sendAndConfirmTransaction(provider.connection, transaction, [admin]);

    const balanceAfter = (await provider.connection.getTokenAccountBalance(vaultPDA))
      .value.amount;

    console.log("Token Vault Balance after transfer", balanceAfter);
    assert.ok(Number(balanceAfter) == TRANSFER_TOKEN_AMOUNT);
  });

  it("Is initialized Black List!", async () => {
    // Initialize contract black list 
    const tx = await program.methods
      .initBlacklist(
        beckendAuthority.publicKey
      )
      .accounts({
        admin: admin.publicKey,
        blackList: blackListStateAddr,
      })
      .signers([admin])
      .rpc();

    const blackListStateAccount = await program.account.blackListState.fetch(
      blackListStateAddr
    );

    assert.isTrue(blackListStateAccount.beckendAuthority.equals(beckendAuthority.publicKey));

  });

  it("Adds user state PDA", async () => {

    // Instruction to add users state PDA
    const txSignature = await program.methods
      .appendUser(userStages, _u)
      .accounts({
        globalState: globalStateAddr,
        beckend: beckendAuthority.publicKey,
        userState: userStateAddr,
        user: user.publicKey,

      })
      .signers([beckendAuthority])
      .rpc();

    const userStateAccount = await program.account.userState.fetch(
      userStateAddr
    );

    assert.ok(userStateAccount.claimed.toNumber() == 0);
  });

  it("User view Claimable Token amount ", async () => {

    const userBalanceBefore = (await provider.connection.getTokenAccountBalance(userAta.address))
      .value.amount;
    console.log(`userBalanceBefore amount: ${userBalanceBefore}`);

    // Instruction to claim the from Tree
    const returnedClaimableAmount = await program.methods
      .viewClaimable()
      .accounts({
        globalState: globalStateAddr,
        userState: userStateAddr,
        user: user.publicKey,
        blackList: blackListStateAddr,
      })
      .signers([])
      .view();

    console.log("Returned claimable amount: ", returnedClaimableAmount.toNumber());

    const userBalanceAfter = (await provider.connection.getTokenAccountBalance(userAta.address))
      .value.amount;
    console.log(`userBalanceAfter amount: ${userBalanceAfter}`);

    assert(userBalanceAfter == userBalanceBefore);

  });


  it("Claim users amount", async () => {

    const userBalanceBefore = (await provider.connection.getTokenAccountBalance(userAta.address))
      .value.amount;
    console.log(`userBalanceBefore amount: ${userBalanceBefore}`);

    // Instruction to claim 
    const tx = await program.methods
      .claim()
      .accounts({
        globalState: globalStateAddr,
        userState: userStateAddr,
        user: user.publicKey,
        vaultTokenAccount: vaultPDA,
        vaultAuthority: vaultSigner,
        userTokenAccount: userAta.address,
        blackList: blackListStateAddr,
      })
      .signers([user])
      .rpc();

    const userStateAccount = await program.account.userState.fetch(
      userStateAddr
    );

    const userBalanceAfter = (await provider.connection.getTokenAccountBalance(userAta.address))
      .value.amount;
    console.log(`userBalanceAfter amount: ${userBalanceAfter}`);

    assert.ok(userStateAccount.claimed.toNumber() == Number(userBalanceAfter));

    assert(Number(userBalanceAfter) > Number(userBalanceBefore));
  });


  let user1 = Keypair.generate();
  let user2 = Keypair.generate();
  let user3 = Keypair.generate();
  let user4 = Keypair.generate();

  //Find PDA for user state
  const [userStateAddr1, _u1] = PublicKey.findProgramAddressSync([user1.publicKey.toBuffer()], program.programId);
  const [userStateAddr2, _u2] = PublicKey.findProgramAddressSync([user2.publicKey.toBuffer()], program.programId);
  const [userStateAddr3, _u3] = PublicKey.findProgramAddressSync([user3.publicKey.toBuffer()], program.programId);
  const [userStateAddr4, _u4] = PublicKey.findProgramAddressSync([user4.publicKey.toBuffer()], program.programId);

  it("Adds users in batch", async () => {

    // Instruction to add users state PDA
    const txSignature = await program.methods
      .appendUsers(
        userStages,
        userStages,
        userStages,
        userStages,
        _u1,
        _u2,
        _u3,
        _u4,
      )
      .accounts({
        globalState: globalStateAddr,
        beckend: beckendAuthority.publicKey,
        user1State: userStateAddr1,
        user2State: userStateAddr2,
        user3State: userStateAddr3,
        user4State: userStateAddr4,

        user1: user1.publicKey,
        user2: user2.publicKey,
        user3: user3.publicKey,
        user4: user4.publicKey,
      })
      .signers([beckendAuthority])
      .rpc();

    const userStateAccount1 = await program.account.userState.fetch(userStateAddr1);
    const userStateAccount2 = await program.account.userState.fetch(userStateAddr2);
    const userStateAccount3 = await program.account.userState.fetch(userStateAddr3);
    const userStateAccount4 = await program.account.userState.fetch(userStateAddr4);

    assert.ok(userStateAccount1.claimed.toNumber() == 0);
    assert.ok(userStateAccount2.claimed.toNumber() == 0);
    assert.ok(userStateAccount3.claimed.toNumber() == 0);
    assert.ok(userStateAccount4.claimed.toNumber() == 0);
  });

  let userFeePayer = Keypair.generate();

  //Find PDA for userFeePayer state
  const [userStateAddrFeePayer, _uFP] = PublicKey.findProgramAddressSync([userFeePayer.publicKey.toBuffer()], program.programId);

  it("Add user with fee", async () => {

    console.log(`Airdrop ${airdropAmount} lamports to userFeePayer`);

    const airdropUFPTx = await provider.connection.requestAirdrop(
      userFeePayer.publicKey,
      50 * LAMPORTS_PER_SOL
    );
    await provider.connection.confirmTransaction(airdropUFPTx, "confirmed");

    const user_sol_before_add = await provider.connection.getBalance(
      userFeePayer.publicKey
    );

    console.log("user_sol_before_add: ", user_sol_before_add);

    const beckend_sol_before_add = await provider.connection.getBalance(
      beckendAuthority.publicKey
    );

    console.log("beckend_sol_before_add: ", beckend_sol_before_add);

    // Instruction to add  
    const ixAdd = await program.methods
      .appendUser(userStages, _uFP)
      .accounts({
        globalState: globalStateAddr,
        beckend: beckendAuthority.publicKey,
        userState: userStateAddrFeePayer,
        user: userFeePayer.publicKey,
      })
      .instruction();

    const transaction = new Transaction().add(ixAdd);

    let latestBlockhash = await (await provider.connection.getLatestBlockhash()).blockhash;
    transaction.recentBlockhash = latestBlockhash;
    transaction.feePayer = userFeePayer.publicKey;

    // not well working
    const fee = await transaction.getEstimatedFee(provider.connection);

    console.log("fee: ", fee);

    const aproximateFee = 1851360;

    transaction.add(
      SystemProgram.transfer({
        fromPubkey: userFeePayer.publicKey,
        toPubkey: beckendAuthority.publicKey,
        // lamports: fee,
        lamports: aproximateFee,
      }),
    );

    await sendAndConfirmTransaction(provider.connection, transaction, [
      userFeePayer,
      beckendAuthority,
    ]);

    const userStateAccount = await program.account.userState.fetch(
      userStateAddrFeePayer
    );

    const userStateAccountFP = await program.account.userState.fetch(userStateAddrFeePayer);

    assert.ok(userStateAccountFP.claimed.toNumber() == 0);

    const user_sol_after_add = await provider.connection.getBalance(
      userFeePayer.publicKey
    );

    console.log("user_sol_after_add: ", user_sol_after_add);

    const beckend_sol_after_add = await provider.connection.getBalance(
      beckendAuthority.publicKey
    );

    console.log("beckend_sol_after_add: ", beckend_sol_after_add);

    console.log("beck_fee: ", beckend_sol_before_add - beckend_sol_after_add);
    console.log("user_fee: ", user_sol_before_add - user_sol_after_add);
  });


 
  it("Adds user to black list", async () => {

    // Instruction to add users to black list
    const txSignature = await program.methods
      .appendBlacklist(user.publicKey)
      .accounts({
        blackList: blackListStateAddr,
        beckend: beckendAuthority.publicKey,
      })
      .signers([beckendAuthority])
      .rpc();

    const blackListStateAccount = await program.account.blackListState.fetch(
      blackListStateAddr
    );

    assert.isTrue(blackListStateAccount.blockedUsers[0].equals(user.publicKey));
  });

  it("Claim amount in black list should panic", async () => {

    try {
      await program.methods
        .claim()
        .accounts({
          globalState: globalStateAddr,
          userState: userStateAddr,
          user: user.publicKey,
          vaultTokenAccount: vaultPDA,
          vaultAuthority: vaultSigner,
          userTokenAccount: userAta.address,
          blackList: blackListStateAddr,
        })
        .signers([user])
        .rpc();
    }
    catch (error) {
      const errMsg = "User is in black list";
      assert.equal((error as AnchorError).error.errorMessage, errMsg)
    }
  });

  it("Blocked User view Claimable Token amaunt is 0 ", async () => {
   
    const returnedClaimableAmount = await program.methods
      .viewClaimable()
      .accounts({
        globalState: globalStateAddr,
        userState: userStateAddr,
        user: user.publicKey,
        blackList: blackListStateAddr,
      })
      .signers([])
      .view();

    console.log("Returned claimable amount: ", returnedClaimableAmount.toNumber());   

    assert(returnedClaimableAmount.toNumber() == 0);

  });

  it("Remove user from black list", async () => {

    // Instruction to remove user from black list
    const txSignature = await program.methods
      .deleteFromBlacklist(user.publicKey)
      .accounts({
        blackList: blackListStateAddr,
        beckend: beckendAuthority.publicKey,
      })
      .signers([beckendAuthority])
      .rpc();

    const blackListStateAccount = await program.account.blackListState.fetch(
      blackListStateAddr
    );

    assert.ok(blackListStateAccount.blockedUsers.length == 0);

  });

  it("Unblocked User view Claimable Token amaunt ", async () => {
   
    const returnedClaimableAmount = await program.methods
      .viewClaimable()
      .accounts({
        globalState: globalStateAddr,
        userState: userStateAddr,
        user: user.publicKey,
        blackList: blackListStateAddr,
      })
      .signers([])
      .view();

    console.log("Returned claimable amount: ", returnedClaimableAmount.toNumber());   

   // assert(returnedClaimableAmount.toNumber() == 0);

  });

  it("Claim users amount after exit from black list", async () => {

    // Instruction to claim 
    const tx = await program.methods
      .claim()
      .accounts({
        globalState: globalStateAddr,
        userState: userStateAddr,
        user: user.publicKey,
        vaultTokenAccount: vaultPDA,
        vaultAuthority: vaultSigner,
        userTokenAccount: userAta.address,
        blackList: blackListStateAddr,
      })
      .signers([user])
      .rpc();
  });

  it("Get back tokens from vault", async () => {

    const vaultBalanceBefore = (await provider.connection.getTokenAccountBalance(vaultPDA))
      .value.amount;

    console.log("vaultBalanceBefore: ", vaultBalanceBefore);

    const adminBalanceBefore = (await provider.connection.getTokenAccountBalance(adminAta.address))
      .value.amount;
    console.log(`adminBalanceBefore amount: ${adminBalanceBefore}`);

    // Instruction to get tokens back 
    const tx = await program.methods
      .getTokensBack()
      .accounts({
        globalState: globalStateAddr,
        // userState: userStateAddr,        
        beckendAuthority: beckendAuthority.publicKey,
        vaultTokenAccount: vaultPDA,
        vaultAuthority: vaultSigner,
        adminTokenAccount: adminAta.address,
      })
      .signers([beckendAuthority])
      .rpc();

    const vaultBalanceAfter = (await provider.connection.getTokenAccountBalance(vaultPDA))
      .value.amount;

    console.log(`vaulyBalanceAfter amount: ${vaultBalanceAfter}`);

    const adminBalanceAfter = (await provider.connection.getTokenAccountBalance(adminAta.address))
      .value.amount;
    console.log(`adminBalanceAfter : ${adminBalanceAfter}`);

    assert.ok(Number(vaultBalanceAfter) == 0);

    assert.ok(Number(adminBalanceAfter) == Number(adminBalanceBefore) + Number(vaultBalanceBefore));
  });

});
