# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Context

This is a university lab assignment — a decentralized humanitarian aid escrow DApp built with Truffle, Ganache, and MetaMask. The smart contract (`contracts/HumanAidContract.sol`) is the core deliverable. The frontend (`src/`) is a skeleton based on the Truffle pet-shop boilerplate.

**Critical rule**: Part 1 of the smart contract is finalized. Do NOT modify or refactor existing contract code — only add new functions/state for Part 2 requirements.

## Development Commands

```bash
# Compile contracts
truffle compile

# Deploy to local Ganache (must be running on localhost:8545)
truffle migrate

# Redeploy from scratch (when changing contracts)
truffle migrate --reset

# Run tests
truffle test

# Start frontend dev server (serves src/ and build/contracts/)
npm run dev
```

Ganache must be configured with **RPC port 8545** and **Chain ID 1337** before deploying.

## Smart Contract Architecture

Single contract `HumanAidContract` in `contracts/HumanAidContract.sol`. Solidity `>=0.7.0 <0.9.0`, compiled at `0.8.16`.

### Roles

- `UN_Arbiter` — deployer address, resolves disputes and withdraws platform fees
- `Donor` — posts missions and funds selected agencies
- `Relief_Agency` — bids on missions, completes deliveries; requires reputation ≥ 40 to bid

### Mission Lifecycle

```
postMission (Donor)
  → submitPledge (Agency, multiple)
  → fundMission (Donor, selects agency + sends ETH)
  → completeDelivery (Agency)
  → approveDelivery (Donor) → _processPayout → payoutProcessed
     OR
  → disputeMission (Donor) → resolveDispute (UN_Arbiter)
```

### Key Design Patterns

- **Escrow**: ETH locked in contract on `fundMission`, released only on `approveDelivery` or arbiter resolution
- **Fee structure**: `_processPayout` takes 2% for amounts < 2 ETH, 1% for ≥ 2 ETH; fees accumulate in `totalFees`, withdrawn by arbiter via `unWithdraw()`
- **Reputation**: Agencies start at 100; gain +15 on successful delivery; lose 30 if arbiter rules them at fault
- **Modifiers**: `onlyRegistered`, `onlyRole(roles)`, `onlyArbiter`, `missionExists(id)`, `requireMissionStatus(id, status)`

### State Variables

- `address public unArbiter` — set in constructor to `msg.sender`
- `uint256 public nextMissionId` — auto-increments from 1
- `mapping(address => User) public users`
- `mapping(uint256 => Mission) public missions`
- `mapping(address => uint256[]) public donorMissions` / `agencyMissions`

## Frontend (Part 2 — React)

React 18 + Vite. `src/` is the Vite root. `npm run dev` starts the dev server at `localhost:5173`.

- `src/index.html` loads `web3.min.js` and `truffle-contract.js` as regular script tags (globals: `window.Web3`, `window.TruffleContract`), then the React app as a module
- `src/utils/contractLoader.js` dynamically imports the ABI from `build/contracts/HumanAidContract.json` via the `@contracts` Vite alias
- `src/context/Web3Context.jsx` owns all Web3 state (account, instance, user)
- `src/hooks/useMissions.js` fetches all missions by looping 1..nextMissionId-1 and subscribes to contract events for auto-refresh
- No CSS files — minimal React inline styles only

### Frontend start sequence
1. Ganache running on `localhost:8545`
2. `truffle migrate --reset` (generates `build/contracts/HumanAidContract.json`)
3. `npm run dev` (must restart after re-migrating)
4. Open `localhost:5173`, connect MetaMask (Chain ID 1337)

## Migration

`migrations/2_deploy_contracts.js` deploys `HumanAidContract`. After `truffle migrate --reset`, the new contract address is written to `build/contracts/HumanAidContract.json`, which the frontend reads via dynamic import at runtime. Restart `npm run dev` after re-migrating.