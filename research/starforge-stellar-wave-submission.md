# StarForge — Stellar Wave Project Research

**Issue:** [#368](https://github.com/samieazubike/stellar-wave-hub/issues/368)
**Researcher:** Kiro AI  
**Date:** 2026-12-22

---

## Duplicate Check

Before writing this profile, the public Stellar Wave Hub catalog was searched for `StarForge`. The API returned zero results (`{"projects":[],"pagination":{"page":1,"limit":10,"total":0,"pages":0}}`). The full catalog was also downloaded (36 approved projects at time of research); no project matched by name, repository URL, or description. StarForge has not been submitted.

---

## Project Name

**StarForge**

---

## Category

Developer Tooling

---

## Tags

`cli`, `soroban`, `rust`, `developer-tooling`, `wallet`, `scaffolding`, `deployment`, `stellar`, `contracts`, `template-marketplace`

---

## Links

- **Canonical GitHub repository:** <https://github.com/kosisochukwu1234/StarForge> (also referenced as `Nanle-code/StarForge` in Cargo.toml and CI badges)
- **Stellar Wave Program:** Listed in `README.md` and `CONTRIBUTING.md` with direct link to <https://www.drips.network/wave/stellar>
- **License:** MIT

---

## Stellar Wave Program Verification

The `README.md` carries the following declaration:

> "This project is actively maintained and participates in the [Stellar Wave Program](https://www.drips.network/wave/stellar) on Drips — a monthly open-source contribution sprint where contributors earn rewards for merged pull requests."

The `CONTRIBUTING.md` echoes this directly:

> "Contributors are recognized in the project and may participate in the [Stellar Wave Program](https://www.drips.network/wave/stellar) for monetary rewards."

The README also displays a `![Stellar Wave](https://img.shields.io/badge/Stellar-Wave%20Program-blueviolet.svg)` badge. Both documents and the CI badge link to the upstream canonical repository at `https://github.com/Nanle-code/StarForge`.

---

## Verified Stellar Identifier

StarForge is a CLI tool, not a smart contract — it has no Soroban contract ID. The on-chain interaction surface is **Stellar Horizon (testnet)** via two paths:

1. **Wallet funding:** `starforge wallet fund <name>` calls Friendbot at `https://friendbot.stellar.org` to create and fund a Stellar testnet account for the developer. This is a live testnet transaction for every user who runs this command.
2. **Balance checks:** `starforge wallet show <name>` queries the Horizon API at `https://horizon-testnet.stellar.org/accounts/<address>` to fetch real on-chain account state.
3. **Deployment simulation:** `starforge deploy --simulate` calls the Soroban RPC at `https://soroban-testnet.stellar.org` to simulate a contract deployment and return resource usage and fee estimates before any real transaction is submitted.

The network constants verified in source (commit `master`, file `src/utils/testnet_integration.rs`):

| Network | Horizon URL | Soroban RPC | Friendbot |
|---------|------------|-------------|-----------|
| Testnet | `https://horizon-testnet.stellar.org` | `https://soroban-testnet.stellar.org` | `https://friendbot.stellar.org` |
| Mainnet | `https://horizon.stellar.org` | `https://mainnet.stellar.validationcloud.io/v1/soroban/rpc` | — |
| Futurenet | — | `https://rpc-futurenet.stellar.org` | `https://friendbot-futurenet.stellar.org` |

---

## Original Description (200+ words)

StarForge is a free, open-source command-line toolkit for developers building on the Stellar network and Soroban smart contract platform. Written entirely in Rust, it aims to give Stellar builders the same kind of unified developer experience that Hardhat and Foundry provide in the Ethereum ecosystem — a single ergonomic CLI that covers the full contract development loop from first scaffold to mainnet deployment.

The core problem StarForge addresses is fragmentation. Before it, a Soroban developer had to juggle the official `stellar-cli` for compilation and signing, ad-hoc shell scripts for key management, manually crafted API calls to Horizon for balance checks, and separate tools for WASM validation, gas estimation, and project templates. StarForge wraps all of these into one coherent surface with consistent flags, structured `--json` output for CI pipelines, shell completions for bash, zsh, fish, and PowerShell, and human-readable colored output for interactive use.

**Wallet management** is the first pillar. StarForge generates ed25519 keypairs in proper Stellar strkey format (`G…`/`S…`), stores them in `~/.starforge/config.toml`, optionally encrypts keys at rest with Argon2id-derived AES-256-GCM, integrates with hardware wallets (Ledger, Trezor), supports BIP39 mnemonics, and provides a rotation command that generates a new keypair while keeping the local wallet name stable. Testnet accounts can be funded in one command via Friendbot.

**Contract scaffolding** is the second pillar. `starforge new contract` generates a ready-to-build Soroban contract from built-in templates (`hello-world`, `token`, `nft`, `voting`) or from community-contributed templates discovered through a built-in marketplace (`starforge template search`). Frontend scaffolding (`starforge new dapp`) outputs a Vite + React starter configured for Stellar. Interactive mode (`--interactive`) lets developers customize the contract before it is written to disk.

**Deployment** is the third pillar. Before submitting any transaction, StarForge validates the WASM payload (non-empty, well-formed), checks the deployer account's on-chain balance against the estimated fee, and computes the WASM hash as a SHA-256 digest of the raw bytecode — the same value reported by `stellar contract inspect --wasm`. A `--dry-run` flag prints the exact `stellar contract deploy` command without executing it. Deploy policies (defined in `starforge-deploy-policy.toml`) can require multiple named reviewers, constrain the allowed networks, and enforce checklist items before a production deployment proceeds. Deployment checkpoints make long sequences resumable: if a multi-step deploy fails partway through, StarForge can pick up where it left off rather than starting from scratch.

**Automation and CI** are addressed through a stable versioned `--json` output envelope (`{"version":1,"ok":true,"data":{…}}`) and a YAML invocation-script format that lets teams store ordered contract calls, run them with `starforge contract invoke-script ops.yaml`, and add per-step assertions that halt the script on failure.

An optional offline AI assistant (`starforge ai ask`, `starforge ai audit`) uses a locally running Ollama instance to answer Soroban development questions, audit contract source for security issues, generate tests, and suggest gas optimizations. All requests stay on-device; no contract source leaves the developer's machine.

The project is at version `0.1.0` (beta). The README and CI configuration refer to the canonical upstream repository at `https://github.com/Nanle-code/StarForge`. All cryptographic operations use audited Rust crates (`ed25519-dalek`, `aes-gcm`, `argon2`), and the project ships signed release binaries with published SHA-256 checksums so the installer script can verify integrity before extracting.

---

## Problem It Solves

Soroban development requires coordinating at least five separate tools and multiple manual steps: `stellar-cli` for compilation and signing, raw Horizon API calls or separate scripts for key management, ad-hoc shell scripts for WASM validation, and no standard way to structure deploy policies or run reproducible deployment sequences in CI. StarForge consolidates these into a single CLI so a developer can go from an empty directory to a funded testnet account, a scaffolded contract, a validated WASM hash, and a dry-run deployment preview with four commands — without ever touching a JSON RPC directly.

---

## How It Uses Stellar

- **Horizon API (testnet and mainnet):** Account balance queries (`/accounts/<address>`), transaction fetches, and live event monitoring (`starforge monitor`).
- **Friendbot:** `starforge wallet fund` calls `https://friendbot.stellar.org?addr=<public_key>` to fund testnet accounts in one command.
- **Soroban RPC:** `starforge deploy --simulate` calls `simulateTransaction` on the Soroban RPC endpoint to preflight a deployment and return accurate resource and fee estimates before any transaction is signed.
- **Stellar strkey format:** All keypair generation uses the `stellar-strkey` crate (`=0.0.10`) to produce valid `G…`/`S…` encoded keys compatible with every other Stellar tool.
- **Stellar XDR:** The `stellar-xdr` crate (`22.0.0`) is used for transaction structure and event parsing.
- **SEP-10:** The `src/utils/sep10.rs` module implements the Stellar SEP-10 web authentication flow, allowing the CLI to perform challenge-response wallet authentication against Stellar services.

---

## Technical Approach

StarForge is a Rust binary built with the `clap 4.4` derive API. The architecture separates three layers: command handlers in `src/commands/`, shared utilities in `src/utils/`, and an optional plugin system for third-party extensions. The key design choices:

- **Shared HTTP client:** A single `once_cell::Lazy<reqwest::Client>` with connection pooling and exponential-backoff retry (3 attempts, starting at 150 ms) is used for all Horizon requests, avoiding redundant connection setup across commands.
- **Config schema migrations:** `~/.starforge/config.toml` has a versioned schema. On first run after an upgrade, the CLI writes a timestamped backup and applies migration steps in order before persisting the updated config — so old configs are never silently broken.
- **Deploy policies:** A TOML file (`starforge-deploy-policy.toml`) can restrict which networks are reachable, require named reviewer approvals, and enforce a checklist before a `production` deployment runs. The CI deploy script (`scripts/ci-deploy.sh`) checks `STARFORGE_DEPLOY_APPROVED=true` before proceeding to production.
- **WASM hash contract:** The hash is explicitly defined as SHA-256 of raw bytecode bytes, computed by a shared helper that rejects empty or malformed WASM and fails hard on unsupported build environments instead of silently producing a different value.
- **Stable JSON output contract:** The `--json` flag (or `STARFORGE_OUTPUT_JSON=1`) produces a versioned envelope guaranteed not to change shape between releases, so automation can parse it without per-command special cases.
- **Multi-language binding generator:** `starforge contract generate-bindings <wasm> --lang rust|ts|python|go` introspects the compiled WASM and generates type-safe client stubs with proper parameter types, event type definitions, and serialization helpers.
- **Terminal UI:** `starforge ui` runs a TUI that shows live wallet balances, deployed contracts, TTLs, recent transactions, and a streaming event tail — all from a single terminal view.

The Cargo.toml lists `rust-version = "1.80"` as the minimum supported Rust version, with CI jobs enforcing MSRV on every pull request. The release pipeline builds signed binaries for Linux x86_64/aarch64, macOS x86_64/aarch64, and Windows x86_64, publishes SHA256SUMS.txt alongside each archive, and refuses to publish a Windows binary that fails the smoke-test script.

---

## Team and Community

The canonical upstream is maintained under the GitHub organization/account `Nanle-code` with a fork/mirror at `kosisochukwu1234`. No formal legal entity, company page, or named team roster was found in the publicly reviewed sources. The repository's `CONTRIBUTING.md` explicitly invites community contributions and links to the Stellar Wave Program on Drips as the rewards mechanism for merged pull requests. The project has an open issue tracker, a contributor quick-reference guide (`CONTRIBUTOR_QUICK_REFERENCE.md`), and CI jobs that enforce code style, MSRV, security audit (`cargo deny`), and test coverage on every PR.

---

## Sources

1. `https://github.com/kosisochukwu1234/StarForge` — project README (primary source; Wave Program badge, feature list, install instructions, Cargo.toml canonical link)
2. `https://raw.githubusercontent.com/kosisochukwu1234/StarForge/master/CONTRIBUTING.md` — explicit Stellar Wave Program link and contributor rewards description
3. `https://raw.githubusercontent.com/kosisochukwu1234/StarForge/master/CHANGELOG.md` — version history, v0.1.0 release date 2024-11-01, feature list
4. `https://raw.githubusercontent.com/kosisochukwu1234/StarForge/master/Cargo.toml` — crate metadata, Stellar/Soroban dependency versions, canonical repository URL
5. `https://raw.githubusercontent.com/kosisochukwu1234/StarForge/master/ARCHITECTURE.md` — system architecture diagram, component descriptions, design principles
6. `https://raw.githubusercontent.com/kosisochukwu1234/StarForge/master/src/utils/testnet_integration.rs` — verified Stellar Horizon, Soroban RPC, and Friendbot endpoint constants
7. `https://raw.githubusercontent.com/kosisochukwu1234/StarForge/master/.github/workflows/ci.yml` — CI pipeline structure confirming MSRV 1.80, cargo-deny, and cross-platform build targets
8. `https://raw.githubusercontent.com/kosisochukwu1234/StarForge/master/tutorials/hello-world/tutorial.json` — tutorial step definitions confirming `starforge wallet fund` → Friendbot → testnet on-chain flow
9. `https://www.drips.network/wave/stellar` — Drips Stellar Wave Program landing page (confirmed project self-reports participation; JS-rendered catalog not machine-readable for direct search)
10. `https://usestellarwavehub.vercel.app/api/projects?search=starforge&limit=10` — Hub API duplicate check; returned `{"projects":[],"pagination":{"total":0}}` confirming no prior submission

---

## Screenshots

Screenshots to include with submission:

1. **GitHub repository page** — showing README with Stellar Wave Program badge and feature overview
2. **Architecture diagram** (from `ARCHITECTURE.md`) — showing CLI layer → Commands → Utils → External Systems (Horizon, Soroban RPC)
3. **Cargo.toml** — showing `stellar-strkey`, `stellar-xdr`, and `soroban-sdk` dependencies confirming Stellar integration

> *Note: Screenshots are described here and should be captured before submission. The Hub submission form accepts image uploads directly.*
