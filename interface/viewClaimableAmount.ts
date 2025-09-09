import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { StateMinting } from "../target/types/state_minting";
import { GLOBAL_SEED, TOKEN_VAULT_SEED, LAMPORTS_PER_SOL, TOKEN_AMOUNT, TRANSFER_TOKEN_AMOUNT, month, MAX_USERS, TOKEN_AUTHORITY_SEED, BATCH_MAX, NUM_STAGES } from "./constant";
import {
  Keypair, PublicKey,

} from "@solana/web3.js";

import { assert, expect } from "chai";
import { Account, getOrCreateAssociatedTokenAccount } from "@solana/spl-token";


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


  const tokenMint = Keypair.fromSecretKey(
    new Uint8Array(
      JSON.parse(require("fs").readFileSync("./interface/keys/mint.json", "utf-8"))
    )
  );



  it("User view Claimable Token amount ", async () => {

    userAta = await getOrCreateAssociatedTokenAccount(
      provider.connection,
      userKey, //payer
      tokenMint.publicKey,
      userKey.publicKey //owner
    );

    const userBalanceBefore = (await provider.connection.getTokenAccountBalance(userAta.address))
      .value.amount;
    console.log(`userBalanceBefore amount: ${userBalanceBefore}`);

    // Instruction to claim the from Tree
    const returnedClaimableAmount = await program.methods
      .viewClaimable()
      .accounts({
        globalState: globalStateAddr,
        userState: userStateAddr,
        user: userKey.publicKey,
      })
      .signers([])
      .view();

    console.log("Returned claimable amount: ", returnedClaimableAmount.toNumber());

    const userBalanceAfter = (await provider.connection.getTokenAccountBalance(userAta.address))
      .value.amount;
    console.log(`userBalanceAfter amount: ${userBalanceAfter}`);

    assert(userBalanceAfter == userBalanceBefore);

  });

});
