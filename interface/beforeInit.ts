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

  const airdropAmount = 2 * LAMPORTS_PER_SOL;
  const confirmOptions: ConfirmOptions = { commitment: "confirmed" };

  let adminAta: Account;
  let userAta: Account;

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




  // Prepare averything to contract init
  it("create mints and tokens !", async () => {

    // //Create test Token Mint
    // await createMint(
    //   provider.connection,
    //   admin, // payer
    //   admin.publicKey, // mint authority
    //   null, // freeze authority
    //   6, // decimals
    //   tokenMint // address of the mint
    // );

    // Create Token ATA for admin to provide tokens to contract vault
    adminAta = await getOrCreateAssociatedTokenAccount(
      provider.connection,
      admin, //payer
      tokenMint.publicKey,
      admin.publicKey //owner
    );

    console.log("adminAta: ", adminAta);

    // // Mint Tokens to admin
    // await mintTo(
    //   provider.connection,
    //   admin, //payer
    //   tokenMint.publicKey,
    //   adminAta.address,
    //   admin, //authority
    //   TOKEN_AMOUNT,
    //   []
    // );
    //Check admin Balance
    const adminBalance = (await provider.connection.getTokenAccountBalance(adminAta.address))
      .value.amount;
    console.log(`Minted Token amount: ${adminBalance} `);
  });
});
