# Decentralized Humanitarian Aid & Relief Escrow

A blockchain-based escrow system for coordinating international disaster relief in conflict zones. Donors post aid missions, relief agencies bid on them, and funds are held locked in a smart contract — released only after verified delivery. Disputes are resolved by an on-chain UN Arbiter.

Built as a university project using Solidity, Truffle, Ganache, MetaMask, and React.

---

## Problem Context

In active conflict zones, traditional banking infrastructure collapses and international supply chains break down. Donors cannot trust that their funds will reach the intended aid workers, and relief agencies have no guarantee of payment if a donor later disputes a completed delivery.

This DApp replaces that trust with code. Funds are locked in an Ethereum escrow contract the moment a donor chooses an agency. The contract enforces every rule — fee deductions, reputation changes, dispute outcomes — without any central authority.

---

## System Roles

| Role | Description |
|---|---|
| **UN_Arbiter** | The contract deployer. Resolves disputed missions and withdraws accumulated platform fees. Cannot be registered by anyone — assigned at deploy time. |
| **Donor** | Posts aid missions with a category, region, and max budget. Reviews agency bids, selects one, and locks funds in escrow. Approves delivery or raises a dispute. |
| **Relief_Agency** | Bids on pending missions with an operational cost. Executes the delivery and marks it complete. Requires a reputation score ≥ 40 to bid. |

---

## Mission Lifecycle

```
[Donor] postMission
    ↓  (status: Pending)
[Agency] submitPledge  ← multiple agencies can bid
    ↓
[Donor] fundMission    ← selects one agency, locks ETH in contract
    ↓  (status: In_Transit)
[Agency] completeDelivery
    ↓
[Donor] approveDelivery ──────────────────→ _processPayout → agency paid
    ↓  (status: Delivered)                  agency reputation +15

     OR

[Donor] disputeMission
    ↓  (status: Disputed)
[UN_Arbiter] resolveDispute
    ├─ agencyFault=true  → 100% refunded to donor, agency reputation −30
    └─ agencyFault=false → agency paid (minus fee), false alarm
    ↓  (status: Resolved)
```

---

## Smart Contract Functions

| Function | Who Can Call | What It Does |
|---|---|---|
| `registerUser(name, role)` | Anyone unregistered | Creates a user profile. Agencies start with reputation 100. Cannot register as UN_Arbiter. |
| `postMission(category, maxBudget, region)` | Donor | Creates a new Pending mission. |
| `submitPledge(missionId, bidAmount)` | Agency (rep ≥ 40) | Submits a bid on a Pending mission. Bid must not exceed `maxBudget`. One bid per agency per mission. |
| `fundMission(missionId, agencyAddress)` | Mission's Donor | Selects an agency pledge and locks the exact ETH amount. Excess is refunded. Status → In_Transit. |
| `completeDelivery(missionId)` | Selected Agency | Marks the mission as physically delivered. |
| `approveDelivery(missionId)` | Mission's Donor | Confirms delivery, triggers payout, status → Delivered. |
| `disputeMission(missionId)` | Mission's Donor | Escalates to arbiter, status → Disputed. |
| `resolveDispute(missionId, agencyFault)` | UN_Arbiter | Settles the dispute. Agency fault refunds donor; false alarm pays agency. Status → Resolved. |
| `unWithdraw()` | UN_Arbiter | Transfers accumulated platform fees to the arbiter wallet. |
| `getMissionInfo(missionId)` | Anyone | Returns all fields of a mission. |
| `getMissionPledges(missionId)` | Anyone | Returns all pledges (agency addresses, bid amounts, active flags) for a mission. |

### Fee Structure

Deducted automatically by `_processPayout` on every successful delivery:

- Mission value **< 2 ETH** → **2% fee** kept in contract
- Mission value **≥ 2 ETH** → **1% fee** kept in contract

Fees accumulate in `totalFees` and are withdrawn by the arbiter via `unWithdraw()`.

### Reputation System

- Relief Agencies start at **100**
- Successful delivery (donor approves): **+15**
- Dispute ruled agency's fault: **−30**
- Falling below **40** disables bidding on new missions

---

## DApp Features

### Role-Based Dashboard

The UI detects the active MetaMask account and shows the correct view automatically. Unregistered wallets see a registration form.

### Global Mission Feed

All Pending missions are displayed, sortable by highest max budget and filterable by category or region. Data is fetched directly from the blockchain — no database.

### Donor Panel

- Post new missions (category, region, max budget)
- View bids received on each mission
- Fund a mission by selecting an agency (triggers MetaMask payment)
- Approve delivery or raise a dispute once the agency marks it done

### Agency Panel

- Browse and bid on Pending missions from the Mission Feed
- View funded missions (In_Transit) assigned to the connected wallet
- Mark missions as delivered once aid reaches the conflict zone
- Reputation score displayed with a warning if approaching the 40-point cutoff

### UN_Arbiter Panel

- Lists all Disputed missions
- Two resolution actions: refund donor (agency fault) or pay agency (false alarm)
- Treasury display showing total accumulated platform fees with a withdraw button

### Auto-Refresh

The UI subscribes to new Ganache blocks and re-fetches all mission data automatically. No manual page refresh needed when another account takes an action.

---

## Prerequisites

- Node.js v18+ (v18.15.0 recommended via nvm)
- Truffle v5.11.5 — `npm install -g truffle`
- Ganache GUI — configured with **Port 8545** and **Chain ID 1337**
- MetaMask browser extension — add network: RPC `http://127.0.0.1:8545`, Chain ID `1337`

---

## Running the Project

```bash
# 1. Start Ganache GUI (port 8545, chain ID 1337)

# 2. Deploy the contract
truffle migrate --reset

# 3. Install dependencies (first time only)
npm install

# 4. Start the frontend
npm run dev
# → http://localhost:5173
```

> After every `truffle migrate --reset`, restart `npm run dev` so the new contract address is picked up from `build/contracts/HumanAidContract.json`.

Import a Ganache private key into MetaMask to interact as the UN_Arbiter (the first Ganache account), or import other accounts to act as Donors and Agencies.

---

## How MetaMask and Ganache Connect

1. User clicks **Connect MetaMask** in the browser.
2. `ethers.BrowserProvider(window.ethereum)` wraps MetaMask's injected provider.
3. `getSigner()` prompts MetaMask to request account access.
4. The frontend dynamically imports `build/contracts/HumanAidContract.json` (generated by `truffle migrate`) to get the ABI and deployed address.
5. `ethers.Contract(address, abi, signer)` creates the contract instance used for all on-chain calls.
6. MetaMask signs every transaction — no private keys exist in the frontend code.
7. `provider.on('block', fetchAll)` re-fetches all mission data on every new block.

When MetaMask switches accounts, `accountsChanged` fires and the app reconnects automatically.

---

## Project Structure

```
contracts/
└── HumanAidContract.sol   # The escrow smart contract

migrations/
└── 2_deploy_contracts.js  # Truffle deployment script

src/
├── index.html             # Vite entry point
├── index.css              # Tailwind + DaisyUI base styles
├── main.jsx               # React root — mounts Web3Provider + App + Toaster
├── App.jsx                # Routing logic by role
│
├── lib/
│   ├── web3.jsx           # Web3 context: MetaMask, contract instance, user state
│   ├── tx.js              # sendTx helper: wraps contract calls with toast feedback
│   └── constants.js       # ROLES, STATUS, STATUS_LABELS enums (mirrors contract)
│
├── hooks/
│   └── useMissions.js     # Fetches all missions from chain, auto-refreshes on new blocks
│
├── pages/
│   ├── ConnectWallet.jsx  # Landing page before MetaMask is connected
│   ├── RegisterPage.jsx   # Registration form for new wallets
│   ├── DonorPage.jsx      # Donor dashboard: post, fund, approve, dispute
│   ├── AgencyPage.jsx     # Agency dashboard: my funded missions, mark delivered
│   └── ArbiterPage.jsx    # Arbiter panel: treasury, resolve disputes
│
└── components/
    ├── Navbar.jsx          # Top bar: user name, role badge, wallet address
    ├── MissionFeed.jsx     # Global pending mission feed with filtering/sorting
    └── SubmitPledgeForm.jsx # Agency bid form with budget and duplicate checks
```

---

## Smart Contract Interaction Summary

| User Action | Contract Function |
|---|---|
| Register | `registerUser(name, role)` |
| Post mission | `postMission(category, budget, region)` |
| Submit pledge | `submitPledge(missionId, bidAmount)` |
| Fund mission | `fundMission(missionId, agency)` + ETH value |
| Mark delivered | `completeDelivery(missionId)` |
| Approve delivery | `approveDelivery(missionId)` |
| Dispute | `disputeMission(missionId)` |
| Resolve dispute | `resolveDispute(missionId, agencyFault)` |
| Withdraw fees | `unWithdraw()` |

---

## Tech Stack

| Tool | Purpose |
|---|---|
| Solidity 0.8.16 | Smart contract |
| Truffle 5.11.5 | Compile, migrate, test |
| Ganache GUI | Local Ethereum blockchain (port 8545) |
| MetaMask | Wallet and transaction signing |
| ethers.js v6 | Blockchain interaction from React |
| React 18 + Vite 5 | Frontend framework and dev server |
| DaisyUI + Tailwind CSS | UI components (theme: forest) |
| lucide-react | Icons |
| react-hot-toast | Transaction notifications |
