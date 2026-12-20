"use client";

import {
	Asset,
	BASE_FEE,
	Horizon,
	Memo,
	Networks,
	Operation,
	TransactionBuilder,
} from "@stellar/stellar-sdk";
import { formatXlmAmount } from "@/lib/featured-pricing";

const NETWORK = process.env.NEXT_PUBLIC_CONTRACT_NETWORK === "mainnet" ? "mainnet" : "testnet";
const networkPassphrase =
	NETWORK === "mainnet" ? Networks.PUBLIC : Networks.TESTNET;
const configuredHorizonUrl =
	process.env.NEXT_PUBLIC_STELLAR_HORIZON_URL ||
	(NETWORK === "mainnet"
		? "https://horizon.stellar.org"
		: "https://horizon-testnet.stellar.org");
const STROOPS_PER_XLM = BigInt(10_000_000);
const FREIGHTER_MISSING =
	"Freighter wallet not found. Please install the Freighter browser extension.";
const PAYMENT_REJECTED = "Payment was rejected by the user in Freighter.";
const INSUFFICIENT_BALANCE =
	"Insufficient XLM balance for this payment and the network fee.";

export interface Sep7PayUriOptions {
	destination: string;
	amountXlm: number;
	memo?: string;
}

export function buildSep7PayUri({
	destination,
	amountXlm,
	memo,
}: Sep7PayUriOptions): string {
	const params = new URLSearchParams({
		destination,
		amount: formatXlmAmount(amountXlm),
	});
	if (memo) {
		params.set("memo", memo);
		params.set("memo_type", "MEMO_TEXT");
	}
	return `web+stellar:pay?${params.toString()}`;
}

export interface PayWithFreighterOptions {
	destination: string;
	amountXlm: number;
	memo: string;
	network?: "mainnet" | "testnet";
	horizonUrl?: string;
}

function getErrorMessage(error: unknown): string {
	if (error instanceof Error) return error.message;
	if (
		typeof error === "object" &&
		error !== null &&
		"message" in error &&
		typeof error.message === "string"
	) {
		return error.message;
	}
	return String(error);
}

function getErrorDetails(error: unknown): string {
	const details = [getErrorMessage(error)];
	if (typeof error !== "object" || error === null) return details[0];

	if ("code" in error && (typeof error.code === "string" || typeof error.code === "number")) {
		details.push(String(error.code));
	}

	if ("response" in error && typeof error.response === "object" && error.response !== null) {
		const response = error.response;
		if ("data" in response && typeof response.data === "object" && response.data !== null) {
			const data = response.data;
			if ("extras" in data && typeof data.extras === "object" && data.extras !== null) {
				const extras = data.extras;
				if ("result_codes" in extras) {
					const resultCodes = JSON.stringify(extras.result_codes);
					if (resultCodes) details.push(resultCodes);
				}
			}
		}
	}

	return details.join(" ");
}

function isUserRejection(error: unknown): boolean {
	return /user.?reject|reject.*user|denied|declined|cancelled|canceled/i.test(
		getErrorDetails(error),
	);
}

function isInsufficientBalance(error: unknown): boolean {
	return /op_underfunded|tx_insufficient_balance|insufficient funds|insufficient balance|underfunded/i.test(
		getErrorDetails(error),
	);
}

function isAccountNotFound(error: unknown): boolean {
	if (typeof error === "object" && error !== null && "response" in error) {
		const response = error.response;
		if (
			typeof response === "object" &&
			response !== null &&
			"status" in response &&
			response.status === 404
		) {
			return true;
		}
	}
	return /account not found|account does not exist/i.test(getErrorDetails(error));
}

function xlmToStroops(value: string): bigint {
	const match = /^(\d+)(?:\.(\d{1,7}))?$/.exec(value);
	if (!match) throw new Error("XLM amount must have at most 7 decimal places.");

	const whole = BigInt(match[1]);
	const fraction = BigInt((match[2] || "").padEnd(7, "0"));
	return whole * STROOPS_PER_XLM + fraction;
}

function amountToStroops(amountXlm: number): bigint {
	if (!Number.isFinite(amountXlm) || amountXlm <= 0) {
		throw new Error("Payment amount must be a positive number of XLM.");
	}

	const formatted = amountXlm.toFixed(7);
	if (Number(formatted) !== amountXlm) {
		throw new Error("XLM amount must have at most 7 decimal places.");
	}

	const stroops = xlmToStroops(formatted);
	if (stroops === BigInt(0)) {
		throw new Error("Payment amount must be at least 0.0000001 XLM.");
	}
	return stroops;
}

function stroopsToXlm(stroops: bigint): string {
	const whole = stroops / STROOPS_PER_XLM;
	const fraction = (stroops % STROOPS_PER_XLM)
		.toString()
		.padStart(7, "0")
		.replace(/0+$/, "");
	return fraction ? `${whole}.${fraction}` : whole.toString();
}

export async function payWithFreighter({
	destination,
	amountXlm,
	memo,
	network,
	horizonUrl,
}: PayWithFreighterOptions): Promise<string> {
	if (!destination) throw new Error("Payment destination is required.");
	if (typeof memo !== "string") throw new Error("Payment memo must be text.");
	if (new TextEncoder().encode(memo).length > 28) {
		throw new Error("Text memo cannot exceed 28 bytes.");
	}
	if (network && network !== NETWORK) {
		throw new Error(`Payment network must be Stellar ${NETWORK}.`);
	}

	const amountStroops = amountToStroops(amountXlm);
	let freighter: typeof import("@stellar/freighter-api");
	try {
		freighter = await import("@stellar/freighter-api");
	} catch {
		throw new Error(FREIGHTER_MISSING);
	}

	const connection = await freighter.isConnected();
	if (connection.error || !connection.isConnected) {
		throw new Error(FREIGHTER_MISSING);
	}

	const access = await freighter.requestAccess();
	if (access.error) {
		if (isUserRejection(access.error)) throw new Error(PAYMENT_REJECTED);
		throw new Error(
			`Freighter wallet access failed: ${getErrorMessage(access.error)}`,
		);
	}

	const addressResult = await freighter.getAddress();
	if (addressResult.error || !addressResult.address) {
		if (addressResult.error && isUserRejection(addressResult.error)) {
			throw new Error(PAYMENT_REJECTED);
		}
		throw new Error(
			`Could not retrieve the Freighter account: ${
				addressResult.error
					? getErrorMessage(addressResult.error)
					: "no account returned"
			}`,
		);
	}
	const sourceAddress = addressResult.address;

	const server = new Horizon.Server(horizonUrl || configuredHorizonUrl);
	let account: Awaited<ReturnType<typeof server.loadAccount>>;
	try {
		account = await server.loadAccount(sourceAddress);
	} catch (error) {
		if (isInsufficientBalance(error) || isAccountNotFound(error)) {
			throw new Error(INSUFFICIENT_BALANCE);
		}
		throw new Error(`Could not load Stellar account: ${getErrorMessage(error)}`);
	}

	const nativeBalance = account.balances.find(
		(balance) => balance.asset_type === "native",
	)?.balance;
	const balanceStroops = nativeBalance
		? xlmToStroops(nativeBalance)
		: BigInt(0);
	if (balanceStroops < amountStroops + BigInt(BASE_FEE)) {
		throw new Error(INSUFFICIENT_BALANCE);
	}

	const transaction = new TransactionBuilder(account, {
		fee: BASE_FEE,
		networkPassphrase,
	})
		.addOperation(
			Operation.payment({
				destination,
				asset: Asset.native(),
				amount: stroopsToXlm(amountStroops),
			}),
		)
		.addMemo(Memo.text(memo))
		.setTimeout(60)
		.build();

	let signed;
	try {
		signed = await freighter.signTransaction(transaction.toXDR(), {
			networkPassphrase,
			address: sourceAddress,
		});
	} catch (error) {
		if (isUserRejection(error)) throw new Error(PAYMENT_REJECTED);
		throw new Error(
			`Freighter could not sign the payment: ${getErrorMessage(error)}`,
		);
	}
	if (signed.error) {
		if (isUserRejection(signed.error)) throw new Error(PAYMENT_REJECTED);
		throw new Error(
			`Freighter could not sign the payment: ${getErrorMessage(signed.error)}`,
		);
	}
	if (!signed.signedTxXdr) {
		throw new Error("Freighter did not return a signed payment transaction.");
	}

	let signedTransaction;
	try {
		signedTransaction = TransactionBuilder.fromXDR(
			signed.signedTxXdr,
			networkPassphrase,
		);
	} catch (error) {
		throw new Error(
			`Freighter returned an invalid transaction: ${getErrorMessage(error)}`,
		);
	}

	try {
		const result = await server.submitTransaction(signedTransaction);
		if (!result.successful) {
			throw new Error("Stellar network did not confirm the payment.");
		}
		return result.hash;
	} catch (error) {
		if (isInsufficientBalance(error)) throw new Error(INSUFFICIENT_BALANCE);
		throw new Error(`Payment transaction failed: ${getErrorMessage(error)}`);
	}
}
