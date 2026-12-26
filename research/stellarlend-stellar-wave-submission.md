# StellarLend — Stellar Wave Research Submission

## Project selected

- **Project:** StellarLend
- **Wave-approved repositories:** https://github.com/StellarLend/stellarlend-contracts and https://github.com/StellarLend/Stellarlend-frontend
- **Live Testnet demo:** https://stellarlend-frontend-tau.vercel.app
- **Category:** DeFi
- **Tags:** defi, lending, soroban, collateral, borrowing, liquidation, flash-loans, testnet, stellar-wave
- **Network:** Stellar Testnet

## Eligibility and duplicate check

The Drips Stellar Wave catalog search for “StellarLend” returns the project's `StellarLend/stellarlend-contracts` and `StellarLend/Stellarlend-frontend` repositories as approved Stellar Wave repositories. The contract repository is listed with 24 open Wave issues; the frontend repository is listed with 15.

Before preparing this submission, the public Hub catalog returned 36 approved project records. No record matched “StellarLend,” its demo URL, or either repository. A direct lookup for the `stellarlend` slug also returned 404. This verifies absence from the public approved catalog at the time checked; pending submissions are not publicly searchable.

## Original project description

StellarLend is a Soroban-based lending protocol and web interface for supplying assets and borrowing against collateral on Stellar. It addresses the engineering and access problem of building a lending market from scratch: an application needs to track deposits and debt, enforce collateral limits, account for interest, and prevent withdrawals that would leave a position under-collateralized. StellarLend packages those responsibilities in Rust contracts and exposes a wallet-connected interface for users to inspect markets and manage positions.

The deployed lending contract provides the core deposit, borrow, repay, withdraw, and liquidation paths. A position is evaluated using collateral and debt values, with oracle prices and configured risk parameters feeding its health factor. The contracts also include interest accounting, pause and emergency controls, and a flash-loan path. This makes the project more than a static dashboard: Stellar Expert shows the current Testnet contract being initialized and then invoked for deposit, borrow, repay, withdrawal, and position reads.

The public frontend presents market and risk information and connects to Freighter for wallet actions. However, the site explicitly labels its headline supplied and borrowed amounts as illustrative Testnet/demo data. Those figures are not evidence of live protocol TVL or production users. The project is currently a Testnet deployment, not a mainnet lending service, and the repository marks an older v1 contract as deprecated after a borrow-rate-cache issue caused borrow transactions to trap. The current contract address is separately listed as the active Testnet deployment. This distinction matters when assessing the observed activity: it demonstrates an exercised contract lifecycle, not production-scale lending or audited mainnet security.

## Problem it solves

Teams that want to offer borrowing inside a Stellar wallet or application otherwise need to build and maintain their own lending math, risk checks, oracle integration, and Soroban contract interfaces. StellarLend provides a reusable on-chain lending implementation and a user-facing Testnet application for exploring those operations. Users can supply assets, borrow within collateral constraints, repay, and withdraw while checking a health factor rather than relying on an off-chain account balance alone.

## How it uses Stellar

The lending logic is implemented in Rust as Soroban contracts and executes on Stellar Testnet. The current lending contract stores position state on-chain and invokes Stellar asset contracts for deposit and withdrawal flows. User operations require wallet authorization. Price and risk inputs are used to enforce borrowing and withdrawal limits. Stellar Expert shows the deployed contract and its Testnet invocation history; the linked transactions are not mainnet activity.

## Technical approach

- A modular Rust contract separates lending, interest calculation, liquidation, oracle handling, views, pause controls, and flash loans.
- Position health is checked before risk-increasing operations; the repository documents configurable liquidation thresholds, close factors, and incentives.
- The frontend is a Next.js application. It reads contract state through Soroban RPC and uses Freighter for signing; the site also offers a clearly labeled local demo mode.
- The current Testnet deployment is distinguished from a deprecated v1 contract. The deployment notes state that v1's per-ledger borrow-rate cache caused borrow calls to trap.
- The public site says its market headline figures are illustrative. No conclusion about real assets under management or production adoption is drawn from those figures.
- The project describes extensive tests and security controls, but the sources reviewed here do not establish an independent audit of the deployed contract.

## Team and community

The contracts repository's `CONTRIBUTORS.md` names **arandomogg** as its primary maintainer. GitHub's contributor listing shows additional contributors, and the Stellar Wave catalog includes both contracts and frontend repositories with active issue queues. The contract repository was updated on 2026-12-23 when checked. These sources show public development activity; they do not establish a legal entity or a complete team roster.

## Verified Stellar identifier and activity

**Current lending contract (Testnet):**

`CC4A6A46O2KQA7KEMOFK3TQ4YRSLCJ4ZP26SQWXIKNF4DTEX3BOL2HF6`

Stellar Expert identifies this as a Soroban WASM contract created on 2026-10-18. Its history includes `initialize`, `deposit`, `borrow`, `repay`, `withdraw`, and `get_position` calls. The project's deployment notes record a test sequence of deposit `1,000,000`, borrow `100,000`, repay `50,000`, and withdraw `100,000` in contract integer units; the resulting position read reports collateral `900,000` and debt `50,000`. These are Testnet demonstration values, not dollar-denominated TVL.

The repository lists the previous contract `CAAD3BFVIQENIUV6MDCI76FHI5XFQ3ZNZFLTTRBOVDLINEFXNOABWPIH` as deprecated. The current contract above is used for this profile.

## Sources

Research checked on 2026-12-26.

1. [Stellar Wave catalog search](https://www.drips.network/wave/stellar/repos?filters=eyJzZWFyY2giOiJTdGVsbGFyTGVuZCIsInNvcnRCeSI6InN0YXJnYXplcnNDb3VudCJ9) — confirms approved Wave repositories.
2. [Contracts repository README](https://github.com/StellarLend/stellarlend-contracts/blob/dc3a8a4a2f1199d9e2a4bf1f7878962eb0216e9f/README.md) — project scope and contract setup.
3. [Deployment notes](https://github.com/StellarLend/stellarlend-contracts/blob/dc3a8a4a2f1199d9e2a4bf1f7878962eb0216e9f/DEPLOYMENTS.md) and [deployment manifest](https://github.com/StellarLend/stellarlend-contracts/blob/dc3a8a4a2f1199d9e2a4bf1f7878962eb0216e9f/DEPLOYMENTS.json) — current and deprecated contract IDs, and Testnet transaction sequence.
4. [Project architecture and security summary](https://github.com/StellarLend/stellarlend-contracts/blob/dc3a8a4a2f1199d9e2a4bf1f7878962eb0216e9f/docs/PROJECT_SUMMARY.md) and [security assumptions](https://github.com/StellarLend/stellarlend-contracts/blob/dc3a8a4a2f1199d9e2a4bf1f7878962eb0216e9f/docs/SECURITY_ASSUMPTIONS.md).
5. [Maintainer and contributor information](https://github.com/StellarLend/stellarlend-contracts/blob/dc3a8a4a2f1199d9e2a4bf1f7878962eb0216e9f/CONTRIBUTORS.md) and [GitHub contributors](https://github.com/StellarLend/stellarlend-contracts/graphs/contributors).
6. [Live Testnet frontend](https://stellarlend-frontend-tau.vercel.app) — includes the notice that market figures are illustrative demo data.
7. [Stellar Expert contract history](https://stellar.expert/explorer/testnet/contract/CC4A6A46O2KQA7KEMOFK3TQ4YRSLCJ4ZP26SQWXIKNF4DTEX3BOL2HF6).
8. [Initialize](https://stellar.expert/explorer/testnet/tx/c5a0e6d2872b4a4d1804c39dcf41eb5cbb06cfc5b24e1b27f0b645663a1b9cf9), [deposit](https://stellar.expert/explorer/testnet/tx/94da3c85b4db06839e8216aeb20e62c98011145c1567f2e9d38228e46d2a0f46), [borrow](https://stellar.expert/explorer/testnet/tx/edcb603278567f4433d43b1ff12b950d0cce2f39665896b639f3f882191f8fd6), [repay](https://stellar.expert/explorer/testnet/tx/8c93241a604cdee05d40f51ba1efe77c773dab5546a04259082c574b840b48be), and [withdraw](https://stellar.expert/explorer/testnet/tx/46808a869cecffc60181acffbba876e77f468ab3c78cc286b64b54b021461853) transactions.
9. [Public Hub catalog](https://usestellarwavehub.vercel.app/api/projects?limit=100&page=1) and [direct StellarLend lookup](https://usestellarwavehub.vercel.app/api/projects/stellarlend) — used for the duplicate check.
10. [Live Hub project page](https://usestellarwavehub.vercel.app/projects/stellarlend) and [project API record](https://usestellarwavehub.vercel.app/api/projects/stellarlend) — confirm the submitted record and its current metadata.

## Supporting screenshots

![StellarLend Testnet product page](stellarlend-product.png)

![StellarLend Testnet contract details on Stellar Expert](stellarlend-onchain-contract.png)

![StellarLend Testnet deposit, borrow, repay, and withdraw activity](stellarlend-onchain-activity.png)

## Hub submission fields

- **Name:** StellarLend
- **Description:** Original project description above
- **Category:** DeFi
- **Tags:** `defi, lending, soroban, collateral, borrowing, liquidation, flash-loans, testnet, stellar-wave`
- **Stellar Account ID:** Leave blank
- **Soroban Contract ID:** `CC4A6A46O2KQA7KEMOFK3TQ4YRSLCJ4ZP26SQWXIKNF4DTEX3BOL2HF6`
- **Network:** Testnet is correct for the verified contract; the submitted Hub record currently says Mainnet (see submission status below).
- **Website:** https://stellarlend-frontend-tau.vercel.app
- **GitHub repositories:** The submitted record includes `Core Soroban Contracts` — https://github.com/StellarLend/stellarlend-contracts. The frontend repository is also relevant: https://github.com/StellarLend/Stellarlend-frontend.
- **Research images:** Three screenshots are included in this branch; the submitted Hub record currently reports one uploaded research image.

## Submission status

The project was submitted through the Hub on 2026-12-26. The API reports record ID `151`, status `submitted`, and one uploaded research image. The public profile is https://usestellarwavehub.vercel.app/projects/stellarlend. Approval is not confirmed.

**Metadata correction needed:** the Hub API currently records `stellar_network: mainnet`, but the submitted contract ID is the verified Stellar Testnet deployment. Correct the network to Testnet before approval. The three research screenshots are available in this branch, while the Hub record currently shows only one image.
