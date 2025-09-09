import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { StateMinting } from "../target/types/state_minting";
import { GLOBAL_SEED, TOKEN_VAULT_SEED, LAMPORTS_PER_SOL, TOKEN_AMOUNT, TRANSFER_TOKEN_AMOUNT, month, MAX_USERS, TOKEN_AUTHORITY_SEED, BATCH_MAX, NUM_STAGES } from "./constant";
import {
  Keypair, PublicKey,
  Transaction,
  sendAndConfirmTransaction,
  ConfirmOptions
} from "@solana/web3.js";

import { assert, expect } from "chai";
import { createMint, getOrCreateAssociatedTokenAccount, mintTo, createTransferInstruction, TOKEN_PROGRAM_ID, Account } from "@solana/spl-token";


//const N = BATCH_MAX, tests shows it 4  
const N = 4;


describe("compression_minting", () => {
  // Read the provider from the configured environmnet.
  const provider = anchor.AnchorProvider.env();
  // Configure the client to use the local cluster.
  anchor.setProvider(provider);
  //Read program Idl
  const program = anchor.workspace.CompressionMinting as Program<StateMinting>;

  const airdropAmount = 2 * LAMPORTS_PER_SOL;
  const confirmOptions: ConfirmOptions = { commitment: "confirmed" };

  let adminAta: Account;

  //Create reypairs 
  const admin = Keypair.fromSecretKey(
    new Uint8Array(
      JSON.parse(require("fs").readFileSync("/home/gorub/.config/solana/id.json", "utf-8"))
    )
  );

  const tokenMint = Keypair.fromSecretKey(
    new Uint8Array(
      JSON.parse(require("fs").readFileSync("./interface/keys/mint.json", "utf-8"))
    )
  );

  const userKey = Keypair.fromSecretKey(
    new Uint8Array(
      JSON.parse(require("fs").readFileSync("./interface/keys/user.json", "utf-8"))
    )
  );

  const beckendAuthority = Keypair.fromSecretKey(
    new Uint8Array(
      JSON.parse(require("fs").readFileSync("./interface/keys/beck.json", "utf-8"))
    )
  );




  //Generate stages for TGE and Vesting in sec
  const min = 1 * 60;
  //Create stages conditions with some test params 
  const STAGES = [
    { index: 1, tgeTimestamp: new anchor.BN(Date.now() / 1000 - 30 + 0 * min), percent: 3, cliffDuration: new anchor.BN(10), vestingDuration: new anchor.BN(20) },
    { index: 2, tgeTimestamp: new anchor.BN(Date.now() / 1000 - 20 + 0 * min), percent: 3, cliffDuration: new anchor.BN(10), vestingDuration: new anchor.BN(20) },
    { index: 3, tgeTimestamp: new anchor.BN(Date.now() / 1000 - 10 + 0 * min), percent: 4, cliffDuration: new anchor.BN(10), vestingDuration: new anchor.BN(20) },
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

  //Find PDA for contact state
  const [globalStateAddr, _g] = PublicKey.findProgramAddressSync(
    [Buffer.from(GLOBAL_SEED)],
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

    // Create Token ATA for admin to provide tokens to contract vault
    adminAta = await getOrCreateAssociatedTokenAccount(
      provider.connection,
      admin, //payer
      tokenMint.publicKey,
      admin.publicKey //owner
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

});
