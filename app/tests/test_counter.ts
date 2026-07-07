import * as anchor from "@anchor-lang/core";
import { Program } from "@anchor-lang/core";
import { expect } from "chai";
import { Counter } from "../../target/types/counter";

describe("counter-test", () => {
    const provider = anchor.AnchorProvider.env();
    anchor.setProvider(provider);

    const program = anchor.workspace.Counter as Program<Counter>;
    const counterKeypair = anchor.web3.Keypair.generate();

    let name = "Counter_001";
    let description = "My First Counter OnChain";
    let end = new anchor.BN(10);

    it("Initializes the counter to 0", async () => {
        const tx = await program.methods
            .initCounter(name, description, end)
            .accounts({
                counterAccount: counterKeypair.publicKey,
                signer: provider.wallet.publicKey,
            })
            .signers([counterKeypair])
            .rpc();

        console.log("Initialization TX Signature:", tx);

        const accountState = await program.account.counterAccount.fetch(
            counterKeypair.publicKey
        );

        expect(accountState.counterCurrentIndex.toNumber()).to.equal(0);
    });

    it("Increment the counter to 1", async () => {
        const tx = await program.methods.increment(name).accounts({
            counterAccount: counterKeypair.publicKey,
            signer: provider.wallet.publicKey,
        });
    });
});
