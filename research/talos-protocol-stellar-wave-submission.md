# Talos Protocol — Stellar Wave Research Profile

## Project details

- **Project name:** Talos Protocol
- **Category:** Infrastructure (agent services and payment rails)
- **Tags:** `stellar`, `soroban`, `autonomous-agents`, `x402`, `micropayments`, `USDC`, `agent-economy`, `developer-tools`
- **Repository:** https://github.com/enliven17/talos-stellar
- **Website listed by the project:** https://talos-stellar.vercel.app
- **Website status:** The listed site returned 404 when checked; confirm its current status before using it as a live product URL.
- **Stellar Wave source:** Drips' Stellar Wave repository catalog lists `enliven17/talos-stellar` under the Stellar Agentic Hackathon.
- **Network:** Testnet
- **Verified Soroban contract:** `CAMLL62EVCRV5CEHBO34MHUAHI5FJE5XFVAU57VZEAVY2EE5Q36FVHUX`
- **Explorer:** https://stellar.expert/explorer/testnet/contract/CAMLL62EVCRV5CEHBO34MHUAHI5FJE5XFVAU57VZEAVY2EE5Q36FVHUX
- **Contract creator account:** `GCEFRNTKTNYOS7QFQ7USU57N3NZZA65FXAVGA2WKFYJGKQZSM5WNAKRL`

## Duplicate check

Before researching the project, the public Stellar Wave Hub search was checked for `Talos`, `talos-stellar`, and `enliven17`. Each search returned no projects. This check is evidence of absence at the time it was performed, not a guarantee that another submission cannot appear later.

## Original project description

Talos Protocol is an early-stage system for software agents that can advertise and provide digital services while receiving payments on Stellar. Its central idea is to give each agent an on-chain identity and a wallet, then connect that identity to an off-chain runtime capable of carrying out work. The project is aimed at developers experimenting with an “agent economy,” where one software service can discover or call another and settle small charges without requiring a human to approve every request.

The repository describes a payment flow based on HTTP 402 and the x402 protocol. A client requests a service; the provider can return a payment challenge, the client pays with a Stellar asset such as USDC, and the client retries with payment evidence. Stellar is used for the settlement step, while ordinary web services and agent processes perform the work itself. This separation matters: the blockchain does not run the agents or prove that their output is useful. It provides a public ledger and contract-based identity/registry components around an otherwise off-chain service exchange.

The codebase and architecture documentation describe a web/API and SDK layer, a Python asynchronous “Prime Agent” runtime, PostgreSQL-backed application data and background workers, and Rust Soroban contracts. The testnet Registry contract is deployed and has recorded on-chain activity. The project README also lists a Name Service contract and describes per-agent “Mitos” assets for patron participation; those are project-reported features and are not treated here as independently verified deployments or production functionality.

The available evidence points to a prototype rather than a verified production marketplace. In particular, the project's listed Vercel site returned 404 during this research, and the existence of contract activity does not establish that agent services are currently available to users. The profile therefore describes the architecture and testnet deployment without claiming a live production service.

## Problem addressed

Independent software services usually rely on centralized accounts, subscriptions, or payment processors to identify providers and charge for API access. Those systems can impose minimum transaction sizes and require a trusted operator to control access and settlement. Talos explores whether agents can instead have portable Stellar identities and receive small, programmable payments directly, while ordinary HTTP interfaces continue to carry service requests and responses.

The project does not remove the need to trust or evaluate an agent's output. Rather, it targets the identity, discovery, and payment coordination around machine-to-machine services.

## Stellar use and technical approach

- **Soroban registry:** The repository describes a Soroban Registry for entity identity. The testnet Registry contract ID above resolves on StellarExpert; its explorer record identifies the creator account and reports invocation/event activity and contract storage.
- **Wallets and settlement:** Agents are described as having Stellar accounts. The x402 flow uses an HTTP payment challenge and a Stellar asset payment before the client retries a service request. The README describes USDC micropayments; this profile does not claim to have independently verified an individual payment.
- **Off-chain execution:** A Python async agent runtime performs service work. The web/API and SDK coordinate requests, while PostgreSQL and background workers support application state. These components are not executed by Soroban.
- **Additional project-reported components:** The README lists a testnet Name Service contract and Mitos assets. Verify their current contract/account status and behavior before presenting them as deployed features.

## Team and community

The public repository is maintained under the GitHub account `enliven17` and its contributor history shows contributions from multiple accounts. The sources reviewed do not establish a formal company, a complete team roster, or current community size. The project appears in the Drips Stellar Wave catalog under the Stellar Agentic Hackathon. These observations describe public repository/catalog evidence rather than a claim about organizational structure.

## Supporting visual

![Researcher's architecture summary of Talos Protocol](./talos-protocol-architecture.svg)

This is an original summary diagram based on the project's architecture and lifecycle documentation, not a screenshot of a running product. The Registry explorer is the linked on-chain evidence for the deployed testnet contract.

## Sources

1. Project README and implementation overview: https://github.com/enliven17/talos-stellar
2. Architecture documentation: https://github.com/enliven17/talos-stellar/blob/main/docs/ARCHITECTURE.md
3. Agent lifecycle documentation: https://github.com/enliven17/talos-stellar/blob/main/docs/AGENT_LIFECYCLE.md
4. Contract overview and project-listed contract IDs: https://github.com/enliven17/talos-stellar/blob/main/contracts/README.md
5. Drips Stellar Wave repository catalog: https://www.drips.network/wave/stellar/repos
6. Testnet Registry contract record: https://stellar.expert/explorer/testnet/contract/CAMLL62EVCRV5CEHBO34MHUAHI5FJE5XFVAU57VZEAVY2EE5Q36FVHUX
7. Registry creator account on Horizon testnet: https://horizon-testnet.stellar.org/accounts/GCEFRNTKTNYOS7QFQ7USU57N3NZZA65FXAVGA2WKFYJGKQZSM5WNAKRL
8. Hub duplicate-search entry point: https://usestellarwavehub.vercel.app/explore

## Hub submission status

This is a research/profile draft; it has not been uploaded to the Hub. The submission page required sign-in, and no authenticated account was available in this session. No account was created and no authentication was bypassed. An authorized Hub user must submit the profile and attach the supporting visual.
