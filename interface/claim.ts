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



describe("compression_minting", () => {
  // Read the provider from the configured environmnet.
  const provider = anchor.AnchorProvider.env();
  // Configure the client to use the local cluster.
  anchor.setProvider(provider);
  //Read program Idl
  const program = anchor.workspace.CompressionMinting as Program<StateMinting>;

  let userAta: Account;



  const userKey = Keypair.fromSecretKey(
    new Uint8Array(
      JSON.parse(require("fs").readFileSync("./interface/keys/user.json", "utf-8"))
    )
  );



  //Find PDA for contact state
  const [globalStateAddr, _g] = PublicKey.findProgramAddressSync(
    [Buffer.from(GLOBAL_SEED)],
    program.programId
  );


  //Find PDA for user state
  const [userStateAddr, _u] = PublicKey.findProgramAddressSync(
    [userKey.publicKey.toBuffer()],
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


  const tokenMint = Keypair.fromSecretKey(
    new Uint8Array(
      JSON.parse(require("fs").readFileSync("./interface/keys/mint.json", "utf-8"))
    )
  );



  it("Claim users amount", async () => {
    // Create token ATA to user to claim
    userAta = await getOrCreateAssociatedTokenAccount(
      provider.connection,
      userKey, //payer
      tokenMint.publicKey,
      userKey.publicKey //owner
    );

    const userBalanceBefore = (await provider.connection.getTokenAccountBalance(userAta.address))
      .value.amount;
    console.log(`userBalanceBefore amount: ${userBalanceBefore}`);

    // Instruction to claim 
    const tx = await program.methods
      .claim()
      .accounts({
        globalState: globalStateAddr,
        userState: userStateAddr,
        user: userKey.publicKey,
        vaultTokenAccount: vaultPDA,
        vaultAuthority: vaultSigner,
        userTokenAccount: userAta.address,
      })
      .signers([userKey])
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

});
