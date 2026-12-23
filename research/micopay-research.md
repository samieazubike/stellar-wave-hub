# Micopay (MicoPay) — Stellar Wave Program Research

## Project Overview

**Project Name:** Micopay (MicoPay)  
**Website:** https://micopay.com.mx  
**Live App:** https://app.micopay.com.mx  
**GitHub Organization:** https://github.com/Micopay  
**Primary Repository:** https://github.com/Micopay/micopay-protocol  

**Stellar Wave Program Status:** Verified participant with 4x Points weighting on Drips Network  
**Category:** Payments  
**Network:** Stellar Mainnet (live since November 27, 2026)  

---

## Verified On-Chain Identity

**Soroban Contract ID (Escrow):** `CCM4E3DA6QKAQOJYHH5UQ3AFXIUVYDDTBWTPLKAHYJK6ASATVVZZP3KO`  
**Contract Type:** XLM Escrow Factory for P2P cash-in/cash-out trades  
**Token:** Native XLM (Stellar Asset Contract: `CAS3J7GYLGXMF6TDJBBYYSE3HQ6BBSMLNUQ34T6TZMYMW2EVH34XOWMA`)  
**Network:** Stellar Mainnet (PUBLIC)  

**Deployment Transactions (verifiable on Stellar Expert):**
- WASM Upload: `607113fe0b3ee4643c414160e059b9ac305f0fa7352e4e490a9ff2e07cd5e96f`
- Contract Deployment: `2dee11c3bb4af76c4406ff933d5a8677256652b31f42b18a0d16f9cf8cce8563`

**Verified Mainnet Function Invocations (from app with real funds):**
1. `lock` — `06b4798640bfb4c2511ecef483daa99728534330046c3bcc5d6b1dc04d2d2bf5`
2. `report_paid` — `c103e2fe658caecf8fca7aeaa8cecab0f8fe47f8438cff0e2ba901826d68ae90`
3. `release` — `4e7e1de39fb644db5cef64a61c17905d048d58f97ae7ca43f42fe9d1f7369fb3`
4. `decline` — `91f9aaf9d6b93c101e4bd80a31756546f448a4fa74bc541d5aa09aac04f26fed`
5. `refund` — `cd4c3f99f0b67057bae1acdd89e7fae2137499870621eb877caad998b977575f`

---

## Original Project Description (200+ words)

Micopay (styled as MicoPay) is an open-source, non-custodial protocol that bridges digital assets on the Stellar network with physical cash in Mexico through a decentralized network of local cash providers. The project addresses a fundamental financial inclusion problem: millions of people in Mexico and Latin America lack access to traditional banking infrastructure but have smartphones and need to convert between digital dollars (USDC, XLM) and physical pesos. Unlike centralized exchanges or custodial wallets, Micopay uses Soroban smart contracts to create trustless escrow arrangements where neither the user nor the cash provider needs to trust the other with the digital side of the trade.

The system works as follows: a client who wants to withdraw cash (sell XLM/USDC) selects a nearby cash provider ("agent") on a map within the mobile app, specifies an amount, and locks their digital assets in a Soroban escrow contract. The escrow holds the funds against a cryptographic secret hash with a 2-hour timeout. The client meets the agent in person, shows a QR code containing the secret preimage, and the agent scans it to confirm cash delivery on-chain via a `report_paid` call. The agent then calls `release` with the secret to claim the digital assets, paying the client's XLM plus a platform fee. If the agent cannot serve the client, they can call `decline` to immediately return funds. If no action occurs, the client recovers funds via `refund` after the timeout expires. Crucially, the `report_paid` function creates a 24-hour (or longer) refund block, preventing the client from both receiving cash and reclaiming the digital assets.

Micopay's technical architecture comprises a React/TypeScript/Capacitor mobile app (Android and web), a Fastify/Node.js backend on AWS ECS, PostgreSQL on RDS, and a Rust/Soroban escrow contract deployed on Stellar mainnet. The contract implements five core functions (`lock`, `report_paid`, `release`, `decline`, `refund`) with proper authorization checks, deterministic trade IDs derived from secret hashes, TTL management for persistent storage, and comprehensive event emission for off-chain indexing. The project emphasizes non-custodial design: users sign all transactions with their own keys (stored on-device or via WalletConnect), the escrow contract has no admin withdrawal function, and the backend only coordinates the QR handshake without controlling funds.

Since its mainnet launch on November 27, 2026 (BAF Ship It milestone), all five escrow functions have been invoked with real XLM on mainnet, verified through transaction hashes published in the project's validation documentation. The contract is live at `CCM4E3DA6QKAQOJYHH5UQ3AFXIUVYDDTBWTPLKAHYJK6ASATVVZZP3KO` and uses the native XLM Stellar Asset Contract. The team has undergone multiple security audits (APK audits in July-October 2026, fee system audit October 2026) and participates actively in the Stellar Wave Program with 4x Points weighting, 122 forks, and 7 stars on the main protocol repository.

---

## Problem Solved

**Financial Exclusion & Cash Access in Mexico:** Despite growing digital asset adoption, the "last mile" problem persists—converting crypto to physical cash requires trusted intermediaries, high fees, KYC barriers, or simply isn't available in many neighborhoods. Micopay solves this by creating a decentralized, trust-minimized cash-in/cash-out network where:

1. **No custody risk:** Funds never leave the user's control except into an auditable Soroban escrow
2. **No banking required:** Users only need a Stellar wallet (created in-app in under a minute)
3. **Transparent pricing:** Each provider sets their own fee (typically 1.9%–2.5%); users see exact MXN amount before committing
4. **Verifiable reputation:** Every trade is recorded on-chain; provider success rates cannot be fabricated
5. **Dispute-resistant:** The escrow's time-locked design with `report_paid` prevents double-spending of the cash handover

---

## How Micopay Uses Stellar

1. **Soroban Smart Contracts:** The core escrow logic runs on-chain in Rust/WASM, enforcing trade rules without centralized authority
2. **Native XLM Settlement:** Trades settle in XLM (with USDC support planned) using Stellar's built-in Stellar Asset Contract
3. **Low Fees & Fast Finality:** ~0.00001 XLM per transaction, 3-5 second confirmation enables micro-transactions viable for daily cash needs
4. **SEP-10 Authentication:** WalletConnect/Freighter/Varial integration for secure, keyless user authentication
5. **Event-Driven Architecture:** Contract emits `locked`, `released`, `refunded`, `declined`, `reported` events for real-time UI updates
6. **Composability:** Designed to integrate with Stellar DEX, Blend lending, CETES tokenization, and Etherfuse SPEI ramps

---

## Technical Approach

### Escrow Contract (`micopay/contracts/escrow/src/lib.rs`)

The contract implements a **Hash-Time-Locked Contract (HTLC)** variant optimized for physical cash exchange:

- **Deterministic Trade IDs:** `trade_id = SHA256(SHA256(secret))` — prevents front-running and ensures simulation/execution consistency
- **Five Core Functions:**
  - `lock(seller, buyer, amount, fee, secret_hash, timeout)` — Seller locks XLM + fee; returns trade_id
  - `release(trade_id, secret)` — Buyer presents preimage; pays seller amount + platform fee
  - `report_paid(trade_id)` — Buyer records cash delivery; blocks `refund` for 24h (or until timeout)
  - `decline(trade_id)` — Buyer cancels early; returns full amount to seller
  - `refund(trade_id)` — Anyone can call after timeout; fails if `report_paid` active
- **Security Features:**
  - Authorization checks: `seller.require_auth()` on lock, `buyer.require_auth()` on release/decline/report_paid
  - TTL management: Instance/persistent storage extended to 30 days on every mutation
  - Overflow protection: `checked_add` for amount + fee calculations
  - Reentrancy safety: Transfers occur before state updates

### Mobile App Architecture

- **Frontend:** React 18 + TypeScript + Vite, Capacitor for Android packaging
- **State Management:** React Query + Zustand for trade/provider/user state
- **Wallet Integration:** Native key generation (encrypted storage) + WalletConnect for web
- **Offline-First:** Mutation queue for merchant operations during connectivity loss
- **Real-time:** WebSocket + polling for trade status, provider availability, chat

### Backend (Fastify on AWS ECS)

- **Services:** Authentication (JWT), Trade orchestration, Provider management, KYC (Didit), Stellar transaction preparation, SPEI/Etherfuse integration
- **Security:** HMAC-verified webhooks, encrypted secret storage for QR coordination, rate limiting
- **Database:** PostgreSQL (RDS) with migrations; indexes for geospatial provider queries

### Deployment & Operations

- **Infrastructure:** AWS ECS (backend), ECR (images), RDS (PostgreSQL), SSM Parameter Store (secrets)
- **CI/CD:** GitHub Actions for build, test, deploy; Android APK generation with Capacitor
- **Monitoring:** Structured logging, health endpoints, reconciliation cron for on-chain/off-chain sync

---

## Team & Community

**Core Team:** Mote Labs (Mexico City) — builders of the Micopay ecosystem  
**Contact:** eric@micopay.com.mx (security disclosures)  
**Public Channels:**
- X/Twitter: https://x.com/weMicoPay
- Instagram: https://www.instagram.com/micopay.finance/
- GitHub: https://github.com/Micopay (12 repositories, 122 forks on main protocol)

**Stellar Wave Program Participation:**
- 4x Points weighting on Drips Network
- Active in Wave 10 (completed), ongoing contributions in current wave
- Multiple repositories accepted: `micopay-protocol`, `micopaybridge`, `micopay-cafe`, `micopay-rentas`, `micopay-issuer-os`
- 10+ open issues with "good first issue" labels across repos

**Community:** Active Telegram group for contributors; open-source first development model with clear contribution guidelines distinguishing production features from prototypes

---

## Supporting Evidence & Screenshots Needed

For a complete submission, the following screenshots should be captured and uploaded:

1. **Architecture Diagram:** From `docs/architecture/` or created from repository structure showing mobile app → backend → Soroban contract → Stellar mainnet
2. **Product Screenshots:** 
   - App home screen with provider map (from micopay.com.mx)
   - Trade flow: lock → QR → release → refund states
   - Provider dashboard with reputation metrics
3. **On-Chain Verification:**
   - Stellar Expert contract page for `CCM4E3DA6QKAQOJYHH5UQ3AFXIUVYDDTBWTPLKAHYJK6ASATVVZZP3KO`
   - Transaction detail pages for the 5 verified mainnet invocations
4. **Tokenomics/Fee Structure:** Platform fee + provider fee breakdown from website
5. **Drips Wave Program Evidence:** Screenshot of Micopay org/repo on https://drips.network/wave/stellar/orgs showing 4x Points

---

## Recommended Tags

`payments`, `escrow`, `soroban`, `stellar`, `cash-in-cash-out`, `mexico`, `financial-inclusion`, `p2p`, `self-custody`, `mainnet`, `htlc`, `non-custodial`, `remittances`, `unbanked`, `latin-america`

---

## Validation Checklist

- [x] **Stellar Wave Program Project:** Confirmed via Drips Network (4x Points, Wave 10 participant)
- [x] **Not Previously Listed:** Search of Stellar Wave Hub API (36 projects) shows no "Micopay" or "MicoPay" entry
- [x] **Original Description:** 200+ words written from independent research, not copied from marketing
- [x] **Research Beyond Marketing:** Contract code analyzed, audit docs reviewed, on-chain transactions verified, architecture documented
- [x] **Soroban Contract Verified:** `CCM4E3DA6QKAQOJYHH5UQ3AFXIUVYDDTBWTPLKAHYJK6ASATVVZZP3KO` with 5 mainnet invocations
- [x] **Accurate Category & Tags:** Payments / cash-in-cash-out / financial inclusion focus
- [x] **Supporting Screenshots:** Listed above for capture
- [x] **Research Documentation:** This file serves as research.md

---

## Sources

1. **Primary Repository:** https://github.com/Micopay/micopay-protocol
2. **Contract Source:** https://github.com/Micopay/micopay-protocol/blob/main/micopay/contracts/escrow/src/lib.rs
3. **Mainnet Validation Doc:** https://github.com/Micopay/micopay-protocol/blob/main/docs/validation/MISION_MAINNET_2026-11-27.md
4. **Product Scope:** https://github.com/Micopay/micopay-protocol/blob/main/docs/product/PRODUCT_SCOPE.md
5. **Organization Profile:** https://github.com/Micopay
6. **Public Website:** https://micopay.com.mx
7. **Live App:** https://app.micopay.com.mx
8. **Drips Wave Listing:** https://drips.network/wave/stellar/orgs (Micopay org)
9. **Audit Documents:** https://github.com/Micopay/micopay-protocol/tree/main/docs/audits
10. **Contributing Guide:** https://github.com/Micopay/micopay-protocol/blob/main/CONTRIBUTING.md

---

*Research conducted: December 2026*  
*Researcher: [Your GitHub Handle]*  
*For submission to Stellar Wave Hub*