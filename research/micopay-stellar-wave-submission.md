# MicoPay - Stellar Wave Project Research Submission

- **Issue:** #373 - Research & Upload a Stellar Wave Project to the Hub
- **Research date:** 2026-12-23
- **Project:** MicoPay
- **Category:** Payments
- **Tags:** `stellar`, `soroban`, `payments`, `escrow`, `cash-in-cash-out`, `remittances`, `mexico`, `xlm`, `qr`, `mobile`

## Links

- GitHub repository (Wave-approved): https://github.com/Micopay/micopay-protocol
- Live web app: https://app.micopay.com.mx
- Documentation index: https://github.com/Micopay/micopay-protocol/blob/main/docs/README.md
- Mainnet validation report: https://github.com/Micopay/micopay-protocol/blob/main/docs/validation/MISION_MAINNET_2026-11-27.md
- Contract source: https://github.com/Micopay/micopay-protocol/blob/main/micopay/contracts/escrow/src/lib.rs
- Product scope: https://github.com/Micopay/micopay-protocol/blob/main/docs/product/PRODUCT_SCOPE.md
- Drips Wave listing: https://www.drips.network/wave/stellar/repos

## Stellar Wave membership and duplicate check

**Stellar Wave membership:** Confirmed. The Drips Stellar Wave repositories page lists `Micopay / micopay-protocol` as a repository approved for the Stellar Wave Program (under the **Codigo Alebrije Hackathon** tag). The project README also states that Stellar Drips Wave 10 was completed, and CONTRIBUTING.md directs contributors to the Drips campaign page for current Wave information.

**Not already listed on Stellar Wave Hub:** Checked on 2026-12-23. The Hub's public project catalog (`GET https://usestellarwavehub.vercel.app/api/projects?limit=50&page=1`) returned 36 approved projects (1 page) and contained no MicoPay entry by project name or `Micopay/micopay-protocol` repository URL. The existing `research/` directory in this repository also has no MicoPay submission. Pending/unapproved submissions are not visible through the public catalog, so the submitter should re-check the public catalog and submission queue immediately before the live upload.

## Verified Stellar / Soroban identifier

**Mainnet Soroban escrow contract (Stellar public network):**

`CCM4E3DA6QKAQOJYHH5UQ3AFXIUVYDDTBWTPLKAHYJK6ASATVVZZP3KO`

- Official explorer link from project docs: https://stellar.expert/explorer/public/contract/CCM4E3DA6QKAQOJYHH5UQ3AFXIUVYDDTBWTPLKAHYJK6ASATVVZZP3KO
- Source file: `micopay/contracts/escrow/src/lib.rs` (`EscrowFactory`)
- Vault asset: native XLM (Stellar Asset Contract `CAS3J7GYLGXMF6TDJBBYYSE3HQ6BBSMLNUQ34T6TZMYMW2EVH34XOWMA`)

**Independent Horizon mainnet checks performed during research:**

| Evidence | Horizon mainnet URL | Result |
|---|---|---|
| Contract deployment | https://horizon.stellar.org/transactions/2dee11c3bb4af76c4406ff933d5a8677256652b31f42b18a0d16f9cf8cce8563 | `successful: true`, ledger `65704659`, `2026-11-27T19:56:13Z`; operation is `CreateContractV2` |
| `lock` invocation | https://horizon.stellar.org/transactions/06b4798640bfb4c2511ecef483daa99728534330046c3bcc5d6b1dc04d2d2bf5 | `successful: true`, ledger `65705445`; operation explicitly shows a native XLM transfer of `41.2933891` to contract `CCM4E3DA6QKAQOJYHH5UQ3AFXIUVYDDTBWTPLKAHYJK6ASATVVZZP3KO` |
| `release` invocation | https://horizon.stellar.org/transactions/4e7e1de39fb644db5cef64a61c17905d048d58f97ae7ca43f42fe9d1f7369fb3 | `successful: true`, ledger `65705484` |

The project's mainnet validation report also links successful transactions for `report_paid`, `decline`, and `refund`. During this research the Stellar Expert public API returned HTTP 402 for automated mainnet contract lookups, so the explorer page itself should be manually re-checked in a browser before submission; the Horizon transaction records above independently confirm the contract address appears in a successful mainnet invocation.

> Do not confuse the project escrow contract with the native XLM Stellar Asset Contract (`CAS3J7...`). The escrow contract is the project's deployed Soroban contract and is the identifier recommended for the Hub.

## Original project description (356 words)

MicoPay is a cash-in and cash-out product for Mexico built around a Stellar wallet, a network of nearby human cash agents, and a Soroban escrow contract. Its intended user is someone who holds XLM digitally but needs physical pesos, or who has pesos and wants to acquire XLM without using a traditional bank or exchange. Instead of treating an off-chain cash handover as an honour-system trade, MicoPay puts the digital side of the exchange into an on-chain escrow while the two participants meet and complete the cash side in person.

The repository contains a React/Vite web client packaged for Android with Capacitor, a Fastify backend with PostgreSQL, and the escrow contract in Rust for Soroban. The README describes the product as a retail mobile app plus supporting backend rather than a general-purpose DeFi protocol; related work such as x402, zero-knowledge, and cross-chain experiments is deliberately kept in a separate repository, MicoPay Bridge.

In a typical withdrawal, the client chooses a nearby provider, enters an amount in MXN, and locks XLM in the escrow for a two-hour window. The trade is bound to a hash of a secret shown through the client's QR code. The agent scans the QR, hands over the cash, records that cash delivery on-chain with `report_paid`, and releases the escrow using the secret; release pays the agent the trade amount and sends the platform fee to the platform wallet. If the agent cannot serve the request, `decline` returns funds to the client early. After the timeout the client (or an automated backend sweep) can call `refund`. A valid `report_paid` record delays refunds for 24 hours, which reduces the risk that a client takes the cash and also reclaims the XLM if release fails.

The project is explicit about its limits. Physical cash handover is not independently verified by the contract, the mainnet deployment currently covers only the XLM escrow, the public Android release is not yet distributed, and bank withdrawals, CETES, and Blend features depend on feature flags, provider credentials, or remain simulated. This candour makes MicoPay a concrete early-stage payments case study rather than a claim of a fully launched financial super-app.

## Problem solved

Moving between digital assets and physical cash in Mexico can require a bank account, a centralised exchange, or a trusted intermediary. MicoPay targets that gap by connecting Stellar wallets to local cash providers and by holding the digital asset in escrow during the physical handover. The escrow gives the client recourse if the agent does not deliver cash and gives the agent assurance that the client's XLM is actually locked before the meeting. The project also addresses coordination and usability: a provider map, in-app chat, QR-based confirmation, transaction history, and a mobile wallet experience are intended to hide blockchain mechanics from retail users.

The trust model is deliberately limited: escrow protects the digital leg, while the physical cash leg still depends on participants following the handover and confirmation process. That boundary is documented in the repository rather than presented as a solved problem.

## How it uses Stellar

- **Soroban smart contract:** The `EscrowFactory` contract stores each trade's seller, buyer, amount, platform fee, secret hash, timeout ledger, and status, and moves native XLM via the Stellar Asset Contract.
- **Commitment-based release:** A trade ID is derived deterministically from the secret hash, and `release` requires the buyer to present the secret whose SHA-256 matches the stored hash.
- **Ledger-based timing:** Lock expiry is stored as a ledger sequence using an approximate 5-second ledger cadence; `refund` checks that the timeout has passed, and `report_paid` records a ledger-based delay.
- **Wallet signing:** Users keep their own keys. The app requests an unsigned transaction from the backend, validates that the XDR targets the expected contract and function, and has the user's wallet sign it before submission.
- **Mainnet deployment:** The contract is deployed on Stellar public network and has been exercised with real XLM in lock, report_paid, release, decline, and refund flows according to the project's validation report and linked Horizon transactions.

## Technical approach

- **Contract design:** The escrow is a single Soroban contract with a constructor that stores admin, token ID, and platform wallet. The admin has no function to withdraw escrowed funds. Trades are keyed by a deterministic hash of the secret hash, with an explicit duplicate-trade guard to prevent overwriting an existing locked trade.
- **State and safety rules:** `lock` requires seller authorization and transfers amount plus fee into the contract; `release` requires buyer authorization and the correct secret; `decline` requires buyer authorization and refunds the seller; `refund` is permissionless after timeout but blocked while a `report_paid` record is active; `report_paid` is buyer-authorized and one-time. Persistent storage TTLs are extended to avoid archival.
- **Application stack:** React, TypeScript, and Vite frontend with Capacitor Android packaging; Fastify backend with PostgreSQL; AWS deployment notes (ECS/ECR/RDS/SSM). The app includes wallet access, QR payment flows, provider discovery, chat, identity verification integration (Didit), and optional SPEI/Etherfuse and DeFi feature flags.
- **Custody and signing boundary:** Keys are generated and stored on the user's device or wallet; the backend stores an encrypted escrow secret to coordinate the QR step and depends on being available, but the contract still determines where funds can go. The transaction-validation step checks the prepared XDR before the wallet signs.
- **Maturity and limits:** The README separates real mainnet XLM escrow from testnet, simulated Blend screens, gated CETES trading, and provider-dependent SPEI/Etherfuse flows. The historical Wave 6 audit is treated as history, not current status.

## Team / community

MicoPay is developed under the GitHub organisation **Micopay**, with the main app/backend/contract repository at `Micopay/micopay-protocol`. The README states that MicoPay began at **Codigo Alebrije** in Mexico City and has participated in Stellar Drips and the PULSO Hackathon. Related public repositories include MicoPay Cafe, MicoPay Rentas, MicoPay Issuer OS, and MicoPay Bridge. The project has public issues, a contributing guide, a product scope document, and an operational team guide, but the reviewed sources do not establish a legal company entity or a complete named team roster; the profile should avoid inventing individual team members.

## Sources

1. Repository README: https://github.com/Micopay/micopay-protocol/blob/main/README.md
2. Documentation index: https://github.com/Micopay/micopay-protocol/blob/main/docs/README.md
3. Product scope: https://github.com/Micopay/micopay-protocol/blob/main/docs/product/PRODUCT_SCOPE.md
4. Mainnet validation report with transaction hashes: https://github.com/Micopay/micopay-protocol/blob/main/docs/validation/MISION_MAINNET_2026-11-27.md
5. Escrow contract source: https://github.com/Micopay/micopay-protocol/blob/main/micopay/contracts/escrow/src/lib.rs
6. Contributing guide (Wave 10 status and scope boundaries): https://github.com/Micopay/micopay-protocol/blob/main/CONTRIBUTING.md
7. Drips team guide: https://github.com/Micopay/micopay-protocol/blob/main/docs/guides/DRIPS_TEAM_GUIDE.md
8. Drips Stellar Wave approved repositories: https://www.drips.network/wave/stellar/repos
9. Stellar Wave Hub public catalog checked for duplicates: https://usestellarwavehub.vercel.app/api/projects?limit=50&page=1
10. Horizon mainnet deployment transaction: https://horizon.stellar.org/transactions/2dee11c3bb4af76c4406ff933d5a8677256652b31f42b18a0d16f9cf8cce8563
11. Horizon mainnet lock transaction: https://horizon.stellar.org/transactions/06b4798640bfb4c2511ecef483daa99728534330046c3bcc5d6b1dc04d2d2bf5
12. Horizon mainnet release transaction: https://horizon.stellar.org/transactions/4e7e1de39fb644db5cef64a61c17905d048d58f97ae7ca43f42fe9d1f7369fb3
13. Stellar Expert contract page (manual browser check recommended): https://stellar.expert/explorer/public/contract/CCM4E3DA6QKAQOJYHH5UQ3AFXIUVYDDTBWTPLKAHYJK6ASATVVZZP3KO

## Supporting screenshots (manual follow-up required)

Screenshots could not be captured or uploaded from this environment. Do not fabricate them. Before submitting through https://usestellarwavehub.vercel.app/submit, capture and upload:

- Product/demo screen at https://app.micopay.com.mx showing the wallet and cash exchange flow.
- Architecture diagram from the README/docs or a capture of the mainnet validation report table.
- Contract page on Stellar Expert showing `CCM4E3DA6QKAQOJYHH5UQ3AFXIUVYDDTBWTPLKAHYJK6ASATVVZZP3KO` on mainnet.
- One verified mainnet transaction page (for example the lock transaction showing XLM moved into the escrow contract).

## Manual submission follow-up

This repository change records the research and submission-ready fields only. The external web form submission was not performed in this environment. Before or while submitting:

1. Re-check the live Hub catalog and pending queue for a MicoPay duplicate.
2. Open https://usestellarwavehub.vercel.app/submit and submit MicoPay with category **Payments**, the tags above, the 356-word original description, the GitHub/website links, network **mainnet**, and contract ID `CCM4E3DA6QKAQOJYHH5UQ3AFXIUVYDDTBWTPLKAHYJK6ASATVVZZP3KO`.
3. Upload the supporting screenshots listed above.
4. If the submission workflow asks for a Stellar account instead of a contract, prefer the contract ID above; do not substitute a random wallet address.
