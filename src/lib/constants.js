// Shared constants that mirror the enums defined in HumanAidContract.sol.
// Keeping them here avoids magic numbers scattered across components.

// Must match the Role enum in the contract: UN_Arbiter=0, Donor=1, Relief_Agency=2
export const ROLES = {
  UN_ARBITER: 0,
  DONOR: 1,
  RELIEF_AGENCY: 2,
}

// Must match the MissionStatus enum in the contract
export const STATUS = {
  PENDING: 0,     // posted, waiting for agency pledges
  IN_TRANSIT: 1,  // funded by donor, agency is delivering
  DELIVERED: 2,   // agency marked delivered, donor approved
  DISPUTED: 3,    // donor raised a dispute, arbiter must resolve
  RESOLVED: 4,    // arbiter resolved the dispute
}

// Human-readable labels for role numbers
export const ROLE_LABELS = {
  0: 'UN Arbiter',
  1: 'Donor',
  2: 'Relief Agency',
}

// Human-readable labels for status numbers — used in mission cards
export const STATUS_LABELS = {
  0: 'Pending',
  1: 'In Transit',
  2: 'Delivered',
  3: 'Disputed',
  4: 'Resolved',
}

// DaisyUI badge CSS classes for each status — used to colour-code status badges
export const STATUS_BADGE = {
  0: 'badge-info',
  1: 'badge-warning',
  2: 'badge-success',
  3: 'badge-error',
  4: 'badge-ghost',
}
