# Decentralized Humanitarian Aid & Relief Escrow

An Ethereum escrow DApp for disaster-relief funding. Donors post aid missions, relief agencies bid on them, and the donor's ETH stays locked in a smart contract until the delivery is approved. If the donor disputes a delivery, an on-chain arbiter decides who gets the money.

![Solidity](https://img.shields.io/badge/Solidity-0.8.16-363636?logo=solidity&logoColor=white)
![Truffle](https://img.shields.io/badge/Truffle-5.11.5-5E464D)
![Ganache](https://img.shields.io/badge/Ganache-local_chain-E4A663)
![ethers.js](https://img.shields.io/badge/ethers.js-v6-2535A0)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white)
![MetaMask](https://img.shields.io/badge/MetaMask-wallet-F6851B?logo=metamask&logoColor=white)

<p align="center"><img src="docs/screenshots/donor.png" alt="Donor dashboard" width="720"></p>

## Why this exists

In a conflict zone, banks stop working and supply chains break. Donors can't be sure their money reaches the people doing the work, and relief agencies can't be sure they will be paid after they deliver. This project moves that trust into a contract: the rules for holding funds, paying agencies, charging fees, tracking reputation and settling disputes are all enforced on-chain.

Built as a university blockchain lab project at BRAC University.

## Roles

| Role | Who | What they can do |
|---|---|---|
| **UN Arbiter** | The account that deploys the contract | Resolves disputed missions and withdraws platform fees. Nobody can register as the arbiter; the role is fixed at deployment. |
| **Donor** | Any registered wallet | Posts missions (category, region, max budget), reviews bids, funds one bid into escrow, approves or disputes the delivery. |
| **Relief Agency** | Any registered wallet | Bids on pending missions, delivers the aid, marks the mission delivered. Starts with a reputation of 100 and needs at least 40 to bid. |

## Mission lifecycle

```mermaid
flowchart TD
    A(["Donor posts a mission"]) --> B["<b>Pending</b>"]
    B -- "agencies submit bids" --> C["Donor funds one bid<br/>ETH locked in escrow"]
    C --> D["<b>In Transit</b>"]
    D -- "agency marks delivered" --> E{"Donor reviews"}
    E -- "approve" --> F["<b>Delivered</b><br/>agency paid, reputation +15"]
    E -- "dispute" --> G["<b>Disputed</b>"]
    G -- "arbiter rules" --> H{"Agency at fault?"}
    H -- "yes" --> I["<b>Resolved</b><br/>donor refunded, reputation −30"]
    H -- "no" --> J["<b>Resolved</b><br/>agency paid, minus fee"]
```

| Step | Called by | Function |
|---|---|---|
| Post mission | Donor | `postMission` |
| Bid | Agency | `submitPledge` (one bid per agency) |
| Fund | Donor | `fundMission` |
| Mark delivered | Agency | `completeDelivery` |
| Approve / dispute | Donor | `approveDelivery` / `disputeMission` |
| Rule on dispute | Arbiter | `resolveDispute` |

**Fees.** When an agency is paid, the contract keeps a platform fee: 2% for missions under 2 ETH, 1% for 2 ETH and above. Fees build up in `totalFees` until the arbiter calls `unWithdraw()`.

**Reputation.** Agencies start at 100, gain 15 for each approved delivery and lose 30 (never below 0) when a dispute goes against them. Below 40 they can no longer bid.

## Screenshots

| Connect wallet | Register a role |
|---|---|
| <img src="docs/screenshots/connect.png" alt="Connect" width="400"> | <img src="docs/screenshots/register.png" alt="Register" width="400"> |

| Agency dashboard and mission feed | Arbiter panel |
|---|---|
| <img src="docs/screenshots/agency.png" alt="Agency" width="400"> | <img src="docs/screenshots/arbiter.png" alt="Arbiter" width="400"> |

The donor dashboard at the top shows a pending mission with two competing bids, a funded mission waiting for approval, and a completed one.

## Security design

The contract is the trust anchor, so most of the security work lives in `contracts/HumanAidContract.sol`.

- **Access control by modifier.** `onlyRegistered`, `onlyRole`, `onlyArbiter`, `missionExists` and `requireMissionStatus` guard every state-changing function. Donor-only and agency-only actions also check the caller against the mission's stored donor or selected agency address.
- **Escrow as a state machine.** Each mission moves through `Pending → In_Transit → Delivered`, or `In_Transit → Disputed → Resolved`, and every function checks the current status before it acts. Funds can only leave escrow through the approval payout or the arbiter's ruling.
- **Exact-amount escrow.** `fundMission` locks exactly the chosen bid and returns any excess ETH to the donor.
- **State before transfers.** The approval, dispute and fee-withdrawal paths update the mission status (or zero `totalFees`) before sending ETH. Every transfer uses `call` and reverts if it fails.
- **Input checks.** Names, categories and regions can't be empty; budgets and bids must be above zero; a bid can't exceed the mission's budget; an agency can bid once per mission.
- **Reputation gating.** Agencies with a reputation below 40 are blocked from bidding, so a record of failed deliveries has a cost.
- **Audit trail.** Ten events (`userRegistered`, `missionPosted`, `pledgeSubmitted`, `missionFunded`, `deliveryCompleted`, `deliveryApproved`, `payoutProcessed`, `missionDisputed`, `disputedResolved`, `feesWithdrawn`) record every state change on-chain.
- **No keys in the frontend.** The React app never holds a private key. MetaMask signs every transaction.

## Tech stack

| Layer | Tools |
|---|---|
| Smart contract | Solidity (compiled with solc 0.8.16) |
| Contract tooling | Truffle 5.11.5, Ganache (GUI or CLI) |
| Wallet | MetaMask |
| Frontend | React 18, Vite 5, ethers.js 6 |
| UI | Tailwind CSS 3 + DaisyUI 4 (`forest` theme), lucide-react icons, react-hot-toast |

The frontend reads the contract's ABI and address from `build/contracts/HumanAidContract.json`, which Truffle writes when you migrate. There is no backend or database; every mission is read straight from the chain, and the mission list refreshes on each new block.

## Getting started

### Prerequisites

- Node.js 18 or newer (tested with Node 22)
- A local Ethereum chain: **Ganache CLI** (used below) or the Ganache desktop app
- The MetaMask browser extension

### 1. Clone and install

```bash
git clone https://github.com/MahathiR27/Decentralized-Humanitarian-Aid-and-Relief-Escrow.git
cd Decentralized-Humanitarian-Aid-and-Relief-Escrow
npm install
```

### 2. Start a local chain

```bash
npx ganache@7.9.2 --server.port 8545 --chain.chainId 1337 --chain.networkId 1337 --wallet.deterministic
```

Leave this terminal open. Ganache prints ten funded test accounts and their private keys. Account 0 deploys the contract and becomes the UN Arbiter.

> Using the Ganache desktop app instead? Create a workspace, set the port to **8545** (the app defaults to 7545) and keep the rest of the settings.

### 3. Deploy the contract

In a second terminal:

```bash
npx truffle@5.11.5 migrate --reset --network development
```

This compiles the contract and writes the deployed address into `build/contracts/HumanAidContract.json`. On newer Node versions Truffle may print a `uws_win32_x64…` warning first; it is harmless.

### 4. Run the frontend

```bash
npm run dev
```

Open http://localhost:5173.

### 5. Connect MetaMask

1. Add a network in MetaMask: RPC URL `http://127.0.0.1:8545`, chain ID `1337`, currency `ETH`.
2. Import a few Ganache accounts using the private keys Ganache printed. Import account 0 to act as the arbiter, and others to act as donors and agencies.
3. Click **Connect MetaMask**. A new wallet sees the registration form. Pick Donor or Relief Agency, and the matching dashboard opens. Switching accounts in MetaMask switches the dashboard.

If you redeploy the contract (`migrate --reset`), restart `npm run dev` so the app picks up the new address.

### Try a full mission

1. As a **donor**, post a mission (for example *Medical Supplies*, *Northern Region*, 1.5 ETH).
2. Switch to an **agency** and submit a bid from the mission feed.
3. Switch back to the donor, open **View Pledges** and fund the bid. The ETH is now in escrow.
4. As the agency, click **Mark as Delivered**.
5. As the donor, **Approve** to release payment, or **Dispute** to send it to the arbiter.
6. As the **arbiter** (account 0), settle the dispute with **Refund Donor** or **Pay Agency**, and withdraw the collected fees.

## Smart contract functions

| Function | Caller | What it does |
|---|---|---|
| `registerUser(name, role)` | Any new wallet | Registers a Donor or Relief Agency. Agencies start at reputation 100. |
| `postMission(category, maxBudget, region)` | Donor | Creates a Pending mission. |
| `submitPledge(missionId, bidAmount)` | Agency (reputation ≥ 40) | Bids on a Pending mission. |
| `fundMission(missionId, agency)` | Mission's donor | Locks the chosen bid in escrow; refunds any excess. |
| `completeDelivery(missionId)` | Selected agency | Marks the aid as delivered. |
| `approveDelivery(missionId)` | Mission's donor | Pays the agency (minus fee) and adds 15 reputation. |
| `disputeMission(missionId)` | Mission's donor | Sends an In-Transit mission to the arbiter. |
| `resolveDispute(missionId, agencyFault)` | Arbiter | Refunds the donor, or pays the agency. |
| `unWithdraw()` | Arbiter | Withdraws the collected platform fees. |
| `getMissionInfo(missionId)` / `getMissionPledges(missionId)` | Anyone | Read mission details and its bids. |

## Project structure

```
contracts/HumanAidContract.sol   escrow contract
migrations/2_deploy_contracts.js deployment script (account 0 = arbiter)
truffle-config.js                local network on port 8545, solc 0.8.16
src/
├── main.jsx, App.jsx            React entry and role-based routing
├── lib/web3.jsx                 wallet connection and contract instance (ethers.js)
├── lib/tx.js                    transaction helper with toast feedback
├── lib/constants.js             role and status enums mirroring the contract
├── hooks/useMissions.js         reads all missions, refreshes on each block
├── pages/                       ConnectWallet, Register, Donor, Agency, Arbiter
└── components/                  Navbar, MissionFeed, SubmitPledgeForm
```

## Team

Built by Md. Mahathir Alam with Mahinul Islam.

## License

MIT. See [LICENSE](LICENSE).
