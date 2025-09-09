import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { StateMinting } from "../target/types/state_minting";
import { GLOBAL_SEED, TOKEN_VAULT_SEED, LAMPORTS_PER_SOL, TOKEN_AMOUNT, TRANSFER_TOKEN_AMOUNT, month, MAX_USERS, TOKEN_AUTHORITY_SEED, BATCH_MAX, NUM_STAGES } from "./constant";
import {
  Keypair, PublicKey,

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
  //Create types to provide stages to contact
  //Stage type for array
  type UserStage = {
    index: number,
    amount: anchor.BN,
  }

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
    [userKey.publicKey.toBuffer()],
    program.programId
  );


  it("adds user state PDA", async () => {

    // Instruction to add users state PDA
    const txSignature = await program.methods
      .appendUser(userStages, _u)
      .accounts({
        globalState: globalStateAddr,
        beckend: beckendAuthority.publicKey,
        userState: userStateAddr,
        user: userKey.publicKey,

      })
      .signers([beckendAuthority])
      .rpc();

    const userStateAccount = await program.account.userState.fetch(
      userStateAddr
    );

    assert.ok(userStateAccount.claimed.toNumber() == 0);
  });
});
