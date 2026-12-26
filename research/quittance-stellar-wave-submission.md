# Quittance — Stellar Wave Research Submission

## Project selected

- Project: Quittance
- Repository: https://github.com/CemAyyildiz/Quittance
- Live application: https://quittance-eosin.vercel.app
- Hub project page: https://usestellarwavehub.vercel.app/projects/quittance
- Wave source: https://www.drips.network/wave/stellar/repos?filters=eyJzZWFyY2giOiJRdWl0dGFuY2UiLCJzb3J0QnkiOiJzdGFyZ2F6ZXJzQ291bnQifQ%3D%3D
- Stellar Wave cohort: Build On Stellar Hackathon - IBW 2026 (2x Points)
- Category: Payments
- Tags: invoices, payments, freelancers, horizon, freighter, sep-7, soroban, testnet, stellar-wave
- Network: Testnet

## Eligibility and duplicate check

On 2026-12-26, the Drips Stellar Wave repository catalog search for “Quittance” returned one matching approved repository, `CemAyyildiz/Quittance`, under the “Build On Stellar Hackathon - IBW 2026” cohort.

Before submission, the public Hub API at `https://usestellarwavehub.vercel.app/api/projects?limit=100&page=1` returned 36 approved project records. No record matched Quittance by project name, site URL, GitHub URL, or linked repository URL. This check was against public approved records; pending submissions are not exposed in that catalog.

## Original project description

Quittance is an invoicing application for freelancers and independent service providers who want to request payment in Stellar assets and preserve a verifiable record of settlement. The seller connects a Freighter wallet, enters invoice details, and shares a payment link or QR code. The app can also produce SEP-0007 payment and transaction-request URIs so compatible wallets can prefill payment information or sign a callback-based payment. The wallet public key identifies the seller in the basic workflow; neither party needs a separate Quittance account to send or receive a payment.

The project is designed around matching invoices to ledger activity rather than trusting a payment notification alone. Its backend retrieves candidate transactions from Stellar Horizon and checks the memo, amount, destination, and asset against the invoice before marking it paid. A verified invoice can then be accompanied by a deterministic PDF receipt, and the seller can optionally email the invoice or proof. For an additional integrity anchor, the repository contains a Soroban receipt-hash contract that can store a digest instead of the full invoice or personal details.

Quittance remains an MVP, not a production treasury or invoice-storage system. The hosted demo is configured for Stellar Testnet and uses an in-memory server path, so invoices can be lost when that process restarts. The receipt contract has a verifiable testnet deployment and an on-chain anchor invocation, but the project's evidence says this deployment predates the current seller-scoped anchor design and the current deployment manifest is empty. The main payment verification flow is still Horizon-based; the older contract should not be presented as the current production contract or as controlling payment settlement.

## Problem it solves

Freelancers commonly face weak or expensive links between invoice issuance and payment evidence. Bank references are often ambiguous, screenshots are easily disputed, and central invoice platforms may separate the payment record from the client identity. Quittance provides a minimal Stellar-native workflow where the payment URI, memo, amount, destination, and asset can be matched to the transaction returned by Horizon. It aims to produce verifiable evidence without introducing a Google-style login or storing other people’s wallet histories.

## How it uses Stellar

Quittance uses Stellar Testnet for its public demo. Freighter connects and authorizes wallet actions; Stellar payment and transaction-request URIs support wallet handoff; and Horizon supplies the transaction details used to confirm that a payment matches the invoice. In the payment callback flow, the API receives a wallet-signed envelope and submits it to Horizon. The optional receipt-anchor contract is a separate Soroban component: it anchors a digest and does not replace the payment's ledger record. The product supports direct payments to the seller's wallet rather than custody in a platform account.

## Technical approach

The frontend is built with Next.js, TypeScript, Tailwind, and Freighter. An Express/TypeScript API manages invoices, builds payment requests, and verifies submitted transaction envelopes through Horizon. Its matching logic checks memo, amount, destination, and asset; invoice state in the demo path is stored in memory, while the repository also includes a fuller database-backed path. PDF proofs are rendered from verified invoice data. SEP-7 requests can be signed by the backend when signing configuration is present, and their callback path validates the returned envelope before submission. The Rust Soroban receipt-hash contract is a separate integrity feature. Stellar Expert shows a testnet instance, but repository evidence identifies it as an older deployment that does not match the current seller-keyed source design.

## Team and community

Cem Ayyildiz maintains the public repository. GitHub lists additional contributors, including Damilorlar, emirykl, BigMick03, Adeyemi-cmd, and michealross. At the time of this check, the repository showed 6 stars and 119 forks, and its Drips Wave listing showed 56 open contribution issues. The code is MIT-licensed and the project invites people to test its hosted app. These signals indicate active open-source work, not a formal company or an independently audited payment service.

## Verified Stellar identifier

**Soroban contract ID (Stellar Testnet, historical receipt-hash deployment):**

`CAHNOK7N5IAL7W3ICDHS4EE7PUZSY4CRRCCNUS7AVONFC7VHT4ULVC7N`

Stellar Expert identifies this as a testnet WASM contract created on 2026-12-22, with deployed WASM hash `e164447ba619dc2035951d08661a5f61c2bb8cffd62ae7b7858dd4a9b6bdabd3`. Its history shows a successful `anchor` invocation in transaction `7212e576ebaf61e8909c54d1eef4005d466919df402e4cf835053c49fdabe41d` at ledger 6376130. The project's EVIDENCE.md states that this deployment was built from an older commit, before anchors were keyed by seller; the current `deployments/testnet.json` has no contract entries. This establishes that the address and an anchor call exist on testnet, but does not establish parity with the current source or production use.

## Supporting sources

Research checked on 2026-12-26.

1. https://github.com/CemAyyildiz/Quittance — source code, README, license, contributors, and issue history.
2. https://raw.githubusercontent.com/CemAyyildiz/Quittance/main/README.md — shipped user flow, stack, and implementation status.
3. https://raw.githubusercontent.com/CemAyyildiz/Quittance/main/EVIDENCE.md — Testnet demo status, receipt deployment caveats, and anchor transaction.
4. https://raw.githubusercontent.com/CemAyyildiz/Quittance/main/contracts/quittance_receipt_hash/src/lib.rs — Soroban receipt-hash contract implementation.
5. https://raw.githubusercontent.com/CemAyyildiz/Quittance/main/deployments/testnet.json — current deployment manifest, which has no contract entries.
6. https://quittance-eosin.vercel.app — live Testnet frontend.
7. https://www.drips.network/wave/stellar/repos?filters=eyJzZWFyY2giOiJRdWl0dGFuY2UiLCJzb3J0QnkiOiJzdGFyZ2F6ZXJzQ291bnQifQ%3D%3D — filtered Stellar Wave catalog result showing Quittance as approved.
8. https://usestellarwavehub.vercel.app/api/projects?limit=100&page=1 — public Hub catalog used for the duplicate check.
9. https://stellar.expert/explorer/testnet/contract/CAHNOK7N5IAL7W3ICDHS4EE7PUZSY4CRRCCNUS7AVONFC7VHT4ULVC7N — testnet contract details and invocation history.
10. https://stellar.expert/explorer/testnet/tx/7212e576ebaf61e8909c54d1eef4005d466919df402e4cf835053c49fdabe41d — successful testnet receipt-anchor transaction.
11. https://usestellarwavehub.vercel.app/submit — Hub project submission form.
12. https://usestellarwavehub.vercel.app/api/projects/quittance — submitted Hub record, including status and uploaded research image URLs.

## Screenshots

- ![Quittance live Testnet product page](quittance-product.png)
- ![Quittance logo and product branding](quittance-logo.png)

## Submission status

Submitted through the Hub on 2026-12-26. The project page is https://usestellarwavehub.vercel.app/projects/quittance (Hub record ID 150). The live API reports status `submitted`, which means it is awaiting review and is not yet approved. The Hub record includes the two uploaded research images.
