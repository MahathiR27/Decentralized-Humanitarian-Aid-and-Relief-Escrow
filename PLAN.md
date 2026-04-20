# Part 2 Implementation Plan — React DApp Interface

## Stack
| Concern | Tool |
|---|---|
| Blockchain | Ganache GUI, `localhost:8545`, Chain ID 1337 |
| Deployment | Truffle (`truffle migrate --reset`) |
| Web3 provider | `web3.min.js` (script tag → `window.Web3`) |
| Contract abstraction | `truffle-contract.js` (script tag → `window.TruffleContract`) |
| UI framework | React 18 + Vite 5 |
| Styling | React inline styles only |
| Wallet | MetaMask via `window.ethereum` |

## Dev Commands
```bash
npm install          # first time setup
npm run dev          # start Vite dev server (localhost:5173)
truffle migrate --reset  # redeploy contract (then restart npm run dev)
```

## File Structure
```
src/
  index.html                       ← Vite entry; loads web3.min.js + truffle-contract.js
  main.jsx                         ← ReactDOM.createRoot
  App.jsx                          ← role-based routing
  context/Web3Context.jsx          ← account, instance, user state
  hooks/useMissions.js             ← fetch all missions + event auto-refresh
  utils/
    constants.js                   ← ROLES, STATUS enums
    styles.js                      ← shared inline style objects
    txHelper.js                    ← sendTx wrapper
    contractLoader.js              ← TruffleContract factory
  components/
    layout/Navbar.jsx
    auth/ConnectWallet.jsx
    auth/RegisterForm.jsx
    missions/MissionFeed.jsx       ← global Pending feed, filter/sort
    missions/MissionCard.jsx
    missions/PostMissionForm.jsx
    pledges/PledgeList.jsx
    pledges/PledgeCard.jsx
    pledges/SubmitPledgeForm.jsx
    donor/DonorDashboard.jsx
    agency/AgencyDashboard.jsx
    arbiter/ArbiterPanel.jsx
```

## App.jsx Routing
- No account → `<ConnectWallet/>`
- Account, unregistered → `<RegisterForm/>`
- role 0 (UN_Arbiter) → `<ArbiterPanel/>` + `<MissionFeed/>`
- role 1 (Donor) → `<DonorDashboard/>` + `<MissionFeed/>`
- role 2 (Relief_Agency) → `<AgencyDashboard/>` + `<MissionFeed/>`

## Key Patterns

### Contract (TruffleContract)
```js
const w3 = new window.Web3(window.ethereum)
const contract = window.TruffleContract(artifact)
contract.setProvider(w3.currentProvider)
const instance = await contract.deployed()
```

### Read data
```js
const info = await instance.getMissionInfo(id)  // named fields
const user = await instance.users(address)
```

### Write (transaction)
```js
await instance.registerUser(name, role, { from: account })
await instance.fundMission(id, agencyAddr, { from: account, value: weiAmount })
```

### ETH conversion
```js
window.Web3.utils.fromWei(bnValue.toString(), 'ether')  // display
window.Web3.utils.toWei(ethString, 'ether')             // send
```

### Fetch all missions
```js
const nextId = Number(await instance.nextMissionId())
const ids = Array.from({ length: nextId - 1 }, (_, i) => i + 1)
const all = await Promise.all(ids.map(id => instance.getMissionInfo(id)))
```

### Auto-refresh via events
```js
const sub = instance.contract.events.allEvents({ fromBlock: 'latest' })
sub.on('data', fetchAll)
```

## Requirements Checklist
- [x] Role-based dashboard (Donor / Agency / Arbiter)
- [x] Registration form with MetaMask wallet auto-fill
- [x] Global mission feed sorted by maxBudget desc, filterable
- [x] Donor: post mission, view pledges, fund, approve/dispute
- [x] Agency: pledge form, reputation lock < 40, my in-transit missions, mark delivered
- [x] Arbiter: disputed missions, Outcome A/B, treasury display
- [x] Auto-refresh via contract events (no page reload)
- [x] No off-chain database — all data from blockchain
