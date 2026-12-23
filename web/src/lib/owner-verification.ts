import { Keypair, Networks, Transaction, TransactionBuilder } from "@stellar/stellar-sdk";

export const OWNER_VERIFICATION_PREFIX = "stellar_wave_hub_verify_owner:";

export function ownerVerificationOperationName(projectId: string): string {
  return `${OWNER_VERIFICATION_PREFIX}${projectId}`;
}

/** Build a manageData challenge transaction for the given account and operation name. */
export function buildChallengeTransaction(
  publicKey: string,
  operationName: string,
  networkPassphrase: string = Networks.TESTNET,
): Transaction {
  const account = Keypair.fromPublicKey(publicKey);
  return new TransactionBuilder(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    { accountId: () => publicKey, sequenceNumber: () => "0", incrementSequenceNumber: () => undefined } as any,
    { fee: "100", networkPassphrase },
  )
    .addOperation({
      type: "manageData",
      name: operationName,
      value: Buffer.from("verified"),
      source: account.publicKey(),
    })
    .setTimeout(300)
    .build();
}

/** Verify that a signed transaction matches the issued challenge and was signed by the expected account. */
export function verifyChallengeSignature(
  signedXdr: string,
  challengeXdr: string,
  publicKey: string,
  expectedOperationName: string,
  networkPassphrase: string = Networks.TESTNET,
): boolean {
  try {
    const signed = TransactionBuilder.fromXDR(signedXdr, networkPassphrase);
    const challenge = TransactionBuilder.fromXDR(challengeXdr, networkPassphrase);
    if (!(signed instanceof Transaction) || !(challenge instanceof Transaction)) return false;
    if (!signed.hash().equals(challenge.hash())) return false;
    const operation = challenge.operations[0];
    if (challenge.operations.length !== 1 || operation.type !== "manageData" ||
        operation.name !== expectedOperationName ||
        operation.source !== publicKey) return false;
    const keypair = Keypair.fromPublicKey(publicKey);
    return signed.signatures.some((signature) => {
      try {
        return keypair.verify(signed.hash(), signature.signature());
      } catch {
        return false;
      }
    });
  } catch {
    return false;
  }
}

/** Verify the exact issued challenge, rather than any transaction signed by a wallet. */
export function verifyOwnerSignature(
  signedXdr: string,
  challengeXdr: string,
  publicKey: string,
  projectId: string,
): boolean {
  return verifyChallengeSignature(
    signedXdr,
    challengeXdr,
    publicKey,
    ownerVerificationOperationName(projectId),
  );
}