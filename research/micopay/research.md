# MicoPay - Stellar Wave Hub research

Research checked: 2026-12-27

## Issue #334 submission status

MicoPay was selected for this research task. The current public Hub catalog
contains no MicoPay listing, and the project is listed in the Stellar Wave
Program repository directory. The profile was submitted through the Hub on
2026-12-27 with three product screenshots. The Hub's My Projects page reports
the status as `submitted`; it is awaiting administrator review.

Project page: https://usestellarwavehub.vercel.app/projects/micopay

## Hub duplicate check

Checked the Hub's public project API on 2026-12-27 for `MicoPay`,
`micopay-protocol`, and `app.micopay.com.mx`. All three searches returned
`total: 0`. The complete public catalog request
(`limit=200&page=1`) returned 36 projects on one page. No matching public
listing was found.

- https://usestellarwavehub.vercel.app/api/projects?search=MicoPay&limit=5
- https://usestellarwavehub.vercel.app/api/projects?search=micopay-protocol&limit=5
- https://usestellarwavehub.vercel.app/api/projects?search=app.micopay.com.mx&limit=5
- https://usestellarwavehub.vercel.app/api/projects?limit=200&page=1

This confirms the project is not in the currently published catalog; pending
submissions are not exposed by the public API and could not be checked.

## Stellar Wave Program confirmation

The Drips Stellar Wave repository directory reported 970 approved repositories
and includes `Micopay / micopay-protocol`, with the Código Alebrije Hackathon
tag. This confirms program eligibility:

- https://www.drips.network/wave/stellar/repos
- https://github.com/Micopay/micopay-protocol

## Ready-to-submit profile

- **Project name:** MicoPay
- **Category:** Payments
- **Tags:** cash-in, cash-out, p2p, Soroban, escrow, XLM, Mexico, mobile,
  cash-agents
- **Website:** https://app.micopay.com.mx
- **GitHub repository:** https://github.com/Micopay/micopay-protocol
- **Stellar network:** Mainnet
- **Stellar account ID:** None supplied
- **Soroban contract ID:** `CCM4E3DA6QKAQOJYHH5UQ3AFXIUVYDDTBWTPLKAHYJK6ASATVVZZP3KO`
- **Submission status (2026-12-27):** Submitted; awaiting administrator
  review. Project page: https://usestellarwavehub.vercel.app/projects/micopay

### Original description (submission field)

MicoPay is a Mexico-focused cash access app that connects a Stellar wallet
holder with a nearby human cash provider. It is intended to make it easier to
exchange between digital assets and Mexican pesos without treating the app
operator as the user's wallet custodian. The product combines wallet access,
provider discovery, operation chat, QR-based confirmation, and a Soroban
escrow. In the documented cash-out flow, a user locks native XLM in escrow and
meets a provider who hands over pesos; the provider then records the delivery
and completes the on-chain release. The interface also describes cash-in, but
the reviewed mainnet validation report specifically demonstrates a cash-out
route, so it does not establish that every direction or fiat integration is
live.

The escrow is implemented as a Rust Soroban contract. It records the
participants, amount, fee, hash of a secret, timeout, and trade state. A
matching secret is required to release the locked asset, while participant
authorization is required for the release and early decline paths. After
timeout, the contract permits a refund; a separate provider-signed
`report_paid` action can delay that refund while the cash handover is being
resolved. This is an on-chain record of the provider's assertion, not an
independent verification that physical cash changed hands.

The app's frontend checks that a prepared transaction targets the expected
contract and operation before asking the wallet to sign. The backend prepares
transactions and coordinates the QR flow; project documentation says the
escrow secret is stored encrypted there, so backend availability remains an
operational dependency even though users sign their own wallet actions. The
contract temporarily holds the asset, but the project documents no general
admin withdrawal path. The current evidence supports describing MicoPay as a
mainnet XLM escrow product, not as a fully live bank-ramp or DeFi suite: the
project marks several integrations, including SPEI, CETES, and Blend, as
configuration-dependent, gated, or simulated.

### Problem solved

Cash access remains a practical gap for people who hold digital assets but
need local currency, and peer-to-peer cash exchanges expose both sides to
counterparty risk. MicoPay coordinates users and cash providers, while
Soroban escrow protects the digital-asset leg against one party simply
withholding or unilaterally reclaiming the XLM. It does not eliminate the
in-person cash risk or independently adjudicate whether cash was delivered.

### Stellar and technical approach

- The verified mainnet Soroban escrow locks native XLM (a Stellar Asset
  Contract representation) and records trade state.
- The Rust contract exposes `lock`, `report_paid`, `release`, `decline`,
  `refund`, and read methods. `lock` stores a SHA-256 secret hash and expiry;
  `release` checks the preimage; `refund` checks the timeout and any active
  payment report.
- The web/mobile client prepares trades through the backend, checks the
  transaction target and requested operation, and obtains the user's wallet
  signature. The repository includes React/TypeScript frontend code, a
  Fastify backend, Soroban contract code, and PostgreSQL schema/migrations.
- The cash provider and physical MXN handover are off-chain. A report of cash
  delivery is a signed assertion and cannot prove that the handover occurred.

### On-chain verification

The project README and its dated mainnet validation report identify the
contract above. Horizon confirms a successful mainnet `CreateContractV2`
deployment transaction on 2026-11-27:

- https://horizon.stellar.org/transactions/2dee11c3bb4af76c4406ff933d5a8677256652b31f42b18a0d16f9cf8cce8563
- https://horizon.stellar.org/transactions/2dee11c3bb4af76c4406ff933d5a8677256652b31f42b18a0d16f9cf8cce8563/operations

The following successful mainnet `InvokeContract` operation identifies
`CCM4E3DA6QKAQOJYHH5UQ3AFXIUVYDDTBWTPLKAHYJK6ASATVVZZP3KO` as the invoked
contract and records a native-XLM transfer to it:

- https://horizon.stellar.org/transactions/06b4798640bfb4c2511ecef483daa99728534330046c3bcc5d6b1dc04d2d2bf5
- https://horizon.stellar.org/transactions/06b4798640bfb4c2511ecef483daa99728534330046c3bcc5d6b1dc04d2d2bf5/operations
- Explorer reference: https://stellar.expert/explorer/public/contract/CCM4E3DA6QKAQOJYHH5UQ3AFXIUVYDDTBWTPLKAHYJK6ASATVVZZP3KO

The validation report documents that the live cash-out demo exercised the
contract's five user-facing state-changing methods. Its claims are supported
by linked transaction hashes; the Horizon operation above independently
verifies a successful lock call and asset movement.

### Team and community

The project is maintained under the MicoPay GitHub organization. GitHub's
public contributors endpoint lists multiple contributors; among those shown
are `ericmt-98`, `vallejoraul08-debug`, and `josealfredo79`. These public
contribution counts do not establish formal team roles. The README says the
project began at Código Alebrije in Mexico City and lists related MicoPay Café,
MicoPay Rentas, and MicoPay Issuer OS repositories. It also distinguishes
human cash providers ("agents") from autonomous software agents.

### Supporting screenshots

These are product captures included in the project's repository archive, not
claims that the displayed screens or integrations are all live today.

![MicoPay cash-out amount and payment selection screen](./product-cash-amount.jpg)

![MicoPay nearby cash-agent search screen](./product-agent-search.jpg)

![MicoPay cash-out map screen](./product-agent-map.jpg)

### Sources

1. Project README, product behavior, supported scope, custody model, and
   limitations: https://github.com/Micopay/micopay-protocol
2. Rust Soroban escrow implementation:
   https://github.com/Micopay/micopay-protocol/blob/main/micopay/contracts/escrow/src/lib.rs
3. Product scope and current priorities:
   https://github.com/Micopay/micopay-protocol/blob/main/docs/product/PRODUCT_SCOPE.md
4. Mainnet validation report and per-method transaction references:
   https://github.com/Micopay/micopay-protocol/blob/main/docs/validation/MISION_MAINNET_2026-11-27.md
5. GitHub contributors:
   https://api.github.com/repos/Micopay/micopay-protocol/contributors?per_page=20
6. Stellar Wave approved repository listing:
   https://www.drips.network/wave/stellar/repos
7. Hub duplicate checks:
   https://usestellarwavehub.vercel.app/api/projects?search=MicoPay&limit=5
8. Mainnet deployment and invocation records linked above; product screenshots
   are from `docs/archive/research/semana3/capturas/` in the project repository.
