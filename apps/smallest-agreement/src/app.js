import {
  createAgreementReviewPacket,
  replayAgreementReviewPacket,
  AGREEMENT_REVIEW_TOOLS,
  analyzeAgreementReview,
  MAX_CLAUSES,
  MAX_COMBINATIONS,
  MAX_GROUPS,
  MAX_OPTIONS_PER_CLAUSE,
  canonicalProposal,
  clauseContributions,
  comparePinnedPackages,
  explorePackageGaps,
  evaluatePackage,
  lockPackage,
  clearAllLocks,
  toggleClauseLock,
  vetoBlockingGroups,
  previewRenormalizedWeights,
  applyRenormalizedWeights,
  duplicateParticipantGroup,
  duplicateClauseOption,
  moveClause,
  sortPackageGapRows,
  formatSupportMatrixCsv,
  parseSupportMatrixCsv,
  parseParticipantGroupsCsv,
  formatParticipantGroupsCsv,
  parseClauseOptionsCsv,
  formatClauseOptionsCsv,
  previewLockedOption,
  leaveOneGroupOut,
  formatDiscussionWorksheet,
  formatDiscussionWorksheetCsv,
  formatRecommendedPackageMarkdown,
  formatOriginalVersusRecommendedMarkdown,
  formatVetoBlockersMarkdown,
  formatPinnedPackagesMarkdown,
  formatCurrentLocksMarkdown,
  formatCurrentLockCountMarkdown,
  formatFirstLockedClauseOptionLabelMarkdown,
  formatGroupsBelowSupportFloorCountMarkdown,
  formatFirstBelowSupportFloorGroupLabelMarkdown,
  formatGroupsMeetingApprovalThresholdCountMarkdown,
  formatFirstVetoGroupLabelMarkdown,
  formatVetoGroupCountMarkdown,
  formatFirstNonVetoGroupLabelMarkdown,
  formatLastVetoGroupLabelMarkdown,
  formatLastNonVetoGroupLabelMarkdown,
  formatLastBelowThresholdGroupLabelMarkdown,
  formatFirstBelowThresholdGroupLabelMarkdown,
  formatLastGroupAtOrAboveThresholdLabelMarkdown,
  formatFirstGroupAtOrAboveThresholdLabelMarkdown,
  formatLastGroupAtFloorLabelMarkdown,
  formatFirstGroupAtFloorLabelMarkdown,
  formatLastBelowSupportFloorGroupLabelMarkdown,
  formatLastGroupWithoutFloorLabelMarkdown,
  formatFirstGroupWithoutFloorLabelMarkdown,
  formatGroupsWithoutFloorCountMarkdown,
  formatGroupsWithoutFloorRemainingMarkdown,
  formatLastGroupWithoutFloorRemainingMarkdown,
  formatFirstGroupWithoutFloorRemainingMarkdown,
  formatFirstGroupWithoutFloorCostMarkdown,
  formatLastGroupWithoutFloorCostMarkdown,
  formatRecommendedChangeCostCsv,
  changedClauseIds,
  groupsBelowSupportRequirement,
  groupsMeetingDeclaredSupportFloor,
  groupsMeetingApprovalThreshold,
  groupsBelowApprovalThreshold,
  groupsBelowDeclaredSupportFloor,
  groupsWithoutDeclaredSupportFloor,
  overBudgetClauseIds,
  clausesWithoutCheaperRemainingOption,
  formatGroupSupportMarkdown,
  formatRemainingChangeBudgetMarkdown,
  formatApprovalThresholdMarkdown,
  formatRecommendedPackageOptionCountMarkdown,
  compareWorkshopFiles,
  formatWorkspaceJson,
  parseWorkspaceJson,
  createRound,
  compareRounds,
  summarizeRound,
  MAX_ROUNDS,
  formatLocksJson,
  parseLocksJson,
  resetGroupSupport,
  groupContributions,
  stressPackage,
  compareScenarioInputs,
  formatEvidenceCsv,
  findSmallestAgreement,
  formatPercent,
  formatDecisionBrief,
  validateProposal,
  analyzeAgreementFrontier,
  analyzeSupportRobustness,
  formatApprovalGap,
  formatChangeCost,
} from "./model.js";

const STORAGE_KEY = "smallest-agreement:proposal:v1";
const LIBRARY_KEY = "smallest-agreement:scenarios:v1";
const ROUNDS_KEY = "smallest-agreement:rounds:v1";
const WORKSPACE_KEY = "smallest-agreement:workspace:v1";
const MAX_SCENARIOS = 20;
const MAX_IMPORT_BYTES = 250_000;
// Below this size the trade-off panel refreshes with every edit. Above it the
// second full search waits for the button, so typing stays responsive.
const AUTO_TRADEOFF_COMBINATIONS = 5_000;
let libraryBlocked = false;
let draftStorageBlocked = false;
let libraryRaw = null;
let hasUnsavedEdits = false;
const HASH_PREFIX = "#agreement=";
let idNumber = 100;
let initialLoadMessage = "Loaded local draft.";
let importSequence = 0;

const presets = {
  "uncertain-support": {
    title: "Uncertain support: shared workshop access",
    threshold: 70,
    groups: [
      { id: "regular", name: "Regular participants", weight: 3, supportUncertainty: 15 },
      { id: "new", name: "New participants", weight: 1, minSupport: 60, supportUncertainty: 10 },
    ],
    clauses: [{ id: "access", title: "Workshop access", options: [
      { id: "original", original: true, label: "Keep the current booking policy", changeCost: 0, support: { regular: 80, new: 70 } },
      { id: "trial", original: false, label: "Trial reserved newcomer sessions", changeCost: 2, support: { regular: 90, new: 85 } },
      { id: "open", original: false, label: "Open every session to walk-ins", changeCost: 4, support: { regular: 95, new: 95 } },
    ] }],
  },
  "protected-access": {
    title: "Protected Access: shared workshop",
    threshold: 70,
    maxChangeCost: 3,
    groups: [
      { id: "regular", name: "Regular participants", weight: 9 },
      { id: "new", name: "New participants", weight: 1, minSupport: 60 },
    ],
    clauses: [
      { id: "booking", title: "Workshop booking", options: [
        { id: "booking-original", original: true, label: "Retain recurring reservations", changeCost: 0, support: { regular: 90, new: 10 } },
        { id: "booking-notice", original: false, label: "Publish cancellations each week", changeCost: 1, support: { regular: 95, new: 30 } },
        { id: "booking-open", original: false, label: "Reserve an open booking window", changeCost: 3, support: { regular: 80, new: 90 } },
      ] },
      { id: "training", title: "Safety training", lockedOptionId: "training-original", options: [
        { id: "training-original", original: true, label: "Keep supervised induction", changeCost: 0, support: { regular: 80, new: 50 } },
        { id: "training-weekly", original: false, label: "Add weekly induction sessions", changeCost: 2, support: { regular: 85, new: 90 } },
        { id: "training-pairs", original: false, label: "Offer paired induction appointments", changeCost: 4, support: { regular: 80, new: 95 } },
      ] },
    ],
  },
  neighbourhood: {
    title: "Neighbourhood Plan: the shared green",
    threshold: 68,
    groups: [
      { id: "residents", name: "Residents", weight: 3 },
      { id: "shopkeepers", name: "Shopkeepers", weight: 2 },
      { id: "stewards", name: "Park stewards", weight: 2 },
    ],
    clauses: [
      {
        id: "hours", title: "Park access hours", options: [
          { id: "hours-original", original: true, label: "Close at 20:00 every day", changeCost: 0, support: { residents: 78, shopkeepers: 55, stewards: 88 } },
          { id: "hours-seasonal", original: false, label: "Use seasonal closing times", changeCost: 2, support: { residents: 86, shopkeepers: 74, stewards: 73 } },
          { id: "hours-pilot", original: false, label: "Trial a 21:00 Friday close for three months", changeCost: 3, support: { residents: 84, shopkeepers: 83, stewards: 60 } },
        ],
      },
      {
        id: "market", title: "Weekend market use", options: [
          { id: "market-original", original: true, label: "No regular market use", changeCost: 0, support: { residents: 60, shopkeepers: 52, stewards: 91 } },
          { id: "market-monthly", original: false, label: "Permit one monthly market with clean-up bond", changeCost: 2, support: { residents: 74, shopkeepers: 89, stewards: 72 } },
          { id: "market-seasonal", original: false, label: "Permit a summer market series", changeCost: 5, support: { residents: 68, shopkeepers: 93, stewards: 48 } },
        ],
      },
      {
        id: "path", title: "Path lighting", options: [
          { id: "path-original", original: true, label: "Replace failed lamps as needed", changeCost: 0, support: { residents: 58, shopkeepers: 63, stewards: 80 } },
          { id: "path-warm", original: false, label: "Install warm low-level path lighting", changeCost: 3, support: { residents: 85, shopkeepers: 76, stewards: 67 } },
          { id: "path-motion", original: false, label: "Install motion-activated lighting", changeCost: 4, support: { residents: 78, shopkeepers: 71, stewards: 75 } },
        ],
      },
    ],
  },
  "open-source": {
    title: "Open Source Policy: contributor access",
    threshold: 72,
    groups: [
      { id: "maintainers", name: "Maintainers", weight: 3 },
      { id: "contributors", name: "Contributors", weight: 3 },
      { id: "users", name: "Downstream users", weight: 2 },
    ],
    clauses: [
      {
        id: "review", title: "Pull request review", options: [
          { id: "review-original", original: true, label: "Two maintainer approvals for every merge", changeCost: 0, support: { maintainers: 88, contributors: 48, users: 75 } },
          { id: "review-risk", original: false, label: "One approval for documented low-risk changes", changeCost: 2, support: { maintainers: 73, contributors: 80, users: 78 } },
          { id: "review-rotation", original: false, label: "Weekly rotating review pair", changeCost: 4, support: { maintainers: 69, contributors: 85, users: 72 } },
        ],
      },
      {
        id: "release", title: "Release cadence", options: [
          { id: "release-original", original: true, label: "Quarterly feature releases", changeCost: 0, support: { maintainers: 81, contributors: 51, users: 69 } },
          { id: "release-monthly", original: false, label: "Monthly release train with a freeze week", changeCost: 3, support: { maintainers: 70, contributors: 79, users: 85 } },
          { id: "release-patch", original: false, label: "Keep quarterly features and publish monthly patches", changeCost: 1, support: { maintainers: 80, contributors: 68, users: 82 } },
        ],
      },
      {
        id: "conduct", title: "Contributor conduct process", options: [
          { id: "conduct-original", original: true, label: "Maintainer-led private review", changeCost: 0, support: { maintainers: 74, contributors: 57, users: 72 } },
          { id: "conduct-panel", original: false, label: "Standing three-person review panel", changeCost: 3, support: { maintainers: 68, contributors: 83, users: 77 } },
          { id: "conduct-adviser", original: false, label: "External adviser for escalated cases", changeCost: 5, support: { maintainers: 60, contributors: 86, users: 80 } },
        ],
      },
    ],
  },
  "association-budget": {
    title: "Association Budget: repair and reserve plan",
    threshold: 70,
    groups: [
      { id: "owners", name: "Owners", weight: 4 },
      { id: "tenants", name: "Tenants", weight: 2 },
      { id: "board", name: "Board", weight: 2 },
    ],
    clauses: [
      {
        id: "reserve", title: "Reserve contribution", options: [
          { id: "reserve-original", original: true, label: "Raise annual reserve contribution by 8%", changeCost: 0, support: { owners: 57, tenants: 72, board: 91 } },
          { id: "reserve-staged", original: false, label: "Raise 4% now and review after six months", changeCost: 2, support: { owners: 77, tenants: 76, board: 75 } },
          { id: "reserve-loan", original: false, label: "Fund reserves with a five-year loan", changeCost: 5, support: { owners: 61, tenants: 81, board: 54 } },
        ],
      },
      {
        id: "roof", title: "Roof repair timing", options: [
          { id: "roof-original", original: true, label: "Complete all repairs this financial year", changeCost: 0, support: { owners: 63, tenants: 71, board: 87 } },
          { id: "roof-priority", original: false, label: "Repair critical sections now and inspect the rest", changeCost: 2, support: { owners: 82, tenants: 78, board: 74 } },
          { id: "roof-defer", original: false, label: "Defer repairs for one year", changeCost: 4, support: { owners: 70, tenants: 52, board: 39 } },
        ],
      },
      {
        id: "amenity", title: "Amenity refresh", options: [
          { id: "amenity-original", original: true, label: "Refresh lobby and courtyard this year", changeCost: 0, support: { owners: 55, tenants: 69, board: 77 } },
          { id: "amenity-courtyard", original: false, label: "Refresh courtyard only after roof milestones", changeCost: 2, support: { owners: 76, tenants: 75, board: 71 } },
          { id: "amenity-pause", original: false, label: "Pause amenity works for one year", changeCost: 1, support: { owners: 72, tenants: 49, board: 68 } },
        ],
      },
    ],
  },
  "workplace-hybrid": {
    title: "Workplace Hybrid: office presence policy",
    threshold: 70,
    groups: [
      { id: "onsite", name: "On-site staff", weight: 3 },
      { id: "remote", name: "Remote staff", weight: 3 },
      { id: "managers", name: "Managers", weight: 2 },
    ],
    clauses: [
      {
        id: "presence", title: "Weekly office presence", options: [
          { id: "presence-original", original: true, label: "Require three office days each week", changeCost: 0, support: { onsite: 82, remote: 38, managers: 88 } },
          { id: "presence-overlap", original: false, label: "Require two overlapping team days", changeCost: 2, support: { onsite: 78, remote: 74, managers: 80 } },
          { id: "presence-choice", original: false, label: "Let teams choose presence within a published window", changeCost: 3, support: { onsite: 70, remote: 88, managers: 62 } },
        ],
      },
      {
        id: "hours", title: "Core collaboration hours", options: [
          { id: "hours-original", original: true, label: "Keep 10:00 to 16:00 overlap every weekday", changeCost: 0, support: { onsite: 76, remote: 44, managers: 84 } },
          { id: "hours-four", original: false, label: "Use a four-hour overlap window", changeCost: 1, support: { onsite: 72, remote: 80, managers: 74 } },
          { id: "hours-async", original: false, label: "Drop fixed hours and rely on written updates", changeCost: 4, support: { onsite: 48, remote: 90, managers: 40 } },
        ],
      },
      {
        id: "desks", title: "Desk assignment", options: [
          { id: "desks-original", original: true, label: "Keep assigned desks for every role", changeCost: 0, support: { onsite: 80, remote: 42, managers: 70 } },
          { id: "desks-bookable", original: false, label: "Move to bookable desks with neighbourhood zones", changeCost: 2, support: { onsite: 64, remote: 82, managers: 68 } },
          { id: "desks-hybrid", original: false, label: "Keep assigned desks for on-site roles and bookable desks for others", changeCost: 3, support: { onsite: 74, remote: 76, managers: 72 } },
        ],
      },
    ],
  },
  "club-constitution": {
    title: "Club Constitution: membership meetings",
    threshold: 66,
    groups: [
      { id: "members", name: "Members", weight: 5 },
      { id: "officers", name: "Officers", weight: 2, veto: true },
      { id: "staff", name: "Club staff", weight: 1 },
    ],
    clauses: [
      {
        id: "quorum", title: "Meeting quorum", options: [
          { id: "quorum-original", original: true, label: "Keep a 40% membership quorum", changeCost: 0, support: { members: 55, officers: 88, staff: 70 } },
          { id: "quorum-one-third", original: false, label: "Lower quorum to one third of members", changeCost: 2, support: { members: 82, officers: 64, staff: 74 } },
          { id: "quorum-present", original: false, label: "Count only members present in the room", changeCost: 3, support: { members: 48, officers: 71, staff: 80 } },
        ],
      },
      {
        id: "proxy", title: "Proxy votes", options: [
          { id: "proxy-original", original: true, label: "Allow unlimited written proxies", changeCost: 0, support: { members: 62, officers: 40, staff: 55 } },
          { id: "proxy-capped", original: false, label: "Cap each member at two proxies", changeCost: 1, support: { members: 78, officers: 82, staff: 70 } },
          { id: "proxy-none", original: false, label: "End proxy voting and require attendance", changeCost: 4, support: { members: 35, officers: 90, staff: 68 } },
        ],
      },
      {
        id: "guests", title: "Guest speakers at general meetings", options: [
          { id: "guests-original", original: true, label: "Officers may invite speakers without notice", changeCost: 0, support: { members: 44, officers: 86, staff: 60 } },
          { id: "guests-notice", original: false, label: "Publish speaker names seven days in advance", changeCost: 2, support: { members: 84, officers: 72, staff: 78 } },
          { id: "guests-vote", original: false, label: "Require a members vote before each invitation", changeCost: 3, support: { members: 80, officers: 38, staff: 52 } },
        ],
      },
    ],
  },
  "library-quiet-hours": {
    title: "Library Quiet Hours: shared reading rooms",
    threshold: 70,
    groups: [
      { id: "readers", name: "Readers", weight: 4 },
      { id: "families", name: "Families", weight: 2 },
      { id: "staff", name: "Library staff", weight: 2, veto: true },
    ],
    clauses: [
      {
        id: "evening", title: "Evening hours", options: [
          { id: "evening-original", original: true, label: "Close reading rooms at 18:00", changeCost: 0, support: { readers: 48, families: 72, staff: 82 } },
          { id: "evening-extended", original: false, label: "Keep two quiet rooms open until 20:00", changeCost: 2, support: { readers: 86, families: 64, staff: 70 } },
          { id: "evening-late", original: false, label: "Staff a late desk until 21:00 on weekdays", changeCost: 4, support: { readers: 80, families: 50, staff: 42 } },
        ],
      },
      {
        id: "children", title: "Children's area sound rules", options: [
          { id: "children-original", original: true, label: "Keep the children's area open to the main floor", changeCost: 0, support: { readers: 40, families: 88, staff: 60 } },
          { id: "children-doors", original: false, label: "Add doors and a posted quiet-hour sign", changeCost: 2, support: { readers: 84, families: 70, staff: 74 } },
          { id: "children-split", original: false, label: "Split story time into a separate room", changeCost: 3, support: { readers: 78, families: 76, staff: 68 } },
        ],
      },
      {
        id: "events", title: "After-hours events", options: [
          { id: "events-original", original: true, label: "Allow evening events in the reading rooms", changeCost: 0, support: { readers: 36, families: 70, staff: 55 } },
          { id: "events-hall", original: false, label: "Move evening events to the community hall", changeCost: 2, support: { readers: 82, families: 74, staff: 78 } },
          { id: "events-none", original: false, label: "End after-hours events on weeknights", changeCost: 3, support: { readers: 74, families: 42, staff: 80 } },
        ],
      },
    ],
  },
  "sports-fixture-night": {
    title: "Sports Fixture Night: match end-time, floodlights, and parking",
    threshold: 70,
    groups: [
      { id: "members", name: "Members", weight: 4 },
      { id: "neighbours", name: "Neighbours", weight: 3, veto: true },
      { id: "rangers", name: "Council rangers", weight: 2 },
    ],
    clauses: [
      {
        id: "endtime", title: "Match end-time", options: [
          { id: "endtime-original", original: true, label: "Kick off at 19:30 and finish by 21:15", changeCost: 0, support: { members: 82, neighbours: 38, rangers: 64 } },
          { id: "endtime-early", original: false, label: "Kick off at 18:30 and finish by 20:15", changeCost: 2, support: { members: 58, neighbours: 84, rangers: 78 } },
          { id: "endtime-weekend", original: false, label: "Move the fixture to Saturday afternoon", changeCost: 4, support: { members: 46, neighbours: 90, rangers: 72 } },
        ],
      },
      {
        id: "floodlights", title: "Floodlights", options: [
          { id: "floodlights-original", original: true, label: "Keep floodlights on until 22:00", changeCost: 0, support: { members: 88, neighbours: 28, rangers: 52 } },
          { id: "floodlights-curfew", original: false, label: "Switch floodlights off at 21:00", changeCost: 2, support: { members: 70, neighbours: 76, rangers: 80 } },
          { id: "floodlights-baffles", original: false, label: "Keep 22:00 with baffled lamps and a cut-off", changeCost: 3, support: { members: 80, neighbours: 68, rangers: 74 } },
        ],
      },
      {
        id: "parking", title: "Match-night parking", options: [
          { id: "parking-original", original: true, label: "Allow unmanaged street parking", changeCost: 0, support: { members: 74, neighbours: 32, rangers: 40 } },
          { id: "parking-stewards", original: false, label: "Steward the club car park until 21:30", changeCost: 2, support: { members: 84, neighbours: 72, rangers: 82 } },
          { id: "parking-shuttle", original: false, label: "Use off-site overflow and a shuttle", changeCost: 4, support: { members: 62, neighbours: 86, rangers: 70 } },
        ],
      },
    ],
  },
  "market-stall-hours": {
    title: "Market stall hours: open hours, packing, and neighbour noise",
    threshold: 70,
    groups: [
      { id: "stallholders", name: "Stallholders", weight: 4 },
      { id: "neighbours", name: "Neighbours", weight: 3, veto: true },
      { id: "officers", name: "Market officers", weight: 2 },
    ],
    clauses: [
      {
        id: "openhours", title: "Stall open hours", options: [
          { id: "openhours-original", original: true, label: "Close stalls at 16:00", changeCost: 0, support: { stallholders: 42, neighbours: 86, officers: 70 } },
          { id: "openhours-eighteen", original: false, label: "Stay open until 18:00 on market days", changeCost: 2, support: { stallholders: 88, neighbours: 58, officers: 72 } },
          { id: "openhours-friday", original: false, label: "Open until 19:00 on Fridays only", changeCost: 3, support: { stallholders: 80, neighbours: 64, officers: 68 } },
        ],
      },
      {
        id: "packing", title: "Packing and pack-down", options: [
          { id: "packing-original", original: true, label: "Pack down in the street after close", changeCost: 0, support: { stallholders: 78, neighbours: 34, officers: 48 } },
          { id: "packing-yard", original: false, label: "Pack in the yard before 17:30", changeCost: 2, support: { stallholders: 70, neighbours: 76, officers: 82 } },
          { id: "packing-bay", original: false, label: "Use a shared packing bay with a steward", changeCost: 3, support: { stallholders: 74, neighbours: 80, officers: 86 } },
        ],
      },
      {
        id: "noise", title: "Neighbour noise", options: [
          { id: "noise-original", original: true, label: "No posted quiet hours", changeCost: 0, support: { stallholders: 82, neighbours: 28, officers: 50 } },
          { id: "noise-posted", original: false, label: "Post quiet hours after 18:00", changeCost: 2, support: { stallholders: 72, neighbours: 78, officers: 76 } },
          { id: "noise-generators", original: false, label: "Switch generators off by 17:00 and pack by hand", changeCost: 4, support: { stallholders: 54, neighbours: 88, officers: 70 } },
        ],
      },
    ],
  },
  "shared-bike-shed": {
    title: "Shared bike shed: access hours, lighting, and lock-up",
    threshold: 70,
    groups: [
      { id: "cyclists", name: "Bike users", weight: 4 },
      { id: "neighbours", name: "Neighbours", weight: 3, veto: true },
      { id: "managers", name: "Building managers", weight: 2 },
    ],
    clauses: [
      {
        id: "access", title: "Access hours", options: [
          { id: "access-original", original: true, label: "Keep the shed locked from 20:00 to 07:00", changeCost: 0, support: { cyclists: 42, neighbours: 86, managers: 74 } },
          { id: "access-late", original: false, label: "Allow fob access until 22:00", changeCost: 2, support: { cyclists: 86, neighbours: 62, managers: 70 } },
          { id: "access-24", original: false, label: "Allow 24-hour fob access with a log", changeCost: 4, support: { cyclists: 90, neighbours: 40, managers: 48 } },
        ],
      },
      {
        id: "lighting", title: "Shed lighting", options: [
          { id: "lighting-original", original: true, label: "Keep the existing sensor light", changeCost: 0, support: { cyclists: 48, neighbours: 80, managers: 72 } },
          { id: "lighting-warm", original: false, label: "Add warm low-glare lighting on a timer", changeCost: 2, support: { cyclists: 82, neighbours: 74, managers: 76 } },
          { id: "lighting-motion", original: false, label: "Install shielded motion lights facing the alley", changeCost: 3, support: { cyclists: 78, neighbours: 70, managers: 68 } },
        ],
      },
      {
        id: "lockup", title: "Lock-up", options: [
          { id: "lockup-original", original: true, label: "Keep the shared padlock and a paper key list", changeCost: 0, support: { cyclists: 36, neighbours: 58, managers: 64 } },
          { id: "lockup-fob", original: false, label: "Issue personal fobs and retire the padlock", changeCost: 2, support: { cyclists: 84, neighbours: 76, managers: 80 } },
          { id: "lockup-camera", original: false, label: "Add a lock-up camera covering the door only", changeCost: 4, support: { cyclists: 70, neighbours: 52, managers: 78 } },
        ],
      },
    ],
  },
  "street-stall-lighting": {
    title: "Street stall lighting: lighting hours, glare, and pack-down",
    threshold: 70,
    maxChangeCost: 8,
    groups: [
      { id: "stallholders", name: "Stallholders", weight: 4 },
      { id: "residents", name: "Nearby residents", weight: 3, veto: true },
      { id: "officers", name: "Council officers", weight: 2 },
    ],
    clauses: [
      {
        id: "lighting", title: "Lighting hours", options: [
          { id: "lighting-original", original: true, label: "Keep stall lamps on until midnight", changeCost: 0, support: { stallholders: 88, residents: 30, officers: 42 } },
          { id: "lighting-curfew", original: false, label: "Switch stall lamps off at 21:00", changeCost: 2, support: { stallholders: 54, residents: 86, officers: 78 } },
          { id: "lighting-timer", original: false, label: "Timer lamps until last pack-down", changeCost: 3, support: { stallholders: 76, residents: 72, officers: 74 } },
        ],
      },
      {
        id: "glare", title: "Glare", options: [
          { id: "glare-original", original: true, label: "Keep unshielded floodlights over the stalls", changeCost: 0, support: { stallholders: 82, residents: 22, officers: 46 } },
          { id: "glare-shielded", original: false, label: "Fit shielded downward lamps on each stall", changeCost: 2, support: { stallholders: 74, residents: 80, officers: 82 } },
          { id: "glare-string", original: false, label: "Use warm low-glare string lights along the street", changeCost: 3, support: { stallholders: 70, residents: 76, officers: 70 } },
        ],
      },
      {
        id: "packdown", title: "Pack-down lighting", options: [
          { id: "packdown-original", original: true, label: "Pack down under the floodlights", changeCost: 0, support: { stallholders: 84, residents: 28, officers: 40 } },
          { id: "packdown-headlamps", original: false, label: "Pack down with headlamps only", changeCost: 2, support: { stallholders: 48, residents: 84, officers: 72 } },
          { id: "packdown-bay", original: false, label: "Pack in a lit loading bay off the street", changeCost: 3, support: { stallholders: 78, residents: 76, officers: 84 } },
        ],
      },
    ],
  },
  "hall-hire-hours": {
    title: "Hall hire hours: close time, PA volume, and clean-up",
    threshold: 70,
    maxChangeCost: 8,
    groups: [
      { id: "hirers", name: "Hirers", weight: 4 },
      { id: "neighbours", name: "Neighbours", weight: 3, veto: true },
      { id: "committee", name: "Hall committee", weight: 2 },
    ],
    clauses: [
      {
        id: "closetime", title: "Close time", options: [
          { id: "closetime-original", original: true, label: "End hires at 22:00", changeCost: 0, support: { hirers: 40, neighbours: 86, committee: 72 } },
          { id: "closetime-23", original: false, label: "Allow hires until 23:00 with a steward", changeCost: 2, support: { hirers: 86, neighbours: 64, committee: 74 } },
          { id: "closetime-midnight", original: false, label: "Allow midnight close on Fridays only", changeCost: 4, support: { hirers: 90, neighbours: 42, committee: 50 } },
        ],
      },
      {
        id: "pvolume", title: "PA volume", options: [
          { id: "pvolume-original", original: true, label: "No posted PA volume cap", changeCost: 0, support: { hirers: 84, neighbours: 28, committee: 48 } },
          { id: "pvolume-cap", original: false, label: "Cap PA at 90 dB and face speakers inward", changeCost: 2, support: { hirers: 70, neighbours: 82, committee: 80 } },
          { id: "pvolume-off", original: false, label: "Switch the PA off at 21:00", changeCost: 3, support: { hirers: 46, neighbours: 88, committee: 68 } },
        ],
      },
      {
        id: "cleanup", title: "Clean-up", options: [
          { id: "cleanup-original", original: true, label: "Hirers leave by 22:15 without a clean-up check", changeCost: 0, support: { hirers: 80, neighbours: 34, committee: 40 } },
          { id: "cleanup-check", original: false, label: "Require a 30-minute clean-up with a committee check", changeCost: 2, support: { hirers: 68, neighbours: 78, committee: 84 } },
          { id: "cleanup-deposit", original: false, label: "Take a clean-up deposit and inspect next morning", changeCost: 3, support: { hirers: 62, neighbours: 74, committee: 76 } },
        ],
      },
    ],
  },
  "community-garden-watering": {
    title: "Community garden watering: watering hours, hose noise, and lock-up",
    threshold: 70,
    maxChangeCost: 8,
    groups: [
      { id: "plot-holders", name: "Plot-holders", weight: 4 },
      { id: "neighbours", name: "Neighbours", weight: 3, veto: true },
      { id: "committee", name: "Garden committee", weight: 2 },
    ],
    clauses: [
      {
        id: "watering", title: "Watering hours", options: [
          { id: "watering-original", original: true, label: "Lock the standpipe from 20:00 to 07:00", changeCost: 0, support: { "plot-holders": 42, neighbours: 86, committee: 74 } },
          { id: "watering-evening", original: false, label: "Allow watering until 21:00 with a posted rota", changeCost: 2, support: { "plot-holders": 86, neighbours: 64, committee: 72 } },
          { id: "watering-dawn", original: false, label: "Allow dawn watering from 06:00 with a shared timer", changeCost: 3, support: { "plot-holders": 80, neighbours: 70, committee: 76 } },
        ],
      },
      {
        id: "hose", title: "Hose noise", options: [
          { id: "hose-original", original: true, label: "No posted hose quiet hours", changeCost: 0, support: { "plot-holders": 84, neighbours: 28, committee: 48 } },
          { id: "hose-quiet", original: false, label: "Ban hose use after 20:00 and use watering cans after that", changeCost: 2, support: { "plot-holders": 70, neighbours: 82, committee: 80 } },
          { id: "hose-drip", original: false, label: "Switch to drip lines and retire the shared hose", changeCost: 4, support: { "plot-holders": 48, neighbours: 88, committee: 68 } },
        ],
      },
      {
        id: "lockup", title: "Garden lock-up", options: [
          { id: "lockup-original", original: true, label: "Keep the shared padlock and a paper key list", changeCost: 0, support: { "plot-holders": 40, neighbours: 58, committee: 64 } },
          { id: "lockup-fob", original: false, label: "Issue plot fobs and retire the padlock", changeCost: 2, support: { "plot-holders": 84, neighbours: 76, committee: 80 } },
          { id: "lockup-timer", original: false, label: "Add a timed lock on the standpipe cupboard", changeCost: 3, support: { "plot-holders": 72, neighbours: 70, committee: 74 } },
        ],
      },
    ],
  },
  "shared-laundry-hours": {
    title: "Shared laundry hours: wash hours, dryer noise, and lock-up",
    threshold: 70,
    maxChangeCost: 8,
    groups: [
      { id: "tenants", name: "Tenants", weight: 4 },
      { id: "neighbours", name: "Neighbours", weight: 3, veto: true },
      { id: "managers", name: "Building managers", weight: 2 },
    ],
    clauses: [
      {
        id: "wash", title: "Wash hours", options: [
          { id: "wash-original", original: true, label: "Keep the laundry room locked from 21:00 to 07:00", changeCost: 0, support: { tenants: 38, neighbours: 88, managers: 76 } },
          { id: "wash-late", original: false, label: "Allow washing until 22:00 with a posted rota", changeCost: 2, support: { tenants: 86, neighbours: 62, managers: 72 } },
          { id: "wash-dawn", original: false, label: "Allow dawn washing from 06:00 with a shared booking card", changeCost: 3, support: { tenants: 78, neighbours: 70, managers: 74 } },
        ],
      },
      {
        id: "dryer", title: "Dryer noise", options: [
          { id: "dryer-original", original: true, label: "No posted dryer quiet hours", changeCost: 0, support: { tenants: 84, neighbours: 26, managers: 46 } },
          { id: "dryer-quiet", original: false, label: "Switch dryers off at 20:00 and finish loads by air-dry", changeCost: 2, support: { tenants: 68, neighbours: 84, managers: 78 } },
          { id: "dryer-cover", original: false, label: "Fit a noise cover on each dryer and keep evening hours", changeCost: 4, support: { tenants: 80, neighbours: 72, managers: 70 } },
        ],
      },
      {
        id: "laundry-lockup", title: "Laundry lock-up", options: [
          { id: "laundry-lockup-original", original: true, label: "Leave the laundry door on a shared key hook", changeCost: 0, support: { tenants: 36, neighbours: 56, managers: 62 } },
          { id: "laundry-lockup-fob", original: false, label: "Issue tenant fobs for the laundry door", changeCost: 2, support: { tenants: 86, neighbours: 74, managers: 82 } },
          { id: "laundry-lockup-timer", original: false, label: "Add a timed lock on the laundry door", changeCost: 3, support: { tenants: 74, neighbours: 70, managers: 76 } },
        ],
      },
    ],
  },
  "rooftop-bbq-hours": {
    title: "Rooftop BBQ hours: cook hours, smoke, and lock-up",
    threshold: 70,
    maxChangeCost: 8,
    groups: [
      { id: "residents", name: "Residents", weight: 4 },
      { id: "neighbours", name: "Neighbours", weight: 3, veto: true },
      { id: "committee", name: "Building committee", weight: 2 },
    ],
    clauses: [
      {
        id: "cook", title: "Cook hours", options: [
          { id: "cook-original", original: true, label: "Keep the rooftop BBQ locked from 20:00 to 10:00", changeCost: 0, support: { residents: 36, neighbours: 90, committee: 74 } },
          { id: "cook-late", original: false, label: "Allow cooking until 21:30 with a posted rota", changeCost: 2, support: { residents: 88, neighbours: 60, committee: 70 } },
          { id: "cook-weekend", original: false, label: "Allow weekend cooking until 22:00 with a booking card", changeCost: 3, support: { residents: 82, neighbours: 68, committee: 72 } },
        ],
      },
      {
        id: "smoke", title: "Smoke", options: [
          { id: "smoke-original", original: true, label: "No posted smoke or charcoal rules", changeCost: 0, support: { residents: 86, neighbours: 24, committee: 44 } },
          { id: "smoke-lid", original: false, label: "Require a fitted lid and a charcoal bag-out by 20:00", changeCost: 2, support: { residents: 70, neighbours: 86, committee: 80 } },
          { id: "smoke-gas", original: false, label: "Switch the shared BBQ to gas and retire charcoal", changeCost: 4, support: { residents: 64, neighbours: 88, committee: 72 } },
        ],
      },
      {
        id: "bbq-lockup", title: "Rooftop lock-up", options: [
          { id: "bbq-lockup-original", original: true, label: "Leave the rooftop gate on a shared padlock", changeCost: 0, support: { residents: 34, neighbours: 54, committee: 60 } },
          { id: "bbq-lockup-fob", original: false, label: "Issue resident fobs for the rooftop gate", changeCost: 2, support: { residents: 88, neighbours: 76, committee: 84 } },
          { id: "bbq-lockup-timer", original: false, label: "Add a timed lock on the rooftop gate", changeCost: 3, support: { residents: 76, neighbours: 72, committee: 78 } },
        ],
      },
    ],
  },
  "school-disco-hours": {
    title: "School disco hours: finish time, bass, and lock-up",
    threshold: 70,
    maxChangeCost: 8,
    groups: [
      { id: "students", name: "Students", weight: 4 },
      { id: "neighbours", name: "Neighbours", weight: 3, veto: true },
      { id: "pandc", name: "P&C", weight: 2 },
    ],
    clauses: [
      {
        id: "finish", title: "Finish time", options: [
          { id: "finish-original", original: true, label: "End the disco at 20:00", changeCost: 0, support: { students: 34, neighbours: 88, pandc: 76 } },
          { id: "finish-late", original: false, label: "Finish at 21:00 with a posted pickup window", changeCost: 2, support: { students: 88, neighbours: 62, pandc: 72 } },
          { id: "finish-friday", original: false, label: "Finish at 21:30 on the last Friday of term only", changeCost: 3, support: { students: 82, neighbours: 68, pandc: 70 } },
        ],
      },
      {
        id: "bass", title: "Bass", options: [
          { id: "bass-original", original: true, label: "No posted bass or speaker placement rules", changeCost: 0, support: { students: 86, neighbours: 22, pandc: 44 } },
          { id: "bass-cap", original: false, label: "Cap bass at a posted level and face speakers into the hall", changeCost: 2, support: { students: 70, neighbours: 84, pandc: 80 } },
          { id: "bass-cut", original: false, label: "Cut bass after 20:00 and use a playlist without sub-bass", changeCost: 4, support: { students: 52, neighbours: 90, pandc: 68 } },
        ],
      },
      {
        id: "disco-lockup", title: "Hall lock-up", options: [
          { id: "disco-lockup-original", original: true, label: "Leave the hall doors on a shared key hook after the disco", changeCost: 0, support: { students: 38, neighbours: 54, pandc: 58 } },
          { id: "disco-lockup-steward", original: false, label: "Require a P&C steward to lock the hall before 21:15", changeCost: 2, support: { students: 84, neighbours: 76, pandc: 86 } },
          { id: "disco-lockup-timer", original: false, label: "Add a timed lock on the hall doors after the last pickup", changeCost: 3, support: { students: 74, neighbours: 72, pandc: 78 } },
        ],
      },
    ],
  },
  "sports-day-hours": {
    title: "Sports day hours: race start, PA volume, and lock-up",
    threshold: 70,
    maxChangeCost: 8,
    groups: [
      { id: "students", name: "Students", weight: 4 },
      { id: "neighbours", name: "Neighbours", weight: 3, veto: true },
      { id: "pandc", name: "P&C", weight: 2 },
    ],
    clauses: [
      {
        id: "race", title: "Race start", options: [
          { id: "race-original", original: true, label: "Start the first race at 09:00 with no posted marshalling", changeCost: 0, support: { students: 34, neighbours: 88, pandc: 76 } },
          { id: "race-late", original: false, label: "Start the first race at 10:00 with a posted marshall rota", changeCost: 2, support: { students: 88, neighbours: 62, pandc: 72 } },
          { id: "race-warmup", original: false, label: "Hold the first race at 11:00 after a quiet warmup", changeCost: 3, support: { students: 82, neighbours: 68, pandc: 70 } },
        ],
      },
      {
        id: "sports-pa", title: "PA volume", options: [
          { id: "sports-pa-original", original: true, label: "No posted field PA volume cap", changeCost: 0, support: { students: 86, neighbours: 22, pandc: 44 } },
          { id: "sports-pa-cap", original: false, label: "Cap the field PA and face speakers toward the oval", changeCost: 2, support: { students: 70, neighbours: 84, pandc: 80 } },
          { id: "sports-pa-cut", original: false, label: "Cut the field PA after the last race and use a handheld megaphone", changeCost: 4, support: { students: 52, neighbours: 90, pandc: 68 } },
        ],
      },
      {
        id: "sports-lockup", title: "Field lock-up", options: [
          { id: "sports-lockup-original", original: true, label: "Leave the field gate on a shared padlock after sports day", changeCost: 0, support: { students: 38, neighbours: 54, pandc: 58 } },
          { id: "sports-lockup-steward", original: false, label: "Require a P&C steward to lock the field gate before 16:00", changeCost: 2, support: { students: 84, neighbours: 76, pandc: 86 } },
          { id: "sports-lockup-timer", original: false, label: "Add a timed lock on the field gate after the last race", changeCost: 3, support: { students: 74, neighbours: 72, pandc: 78 } },
        ],
      },
    ],
  },
  "netball-training-hours": {
    title: "Netball training hours: start time, court lights, and lock-up",
    threshold: 70,
    maxChangeCost: 8,
    groups: [
      { id: "students", name: "Students", weight: 4 },
      { id: "neighbours", name: "Neighbours", weight: 3, veto: true },
      { id: "pandc", name: "P&C", weight: 2 },
    ],
    clauses: [
      {
        id: "netball-start", title: "Start time", options: [
          { id: "netball-start-original", original: true, label: "Keep weekday netball training from 16:00 with no posted court rota", changeCost: 0, support: { students: 34, neighbours: 88, pandc: 76 } },
          { id: "netball-start-late", original: false, label: "Begin weekday training at 17:00 with a posted court rota", changeCost: 2, support: { students: 88, neighbours: 62, pandc: 72 } },
          { id: "netball-start-weekend", original: false, label: "Hold Saturday morning training at 09:00 with a booking card", changeCost: 3, support: { students: 82, neighbours: 68, pandc: 70 } },
        ],
      },
      {
        id: "court-lights", title: "Court lights", options: [
          { id: "court-lights-original", original: true, label: "No posted court lighting cut-off", changeCost: 0, support: { students: 86, neighbours: 22, pandc: 44 } },
          { id: "court-lights-cap", original: false, label: "Cut court lights at 20:00 and face lamps onto the court", changeCost: 2, support: { students: 70, neighbours: 84, pandc: 80 } },
          { id: "court-lights-cut", original: false, label: "Use low court lamps after 19:00 and retire the flood array", changeCost: 4, support: { students: 52, neighbours: 90, pandc: 68 } },
        ],
      },
      {
        id: "netball-lockup", title: "Court lock-up", options: [
          { id: "netball-lockup-original", original: true, label: "Leave the court gate on a shared padlock after training", changeCost: 0, support: { students: 38, neighbours: 54, pandc: 58 } },
          { id: "netball-lockup-steward", original: false, label: "Require a P&C steward to lock the court gate before 20:15", changeCost: 2, support: { students: 84, neighbours: 76, pandc: 86 } },
          { id: "netball-lockup-timer", original: false, label: "Add a timed lock on the court gate after the last training", changeCost: 3, support: { students: 74, neighbours: 72, pandc: 78 } },
        ],
      },
    ],
  },
  "swimming-club-hours": {
    title: "Swimming club hours: pool open, lane lights, and lock-up",
    threshold: 70,
    maxChangeCost: 8,
    groups: [
      { id: "students", name: "Students", weight: 4 },
      { id: "neighbours", name: "Neighbours", weight: 3, veto: true },
      { id: "pandc", name: "P&C", weight: 2 },
    ],
    clauses: [
      {
        id: "pool-open", title: "Pool open", options: [
          { id: "pool-open-original", original: true, label: "Keep weekday pool open from 15:30 with no posted lane rota", changeCost: 0, support: { students: 32, neighbours: 86, pandc: 74 } },
          { id: "pool-open-late", original: false, label: "Open weekday swim at 16:30 with a posted lane rota", changeCost: 2, support: { students: 86, neighbours: 60, pandc: 70 } },
          { id: "pool-open-weekend", original: false, label: "Hold Sunday morning swim at 08:30 with a booking card", changeCost: 3, support: { students: 80, neighbours: 66, pandc: 68 } },
        ],
      },
      {
        id: "lane-lights", title: "Lane lights", options: [
          { id: "lane-lights-original", original: true, label: "No posted lane lighting cut-off", changeCost: 0, support: { students: 84, neighbours: 24, pandc: 42 } },
          { id: "lane-lights-cap", original: false, label: "Cut lane lights at 19:30 and face lamps onto the water", changeCost: 2, support: { students: 68, neighbours: 82, pandc: 78 } },
          { id: "lane-lights-cut", original: false, label: "Use low lane lamps after 18:30 and retire the flood array", changeCost: 4, support: { students: 50, neighbours: 88, pandc: 66 } },
        ],
      },
      {
        id: "pool-lockup", title: "Pool lock-up", options: [
          { id: "pool-lockup-original", original: true, label: "Leave the pool gate on a shared padlock after club hours", changeCost: 0, support: { students: 36, neighbours: 52, pandc: 56 } },
          { id: "pool-lockup-steward", original: false, label: "Require a P&C steward to lock the pool gate before 19:45", changeCost: 2, support: { students: 82, neighbours: 74, pandc: 84 } },
          { id: "pool-lockup-timer", original: false, label: "Add a timed lock on the pool gate after the last session", changeCost: 3, support: { students: 72, neighbours: 70, pandc: 76 } },
        ],
      },
    ],
  },
  "athletics-club-hours": {
    title: "Athletics club hours: track open, PA volume, and lock-up",
    threshold: 70,
    maxChangeCost: 8,
    groups: [
      { id: "students", name: "Students", weight: 4 },
      { id: "neighbours", name: "Neighbours", weight: 3, veto: true },
      { id: "pandc", name: "P&C", weight: 2 },
    ],
    clauses: [
      {
        id: "track-open", title: "Track open", options: [
          { id: "track-open-original", original: true, label: "Keep weekday track open from 16:00 with no posted session rota", changeCost: 0, support: { students: 30, neighbours: 84, pandc: 72 } },
          { id: "track-open-late", original: false, label: "Open weekday athletics at 17:30 with a posted session rota", changeCost: 2, support: { students: 84, neighbours: 58, pandc: 68 } },
          { id: "track-open-weekend", original: false, label: "Hold Saturday morning track at 08:00 with a booking card", changeCost: 3, support: { students: 78, neighbours: 64, pandc: 66 } },
        ],
      },
      {
        id: "athletics-pa", title: "PA volume", options: [
          { id: "athletics-pa-original", original: true, label: "No posted track PA volume cap", changeCost: 0, support: { students: 82, neighbours: 26, pandc: 40 } },
          { id: "athletics-pa-cap", original: false, label: "Cap the track PA and face speakers toward the track", changeCost: 2, support: { students: 66, neighbours: 80, pandc: 76 } },
          { id: "athletics-pa-cut", original: false, label: "Cut the track PA after the last session and use a handheld megaphone", changeCost: 4, support: { students: 48, neighbours: 86, pandc: 64 } },
        ],
      },
      {
        id: "track-lockup", title: "Track lock-up", options: [
          { id: "track-lockup-original", original: true, label: "Leave the track gate on a shared padlock after club hours", changeCost: 0, support: { students: 34, neighbours: 50, pandc: 54 } },
          { id: "track-lockup-steward", original: false, label: "Require a P&C steward to lock the track gate before 20:00", changeCost: 2, support: { students: 80, neighbours: 72, pandc: 82 } },
          { id: "track-lockup-timer", original: false, label: "Add a timed lock on the track gate after the last session", changeCost: 3, support: { students: 70, neighbours: 68, pandc: 74 } },
        ],
      },
    ],
  },
  "cricket-club-hours": {
    title: "Cricket club hours: scoring nets, tea room, and lock-up",
    threshold: 70,
    maxChangeCost: 8,
    groups: [
      { id: "students", name: "Students", weight: 4 },
      { id: "neighbours", name: "Neighbours", weight: 3, veto: true },
      { id: "pandc", name: "P&C", weight: 2 },
    ],
    clauses: [
      {
        id: "scoring-nets", title: "Scoring nets", options: [
          { id: "scoring-nets-original", original: true, label: "Keep weekday nets open from 15:00 with no posted net rota", changeCost: 0, support: { students: 28, neighbours: 82, pandc: 70 } },
          { id: "scoring-nets-late", original: false, label: "Open weekday cricket nets at 16:30 with a posted net rota", changeCost: 2, support: { students: 82, neighbours: 56, pandc: 66 } },
          { id: "scoring-nets-weekend", original: false, label: "Hold Saturday morning nets at 08:30 with a booking card", changeCost: 3, support: { students: 76, neighbours: 62, pandc: 64 } },
        ],
      },
      {
        id: "tea-room", title: "Tea room", options: [
          { id: "tea-room-original", original: true, label: "No posted tea-room close time", changeCost: 0, support: { students: 80, neighbours: 24, pandc: 38 } },
          { id: "tea-room-cap", original: false, label: "Close the tea room at 19:00 and keep kettles off the verandah", changeCost: 2, support: { students: 64, neighbours: 78, pandc: 74 } },
          { id: "tea-room-cut", original: false, label: "Serve tea only during innings breaks and retire the urn after stumps", changeCost: 4, support: { students: 46, neighbours: 84, pandc: 62 } },
        ],
      },
      {
        id: "pavilion-lockup", title: "Pavilion lock-up", options: [
          { id: "pavilion-lockup-original", original: true, label: "Leave the pavilion gate on a shared padlock after club hours", changeCost: 0, support: { students: 32, neighbours: 48, pandc: 52 } },
          { id: "pavilion-lockup-steward", original: false, label: "Require a P&C steward to lock the pavilion before 19:30", changeCost: 2, support: { students: 78, neighbours: 70, pandc: 80 } },
          { id: "pavilion-lockup-timer", original: false, label: "Add a timed lock on the pavilion gate after the last session", changeCost: 3, support: { students: 68, neighbours: 66, pandc: 72 } },
        ],
      },
    ],
  },
  "tennis-club-hours": {
    title: "Tennis club hours: court booking, ball machines, and lock-up",
    threshold: 70,
    maxChangeCost: 8,
    groups: [
      { id: "students", name: "Students", weight: 4 },
      { id: "neighbours", name: "Neighbours", weight: 3, veto: true },
      { id: "pandc", name: "P&C", weight: 2 },
    ],
    clauses: [
      {
        id: "court-booking", title: "Court booking", options: [
          { id: "court-booking-original", original: true, label: "Keep weekday tennis booking from 16:00 with no posted court rota", changeCost: 0, support: { students: 26, neighbours: 80, pandc: 68 } },
          { id: "court-booking-late", original: false, label: "Open weekday tennis at 17:00 with a posted court rota", changeCost: 2, support: { students: 80, neighbours: 54, pandc: 64 } },
          { id: "court-booking-weekend", original: false, label: "Hold Sunday morning tennis at 09:00 with a booking card", changeCost: 3, support: { students: 74, neighbours: 60, pandc: 62 } },
        ],
      },
      {
        id: "ball-machines", title: "Ball machines", options: [
          { id: "ball-machines-original", original: true, label: "No posted ball-machine hours", changeCost: 0, support: { students: 78, neighbours: 22, pandc: 36 } },
          { id: "ball-machines-cap", original: false, label: "Stop ball machines at 19:00 and keep them off the street courts", changeCost: 2, support: { students: 62, neighbours: 76, pandc: 72 } },
          { id: "ball-machines-cut", original: false, label: "Use hand-fed drills after 18:00 and retire the ball machines", changeCost: 4, support: { students: 44, neighbours: 82, pandc: 60 } },
        ],
      },
      {
        id: "clubhouse-lockup", title: "Clubhouse lock-up", options: [
          { id: "clubhouse-lockup-original", original: true, label: "Leave the clubhouse gate on a shared padlock after club hours", changeCost: 0, support: { students: 30, neighbours: 46, pandc: 50 } },
          { id: "clubhouse-lockup-steward", original: false, label: "Require a P&C steward to lock the clubhouse before 20:30", changeCost: 2, support: { students: 76, neighbours: 68, pandc: 78 } },
          { id: "clubhouse-lockup-timer", original: false, label: "Add a timed lock on the clubhouse gate after the last session", changeCost: 3, support: { students: 66, neighbours: 64, pandc: 70 } },
        ],
      },
    ],
  },
  "basketball-club-hours": {
    title: "Basketball club hours: hall booking, ball racks, and lock-up",
    threshold: 70,
    maxChangeCost: 8,
    groups: [
      { id: "students", name: "Students", weight: 4 },
      { id: "neighbours", name: "Neighbours", weight: 3, veto: true },
      { id: "pandc", name: "P&C", weight: 2 },
    ],
    clauses: [
      {
        id: "hall-booking", title: "Hall booking", options: [
          { id: "hall-booking-original", original: true, label: "Keep weekday indoor booking from 16:30 with no posted hall rota", changeCost: 0, support: { students: 24, neighbours: 82, pandc: 66 } },
          { id: "hall-booking-late", original: false, label: "Open weekday basketball at 17:30 with a posted hall rota", changeCost: 2, support: { students: 78, neighbours: 52, pandc: 62 } },
          { id: "hall-booking-weekend", original: false, label: "Hold Saturday morning indoor at 08:45 with a booking card", changeCost: 3, support: { students: 72, neighbours: 58, pandc: 60 } },
        ],
      },
      {
        id: "ball-racks", title: "Ball racks", options: [
          { id: "ball-racks-original", original: true, label: "No posted ball-rack hours", changeCost: 0, support: { students: 76, neighbours: 20, pandc: 34 } },
          { id: "ball-racks-cap", original: false, label: "Store ball racks at 19:00 and keep them off the hall floor", changeCost: 2, support: { students: 60, neighbours: 74, pandc: 70 } },
          { id: "ball-racks-cut", original: false, label: "Use handheld ball bags after 18:00 and retire the ball racks", changeCost: 4, support: { students: 42, neighbours: 80, pandc: 58 } },
        ],
      },
      {
        id: "gym-lockup", title: "Gym lock-up", options: [
          { id: "gym-lockup-original", original: true, label: "Leave the gym door on a shared padlock after club hours", changeCost: 0, support: { students: 28, neighbours: 44, pandc: 48 } },
          { id: "gym-lockup-steward", original: false, label: "Require a P&C steward to lock the gym before 20:15", changeCost: 2, support: { students: 74, neighbours: 66, pandc: 76 } },
          { id: "gym-lockup-timer", original: false, label: "Add a timed lock on the gym door after the last session", changeCost: 3, support: { students: 64, neighbours: 62, pandc: 68 } },
        ],
      },
    ],
  },
  "volleyball-club-hours": {
    title: "Volleyball club hours: hall/court booking, net posts, and lock-up",
    threshold: 70,
    maxChangeCost: 8,
    groups: [
      { id: "students", name: "Students", weight: 4 },
      { id: "neighbours", name: "Neighbours", weight: 3, veto: true },
      { id: "pandc", name: "P&C", weight: 2 },
    ],
    clauses: [
      {
        id: "hall-court-booking", title: "Hall/court booking", options: [
          { id: "hall-court-booking-original", original: true, label: "Keep weekday hall/court booking from 15:45 with no posted net rota", changeCost: 0, support: { students: 22, neighbours: 84, pandc: 64 } },
          { id: "hall-court-booking-late", original: false, label: "Open weekday volleyball at 17:15 with a posted net rota", changeCost: 2, support: { students: 76, neighbours: 50, pandc: 60 } },
          { id: "hall-court-booking-weekend", original: false, label: "Hold Saturday morning hall/court at 09:15 with a booking card", changeCost: 3, support: { students: 70, neighbours: 56, pandc: 58 } },
        ],
      },
      {
        id: "net-posts", title: "Net posts", options: [
          { id: "net-posts-original", original: true, label: "No posted net-post hours", changeCost: 0, support: { students: 74, neighbours: 18, pandc: 32 } },
          { id: "net-posts-cap", original: false, label: "Store net posts at 18:45 and keep them off the hall floor", changeCost: 2, support: { students: 58, neighbours: 72, pandc: 68 } },
          { id: "net-posts-cut", original: false, label: "Use handheld nets after 17:45 and retire the net posts", changeCost: 4, support: { students: 40, neighbours: 78, pandc: 56 } },
        ],
      },
      {
        id: "sports-hall-lockup", title: "Sports hall lock-up", options: [
          { id: "sports-hall-lockup-original", original: true, label: "Leave the sports hall door on a shared padlock after club hours", changeCost: 0, support: { students: 26, neighbours: 42, pandc: 46 } },
          { id: "sports-hall-lockup-steward", original: false, label: "Require a P&C steward to lock the sports hall before 20:00", changeCost: 2, support: { students: 72, neighbours: 64, pandc: 74 } },
          { id: "sports-hall-lockup-timer", original: false, label: "Add a timed lock on the sports hall door after the last session", changeCost: 3, support: { students: 62, neighbours: 60, pandc: 66 } },
        ],
      },
    ],
  },
  "soccer-club-hours": {
    title: "Soccer club hours: pitch booking, goal nets, and changing-room lock-up",
    threshold: 70,
    maxChangeCost: 8,
    groups: [
      { id: "students", name: "Students", weight: 4 },
      { id: "neighbours", name: "Neighbours", weight: 3, veto: true },
      { id: "pandc", name: "P&C", weight: 2 },
    ],
    clauses: [
      {
        id: "pitch-booking", title: "Pitch booking", options: [
          { id: "pitch-booking-original", original: true, label: "Keep weekday pitch booking from 16:15 with no posted pitch rota", changeCost: 0, support: { students: 20, neighbours: 86, pandc: 62 } },
          { id: "pitch-booking-late", original: false, label: "Open weekday soccer at 17:45 with a posted pitch rota", changeCost: 2, support: { students: 80, neighbours: 48, pandc: 58 } },
          { id: "pitch-booking-weekend", original: false, label: "Hold Saturday morning pitch at 08:30 with a booking card", changeCost: 3, support: { students: 74, neighbours: 54, pandc: 56 } },
        ],
      },
      {
        id: "goal-nets", title: "Goal nets", options: [
          { id: "goal-nets-original", original: true, label: "No posted goal-net hours", changeCost: 0, support: { students: 78, neighbours: 16, pandc: 30 } },
          { id: "goal-nets-cap", original: false, label: "Store goal nets at 19:15 and keep them off the pitch", changeCost: 2, support: { students: 56, neighbours: 76, pandc: 66 } },
          { id: "goal-nets-cut", original: false, label: "Use handheld training goals after 18:15 and retire the goal nets", changeCost: 4, support: { students: 38, neighbours: 82, pandc: 54 } },
        ],
      },
      {
        id: "changing-room-lockup", title: "Changing-room lock-up", options: [
          { id: "changing-room-lockup-original", original: true, label: "Leave the changing-room door on a shared padlock after club hours", changeCost: 0, support: { students: 24, neighbours: 40, pandc: 44 } },
          { id: "changing-room-lockup-steward", original: false, label: "Require a P&C steward to lock the changing room before 20:45", changeCost: 2, support: { students: 70, neighbours: 62, pandc: 72 } },
          { id: "changing-room-lockup-timer", original: false, label: "Add a timed lock on the changing-room door after the last session", changeCost: 3, support: { students: 60, neighbours: 58, pandc: 64 } },
        ],
      },
    ],
  },
  "hockey-club-hours": {
    title: "Hockey club hours: ice booking, rink boards, and changing-room lock-up",
    threshold: 70,
    maxChangeCost: 8,
    groups: [
      { id: "students", name: "Students", weight: 4 },
      { id: "neighbours", name: "Neighbours", weight: 3, veto: true },
      { id: "pandc", name: "P&C", weight: 2 },
    ],
    clauses: [
      {
        id: "ice-booking", title: "Ice booking", options: [
          { id: "ice-booking-original", original: true, label: "Keep weekday ice booking from 15:30 with no posted rink rota", changeCost: 0, support: { students: 18, neighbours: 88, pandc: 60 } },
          { id: "ice-booking-late", original: false, label: "Open weekday hockey at 17:00 with a posted rink rota", changeCost: 1, support: { students: 82, neighbours: 46, pandc: 56 } },
          { id: "ice-booking-weekend", original: false, label: "Hold Saturday morning ice at 07:45 with a booking card", changeCost: 4, support: { students: 72, neighbours: 52, pandc: 54 } },
        ],
      },
      {
        id: "rink-boards", title: "Rink boards", options: [
          { id: "rink-boards-original", original: true, label: "No posted rink-board hours", changeCost: 0, support: { students: 80, neighbours: 14, pandc: 28 } },
          { id: "rink-boards-cap", original: false, label: "Store rink boards at 18:30 and keep them off the ice", changeCost: 3, support: { students: 54, neighbours: 78, pandc: 64 } },
          { id: "rink-boards-cut", original: false, label: "Use handheld board pads after 17:30 and retire the rink boards", changeCost: 5, support: { students: 36, neighbours: 84, pandc: 52 } },
        ],
      },
      {
        id: "rink-lockup", title: "Rink lock-up", options: [
          { id: "rink-lockup-original", original: true, label: "Leave the rink changing-room door on a shared padlock after club hours", changeCost: 0, support: { students: 22, neighbours: 38, pandc: 42 } },
          { id: "rink-lockup-steward", original: false, label: "Require a P&C steward to lock the rink changing room before 20:00", changeCost: 1, support: { students: 68, neighbours: 60, pandc: 70 } },
          { id: "rink-lockup-timer", original: false, label: "Add a timed lock on the rink changing-room door after the last session", changeCost: 4, support: { students: 58, neighbours: 56, pandc: 62 } },
        ],
      },
    ],
  },
  "rugby-club-hours": {
    title: "Rugby club hours: pitch booking, clubhouse bar, and changing-room lock-up",
    threshold: 70,
    maxChangeCost: 8,
    groups: [
      { id: "students", name: "Students", weight: 4 },
      { id: "neighbours", name: "Neighbours", weight: 3, veto: true },
      { id: "pandc", name: "P&C", weight: 2 },
    ],
    clauses: [
      {
        id: "rugby-pitch-booking", title: "Outdoor pitch booking", options: [
          { id: "rugby-pitch-booking-original", original: true, label: "Keep weekday outdoor pitch booking from 15:45 with no posted pitch rota", changeCost: 0, support: { students: 16, neighbours: 90, pandc: 58 } },
          { id: "rugby-pitch-booking-late", original: false, label: "Open weekday rugby at 17:30 with a posted outdoor pitch rota", changeCost: 2, support: { students: 84, neighbours: 44, pandc: 54 } },
          { id: "rugby-pitch-booking-weekend", original: false, label: "Hold Sunday morning outdoor pitch at 09:15 with a booking card", changeCost: 4, support: { students: 70, neighbours: 50, pandc: 52 } },
        ],
      },
      {
        id: "clubhouse-bar", title: "Clubhouse bar", options: [
          { id: "clubhouse-bar-original", original: true, label: "No posted clubhouse-bar hours", changeCost: 0, support: { students: 76, neighbours: 12, pandc: 26 } },
          { id: "clubhouse-bar-cap", original: false, label: "Close the clubhouse bar at 19:30 and keep drinks inside the clubhouse", changeCost: 1, support: { students: 52, neighbours: 80, pandc: 62 } },
          { id: "clubhouse-bar-cut", original: false, label: "Serve tea only after 18:30 and retire the clubhouse bar", changeCost: 5, support: { students: 34, neighbours: 86, pandc: 50 } },
        ],
      },
      {
        id: "rugby-changing-room-lockup", title: "Changing-room lock-up", options: [
          { id: "rugby-changing-room-lockup-original", original: true, label: "Leave the outdoor changing-room door on a shared padlock after club hours", changeCost: 0, support: { students: 20, neighbours: 36, pandc: 40 } },
          { id: "rugby-changing-room-lockup-steward", original: false, label: "Require a P&C steward to lock the outdoor changing room before 21:15", changeCost: 3, support: { students: 66, neighbours: 58, pandc: 68 } },
          { id: "rugby-changing-room-lockup-timer", original: false, label: "Add a timed lock on the outdoor changing-room door after the last session", changeCost: 2, support: { students: 56, neighbours: 54, pandc: 60 } },
        ],
      },
    ],
  },
  "softball-club-hours": {
    title: "Softball club hours: diamond booking, clubhouse bar, and changing-room lock-up",
    threshold: 70,
    maxChangeCost: 8,
    groups: [
      { id: "students", name: "Students", weight: 4 },
      { id: "neighbours", name: "Neighbours", weight: 3, veto: true },
      { id: "pandc", name: "P&C", weight: 2 },
    ],
    clauses: [
      {
        id: "softball-diamond-booking", title: "Softball diamond booking", options: [
          { id: "softball-diamond-booking-original", original: true, label: "Keep weekday softball diamond booking from 16:00 with no posted diamond rota", changeCost: 0, support: { students: 15, neighbours: 91, pandc: 57 } },
          { id: "softball-diamond-booking-late", original: false, label: "Open weekday softball at 18:15 with a posted diamond rota", changeCost: 2, support: { students: 83, neighbours: 43, pandc: 53 } },
          { id: "softball-diamond-booking-weekend", original: false, label: "Hold Saturday morning diamond at 10:00 with a booking card", changeCost: 4, support: { students: 69, neighbours: 51, pandc: 51 } },
        ],
      },
      {
        id: "softball-clubhouse-bar", title: "Clubhouse bar", options: [
          { id: "softball-clubhouse-bar-original", original: true, label: "No posted softball clubhouse-bar hours", changeCost: 0, support: { students: 77, neighbours: 13, pandc: 27 } },
          { id: "softball-clubhouse-bar-cap", original: false, label: "Close the softball clubhouse bar at 20:00 and keep drinks inside the clubhouse", changeCost: 1, support: { students: 51, neighbours: 81, pandc: 63 } },
          { id: "softball-clubhouse-bar-cut", original: false, label: "Serve tea only after 19:00 and retire the softball clubhouse bar", changeCost: 5, support: { students: 33, neighbours: 87, pandc: 49 } },
        ],
      },
      {
        id: "softball-changing-room-lockup", title: "Changing-room lock-up", options: [
          { id: "softball-changing-room-lockup-original", original: true, label: "Leave the diamond changing-room door on a shared padlock after club hours", changeCost: 0, support: { students: 21, neighbours: 37, pandc: 41 } },
          { id: "softball-changing-room-lockup-steward", original: false, label: "Require a P&C steward to lock the diamond changing room before 21:00", changeCost: 3, support: { students: 67, neighbours: 59, pandc: 69 } },
          { id: "softball-changing-room-lockup-timer", original: false, label: "Add a timed lock on the diamond changing-room door after the last session", changeCost: 2, support: { students: 55, neighbours: 53, pandc: 61 } },
        ],
      },
    ],
  },
  "lacrosse-club-hours": {
    title: "Lacrosse club hours: field booking, clubhouse bar, and changing-room lock-up",
    threshold: 70,
    maxChangeCost: 8,
    groups: [
      { id: "students", name: "Students", weight: 4 },
      { id: "neighbours", name: "Neighbours", weight: 3, veto: true },
      { id: "pandc", name: "P&C", weight: 2 },
    ],
    clauses: [
      {
        id: "lacrosse-field-booking", title: "Lacrosse field booking", options: [
          { id: "lacrosse-field-booking-original", original: true, label: "Keep weekday lacrosse field booking from 16:30 with no posted field rota", changeCost: 0, support: { students: 14, neighbours: 92, pandc: 56 } },
          { id: "lacrosse-field-booking-late", original: false, label: "Open weekday lacrosse at 18:45 with a posted field rota", changeCost: 2, support: { students: 81, neighbours: 42, pandc: 55 } },
          { id: "lacrosse-field-booking-weekend", original: false, label: "Hold Sunday afternoon field at 14:00 with a booking card", changeCost: 4, support: { students: 68, neighbours: 49, pandc: 50 } },
        ],
      },
      {
        id: "lacrosse-clubhouse-bar", title: "Clubhouse bar", options: [
          { id: "lacrosse-clubhouse-bar-original", original: true, label: "No posted lacrosse clubhouse-bar hours", changeCost: 0, support: { students: 78, neighbours: 11, pandc: 25 } },
          { id: "lacrosse-clubhouse-bar-cap", original: false, label: "Close the lacrosse clubhouse bar at 19:45 and keep drinks inside the clubhouse", changeCost: 1, support: { students: 50, neighbours: 82, pandc: 61 } },
          { id: "lacrosse-clubhouse-bar-cut", original: false, label: "Serve tea only after 18:45 and retire the lacrosse clubhouse bar", changeCost: 5, support: { students: 32, neighbours: 88, pandc: 48 } },
        ],
      },
      {
        id: "lacrosse-changing-room-lockup", title: "Changing-room lock-up", options: [
          { id: "lacrosse-changing-room-lockup-original", original: true, label: "Leave the lacrosse field changing-room door on a shared padlock after club hours", changeCost: 0, support: { students: 19, neighbours: 35, pandc: 39 } },
          { id: "lacrosse-changing-room-lockup-steward", original: false, label: "Require a P&C steward to lock the lacrosse field changing room before 21:30", changeCost: 3, support: { students: 65, neighbours: 57, pandc: 71 } },
          { id: "lacrosse-changing-room-lockup-timer", original: false, label: "Add a timed lock on the lacrosse field changing-room door after the last session", changeCost: 2, support: { students: 54, neighbours: 52, pandc: 63 } },
        ],
      },
    ],
  },
  "water-polo-club-hours": {
    title: "Water polo club hours: pool booking, clubhouse bar, and changing-room lock-up",
    threshold: 70,
    maxChangeCost: 8,
    groups: [
      { id: "students", name: "Students", weight: 4 },
      { id: "neighbours", name: "Neighbours", weight: 3, veto: true },
      { id: "pandc", name: "P&C", weight: 2 },
    ],
    clauses: [
      {
        id: "water-polo-pool-booking", title: "Water polo pool booking", options: [
          { id: "water-polo-pool-booking-original", original: true, label: "Keep weekday water polo pool booking from 17:00 with no posted pool rota", changeCost: 0, support: { students: 13, neighbours: 93, pandc: 55 } },
          { id: "water-polo-pool-booking-late", original: false, label: "Open weekday water polo at 19:15 with a posted pool rota", changeCost: 2, support: { students: 80, neighbours: 41, pandc: 52 } },
          { id: "water-polo-pool-booking-weekend", original: false, label: "Hold Saturday evening pool at 18:30 with a booking card", changeCost: 4, support: { students: 67, neighbours: 48, pandc: 49 } },
        ],
      },
      {
        id: "water-polo-clubhouse-bar", title: "Clubhouse bar", options: [
          { id: "water-polo-clubhouse-bar-original", original: true, label: "No posted water polo clubhouse-bar hours", changeCost: 0, support: { students: 79, neighbours: 12, pandc: 26 } },
          { id: "water-polo-clubhouse-bar-cap", original: false, label: "Close the water polo clubhouse bar at 20:30 and keep drinks inside the clubhouse", changeCost: 1, support: { students: 49, neighbours: 83, pandc: 62 } },
          { id: "water-polo-clubhouse-bar-cut", original: false, label: "Serve tea only after 19:15 and retire the water polo clubhouse bar", changeCost: 5, support: { students: 31, neighbours: 89, pandc: 47 } },
        ],
      },
      {
        id: "water-polo-changing-room-lockup", title: "Changing-room lock-up", options: [
          { id: "water-polo-changing-room-lockup-original", original: true, label: "Leave the water polo pool changing-room door on a shared padlock after club hours", changeCost: 0, support: { students: 18, neighbours: 34, pandc: 38 } },
          { id: "water-polo-changing-room-lockup-steward", original: false, label: "Require a P&C steward to lock the water polo pool changing room before 21:45", changeCost: 3, support: { students: 64, neighbours: 56, pandc: 72 } },
          { id: "water-polo-changing-room-lockup-timer", original: false, label: "Add a timed lock on the water polo pool changing-room door after the last session", changeCost: 2, support: { students: 53, neighbours: 51, pandc: 64 } },
        ],
      },
    ],
  },
  "rowing-club-hours": {
    title: "Rowing club hours: pontoon booking, clubhouse bar, and changing-room lock-up",
    threshold: 70,
    maxChangeCost: 8,
    groups: [
      { id: "students", name: "Students", weight: 4 },
      { id: "neighbours", name: "Neighbours", weight: 3, veto: true },
      { id: "pandc", name: "P&C", weight: 2 },
    ],
    clauses: [
      {
        id: "rowing-pontoon-booking", title: "Rowing pontoon booking", options: [
          { id: "rowing-pontoon-booking-original", original: true, label: "Keep weekday rowing pontoon and boat-house booking from 15:30 with no posted pontoon rota", changeCost: 0, support: { students: 12, neighbours: 91, pandc: 53 } },
          { id: "rowing-pontoon-booking-late", original: false, label: "Open weekday rowing at 17:45 with a posted boat-house rota", changeCost: 2, support: { students: 82, neighbours: 39, pandc: 50 } },
          { id: "rowing-pontoon-booking-weekend", original: false, label: "Hold Sunday morning pontoon at 09:15 with a boat-house booking card", changeCost: 4, support: { students: 66, neighbours: 47, pandc: 51 } },
        ],
      },
      {
        id: "rowing-clubhouse-bar", title: "Clubhouse bar", options: [
          { id: "rowing-clubhouse-bar-original", original: true, label: "No posted rowing clubhouse-bar hours", changeCost: 0, support: { students: 77, neighbours: 14, pandc: 28 } },
          { id: "rowing-clubhouse-bar-cap", original: false, label: "Close the rowing clubhouse bar at 19:15 and keep drinks inside the clubhouse", changeCost: 1, support: { students: 47, neighbours: 85, pandc: 60 } },
          { id: "rowing-clubhouse-bar-cut", original: false, label: "Serve tea only after 18:00 and retire the rowing clubhouse bar", changeCost: 5, support: { students: 33, neighbours: 87, pandc: 45 } },
        ],
      },
      {
        id: "rowing-changing-room-lockup", title: "Changing-room lock-up", options: [
          { id: "rowing-changing-room-lockup-original", original: true, label: "Leave the rowing boat-house changing-room door on a shared padlock after club hours", changeCost: 0, support: { students: 16, neighbours: 36, pandc: 40 } },
          { id: "rowing-changing-room-lockup-steward", original: false, label: "Require a P&C steward to lock the rowing boat-house changing room before 20:45", changeCost: 3, support: { students: 62, neighbours: 54, pandc: 74 } },
          { id: "rowing-changing-room-lockup-timer", original: false, label: "Add a timed lock on the rowing boat-house changing-room door after the last session", changeCost: 2, support: { students: 51, neighbours: 49, pandc: 66 } },
        ],
      },
    ],
  },
  "sailing-club-hours": {
    title: "Sailing club hours: jetty booking, clubhouse bar, and changing-room lock-up",
    threshold: 70,
    maxChangeCost: 8,
    groups: [
      { id: "students", name: "Students", weight: 4 },
      { id: "neighbours", name: "Neighbours", weight: 3, veto: true },
      { id: "pandc", name: "P&C", weight: 2 },
    ],
    clauses: [
      {
        id: "sailing-jetty-booking", title: "Sailing jetty booking", options: [
          { id: "sailing-jetty-booking-original", original: true, label: "Keep weekday sailing jetty and yacht-club booking from 16:00 with no posted jetty rota", changeCost: 0, support: { students: 11, neighbours: 90, pandc: 54 } },
          { id: "sailing-jetty-booking-late", original: false, label: "Open weekday sailing at 18:15 with a posted yacht-club rota", changeCost: 2, support: { students: 83, neighbours: 38, pandc: 49 } },
          { id: "sailing-jetty-booking-weekend", original: false, label: "Hold Saturday morning jetty at 08:45 with a yacht-club booking card", changeCost: 4, support: { students: 65, neighbours: 46, pandc: 52 } },
        ],
      },
      {
        id: "sailing-clubhouse-bar", title: "Clubhouse bar", options: [
          { id: "sailing-clubhouse-bar-original", original: true, label: "No posted sailing clubhouse-bar hours", changeCost: 0, support: { students: 76, neighbours: 15, pandc: 27 } },
          { id: "sailing-clubhouse-bar-cap", original: false, label: "Close the sailing clubhouse bar at 20:00 and keep drinks inside the clubhouse", changeCost: 1, support: { students: 46, neighbours: 84, pandc: 59 } },
          { id: "sailing-clubhouse-bar-cut", original: false, label: "Serve tea only after 18:30 and retire the sailing clubhouse bar", changeCost: 5, support: { students: 34, neighbours: 86, pandc: 44 } },
        ],
      },
      {
        id: "sailing-changing-room-lockup", title: "Changing-room lock-up", options: [
          { id: "sailing-changing-room-lockup-original", original: true, label: "Leave the sailing yacht-club changing-room door on a shared padlock after club hours", changeCost: 0, support: { students: 17, neighbours: 37, pandc: 39 } },
          { id: "sailing-changing-room-lockup-steward", original: false, label: "Require a P&C steward to lock the sailing yacht-club changing room before 21:15", changeCost: 3, support: { students: 61, neighbours: 53, pandc: 73 } },
          { id: "sailing-changing-room-lockup-timer", original: false, label: "Add a timed lock on the sailing yacht-club changing-room door after the last session", changeCost: 2, support: { students: 50, neighbours: 48, pandc: 65 } },
        ],
      },
    ],
  },
  "canoeing-club-hours": {
    title: "Canoeing club hours: canoe-shed booking, clubhouse bar, and changing-room lock-up",
    threshold: 70,
    maxChangeCost: 8,
    groups: [
      { id: "students", name: "Students", weight: 4 },
      { id: "neighbours", name: "Neighbours", weight: 3, veto: true },
      { id: "pandc", name: "P&C", weight: 2 },
    ],
    clauses: [
      {
        id: "canoe-shed-booking", title: "Canoe shed booking", options: [
          { id: "canoe-shed-booking-original", original: true, label: "Keep weekday canoe shed and paddle-pontoon booking from 15:15 with no posted canoe-shed rota", changeCost: 0, support: { students: 10, neighbours: 92, pandc: 56 } },
          { id: "canoe-shed-booking-late", original: false, label: "Open weekday canoeing at 17:00 with a posted paddle-pontoon rota", changeCost: 2, support: { students: 81, neighbours: 40, pandc: 51 } },
          { id: "canoe-shed-booking-weekend", original: false, label: "Hold Saturday afternoon paddle pontoon at 13:30 with a canoe-shed booking card", changeCost: 4, support: { students: 68, neighbours: 45, pandc: 50 } },
        ],
      },
      {
        id: "canoeing-clubhouse-bar", title: "Clubhouse bar", options: [
          { id: "canoeing-clubhouse-bar-original", original: true, label: "No posted canoeing clubhouse-bar hours", changeCost: 0, support: { students: 78, neighbours: 13, pandc: 29 } },
          { id: "canoeing-clubhouse-bar-cap", original: false, label: "Close the canoeing clubhouse bar at 19:45 and keep drinks inside the clubhouse", changeCost: 1, support: { students: 45, neighbours: 82, pandc: 61 } },
          { id: "canoeing-clubhouse-bar-cut", original: false, label: "Serve tea only after 17:45 and retire the canoeing clubhouse bar", changeCost: 5, support: { students: 32, neighbours: 88, pandc: 46 } },
        ],
      },
      {
        id: "canoeing-changing-room-lockup", title: "Changing-room lock-up", options: [
          { id: "canoeing-changing-room-lockup-original", original: true, label: "Leave the canoe-shed changing-room door on a shared padlock after club hours", changeCost: 0, support: { students: 15, neighbours: 35, pandc: 41 } },
          { id: "canoeing-changing-room-lockup-steward", original: false, label: "Require a P&C steward to lock the canoe-shed changing room before 20:30", changeCost: 3, support: { students: 63, neighbours: 55, pandc: 71 } },
          { id: "canoeing-changing-room-lockup-timer", original: false, label: "Add a timed lock on the canoe-shed changing-room door after the last session", changeCost: 2, support: { students: 52, neighbours: 47, pandc: 63 } },
        ],
      },
    ],
  },
  "kayaking-club-hours": {
    title: "Kayaking club hours: whitewater booking, slalom bar, and spraydeck lock-up",
    threshold: 70,
    maxChangeCost: 8,
    groups: [
      { id: "students", name: "Students", weight: 4 },
      { id: "neighbours", name: "Neighbours", weight: 3, veto: true },
      { id: "pandc", name: "P&C", weight: 2 },
    ],
    clauses: [
      {
        id: "whitewater-booking", title: "Whitewater booking", options: [
          { id: "whitewater-booking-original", original: true, label: "Keep weekday whitewater booking from 14:30 with no posted whitewater rota", changeCost: 0, support: { students: 9, neighbours: 94, pandc: 55 } },
          { id: "whitewater-booking-late", original: false, label: "Open weekday kayaking at 16:45 with a posted whitewater rota", changeCost: 2, support: { students: 84, neighbours: 37, pandc: 48 } },
          { id: "whitewater-booking-weekend", original: false, label: "Hold Sunday morning whitewater at 07:45 with a slalom booking card", changeCost: 4, support: { students: 69, neighbours: 44, pandc: 53 } },
        ],
      },
      {
        id: "kayaking-slalom-bar", title: "Slalom bar hours", options: [
          { id: "kayaking-slalom-bar-original", original: true, label: "No posted kayaking slalom-bar hours", changeCost: 0, support: { students: 75, neighbours: 16, pandc: 25 } },
          { id: "kayaking-slalom-bar-cap", original: false, label: "Close the kayaking slalom bar at 18:45 and keep drinks inside the slalom hut", changeCost: 1, support: { students: 48, neighbours: 80, pandc: 58 } },
          { id: "kayaking-slalom-bar-cut", original: false, label: "Serve tea only after 17:15 and retire the kayaking slalom bar", changeCost: 5, support: { students: 30, neighbours: 90, pandc: 43 } },
        ],
      },
      {
        id: "kayaking-spraydeck-lockup", title: "Spraydeck lock-up", options: [
          { id: "kayaking-spraydeck-lockup-original", original: true, label: "Leave the spraydeck store door on a shared padlock after club hours", changeCost: 0, support: { students: 14, neighbours: 38, pandc: 37 } },
          { id: "kayaking-spraydeck-lockup-steward", original: false, label: "Require a P&C steward to lock the spraydeck store before 19:50", changeCost: 3, support: { students: 60, neighbours: 52, pandc: 75 } },
          { id: "kayaking-spraydeck-lockup-timer", original: false, label: "Add a timed lock on the spraydeck store after the last session", changeCost: 2, support: { students: 49, neighbours: 50, pandc: 67 } },
        ],
      },
    ],
  },
  "dragon-boat-club-hours": {
    title: "Dragon boat club hours: dragon-boat staging booking, drum bar, and paddle-box lock-up",
    threshold: 70,
    maxChangeCost: 8,
    groups: [
      { id: "students", name: "Students", weight: 5 },
      { id: "neighbours", name: "Neighbours", weight: 4, veto: true },
      { id: "pandc", name: "P&C", weight: 7 },
    ],
    clauses: [
      {
        id: "dragon-boat-staging-booking", title: "Dragon-boat staging booking", options: [
          { id: "dragon-boat-staging-booking-original", original: true, label: "Keep weekday dragon-boat staging from 13:10 with no posted drum-seat rota", changeCost: 0, support: { students: 8, neighbours: 90, pandc: 57 } },
          { id: "dragon-boat-staging-booking-late", original: false, label: "Open weekday dragon-boat staging at 18:20 with a posted drum-seat rota", changeCost: 2, support: { students: 86, neighbours: 34, pandc: 46 } },
          { id: "dragon-boat-staging-booking-weekend", original: false, label: "Hold Saturday morning dragon-boat staging at 08:20 with a drum-seat booking card", changeCost: 4, support: { students: 71, neighbours: 42, pandc: 54 } },
        ],
      },
      {
        id: "dragon-boat-drum-bar", title: "Drum bar hours", options: [
          { id: "dragon-boat-drum-bar-original", original: true, label: "No posted dragon-boat drum-bar hours", changeCost: 0, support: { students: 73, neighbours: 18, pandc: 27 } },
          { id: "dragon-boat-drum-bar-cap", original: false, label: "Close the dragon-boat drum bar at 20:10 and keep drinks inside the drum hut", changeCost: 1, support: { students: 46, neighbours: 78, pandc: 59 } },
          { id: "dragon-boat-drum-bar-cut", original: false, label: "Serve tea only after 16:20 and retire the dragon-boat drum bar", changeCost: 5, support: { students: 28, neighbours: 89, pandc: 41 } },
        ],
      },
      {
        id: "dragon-boat-paddle-box-lockup", title: "Paddle-box lock-up", options: [
          { id: "dragon-boat-paddle-box-lockup-original", original: true, label: "Leave the paddle-box door on a shared padlock after club hours", changeCost: 0, support: { students: 13, neighbours: 33, pandc: 39 } },
          { id: "dragon-boat-paddle-box-lockup-steward", original: false, label: "Require a P&C steward to lock the paddle-box before 21:05", changeCost: 3, support: { students: 58, neighbours: 53, pandc: 76 } },
          { id: "dragon-boat-paddle-box-lockup-timer", original: false, label: "Add a timed lock on the paddle-box after the last dragon-boat session", changeCost: 2, support: { students: 47, neighbours: 51, pandc: 68 } },
        ],
      },
    ],
  },
  "surf-club-hours": {
    title: "Surf club hours: surf-club staging booking, clubhouse bar, and board-bag lock-up",
    threshold: 70,
    maxChangeCost: 8,
    groups: [
      { id: "students", name: "Students", weight: 6 },
      { id: "neighbours", name: "Neighbours", weight: 5, veto: true },
      { id: "pandc", name: "P&C", weight: 8 },
    ],
    clauses: [
      {
        id: "surf-club-staging-booking", title: "Surf-club staging booking", options: [
          { id: "surf-club-staging-booking-original", original: true, label: "Keep weekday surf-club staging from 12:40 with no posted board-rack rota", changeCost: 0, support: { students: 7, neighbours: 91, pandc: 56 } },
          { id: "surf-club-staging-booking-late", original: false, label: "Open weekday surf-club staging at 17:35 with a posted board-rack rota", changeCost: 2, support: { students: 85, neighbours: 35, pandc: 47 } },
          { id: "surf-club-staging-booking-weekend", original: false, label: "Hold Sunday morning surf-club staging at 09:10 with a board-rack booking card", changeCost: 4, support: { students: 70, neighbours: 43, pandc: 55 } },
        ],
      },
      {
        id: "surf-club-clubhouse-bar", title: "Clubhouse bar hours", options: [
          { id: "surf-club-clubhouse-bar-original", original: true, label: "No posted surf-club clubhouse-bar hours", changeCost: 0, support: { students: 72, neighbours: 17, pandc: 26 } },
          { id: "surf-club-clubhouse-bar-cap", original: false, label: "Close the surf-club clubhouse bar at 19:25 and keep drinks inside the clubhouse", changeCost: 1, support: { students: 45, neighbours: 79, pandc: 58 } },
          { id: "surf-club-clubhouse-bar-cut", original: false, label: "Serve tea only after 15:40 and retire the surf-club clubhouse bar", changeCost: 5, support: { students: 27, neighbours: 88, pandc: 40 } },
        ],
      },
      {
        id: "surf-club-board-bag-lockup", title: "Board-bag lock-up", options: [
          { id: "surf-club-board-bag-lockup-original", original: true, label: "Leave the board-bag door on a shared padlock after club hours", changeCost: 0, support: { students: 12, neighbours: 32, pandc: 38 } },
          { id: "surf-club-board-bag-lockup-steward", original: false, label: "Require a P&C steward to lock the board-bag store before 20:40", changeCost: 3, support: { students: 59, neighbours: 54, pandc: 77 } },
          { id: "surf-club-board-bag-lockup-timer", original: false, label: "Add a timed lock on the board-bag store after the last surf-club session", changeCost: 2, support: { students: 48, neighbours: 52, pandc: 69 } },
        ],
      },
    ],
  },
  "triathlon-club-hours": {
    title: "Triathlon club hours: triathlon staging booking, transition-area hours, and bike-bag lock-up",
    threshold: 70,
    maxChangeCost: 8,
    groups: [
      { id: "students", name: "Students", weight: 7 },
      { id: "neighbours", name: "Neighbours", weight: 6, veto: true },
      { id: "pandc", name: "P&C", weight: 9 },
    ],
    clauses: [
      {
        id: "triathlon-staging-booking", title: "Triathlon staging booking", options: [
          { id: "triathlon-staging-booking-original", original: true, label: "Keep weekday triathlon staging from 11:20 with no posted transition-rack rota", changeCost: 0, support: { students: 6, neighbours: 93, pandc: 58 } },
          { id: "triathlon-staging-booking-late", original: false, label: "Open weekday triathlon staging at 16:50 with a posted transition-rack rota", changeCost: 2, support: { students: 87, neighbours: 33, pandc: 45 } },
          { id: "triathlon-staging-booking-weekend", original: false, label: "Hold Saturday morning triathlon staging at 07:20 with a transition-rack booking card", changeCost: 4, support: { students: 72, neighbours: 41, pandc: 53 } },
        ],
      },
      {
        id: "triathlon-transition-area", title: "Transition-area hours", options: [
          { id: "triathlon-transition-area-original", original: true, label: "No posted triathlon transition-area hours", changeCost: 0, support: { students: 71, neighbours: 19, pandc: 28 } },
          { id: "triathlon-transition-area-cap", original: false, label: "Close the triathlon transition area at 18:15 and keep drinks inside the transition tent", changeCost: 1, support: { students: 44, neighbours: 81, pandc: 60 } },
          { id: "triathlon-transition-area-cut", original: false, label: "Serve tea only after 14:50 and retire the triathlon transition-area drinks", changeCost: 5, support: { students: 26, neighbours: 86, pandc: 42 } },
        ],
      },
      {
        id: "triathlon-bike-bag-lockup", title: "Bike-bag lock-up", options: [
          { id: "triathlon-bike-bag-lockup-original", original: true, label: "Leave the bike-bag door on a shared padlock after club hours", changeCost: 0, support: { students: 11, neighbours: 31, pandc: 36 } },
          { id: "triathlon-bike-bag-lockup-steward", original: false, label: "Require a P&C steward to lock the bike-bag store before 19:20", changeCost: 3, support: { students: 58, neighbours: 55, pandc: 75 } },
          { id: "triathlon-bike-bag-lockup-timer", original: false, label: "Add a timed lock on the bike-bag store after the last triathlon session", changeCost: 2, support: { students: 47, neighbours: 50, pandc: 67 } },
        ],
      },
    ],
  },
  "cycling-club-hours": {
    title: "Cycling club hours: velodrome staging booking, cafe hours, and bike-box lock-up",
    threshold: 70,
    maxChangeCost: 8,
    groups: [
      { id: "students", name: "Students", weight: 8 },
      { id: "neighbours", name: "Neighbours", weight: 7, veto: true },
      { id: "pandc", name: "P&C", weight: 10 },
    ],
    clauses: [
      {
        id: "cycling-staging-booking", title: "Velodrome staging booking", options: [
          { id: "cycling-staging-booking-original", original: true, label: "Keep weekday velodrome staging from 10:05 with no posted bike-rack rota", changeCost: 0, support: { students: 5, neighbours: 92, pandc: 59 } },
          { id: "cycling-staging-booking-late", original: false, label: "Open weekday velodrome staging at 17:10 with a posted bike-rack rota", changeCost: 2, support: { students: 88, neighbours: 32, pandc: 44 } },
          { id: "cycling-staging-booking-weekend", original: false, label: "Hold Sunday morning velodrome staging at 08:40 with a bike-rack booking card", changeCost: 4, support: { students: 73, neighbours: 40, pandc: 52 } },
        ],
      },
      {
        id: "cycling-cafe", title: "Cafe hours", options: [
          { id: "cycling-cafe-original", original: true, label: "No posted cycling cafe hours", changeCost: 0, support: { students: 70, neighbours: 18, pandc: 29 } },
          { id: "cycling-cafe-cap", original: false, label: "Close the cycling cafe at 19:05 and keep drinks inside the velodrome cafe", changeCost: 1, support: { students: 43, neighbours: 82, pandc: 61 } },
          { id: "cycling-cafe-cut", original: false, label: "Serve tea only after 13:55 and retire the cycling cafe drinks", changeCost: 5, support: { students: 25, neighbours: 85, pandc: 41 } },
        ],
      },
      {
        id: "cycling-bike-box-lockup", title: "Bike-box lock-up", options: [
          { id: "cycling-bike-box-lockup-original", original: true, label: "Leave the bike-box door on a shared padlock after club hours", changeCost: 0, support: { students: 10, neighbours: 30, pandc: 35 } },
          { id: "cycling-bike-box-lockup-steward", original: false, label: "Require a P&C steward to lock the bike-box store before 20:15", changeCost: 3, support: { students: 57, neighbours: 56, pandc: 76 } },
          { id: "cycling-bike-box-lockup-timer", original: false, label: "Add a timed lock on the bike-box store after the last cycling session", changeCost: 2, support: { students: 46, neighbours: 49, pandc: 66 } },
        ],
      },
    ],
  },
  "mountain-bike-club-hours": {
    title: "Mountain bike club hours: downhill staging booking, trail cafe hours, and helmet-box lock-up",
    threshold: 70,
    maxChangeCost: 8,
    groups: [
      { id: "students", name: "Students", weight: 9 },
      { id: "neighbours", name: "Neighbours", weight: 8, veto: true },
      { id: "pandc", name: "P&C", weight: 11 },
    ],
    clauses: [
      {
        id: "mountain-bike-staging-booking", title: "Downhill staging booking", options: [
          { id: "mountain-bike-staging-booking-original", original: true, label: "Keep weekday downhill staging from 09:35 with no posted trail-gate rota", changeCost: 0, support: { students: 4, neighbours: 91, pandc: 60 } },
          { id: "mountain-bike-staging-booking-late", original: false, label: "Open weekday downhill staging at 16:25 with a posted trail-gate rota", changeCost: 2, support: { students: 89, neighbours: 31, pandc: 43 } },
          { id: "mountain-bike-staging-booking-weekend", original: false, label: "Hold Saturday morning downhill staging at 07:50 with a trail-gate booking card", changeCost: 4, support: { students: 74, neighbours: 39, pandc: 51 } },
        ],
      },
      {
        id: "mountain-bike-trail-cafe", title: "Trail cafe hours", options: [
          { id: "mountain-bike-trail-cafe-original", original: true, label: "No posted mountain-bike trail cafe hours", changeCost: 0, support: { students: 69, neighbours: 17, pandc: 30 } },
          { id: "mountain-bike-trail-cafe-cap", original: false, label: "Close the trail cafe at 18:40 and keep drinks inside the downhill hut", changeCost: 1, support: { students: 42, neighbours: 83, pandc: 62 } },
          { id: "mountain-bike-trail-cafe-cut", original: false, label: "Serve tea only after 15:10 and retire the trail cafe drinks", changeCost: 5, support: { students: 24, neighbours: 87, pandc: 40 } },
        ],
      },
      {
        id: "mountain-bike-helmet-box-lockup", title: "Helmet-box lock-up", options: [
          { id: "mountain-bike-helmet-box-lockup-original", original: true, label: "Leave the helmet-box door on a shared padlock after club hours", changeCost: 0, support: { students: 9, neighbours: 29, pandc: 34 } },
          { id: "mountain-bike-helmet-box-lockup-steward", original: false, label: "Require a P&C steward to lock the helmet-box store before 19:40", changeCost: 3, support: { students: 56, neighbours: 57, pandc: 77 } },
          { id: "mountain-bike-helmet-box-lockup-timer", original: false, label: "Add a timed lock on the helmet-box store after the last downhill session", changeCost: 2, support: { students: 45, neighbours: 48, pandc: 65 } },
        ],
      },
    ],
  },
  "bmx-club-hours": {
    title: "BMX club hours: pump-track booking, start-gate hours, and pad-box lock-up",
    threshold: 70,
    maxChangeCost: 8,
    groups: [
      { id: "students", name: "Students", weight: 10 },
      { id: "neighbours", name: "Neighbours", weight: 9, veto: true },
      { id: "pandc", name: "P&C", weight: 12 },
    ],
    clauses: [
      {
        id: "bmx-pump-track-booking", title: "Pump-track booking", options: [
          { id: "bmx-pump-track-booking-original", original: true, label: "Keep weekday pump-track from 11:20 with no posted start-gate rota", changeCost: 0, support: { students: 3, neighbours: 90, pandc: 61 } },
          { id: "bmx-pump-track-booking-late", original: false, label: "Open weekday pump-track at 18:05 with a posted start-gate rota", changeCost: 2, support: { students: 90, neighbours: 30, pandc: 42 } },
          { id: "bmx-pump-track-booking-weekend", original: false, label: "Hold Sunday morning pump-track at 09:15 with a start-gate booking card", changeCost: 4, support: { students: 75, neighbours: 38, pandc: 50 } },
        ],
      },
      {
        id: "bmx-start-gate", title: "Start-gate hours", options: [
          { id: "bmx-start-gate-original", original: true, label: "No posted start-gate hours", changeCost: 0, support: { students: 68, neighbours: 16, pandc: 31 } },
          { id: "bmx-start-gate-cap", original: false, label: "Close start-gate at 19:50 and keep marshals at the pump-track hut", changeCost: 1, support: { students: 41, neighbours: 84, pandc: 63 } },
          { id: "bmx-start-gate-cut", original: false, label: "Serve marshals only after 14:25", changeCost: 5, support: { students: 23, neighbours: 88, pandc: 39 } },
        ],
      },
      {
        id: "bmx-pad-box-lockup", title: "Pad-box lock-up", options: [
          { id: "bmx-pad-box-lockup-original", original: true, label: "Leave the pad-box door on a shared padlock after club hours", changeCost: 0, support: { students: 8, neighbours: 28, pandc: 33 } },
          { id: "bmx-pad-box-lockup-steward", original: false, label: "Require a P&C steward to lock the pad-box store before 20:05", changeCost: 3, support: { students: 55, neighbours: 58, pandc: 78 } },
          { id: "bmx-pad-box-lockup-timer", original: false, label: "Add a timed lock on the pad-box store after the last BMX session", changeCost: 2, support: { students: 44, neighbours: 47, pandc: 64 } },
        ],
      },
    ],
  },
  "cyclo-cross-club-hours": {
    title: "Cyclo-cross club hours: cyclo-cross course booking, start-grid hours, and pit-box lock-up",
    threshold: 70,
    maxChangeCost: 8,
    groups: [
      { id: "students", name: "Students", weight: 11 },
      { id: "neighbours", name: "Neighbours", weight: 10, veto: true },
      { id: "pandc", name: "P&C", weight: 13 },
    ],
    clauses: [
      {
        id: "cyclo-cross-course-booking", title: "Cyclo-cross course booking", options: [
          { id: "cyclo-cross-course-booking-original", original: true, label: "Keep weekday cyclo-cross course from 10:40 with no posted start-grid rota", changeCost: 0, support: { students: 2, neighbours: 89, pandc: 62 } },
          { id: "cyclo-cross-course-booking-late", original: false, label: "Open weekday cyclo-cross course at 16:50 with a posted start-grid rota", changeCost: 2, support: { students: 91, neighbours: 29, pandc: 41 } },
          { id: "cyclo-cross-course-booking-weekend", original: false, label: "Hold Saturday morning cyclo-cross course at 08:05 with a start-grid booking card", changeCost: 4, support: { students: 76, neighbours: 37, pandc: 49 } },
        ],
      },
      {
        id: "cyclo-cross-start-grid", title: "Start-grid hours", options: [
          { id: "cyclo-cross-start-grid-original", original: true, label: "No posted start-grid hours", changeCost: 0, support: { students: 67, neighbours: 15, pandc: 32 } },
          { id: "cyclo-cross-start-grid-cap", original: false, label: "Close start-grid at 18:15 and keep marshals at the cyclo-cross hut", changeCost: 1, support: { students: 40, neighbours: 85, pandc: 64 } },
          { id: "cyclo-cross-start-grid-cut", original: false, label: "Serve marshals only after 13:30", changeCost: 5, support: { students: 22, neighbours: 89, pandc: 38 } },
        ],
      },
      {
        id: "cyclo-cross-pit-box-lockup", title: "Pit-box lock-up", options: [
          { id: "cyclo-cross-pit-box-lockup-original", original: true, label: "Leave the pit-box door on a shared padlock after club hours", changeCost: 0, support: { students: 7, neighbours: 27, pandc: 32 } },
          { id: "cyclo-cross-pit-box-lockup-steward", original: false, label: "Require a P&C steward to lock the pit-box store before 19:55", changeCost: 3, support: { students: 54, neighbours: 59, pandc: 79 } },
          { id: "cyclo-cross-pit-box-lockup-timer", original: false, label: "Add a timed lock on the pit-box store after the last cyclo-cross session", changeCost: 2, support: { students: 43, neighbours: 46, pandc: 63 } },
        ],
      },
    ],
  },
  "track-cycling-club-hours": {
    title: "Track cycling club hours: sprint track booking, timing-hut hours, and wheel-box lock-up",
    threshold: 70,
    maxChangeCost: 8,
    groups: [
      { id: "students", name: "Students", weight: 12 },
      { id: "neighbours", name: "Neighbours", weight: 11, veto: true },
      { id: "pandc", name: "P&C", weight: 14 },
    ],
    clauses: [
      {
        id: "track-cycling-sprint-track-booking", title: "Sprint track booking", options: [
          { id: "track-cycling-sprint-track-booking-original", original: true, label: "Keep weekday sprint track from 09:50 with no posted timing-hut rota", changeCost: 0, support: { students: 1, neighbours: 88, pandc: 63 } },
          { id: "track-cycling-sprint-track-booking-late", original: false, label: "Open weekday sprint track at 17:35 with a posted timing-hut rota", changeCost: 2, support: { students: 92, neighbours: 28, pandc: 40 } },
          { id: "track-cycling-sprint-track-booking-weekend", original: false, label: "Hold Sunday morning sprint track at 07:25 with a timing-hut booking card", changeCost: 4, support: { students: 77, neighbours: 36, pandc: 48 } },
        ],
      },
      {
        id: "track-cycling-timing-hut", title: "Timing-hut hours", options: [
          { id: "track-cycling-timing-hut-original", original: true, label: "No posted timing-hut hours", changeCost: 0, support: { students: 66, neighbours: 14, pandc: 33 } },
          { id: "track-cycling-timing-hut-cap", original: false, label: "Close timing-hut at 20:25 and keep commissaires at the sprint track hut", changeCost: 1, support: { students: 39, neighbours: 86, pandc: 65 } },
          { id: "track-cycling-timing-hut-cut", original: false, label: "Serve commissaires only after 12:45", changeCost: 5, support: { students: 21, neighbours: 90, pandc: 37 } },
        ],
      },
      {
        id: "track-cycling-wheel-box-lockup", title: "Wheel-box lock-up", options: [
          { id: "track-cycling-wheel-box-lockup-original", original: true, label: "Leave the wheel-box door on a shared padlock after club hours", changeCost: 0, support: { students: 6, neighbours: 26, pandc: 31 } },
          { id: "track-cycling-wheel-box-lockup-steward", original: false, label: "Require a P&C steward to lock the wheel-box store before 21:10", changeCost: 3, support: { students: 53, neighbours: 60, pandc: 80 } },
          { id: "track-cycling-wheel-box-lockup-timer", original: false, label: "Add a timed lock on the wheel-box store after the last track cycling session", changeCost: 2, support: { students: 42, neighbours: 45, pandc: 62 } },
        ],
      },
    ],
  },
  "gravel-cycling-club-hours": {
    title: "Gravel cycling club hours: gravel course booking, feed-zone hours, and drop-bag lock-up",
    threshold: 70,
    maxChangeCost: 8,
    groups: [
      { id: "students", name: "Students", weight: 13 },
      { id: "neighbours", name: "Neighbours", weight: 12, veto: true },
      { id: "pandc", name: "P&C", weight: 15 },
    ],
    clauses: [
      {
        id: "gravel-cycling-course-booking", title: "Gravel course booking", options: [
          { id: "gravel-cycling-course-booking-original", original: true, label: "Keep weekday gravel course from 09:10 with no posted feed-zone rota", changeCost: 0, support: { students: 3, neighbours: 87, pandc: 64 } },
          { id: "gravel-cycling-course-booking-late", original: false, label: "Open weekday gravel course at 16:20 with a posted feed-zone rota", changeCost: 2, support: { students: 90, neighbours: 27, pandc: 39 } },
          { id: "gravel-cycling-course-booking-weekend", original: false, label: "Hold Saturday morning gravel course at 08:40 with a feed-zone booking card", changeCost: 4, support: { students: 75, neighbours: 35, pandc: 47 } },
        ],
      },
      {
        id: "gravel-cycling-feed-zone", title: "Feed-zone hours", options: [
          { id: "gravel-cycling-feed-zone-original", original: true, label: "No posted feed-zone hours", changeCost: 0, support: { students: 65, neighbours: 13, pandc: 34 } },
          { id: "gravel-cycling-feed-zone-cap", original: false, label: "Close feed-zone at 19:05 and keep marshals at the gravel hut", changeCost: 1, support: { students: 38, neighbours: 87, pandc: 66 } },
          { id: "gravel-cycling-feed-zone-cut", original: false, label: "Serve marshals only after 13:10", changeCost: 5, support: { students: 20, neighbours: 91, pandc: 36 } },
        ],
      },
      {
        id: "gravel-cycling-drop-bag-lockup", title: "Drop-bag lock-up", options: [
          { id: "gravel-cycling-drop-bag-lockup-original", original: true, label: "Leave the drop-bag door on a shared padlock after club hours", changeCost: 0, support: { students: 5, neighbours: 25, pandc: 30 } },
          { id: "gravel-cycling-drop-bag-lockup-steward", original: false, label: "Require a P&C steward to lock the drop-bag store before 20:40", changeCost: 3, support: { students: 52, neighbours: 61, pandc: 81 } },
          { id: "gravel-cycling-drop-bag-lockup-timer", original: false, label: "Add a timed lock on the drop-bag store after the last gravel cycling session", changeCost: 2, support: { students: 41, neighbours: 44, pandc: 61 } },
        ],
      },
    ],
  },
  "road-cycling-club-hours": {
    title: "Road cycling club hours: road course booking, feed-station hours, and wheel-bag lock-up",
    threshold: 70,
    maxChangeCost: 8,
    groups: [
      { id: "students", name: "Students", weight: 14 },
      { id: "neighbours", name: "Neighbours", weight: 13, veto: true },
      { id: "pandc", name: "P&C", weight: 16 },
    ],
    clauses: [
      {
        id: "road-cycling-course-booking", title: "Road course booking", options: [
          { id: "road-cycling-course-booking-original", original: true, label: "Keep weekday road course from 08:25 with no posted feed-station rota", changeCost: 0, support: { students: 4, neighbours: 86, pandc: 65 } },
          { id: "road-cycling-course-booking-late", original: false, label: "Open weekday road course at 17:55 with a posted feed-station rota", changeCost: 2, support: { students: 89, neighbours: 26, pandc: 38 } },
          { id: "road-cycling-course-booking-weekend", original: false, label: "Hold Sunday morning road course at 07:40 with a feed-station booking card", changeCost: 4, support: { students: 74, neighbours: 34, pandc: 46 } },
        ],
      },
      {
        id: "road-cycling-feed-station", title: "Feed-station hours", options: [
          { id: "road-cycling-feed-station-original", original: true, label: "No posted feed-station hours", changeCost: 0, support: { students: 64, neighbours: 12, pandc: 35 } },
          { id: "road-cycling-feed-station-cap", original: false, label: "Close feed-station at 20:50 and keep soigneurs at the road hut", changeCost: 1, support: { students: 37, neighbours: 88, pandc: 67 } },
          { id: "road-cycling-feed-station-cut", original: false, label: "Serve soigneurs only after 12:20", changeCost: 5, support: { students: 19, neighbours: 92, pandc: 35 } },
        ],
      },
      {
        id: "road-cycling-wheel-bag-lockup", title: "Wheel-bag lock-up", options: [
          { id: "road-cycling-wheel-bag-lockup-original", original: true, label: "Leave the wheel-bag door on a shared padlock after club hours", changeCost: 0, support: { students: 4, neighbours: 24, pandc: 29 } },
          { id: "road-cycling-wheel-bag-lockup-steward", original: false, label: "Require a P&C steward to lock the wheel-bag store before 21:25", changeCost: 3, support: { students: 51, neighbours: 62, pandc: 82 } },
          { id: "road-cycling-wheel-bag-lockup-timer", original: false, label: "Add a timed lock on the wheel-bag store after the last road cycling session", changeCost: 2, support: { students: 40, neighbours: 43, pandc: 60 } },
        ],
      },
    ],
  },
  "criterium-cycling-club-hours": {
    title: "Criterium cycling club hours: criterium course booking, pit-lane hours, and number-board lock-up",
    threshold: 70,
    maxChangeCost: 8,
    groups: [
      { id: "students", name: "Students", weight: 15 },
      { id: "neighbours", name: "Neighbours", weight: 14, veto: true },
      { id: "pandc", name: "P&C", weight: 17 },
    ],
    clauses: [
      {
        id: "criterium-cycling-course-booking", title: "Criterium course booking", options: [
          { id: "criterium-cycling-course-booking-original", original: true, label: "Keep weekday criterium course from 09:35 with no posted pit-lane rota", changeCost: 0, support: { students: 5, neighbours: 85, pandc: 66 } },
          { id: "criterium-cycling-course-booking-late", original: false, label: "Open weekday criterium course at 18:05 with a posted pit-lane rota", changeCost: 2, support: { students: 88, neighbours: 25, pandc: 37 } },
          { id: "criterium-cycling-course-booking-weekend", original: false, label: "Hold Saturday morning criterium course at 08:10 with a pit-lane booking card", changeCost: 4, support: { students: 73, neighbours: 33, pandc: 45 } },
        ],
      },
      {
        id: "criterium-cycling-pit-lane", title: "Pit-lane hours", options: [
          { id: "criterium-cycling-pit-lane-original", original: true, label: "No posted pit-lane hours", changeCost: 0, support: { students: 63, neighbours: 11, pandc: 36 } },
          { id: "criterium-cycling-pit-lane-cap", original: false, label: "Close pit-lane at 19:20 and keep commissaires at the circuit hut", changeCost: 1, support: { students: 36, neighbours: 89, pandc: 68 } },
          { id: "criterium-cycling-pit-lane-cut", original: false, label: "Serve commissaires only after 13:25", changeCost: 5, support: { students: 18, neighbours: 93, pandc: 34 } },
        ],
      },
      {
        id: "criterium-cycling-number-board-lockup", title: "Number-board lock-up", options: [
          { id: "criterium-cycling-number-board-lockup-original", original: true, label: "Leave the number-board door on a shared padlock after club hours", changeCost: 0, support: { students: 3, neighbours: 23, pandc: 28 } },
          { id: "criterium-cycling-number-board-lockup-steward", original: false, label: "Require a P&C steward to lock the number-board store before 20:55", changeCost: 3, support: { students: 50, neighbours: 63, pandc: 83 } },
          { id: "criterium-cycling-number-board-lockup-timer", original: false, label: "Add a timed lock on the number-board store after the last criterium cycling session", changeCost: 2, support: { students: 39, neighbours: 42, pandc: 59 } },
        ],
      },
    ],
  },
  "time-trial-cycling-club-hours": {
    title: "Time-trial cycling club hours: time-trial course booking, start-ramp hours, and timing-chip lock-up",
    threshold: 70,
    maxChangeCost: 8,
    groups: [
      { id: "students", name: "Students", weight: 16 },
      { id: "neighbours", name: "Neighbours", weight: 13, veto: true },
      { id: "pandc", name: "P&C", weight: 18 },
    ],
    clauses: [
      {
        id: "time-trial-cycling-course-booking", title: "Time-trial course booking", options: [
          { id: "time-trial-cycling-course-booking-original", original: true, label: "Keep weekday time-trial course from 09:40 with no posted start-ramp rota", changeCost: 0, support: { students: 6, neighbours: 84, pandc: 65 } },
          { id: "time-trial-cycling-course-booking-late", original: false, label: "Open weekday time-trial course at 18:15 with a posted start-ramp rota", changeCost: 2, support: { students: 87, neighbours: 24, pandc: 36 } },
          { id: "time-trial-cycling-course-booking-weekend", original: false, label: "Hold Saturday morning time-trial course at 08:15 with a start-ramp booking card", changeCost: 4, support: { students: 72, neighbours: 32, pandc: 44 } },
        ],
      },
      {
        id: "time-trial-cycling-start-ramp", title: "Start-ramp hours", options: [
          { id: "time-trial-cycling-start-ramp-original", original: true, label: "No posted start-ramp hours", changeCost: 0, support: { students: 62, neighbours: 10, pandc: 35 } },
          { id: "time-trial-cycling-start-ramp-cap", original: false, label: "Close start-ramp at 19:25 and keep timekeepers at the start-ramp hut", changeCost: 1, support: { students: 35, neighbours: 88, pandc: 67 } },
          { id: "time-trial-cycling-start-ramp-cut", original: false, label: "Serve timekeepers only after 13:30", changeCost: 5, support: { students: 17, neighbours: 92, pandc: 33 } },
        ],
      },
      {
        id: "time-trial-cycling-timing-chip-lockup", title: "Timing-chip lock-up", options: [
          { id: "time-trial-cycling-timing-chip-lockup-original", original: true, label: "Leave the timing-chip door on a shared padlock after club hours", changeCost: 0, support: { students: 2, neighbours: 22, pandc: 27 } },
          { id: "time-trial-cycling-timing-chip-lockup-steward", original: false, label: "Require a P&C steward to lock the timing-chip store before 21:00", changeCost: 3, support: { students: 49, neighbours: 64, pandc: 84 } },
          { id: "time-trial-cycling-timing-chip-lockup-timer", original: false, label: "Add a timed lock on the timing-chip store after the last time-trial cycling session", changeCost: 2, support: { students: 38, neighbours: 41, pandc: 58 } },
        ],
      },
    ],
  },
  "hill-climb-cycling-club-hours": {
    title: "Hill-climb cycling club hours: hill-climb course booking, summit-marshal hours, and climb-chip lock-up",
    threshold: 70,
    maxChangeCost: 8,
    groups: [
      { id: "students", name: "Students", weight: 17 },
      { id: "neighbours", name: "Neighbours", weight: 14, veto: true },
      { id: "pandc", name: "P&C", weight: 19 },
    ],
    clauses: [
      {
        id: "hill-climb-cycling-course-booking", title: "Hill-climb course booking", options: [
          { id: "hill-climb-cycling-course-booking-original", original: true, label: "Keep weekday hill-climb course from 09:45 with no posted summit-marshal rota", changeCost: 0, support: { students: 7, neighbours: 83, pandc: 64 } },
          { id: "hill-climb-cycling-course-booking-late", original: false, label: "Open weekday hill-climb course at 18:25 with a posted summit-marshal rota", changeCost: 2, support: { students: 86, neighbours: 23, pandc: 35 } },
          { id: "hill-climb-cycling-course-booking-weekend", original: false, label: "Hold Saturday morning hill-climb course at 08:20 with a summit-marshal booking card", changeCost: 4, support: { students: 71, neighbours: 31, pandc: 43 } },
        ],
      },
      {
        id: "hill-climb-cycling-summit-marshal", title: "Summit-marshal hours", options: [
          { id: "hill-climb-cycling-summit-marshal-original", original: true, label: "No posted summit-marshal hours", changeCost: 0, support: { students: 61, neighbours: 9, pandc: 34 } },
          { id: "hill-climb-cycling-summit-marshal-cap", original: false, label: "Close summit-marshal hours at 19:30 and keep timekeepers at the summit-marshal hut", changeCost: 1, support: { students: 34, neighbours: 87, pandc: 66 } },
          { id: "hill-climb-cycling-summit-marshal-cut", original: false, label: "Serve timekeepers only after 13:35", changeCost: 5, support: { students: 16, neighbours: 91, pandc: 32 } },
        ],
      },
      {
        id: "hill-climb-cycling-climb-chip-lockup", title: "Climb-chip lock-up", options: [
          { id: "hill-climb-cycling-climb-chip-lockup-original", original: true, label: "Leave the climb-chip door on a shared padlock after club hours", changeCost: 0, support: { students: 1, neighbours: 21, pandc: 26 } },
          { id: "hill-climb-cycling-climb-chip-lockup-steward", original: false, label: "Require a P&C steward to lock the climb-chip store before 21:05", changeCost: 3, support: { students: 48, neighbours: 65, pandc: 85 } },
          { id: "hill-climb-cycling-climb-chip-lockup-timer", original: false, label: "Add a timed lock on the climb-chip store after the last hill-climb cycling session", changeCost: 2, support: { students: 37, neighbours: 40, pandc: 57 } },
        ],
      },
    ],
  },
  "keirin-cycling-club-hours": {
    title: "Keirin cycling club hours: keirin course booking, derny-pacer hours, and keirin-chip lock-up",
    threshold: 70,
    maxChangeCost: 8,
    groups: [
      { id: "students", name: "Students", weight: 18 },
      { id: "neighbours", name: "Neighbours", weight: 15, veto: true },
      { id: "pandc", name: "P&C", weight: 20 },
    ],
    clauses: [
      {
        id: "keirin-cycling-course-booking", title: "Keirin course booking", options: [
          { id: "keirin-cycling-course-booking-original", original: true, label: "Keep weekday keirin course from 09:50 with no posted derny-pacer rota", changeCost: 0, support: { students: 8, neighbours: 82, pandc: 63 } },
          { id: "keirin-cycling-course-booking-late", original: false, label: "Open weekday keirin course at 18:35 with a posted derny-pacer rota", changeCost: 2, support: { students: 85, neighbours: 22, pandc: 34 } },
          { id: "keirin-cycling-course-booking-weekend", original: false, label: "Hold Saturday morning keirin course at 08:25 with a derny-pacer booking card", changeCost: 4, support: { students: 70, neighbours: 30, pandc: 42 } },
        ],
      },
      {
        id: "keirin-cycling-derny-pacer", title: "Derny-pacer hours", options: [
          { id: "keirin-cycling-derny-pacer-original", original: true, label: "No posted derny-pacer hours", changeCost: 0, support: { students: 60, neighbours: 8, pandc: 33 } },
          { id: "keirin-cycling-derny-pacer-cap", original: false, label: "Close derny-pacer hours at 19:40 and keep pacer crew at the derny-pacer shed", changeCost: 1, support: { students: 33, neighbours: 86, pandc: 65 } },
          { id: "keirin-cycling-derny-pacer-cut", original: false, label: "Serve pacer crew only after 13:45", changeCost: 5, support: { students: 15, neighbours: 90, pandc: 31 } },
        ],
      },
      {
        id: "keirin-cycling-keirin-chip-lockup", title: "Keirin-chip lock-up", options: [
          { id: "keirin-cycling-keirin-chip-lockup-original", original: true, label: "Leave the keirin-chip door on a shared padlock after club hours", changeCost: 0, support: { students: 1, neighbours: 20, pandc: 25 } },
          { id: "keirin-cycling-keirin-chip-lockup-steward", original: false, label: "Require a P&C steward to lock the keirin-chip store before 21:15", changeCost: 3, support: { students: 47, neighbours: 66, pandc: 86 } },
          { id: "keirin-cycling-keirin-chip-lockup-timer", original: false, label: "Add a timed lock on the keirin-chip store after the last keirin cycling session", changeCost: 2, support: { students: 36, neighbours: 39, pandc: 56 } },
        ],
      },
    ],
  },
  "madison-cycling-club-hours": {
    title: "Madison cycling club hours: madison course booking, handsling hours, and pairing-board lock-up",
    threshold: 70,
    maxChangeCost: 8,
    groups: [
      { id: "students", name: "Students", weight: 19 },
      { id: "neighbours", name: "Neighbours", weight: 16, veto: true },
      { id: "pandc", name: "P&C", weight: 21 },
    ],
    clauses: [
      {
        id: "madison-cycling-course-booking", title: "Madison course booking", options: [
          { id: "madison-cycling-course-booking-original", original: true, label: "Keep weekday madison course from 10:05 with no posted handsling rota", changeCost: 0, support: { students: 9, neighbours: 81, pandc: 62 } },
          { id: "madison-cycling-course-booking-late", original: false, label: "Open weekday madison course at 18:50 with a posted handsling rota", changeCost: 2, support: { students: 84, neighbours: 21, pandc: 33 } },
          { id: "madison-cycling-course-booking-weekend", original: false, label: "Hold Saturday morning madison course at 08:40 with a handsling booking card", changeCost: 4, support: { students: 69, neighbours: 29, pandc: 41 } },
        ],
      },
      {
        id: "madison-cycling-handsling", title: "Handsling hours", options: [
          { id: "madison-cycling-handsling-original", original: true, label: "No posted handsling hours", changeCost: 0, support: { students: 59, neighbours: 7, pandc: 32 } },
          { id: "madison-cycling-handsling-cap", original: false, label: "Close handsling hours at 19:55 and keep pairing crew at the handsling shed", changeCost: 1, support: { students: 32, neighbours: 85, pandc: 64 } },
          { id: "madison-cycling-handsling-cut", original: false, label: "Serve pairing crew only after 14:00", changeCost: 5, support: { students: 14, neighbours: 89, pandc: 30 } },
        ],
      },
      {
        id: "madison-cycling-pairing-board-lockup", title: "Pairing-board lock-up", options: [
          { id: "madison-cycling-pairing-board-lockup-original", original: true, label: "Leave the pairing-board door on a shared padlock after club hours", changeCost: 0, support: { students: 1, neighbours: 19, pandc: 24 } },
          { id: "madison-cycling-pairing-board-lockup-steward", original: false, label: "Require a P&C steward to lock the pairing-board store before 21:30", changeCost: 3, support: { students: 46, neighbours: 67, pandc: 87 } },
          { id: "madison-cycling-pairing-board-lockup-timer", original: false, label: "Add a timed lock on the pairing-board store after the last madison cycling session", changeCost: 2, support: { students: 35, neighbours: 38, pandc: 55 } },
        ],
      },
    ],
  },
  "omnium-cycling-club-hours": {
    title: "Omnium cycling club hours: omnium course booking, flying-200 hours, and tempo-board lock-up",
    threshold: 70,
    maxChangeCost: 8,
    groups: [
      { id: "students", name: "Students", weight: 20 },
      { id: "neighbours", name: "Neighbours", weight: 17, veto: true },
      { id: "pandc", name: "P&C", weight: 22 },
    ],
    clauses: [
      {
        id: "omnium-cycling-course-booking", title: "Omnium course booking", options: [
          { id: "omnium-cycling-course-booking-original", original: true, label: "Keep weekday omnium course from 10:20 with no posted flying-200 rota", changeCost: 0, support: { students: 10, neighbours: 80, pandc: 61 } },
          { id: "omnium-cycling-course-booking-late", original: false, label: "Open weekday omnium course at 19:05 with a posted flying-200 rota", changeCost: 2, support: { students: 83, neighbours: 20, pandc: 32 } },
          { id: "omnium-cycling-course-booking-weekend", original: false, label: "Hold Saturday morning omnium course at 08:55 with a flying-200 booking card", changeCost: 4, support: { students: 68, neighbours: 28, pandc: 40 } },
        ],
      },
      {
        id: "omnium-cycling-flying-200", title: "Flying-200 hours", options: [
          { id: "omnium-cycling-flying-200-original", original: true, label: "No posted flying-200 hours", changeCost: 0, support: { students: 58, neighbours: 6, pandc: 31 } },
          { id: "omnium-cycling-flying-200-cap", original: false, label: "Close flying-200 hours at 20:10 and keep tempo crew at the flying-200 shed", changeCost: 1, support: { students: 31, neighbours: 84, pandc: 63 } },
          { id: "omnium-cycling-flying-200-cut", original: false, label: "Serve tempo crew only after 14:15", changeCost: 5, support: { students: 13, neighbours: 88, pandc: 29 } },
        ],
      },
      {
        id: "omnium-cycling-tempo-board-lockup", title: "Tempo-board lock-up", options: [
          { id: "omnium-cycling-tempo-board-lockup-original", original: true, label: "Leave the tempo-board door on a shared padlock after club hours", changeCost: 0, support: { students: 1, neighbours: 18, pandc: 23 } },
          { id: "omnium-cycling-tempo-board-lockup-steward", original: false, label: "Require a P&C steward to lock the tempo-board store before 21:45", changeCost: 3, support: { students: 45, neighbours: 68, pandc: 88 } },
          { id: "omnium-cycling-tempo-board-lockup-timer", original: false, label: "Add a timed lock on the tempo-board store after the last omnium cycling session", changeCost: 2, support: { students: 34, neighbours: 37, pandc: 54 } },
        ],
      },
    ],
  },

  "points-race-cycling-club-hours": {
    title: "Points-race cycling club hours: points-race course booking, bell-lap hours, and prime-board lock-up",
    threshold: 70,
    maxChangeCost: 8,
    groups: [
      { id: "students", name: "Students", weight: 21 },
      { id: "neighbours", name: "Neighbours", weight: 18, veto: true },
      { id: "pandc", name: "P&C", weight: 23 },
    ],
    clauses: [
      {
        id: "points-race-cycling-course-booking", title: "Points-race course booking", options: [
          { id: "points-race-cycling-course-booking-original", original: true, label: "Keep weekday points-race course from 10:30 with no posted points-sprint rota", changeCost: 0, support: { students: 11, neighbours: 79, pandc: 60 } },
          { id: "points-race-cycling-course-booking-late", original: false, label: "Open weekday points-race course at 19:15 with a posted points-sprint rota", changeCost: 2, support: { students: 82, neighbours: 21, pandc: 33 } },
          { id: "points-race-cycling-course-booking-weekend", original: false, label: "Hold Saturday morning points-race course at 09:05 with a points-sprint booking card", changeCost: 4, support: { students: 67, neighbours: 29, pandc: 41 } },
        ],
      },
      {
        id: "points-race-cycling-bell-lap", title: "Bell-lap hours", options: [
          { id: "points-race-cycling-bell-lap-original", original: true, label: "No posted bell-lap hours", changeCost: 0, support: { students: 57, neighbours: 7, pandc: 32 } },
          { id: "points-race-cycling-bell-lap-cap", original: false, label: "Close bell-lap hours at 20:20 and keep bell crew at the bell-lap shed", changeCost: 1, support: { students: 32, neighbours: 83, pandc: 64 } },
          { id: "points-race-cycling-bell-lap-cut", original: false, label: "Serve bell crew only after 14:25", changeCost: 5, support: { students: 14, neighbours: 87, pandc: 30 } },
        ],
      },
      {
        id: "points-race-cycling-prime-board-lockup", title: "Prime-board lock-up", options: [
          { id: "points-race-cycling-prime-board-lockup-original", original: true, label: "Leave the prime-board door on a shared padlock after club hours", changeCost: 0, support: { students: 2, neighbours: 19, pandc: 24 } },
          { id: "points-race-cycling-prime-board-lockup-steward", original: false, label: "Require a P&C steward to lock the prime-board store before 21:50", changeCost: 3, support: { students: 44, neighbours: 69, pandc: 89 } },
          { id: "points-race-cycling-prime-board-lockup-timer", original: false, label: "Add a timed lock on the prime-board store after the last points-race cycling session", changeCost: 2, support: { students: 33, neighbours: 36, pandc: 55 } },
        ],
      },
    ],
  },

  "scratch-cycling-club-hours": {
    title: "Scratch cycling club hours: scratch-bunch rota, bunch-finish hours, and scratch-chip lock-up",
    threshold: 70,
    maxChangeCost: 8,
    groups: [
      { id: "students", name: "Students", weight: 22 },
      { id: "neighbours", name: "Neighbours", weight: 19, veto: true },
      { id: "pandc", name: "P&C", weight: 24 },
    ],
    clauses: [
      {
        id: "scratch-cycling-bunch-rota", title: "Scratch-bunch rota", options: [
          { id: "scratch-cycling-bunch-rota-original", original: true, label: "Keep weekday scratch-bunch from 10:40 with no posted bunch-finish card", changeCost: 0, support: { students: 12, neighbours: 78, pandc: 59 } },
          { id: "scratch-cycling-bunch-rota-late", original: false, label: "Open weekday scratch-bunch at 19:25 with a posted bunch-finish card", changeCost: 2, support: { students: 81, neighbours: 22, pandc: 34 } },
          { id: "scratch-cycling-bunch-rota-weekend", original: false, label: "Hold Saturday morning scratch-bunch at 09:15 with a bunch-finish booking card", changeCost: 4, support: { students: 66, neighbours: 30, pandc: 42 } },
        ],
      },
      {
        id: "scratch-cycling-bunch-finish", title: "Bunch-finish hours", options: [
          { id: "scratch-cycling-bunch-finish-original", original: true, label: "No posted bunch-finish hours", changeCost: 0, support: { students: 56, neighbours: 8, pandc: 33 } },
          { id: "scratch-cycling-bunch-finish-cap", original: false, label: "Close bunch-finish hours at 20:30 and keep bunch crew at the scratch-chip shed", changeCost: 1, support: { students: 33, neighbours: 82, pandc: 65 } },
          { id: "scratch-cycling-bunch-finish-cut", original: false, label: "Serve bunch crew only after 14:35", changeCost: 5, support: { students: 15, neighbours: 86, pandc: 31 } },
        ],
      },
      {
        id: "scratch-cycling-scratch-chip-lockup", title: "Scratch-chip lock-up", options: [
          { id: "scratch-cycling-scratch-chip-lockup-original", original: true, label: "Leave the scratch-chip door on a shared padlock after club hours", changeCost: 0, support: { students: 3, neighbours: 20, pandc: 25 } },
          { id: "scratch-cycling-scratch-chip-lockup-steward", original: false, label: "Require a P&C steward to lock the scratch-chip store before 22:00", changeCost: 3, support: { students: 43, neighbours: 70, pandc: 88 } },
          { id: "scratch-cycling-scratch-chip-lockup-timer", original: false, label: "Add a timed lock on the scratch-chip store after the last scratch cycling session", changeCost: 2, support: { students: 32, neighbours: 37, pandc: 56 } },
        ],
      },
    ],
  },

  "individual-pursuit-cycling-club-hours": {
    title: "Individual-pursuit cycling club hours: pursuit-line rota, catch-bell hours, and pursuit-chip lock-up",
    threshold: 70,
    maxChangeCost: 8,
    groups: [
      { id: "students", name: "Students", weight: 23 },
      { id: "neighbours", name: "Neighbours", weight: 19, veto: true },
      { id: "pandc", name: "P&C", weight: 25 },
    ],
    clauses: [
      {
        id: "individual-pursuit-cycling-pursuit-line", title: "Pursuit-line rota", options: [
          { id: "individual-pursuit-cycling-pursuit-line-original", original: true, label: "Keep weekday pursuit-line from 10:50 with no posted catch-bell card", changeCost: 0, support: { students: 13, neighbours: 77, pandc: 58 } },
          { id: "individual-pursuit-cycling-pursuit-line-late", original: false, label: "Open weekday pursuit-line at 19:35 with a posted catch-bell card", changeCost: 2, support: { students: 80, neighbours: 23, pandc: 35 } },
          { id: "individual-pursuit-cycling-pursuit-line-weekend", original: false, label: "Hold Saturday morning pursuit-line at 09:25 with a catch-bell booking card", changeCost: 4, support: { students: 65, neighbours: 31, pandc: 43 } },
        ],
      },
      {
        id: "individual-pursuit-cycling-catch-bell", title: "Catch-bell hours", options: [
          { id: "individual-pursuit-cycling-catch-bell-original", original: true, label: "No posted catch-bell hours", changeCost: 0, support: { students: 55, neighbours: 9, pandc: 34 } },
          { id: "individual-pursuit-cycling-catch-bell-cap", original: false, label: "Close catch-bell hours at 20:40 and keep pursuit crew at the pursuit-chip shed", changeCost: 1, support: { students: 34, neighbours: 81, pandc: 66 } },
          { id: "individual-pursuit-cycling-catch-bell-cut", original: false, label: "Serve pursuit crew only after 14:45", changeCost: 5, support: { students: 16, neighbours: 85, pandc: 32 } },
        ],
      },
      {
        id: "individual-pursuit-cycling-pursuit-chip-lockup", title: "Pursuit-chip lock-up", options: [
          { id: "individual-pursuit-cycling-pursuit-chip-lockup-original", original: true, label: "Leave the pursuit-chip door on a shared padlock after club hours", changeCost: 0, support: { students: 4, neighbours: 21, pandc: 26 } },
          { id: "individual-pursuit-cycling-pursuit-chip-lockup-steward", original: false, label: "Require a P&C steward to lock the pursuit-chip store before 22:10", changeCost: 3, support: { students: 42, neighbours: 71, pandc: 87 } },
          { id: "individual-pursuit-cycling-pursuit-chip-lockup-timer", original: false, label: "Add a timed lock on the pursuit-chip store after the last individual-pursuit cycling session", changeCost: 2, support: { students: 31, neighbours: 38, pandc: 55 } },
        ],
      },
    ],
  },
  "team-pursuit-cycling-club-hours": {
    title: "Team-pursuit cycling club hours: team-pursuit-rota, changeover-bell hours, and quartet-board lock-up",
    threshold: 70,
    maxChangeCost: 8,
    groups: [
      { id: "students", name: "Students", weight: 24 },
      { id: "neighbours", name: "Neighbours", weight: 19, veto: true },
      { id: "pandc", name: "P&C", weight: 26 },
    ],
    clauses: [
      {
        id: "team-pursuit-cycling-team-pursuit-rota", title: "Team-pursuit-rota", options: [
          { id: "team-pursuit-cycling-team-pursuit-rota-original", original: true, label: "Keep weekday team-pursuit-rota from 11:00 with no posted changeover-bell card", changeCost: 0, support: { students: 14, neighbours: 76, pandc: 57 } },
          { id: "team-pursuit-cycling-team-pursuit-rota-late", original: false, label: "Open weekday team-pursuit-rota at 19:45 with a posted changeover-bell card", changeCost: 2, support: { students: 79, neighbours: 24, pandc: 36 } },
          { id: "team-pursuit-cycling-team-pursuit-rota-weekend", original: false, label: "Hold Saturday morning team-pursuit-rota at 09:35 with a changeover-bell booking card", changeCost: 4, support: { students: 64, neighbours: 32, pandc: 44 } },
        ],
      },
      {
        id: "team-pursuit-cycling-changeover-bell", title: "Changeover-bell hours", options: [
          { id: "team-pursuit-cycling-changeover-bell-original", original: true, label: "No posted changeover-bell hours", changeCost: 0, support: { students: 54, neighbours: 10, pandc: 35 } },
          { id: "team-pursuit-cycling-changeover-bell-cap", original: false, label: "Close changeover-bell hours at 20:50 and keep changeover crew at the quartet-board shed", changeCost: 1, support: { students: 35, neighbours: 80, pandc: 67 } },
          { id: "team-pursuit-cycling-changeover-bell-cut", original: false, label: "Serve changeover crew only after 14:55", changeCost: 5, support: { students: 17, neighbours: 84, pandc: 33 } },
        ],
      },
      {
        id: "team-pursuit-cycling-quartet-board-lockup", title: "Quartet-board lock-up", options: [
          { id: "team-pursuit-cycling-quartet-board-lockup-original", original: true, label: "Leave the quartet-board door on a shared padlock after club hours", changeCost: 0, support: { students: 5, neighbours: 22, pandc: 27 } },
          { id: "team-pursuit-cycling-quartet-board-lockup-steward", original: false, label: "Require a P&C steward to lock the quartet-board store before 22:20", changeCost: 3, support: { students: 41, neighbours: 72, pandc: 86 } },
          { id: "team-pursuit-cycling-quartet-board-lockup-timer", original: false, label: "Add a timed lock on the quartet-board store after the last team-pursuit cycling session", changeCost: 2, support: { students: 30, neighbours: 39, pandc: 54 } },
        ],
      },
    ],
  },
  "team-sprint-cycling-club-hours": {
    title: "Team-sprint cycling club hours: start-gate, flying-relay hours, and trio-board lock-up",
    threshold: 70,
    maxChangeCost: 8,
    groups: [
      { id: "students", name: "Students", weight: 25 },
      { id: "neighbours", name: "Neighbours", weight: 19, veto: true },
      { id: "pandc", name: "P&C", weight: 27 },
    ],
    clauses: [
      {
        id: "team-sprint-cycling-start-gate", title: "Start-gate", options: [
          { id: "team-sprint-cycling-start-gate-original", original: true, label: "Keep weekday start-gate from 11:10 with no posted flying-relay card", changeCost: 0, support: { students: 15, neighbours: 75, pandc: 58 } },
          { id: "team-sprint-cycling-start-gate-late", original: false, label: "Open weekday start-gate at 19:55 with a posted flying-relay card", changeCost: 2, support: { students: 80, neighbours: 23, pandc: 37 } },
          { id: "team-sprint-cycling-start-gate-weekend", original: false, label: "Hold Saturday morning start-gate at 09:45 with a flying-relay booking card", changeCost: 4, support: { students: 65, neighbours: 31, pandc: 45 } },
        ],
      },
      {
        id: "team-sprint-cycling-flying-relay", title: "Flying-relay hours", options: [
          { id: "team-sprint-cycling-flying-relay-original", original: true, label: "No posted flying-relay hours", changeCost: 0, support: { students: 55, neighbours: 11, pandc: 36 } },
          { id: "team-sprint-cycling-flying-relay-cap", original: false, label: "Close flying-relay hours at 21:00 and keep relay crew at the trio-board shed", changeCost: 1, support: { students: 36, neighbours: 81, pandc: 66 } },
          { id: "team-sprint-cycling-flying-relay-cut", original: false, label: "Serve relay crew only after 15:05", changeCost: 5, support: { students: 18, neighbours: 83, pandc: 34 } },
        ],
      },
      {
        id: "team-sprint-cycling-trio-board-lockup", title: "Trio-board lock-up", options: [
          { id: "team-sprint-cycling-trio-board-lockup-original", original: true, label: "Leave the trio-board door on a shared padlock after club hours", changeCost: 0, support: { students: 6, neighbours: 21, pandc: 28 } },
          { id: "team-sprint-cycling-trio-board-lockup-steward", original: false, label: "Require a P&C steward to lock the trio-board store before 22:30", changeCost: 3, support: { students: 42, neighbours: 71, pandc: 85 } },
          { id: "team-sprint-cycling-trio-board-lockup-timer", original: false, label: "Add a timed lock on the trio-board store after the last team-sprint cycling session", changeCost: 2, support: { students: 31, neighbours: 38, pandc: 53 } },
        ],
      },
    ],
  },
  "first-aid-cycling-club-hours": {
    title: "First-aid cycling club hours: treatment-tent, ice-pack-rota hours, and triage-board lock-up",
    threshold: 70,
    maxChangeCost: 8,
    groups: [
      { id: "students", name: "Students", weight: 26 },
      { id: "neighbours", name: "Neighbours", weight: 19, veto: true },
      { id: "pandc", name: "P&C", weight: 28 },
    ],
    clauses: [
      {
        id: "first-aid-cycling-treatment-tent", title: "Treatment-tent", options: [
          { id: "first-aid-cycling-treatment-tent-original", original: true, label: "Keep weekday treatment-tent from 11:20 with no posted ice-pack-rota card", changeCost: 0, support: { students: 16, neighbours: 74, pandc: 59 } },
          { id: "first-aid-cycling-treatment-tent-late", original: false, label: "Open weekday treatment-tent at 20:05 with a posted ice-pack-rota card", changeCost: 2, support: { students: 81, neighbours: 22, pandc: 38 } },
          { id: "first-aid-cycling-treatment-tent-weekend", original: false, label: "Hold Saturday morning treatment-tent at 09:55 with an ice-pack-rota booking card", changeCost: 4, support: { students: 66, neighbours: 30, pandc: 46 } },
        ],
      },
      {
        id: "first-aid-cycling-ice-pack-rota", title: "Ice-pack-rota hours", options: [
          { id: "first-aid-cycling-ice-pack-rota-original", original: true, label: "No posted ice-pack-rota hours", changeCost: 0, support: { students: 56, neighbours: 12, pandc: 37 } },
          { id: "first-aid-cycling-ice-pack-rota-cap", original: false, label: "Close ice-pack-rota hours at 21:10 and keep ice-pack crew at the triage-board shed", changeCost: 1, support: { students: 37, neighbours: 82, pandc: 65 } },
          { id: "first-aid-cycling-ice-pack-rota-cut", original: false, label: "Serve ice-pack crew only after 15:15", changeCost: 5, support: { students: 19, neighbours: 82, pandc: 35 } },
        ],
      },
      {
        id: "first-aid-cycling-triage-board-lockup", title: "Triage-board lock-up", options: [
          { id: "first-aid-cycling-triage-board-lockup-original", original: true, label: "Leave the triage-board door on a shared padlock after club hours", changeCost: 0, support: { students: 7, neighbours: 20, pandc: 29 } },
          { id: "first-aid-cycling-triage-board-lockup-steward", original: false, label: "Require a P&C steward to lock the triage-board store before 22:40", changeCost: 3, support: { students: 43, neighbours: 70, pandc: 84 } },
          { id: "first-aid-cycling-triage-board-lockup-timer", original: false, label: "Add a timed lock on the triage-board store after the last first-aid cycling session", changeCost: 2, support: { students: 32, neighbours: 37, pandc: 52 } },
        ],
      },
    ],
  },
  "feed-zone-cycling-club-hours": {
    title: "Feed-zone cycling club hours: musette-line, sticky-bottle hours, and bottle-hand-up lock-up",
    threshold: 70,
    maxChangeCost: 8,
    groups: [
      { id: "students", name: "Students", weight: 27 },
      { id: "neighbours", name: "Neighbours", weight: 19, veto: true },
      { id: "pandc", name: "P&C", weight: 29 },
    ],
    clauses: [
      {
        id: "feed-zone-cycling-musette-line", title: "Musette-line", options: [
          { id: "feed-zone-cycling-musette-line-original", original: true, label: "Keep weekday musette-line from 11:30 with no posted sticky-bottle card", changeCost: 0, support: { students: 17, neighbours: 73, pandc: 60 } },
          { id: "feed-zone-cycling-musette-line-late", original: false, label: "Open weekday musette-line at 20:15 with a posted sticky-bottle card", changeCost: 2, support: { students: 82, neighbours: 21, pandc: 39 } },
          { id: "feed-zone-cycling-musette-line-weekend", original: false, label: "Hold Saturday morning musette-line at 10:05 with a sticky-bottle booking card", changeCost: 4, support: { students: 67, neighbours: 29, pandc: 47 } },
        ],
      },
      {
        id: "feed-zone-cycling-sticky-bottle", title: "Sticky-bottle hours", options: [
          { id: "feed-zone-cycling-sticky-bottle-original", original: true, label: "No posted sticky-bottle hours", changeCost: 0, support: { students: 57, neighbours: 13, pandc: 38 } },
          { id: "feed-zone-cycling-sticky-bottle-cap", original: false, label: "Close sticky-bottle hours at 21:20 and keep bottle crew at the bottle-hand-up shed", changeCost: 1, support: { students: 38, neighbours: 83, pandc: 64 } },
          { id: "feed-zone-cycling-sticky-bottle-cut", original: false, label: "Serve bottle crew only after 15:25", changeCost: 5, support: { students: 20, neighbours: 81, pandc: 36 } },
        ],
      },
      {
        id: "feed-zone-cycling-bottle-hand-up-lockup", title: "Bottle-hand-up lock-up", options: [
          { id: "feed-zone-cycling-bottle-hand-up-lockup-original", original: true, label: "Leave the bottle-hand-up door on a shared padlock after club hours", changeCost: 0, support: { students: 8, neighbours: 19, pandc: 30 } },
          { id: "feed-zone-cycling-bottle-hand-up-lockup-steward", original: false, label: "Require a P&C steward to lock the bottle-hand-up store before 22:50", changeCost: 3, support: { students: 44, neighbours: 69, pandc: 83 } },
          { id: "feed-zone-cycling-bottle-hand-up-lockup-timer", original: false, label: "Add a timed lock on the bottle-hand-up store after the last feed-zone cycling session", changeCost: 2, support: { students: 33, neighbours: 36, pandc: 51 } },
        ],
      },
    ],
  },
  "lead-out-cycling-club-hours": {
    title: "Lead-out cycling club hours: train-line, last-rider hours, and sprinter-launch lock-up",
    threshold: 70,
    maxChangeCost: 8,
    groups: [
      { id: "students", name: "Students", weight: 28 },
      { id: "neighbours", name: "Neighbours", weight: 19, veto: true },
      { id: "pandc", name: "P&C", weight: 30 },
    ],
    clauses: [
      {
        id: "lead-out-cycling-train-line", title: "Train-line", options: [
          { id: "lead-out-cycling-train-line-original", original: true, label: "Keep weekday train-line from 11:40 with no posted last-rider card", changeCost: 0, support: { students: 18, neighbours: 74, pandc: 61 } },
          { id: "lead-out-cycling-train-line-late", original: false, label: "Open weekday train-line at 20:25 with a posted last-rider card", changeCost: 2, support: { students: 83, neighbours: 22, pandc: 40 } },
          { id: "lead-out-cycling-train-line-weekend", original: false, label: "Hold Saturday morning train-line at 10:15 with a last-rider booking card", changeCost: 4, support: { students: 68, neighbours: 30, pandc: 48 } },
        ],
      },
      {
        id: "lead-out-cycling-last-rider", title: "Last-rider hours", options: [
          { id: "lead-out-cycling-last-rider-original", original: true, label: "No posted last-rider hours", changeCost: 0, support: { students: 58, neighbours: 14, pandc: 39 } },
          { id: "lead-out-cycling-last-rider-cap", original: false, label: "Close last-rider hours at 21:30 and keep launch crew at the sprinter-launch shed", changeCost: 1, support: { students: 39, neighbours: 84, pandc: 65 } },
          { id: "lead-out-cycling-last-rider-cut", original: false, label: "Serve launch crew only after 15:35", changeCost: 5, support: { students: 21, neighbours: 82, pandc: 37 } },
        ],
      },
      {
        id: "lead-out-cycling-sprinter-launch-lockup", title: "Sprinter-launch lock-up", options: [
          { id: "lead-out-cycling-sprinter-launch-lockup-original", original: true, label: "Leave the sprinter-launch door on a shared padlock after club hours", changeCost: 0, support: { students: 9, neighbours: 20, pandc: 31 } },
          { id: "lead-out-cycling-sprinter-launch-lockup-steward", original: false, label: "Require a P&C steward to lock the sprinter-launch store before 23:00", changeCost: 3, support: { students: 45, neighbours: 70, pandc: 84 } },
          { id: "lead-out-cycling-sprinter-launch-lockup-timer", original: false, label: "Add a timed lock on the sprinter-launch store after the last lead-out cycling session", changeCost: 2, support: { students: 34, neighbours: 37, pandc: 52 } },
        ],
      },
    ],
  },
  "soigneur-cycling-club-hours": {
    title: "Soigneur cycling club hours: soigneur-station, cape-bag hours, and rice-cake lock-up",
    threshold: 70,
    maxChangeCost: 8,
    groups: [
      { id: "students", name: "Students", weight: 29 },
      { id: "neighbours", name: "Neighbours", weight: 19, veto: true },
      { id: "pandc", name: "P&C", weight: 31 },
    ],
    clauses: [
      {
        id: "soigneur-cycling-soigneur-station", title: "Soigneur-station", options: [
          { id: "soigneur-cycling-soigneur-station-original", original: true, label: "Keep weekday soigneur-station from 11:50 with no posted cape-bag card", changeCost: 0, support: { students: 19, neighbours: 75, pandc: 62 } },
          { id: "soigneur-cycling-soigneur-station-late", original: false, label: "Open weekday soigneur-station at 20:35 with a posted cape-bag card", changeCost: 2, support: { students: 84, neighbours: 23, pandc: 41 } },
          { id: "soigneur-cycling-soigneur-station-weekend", original: false, label: "Hold Saturday morning soigneur-station at 10:25 with a cape-bag booking card", changeCost: 4, support: { students: 69, neighbours: 31, pandc: 49 } },
        ],
      },
      {
        id: "soigneur-cycling-cape-bag", title: "Cape-bag hours", options: [
          { id: "soigneur-cycling-cape-bag-original", original: true, label: "No posted cape-bag hours", changeCost: 0, support: { students: 59, neighbours: 15, pandc: 40 } },
          { id: "soigneur-cycling-cape-bag-cap", original: false, label: "Close cape-bag hours at 21:40 and keep cake crew at the rice-cake shed", changeCost: 1, support: { students: 40, neighbours: 85, pandc: 66 } },
          { id: "soigneur-cycling-cape-bag-cut", original: false, label: "Serve cake crew only after 15:45", changeCost: 5, support: { students: 22, neighbours: 83, pandc: 38 } },
        ],
      },
      {
        id: "soigneur-cycling-rice-cake-lockup", title: "Rice-cake lock-up", options: [
          { id: "soigneur-cycling-rice-cake-lockup-original", original: true, label: "Leave the rice-cake door on a shared padlock after club hours", changeCost: 0, support: { students: 10, neighbours: 21, pandc: 32 } },
          { id: "soigneur-cycling-rice-cake-lockup-steward", original: false, label: "Require a P&C steward to lock the rice-cake store before 23:10", changeCost: 3, support: { students: 46, neighbours: 71, pandc: 85 } },
          { id: "soigneur-cycling-rice-cake-lockup-timer", original: false, label: "Add a timed lock on the rice-cake store after the last soigneur cycling session", changeCost: 2, support: { students: 35, neighbours: 38, pandc: 53 } },
        ],
      },
    ],
  },
  "domestique-cycling-club-hours": {
    title: "Domestique cycling club hours: wheel-change, neutral-service hours, and team-car lock-up",
    threshold: 70,
    maxChangeCost: 8,
    groups: [
      { id: "students", name: "Students", weight: 30 },
      { id: "neighbours", name: "Neighbours", weight: 19, veto: true },
      { id: "pandc", name: "P&C", weight: 32 },
    ],
    clauses: [
      {
        id: "domestique-cycling-wheel-change", title: "Wheel-change", options: [
          { id: "domestique-cycling-wheel-change-original", original: true, label: "Keep weekday wheel-change from 12:00 with no posted neutral-service card", changeCost: 0, support: { students: 19, neighbours: 75, pandc: 62 } },
          { id: "domestique-cycling-wheel-change-late", original: false, label: "Open weekday wheel-change at 20:45 with a posted neutral-service card", changeCost: 2, support: { students: 84, neighbours: 23, pandc: 41 } },
          { id: "domestique-cycling-wheel-change-weekend", original: false, label: "Hold Saturday morning wheel-change at 10:35 with a neutral-service booking card", changeCost: 4, support: { students: 69, neighbours: 31, pandc: 49 } },
        ],
      },
      {
        id: "domestique-cycling-neutral-service", title: "Neutral-service hours", options: [
          { id: "domestique-cycling-neutral-service-original", original: true, label: "No posted neutral-service hours", changeCost: 0, support: { students: 59, neighbours: 15, pandc: 40 } },
          { id: "domestique-cycling-neutral-service-cap", original: false, label: "Close neutral-service hours at 21:50 and keep car crew at the team-car shed", changeCost: 1, support: { students: 40, neighbours: 85, pandc: 66 } },
          { id: "domestique-cycling-neutral-service-cut", original: false, label: "Serve car crew only after 15:55", changeCost: 5, support: { students: 22, neighbours: 83, pandc: 38 } },
        ],
      },
      {
        id: "domestique-cycling-team-car-lockup", title: "Team-car lock-up", options: [
          { id: "domestique-cycling-team-car-lockup-original", original: true, label: "Leave the team-car door on a shared padlock after club hours", changeCost: 0, support: { students: 10, neighbours: 21, pandc: 32 } },
          { id: "domestique-cycling-team-car-lockup-steward", original: false, label: "Require a P&C steward to lock the team-car store before 23:20", changeCost: 3, support: { students: 46, neighbours: 71, pandc: 85 } },
          { id: "domestique-cycling-team-car-lockup-timer", original: false, label: "Add a timed lock on the team-car store after the last domestique cycling session", changeCost: 2, support: { students: 35, neighbours: 38, pandc: 53 } },
        ],
      },
    ],
  },
  "bottle-hand-cycling-club-hours": {
    title: "Bottle-hand cycling club hours: bidon-pass, car-window hours, and crate-lock lock-up",
    threshold: 70,
    maxChangeCost: 8,
    groups: [
      { id: "students", name: "Students", weight: 31 },
      { id: "neighbours", name: "Neighbours", weight: 19, veto: true },
      { id: "pandc", name: "P&C", weight: 33 },
    ],
    clauses: [
      {
        id: "bottle-hand-cycling-bidon-pass", title: "Bidon-pass", options: [
          { id: "bottle-hand-cycling-bidon-pass-original", original: true, label: "Keep weekday bidon-pass from 12:10 with no posted car-window card", changeCost: 0, support: { students: 19, neighbours: 75, pandc: 62 } },
          { id: "bottle-hand-cycling-bidon-pass-late", original: false, label: "Open weekday bidon-pass at 20:55 with a posted car-window card", changeCost: 2, support: { students: 84, neighbours: 23, pandc: 41 } },
          { id: "bottle-hand-cycling-bidon-pass-weekend", original: false, label: "Hold Saturday morning bidon-pass at 10:45 with a car-window booking card", changeCost: 4, support: { students: 69, neighbours: 31, pandc: 49 } },
        ],
      },
      {
        id: "bottle-hand-cycling-car-window", title: "Car-window hours", options: [
          { id: "bottle-hand-cycling-car-window-original", original: true, label: "No posted car-window hours", changeCost: 0, support: { students: 59, neighbours: 15, pandc: 40 } },
          { id: "bottle-hand-cycling-car-window-cap", original: false, label: "Close car-window hours at 22:00 and keep crate crew at the crate-lock shed", changeCost: 1, support: { students: 40, neighbours: 85, pandc: 66 } },
          { id: "bottle-hand-cycling-car-window-cut", original: false, label: "Serve crate crew only after 16:05", changeCost: 5, support: { students: 22, neighbours: 83, pandc: 38 } },
        ],
      },
      {
        id: "bottle-hand-cycling-crate-lock-lockup", title: "Crate-lock lock-up", options: [
          { id: "bottle-hand-cycling-crate-lock-lockup-original", original: true, label: "Leave the crate-lock door on a shared padlock after club hours", changeCost: 0, support: { students: 10, neighbours: 21, pandc: 32 } },
          { id: "bottle-hand-cycling-crate-lock-lockup-steward", original: false, label: "Require a P&C steward to lock the crate-lock store before 23:30", changeCost: 3, support: { students: 46, neighbours: 71, pandc: 85 } },
          { id: "bottle-hand-cycling-crate-lock-lockup-timer", original: false, label: "Add a timed lock on the crate-lock store after the last bottle-hand cycling session", changeCost: 2, support: { students: 35, neighbours: 38, pandc: 53 } },
        ],
      },
    ],
  },
};

let agreementReviewPacket = null;
let agreementReviewSequence = 0;
const state = { proposal: loadInitialProposal(), saveMessage: initialLoadMessage };
let scenarios = loadScenarios();
let roundsBlocked = false;
let rounds = loadRounds();
let roundsRaw = readRoundsRaw();
let manualSelection = Object.create(null);
let lockPreview = null;
let clauseFilter = "";
let clauseDensity = "comfortable";
let vetoGroupsOnly = false;
let lockedClausesOnly = false;
let hideUnlockedClauses = false;
let hideLockedClauses = false;
let changedClausesOnly = false;
let belowFloorGroupsOnly = false;
let hideGroupsAtFloor = false;
let hideGroupsWithoutFloors = false;
let hideGroupsMeetingThreshold = false;
let hideGroupsBelowThreshold = false;
let hideVetoGroups = false;
let hideNonVetoGroups = false;
let hideFirstVetoGroup = false;
let hideLastVetoGroup = false;
let hideFirstNonVetoGroup = false;
let hideLastNonVetoGroup = false;
let hideLastGroupBelowThreshold = false;
let hideFirstGroupBelowThreshold = false;
let hideLastGroupAtOrAboveThreshold = false;
let hideFirstGroupAtOrAboveThreshold = false;
let hideLastGroupAtFloor = false;
let hideFirstGroupAtFloor = false;
let hideFirstGroupBelowFloor = false;
let hideLastGroupBelowFloor = false;
let hideLastGroupWithoutFloor = false;
let hideFirstGroupWithoutFloor = false;
let overBudgetClausesOnly = false;
let noCheaperRemainingClausesOnly = false;
let printRedacted = false;
let nearMissSort = "approval_gap";
let weightPreview = null;
let weightPreviewKey = "";
let cachedResultKey;
let cachedResult;
const savedResults = new WeakMap();
const undoStack = [];
const redoStack = [];
let historySnapshot = JSON.stringify(state.proposal);
const $ = (selector) => document.querySelector(selector);
const escapeHtml = (value) => String(value).replace(/[&<>'"]/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" })[character]);
function clone(value) { return JSON.parse(JSON.stringify(value)); }

function groupDisplayName(group) {
  if (!printRedacted) return group.name;
  const index = state.proposal.groups.findIndex((row) => row.id === group.id);
  return `Group ${index >= 0 ? index + 1 : state.proposal.groups.length + 1}`;
}

function renderPrintKicker() {
  const kicker = $(".facilitator-pack-kicker");
  if (!kicker) return;
  kicker.textContent = printRedacted
    ? "Facilitator pack with redacted group names. Groups appear as Group 1, Group 2, and so on. Recommended package option labels, a one-line remaining change-budget, the numeric approval threshold on the worksheet, a one-line lock count, and the first locked clause option label as one line stay on the worksheet, plus a one-line below-floor group count, the first below-floor group label as one line, a one-line threshold-group count, the first veto group label as one line, a one-line veto-group count, the first non-veto group label as one line, and the last veto group label as one line. The saved draft is unchanged. The workshop tour is hidden. This leftover is a draft accounting line, not a legal appropriation. The threshold is a number you entered, not a legal quorum. Locks are draft choices, not a legal hold. A floor is a number you entered, not a legal quorum. This is a decision aid, not a recorded vote."
    : "Facilitator pack. The workshop tour is hidden. Original, solver, and pin columns stay visible, along with facilitator notes, veto highlights, recommended package option labels, a one-line remaining change-budget, the numeric approval threshold on the worksheet, a one-line lock count, and the first locked clause option label as one line on the worksheet, plus a one-line below-floor group count, the first below-floor group label as one line, a one-line threshold-group count, the first veto group label as one line, a one-line veto-group count, the first non-veto group label as one line, and the last veto group label as one line. This leftover is a draft accounting line, not a legal appropriation. The threshold is a number you entered, not a legal quorum. Locks are draft choices, not a legal hold. A floor is a number you entered, not a legal quorum. This is a decision aid, not a recorded vote.";
}

function renderCopyFallbacks(result) {
  const packageBox = $("#package-markdown-fallback");
  if (packageBox) {
    const packaged = formatRecommendedPackageMarkdown(state.proposal, result ?? currentResult());
    packageBox.value = packaged.status === "ok" ? packaged.text : packaged.status === "unavailable" ? packaged.text : "";
  }
  const optionCountBox = $("#option-count-fallback");
  if (optionCountBox) {
    const counted = formatRecommendedPackageOptionCountMarkdown(state.proposal, result ?? currentResult());
    optionCountBox.value = counted.status === "ok" || counted.status === "unavailable" ? counted.text : "";
  }
  const locksBox = $("#locks-markdown-fallback");
  if (locksBox) {
    const listed = formatCurrentLocksMarkdown(state.proposal);
    locksBox.value = listed.status === "ok" ? listed.text : "";
  }
  const lockCountBox = $("#lock-count-fallback");
  if (lockCountBox) {
    const counted = formatCurrentLockCountMarkdown(state.proposal);
    lockCountBox.value = counted.status === "ok" ? counted.text : "";
  }
  const firstLockedBox = $("#first-locked-option-fallback");
  if (firstLockedBox) {
    const listed = formatFirstLockedClauseOptionLabelMarkdown(state.proposal);
    firstLockedBox.value = listed.status === "ok" ? listed.text : "";
  }
  const belowFloorCountBox = $("#below-floor-count-fallback");
  if (belowFloorCountBox) {
    const listed = formatGroupsBelowSupportFloorCountMarkdown(state.proposal, inspectedPackage(result ?? currentResult()));
    belowFloorCountBox.value = listed.status === "ok" || listed.status === "unavailable" ? listed.text : "";
  }
  const firstBelowFloorBox = $("#first-below-floor-group-fallback");
  if (firstBelowFloorBox) {
    const listed = formatFirstBelowSupportFloorGroupLabelMarkdown(state.proposal, inspectedPackage(result ?? currentResult()));
    firstBelowFloorBox.value = listed.status === "ok" || listed.status === "unavailable" ? listed.text : "";
  }
  const thresholdGroupCountBox = $("#threshold-group-count-fallback");
  if (thresholdGroupCountBox) {
    const listed = formatGroupsMeetingApprovalThresholdCountMarkdown(state.proposal, inspectedPackage(result ?? currentResult()));
    thresholdGroupCountBox.value = listed.status === "ok" || listed.status === "unavailable" ? listed.text : "";
  }
  const firstVetoGroupBox = $("#first-veto-group-fallback");
  if (firstVetoGroupBox) {
    const listed = formatFirstVetoGroupLabelMarkdown(state.proposal);
    firstVetoGroupBox.value = listed.status === "ok" ? listed.text : "";
  }
  const vetoGroupCountBox = $("#veto-group-count-fallback");
  if (vetoGroupCountBox) {
    const listed = formatVetoGroupCountMarkdown(state.proposal);
    vetoGroupCountBox.value = listed.status === "ok" ? listed.text : "";
  }
  const firstNonVetoGroupBox = $("#first-non-veto-group-fallback");
  if (firstNonVetoGroupBox) {
    const listed = formatFirstNonVetoGroupLabelMarkdown(state.proposal);
    firstNonVetoGroupBox.value = listed.status === "ok" ? listed.text : "";
  }
  const lastVetoGroupBox = $("#last-veto-group-fallback");
  if (lastVetoGroupBox) {
    const listed = formatLastVetoGroupLabelMarkdown(state.proposal);
    lastVetoGroupBox.value = listed.status === "ok" ? listed.text : "";
  }
  const lastNonVetoGroupBox = $("#last-non-veto-group-fallback");
  if (lastNonVetoGroupBox) {
    const listed = formatLastNonVetoGroupLabelMarkdown(state.proposal);
    lastNonVetoGroupBox.value = listed.status === "ok" ? listed.text : "";
  }
  const lastBelowThresholdGroupBox = $("#last-below-threshold-group-fallback");
  if (lastBelowThresholdGroupBox) {
    const listed = formatLastBelowThresholdGroupLabelMarkdown(state.proposal, inspectedPackage(result ?? currentResult()));
    lastBelowThresholdGroupBox.value = listed.status === "ok" || listed.status === "unavailable" ? listed.text : "";
  }
  const firstBelowThresholdGroupBox = $("#first-below-threshold-group-fallback");
  if (firstBelowThresholdGroupBox) {
    const listed = formatFirstBelowThresholdGroupLabelMarkdown(state.proposal, inspectedPackage(result ?? currentResult()));
    firstBelowThresholdGroupBox.value = listed.status === "ok" || listed.status === "unavailable" ? listed.text : "";
  }
  const lastGroupAtOrAboveThresholdBox = $("#last-group-at-or-above-threshold-fallback");
  if (lastGroupAtOrAboveThresholdBox) {
    const listed = formatLastGroupAtOrAboveThresholdLabelMarkdown(state.proposal, inspectedPackage(result ?? currentResult()));
    lastGroupAtOrAboveThresholdBox.value = listed.status === "ok" || listed.status === "unavailable" ? listed.text : "";
  }
  const firstGroupAtOrAboveThresholdBox = $("#first-group-at-or-above-threshold-fallback");
  if (firstGroupAtOrAboveThresholdBox) {
    const listed = formatFirstGroupAtOrAboveThresholdLabelMarkdown(state.proposal, inspectedPackage(result ?? currentResult()));
    firstGroupAtOrAboveThresholdBox.value = listed.status === "ok" || listed.status === "unavailable" ? listed.text : "";
  }
  const lastGroupAtFloorBox = $("#last-group-at-floor-fallback");
  if (lastGroupAtFloorBox) {
    const listed = formatLastGroupAtFloorLabelMarkdown(state.proposal, inspectedPackage(result ?? currentResult()));
    lastGroupAtFloorBox.value = listed.status === "ok" || listed.status === "unavailable" ? listed.text : "";
  }
  const firstGroupAtFloorBox = $("#first-group-at-floor-fallback");
  if (firstGroupAtFloorBox) {
    const listed = formatFirstGroupAtFloorLabelMarkdown(state.proposal, inspectedPackage(result ?? currentResult()));
    firstGroupAtFloorBox.value = listed.status === "ok" || listed.status === "unavailable" ? listed.text : "";
  }
  const lastBelowFloorGroupBox = $("#last-below-floor-group-fallback");
  if (lastBelowFloorGroupBox) {
    const listed = formatLastBelowSupportFloorGroupLabelMarkdown(state.proposal, inspectedPackage(result ?? currentResult()));
    lastBelowFloorGroupBox.value = listed.status === "ok" || listed.status === "unavailable" ? listed.text : "";
  }
  const lastGroupWithoutFloorBox = $("#last-group-without-floor-fallback");
  if (lastGroupWithoutFloorBox) {
    const listed = formatLastGroupWithoutFloorLabelMarkdown(state.proposal, inspectedPackage(result ?? currentResult()));
    lastGroupWithoutFloorBox.value = listed.status === "ok" || listed.status === "unavailable" ? listed.text : "";
  }
  const firstGroupWithoutFloorBox = $("#first-group-without-floor-fallback");
  if (firstGroupWithoutFloorBox) {
    const listed = formatFirstGroupWithoutFloorLabelMarkdown(state.proposal, inspectedPackage(result ?? currentResult()));
    firstGroupWithoutFloorBox.value = listed.status === "ok" || listed.status === "unavailable" ? listed.text : "";
  }
  const groupsWithoutFloorCountBox = $("#groups-without-floor-count-fallback");
  if (groupsWithoutFloorCountBox) {
    const listed = formatGroupsWithoutFloorCountMarkdown(state.proposal, inspectedPackage(result ?? currentResult()));
    groupsWithoutFloorCountBox.value = listed.status === "ok" || listed.status === "unavailable" ? listed.text : "";
  }
  const groupsWithoutFloorRemainingBox = $("#groups-without-floor-remaining-fallback");
  if (groupsWithoutFloorRemainingBox) {
    const listed = formatGroupsWithoutFloorRemainingMarkdown(state.proposal, inspectedPackage(result ?? currentResult()));
    groupsWithoutFloorRemainingBox.value = listed.status === "ok" || listed.status === "unavailable" ? listed.text : "";
  }
  const lastGroupWithoutFloorRemainingBox = $("#last-group-without-floor-remaining-fallback");
  if (lastGroupWithoutFloorRemainingBox) {
    const listed = formatLastGroupWithoutFloorRemainingMarkdown(state.proposal, inspectedPackage(result ?? currentResult()));
    lastGroupWithoutFloorRemainingBox.value = listed.status === "ok" || listed.status === "unavailable" ? listed.text : "";
  }
  const firstGroupWithoutFloorRemainingBox = $("#first-group-without-floor-remaining-fallback");
  if (firstGroupWithoutFloorRemainingBox) {
    const listed = formatFirstGroupWithoutFloorRemainingMarkdown(state.proposal, inspectedPackage(result ?? currentResult()));
    firstGroupWithoutFloorRemainingBox.value = listed.status === "ok" || listed.status === "unavailable" ? listed.text : "";
  }
  const firstGroupWithoutFloorCostBox = $("#first-group-without-floor-cost-fallback");
  if (firstGroupWithoutFloorCostBox) {
    const listed = formatFirstGroupWithoutFloorCostMarkdown(state.proposal, inspectedPackage(result ?? currentResult()));
    firstGroupWithoutFloorCostBox.value = listed.status === "ok" || listed.status === "unavailable" ? listed.text : "";
  }
  const lastGroupWithoutFloorCostBox = $("#last-group-without-floor-cost-fallback");
  if (lastGroupWithoutFloorCostBox) {
    const listed = formatLastGroupWithoutFloorCostMarkdown(state.proposal, inspectedPackage(result ?? currentResult()));
    lastGroupWithoutFloorCostBox.value = listed.status === "ok" || listed.status === "unavailable" ? listed.text : "";
  }
  const costBox = $("#change-cost-csv-fallback");
  if (costBox) {
    const exported = formatRecommendedChangeCostCsv(state.proposal, result ?? currentResult());
    costBox.value = exported.status === "ok" ? exported.csv : exported.status === "unavailable" ? exported.text : "";
  }
  const supportBox = $("#group-support-fallback");
  if (supportBox) {
    const listed = formatGroupSupportMarkdown(state.proposal, inspectedPackage(result ?? currentResult()));
    supportBox.value = listed.status === "ok" ? listed.text : listed.status === "unavailable" ? listed.text : "";
  }
  const remainingBox = $("#remaining-budget-fallback");
  if (remainingBox) {
    const remaining = formatRemainingChangeBudgetMarkdown(state.proposal, result ?? currentResult());
    remainingBox.value = remaining.status === "ok" || remaining.status === "unavailable" ? remaining.text : "";
  }
  const thresholdBox = $("#approval-threshold-fallback");
  if (thresholdBox) {
    const threshold = formatApprovalThresholdMarkdown(state.proposal);
    thresholdBox.value = threshold.status === "ok" ? threshold.text : "";
  }
  const versusBox = $("#original-versus-recommended-fallback");
  if (versusBox) {
    const versus = formatOriginalVersusRecommendedMarkdown(state.proposal, result ?? currentResult());
    versusBox.value = versus.status === "ok" || versus.status === "unavailable" ? versus.text : "";
  }
}

function firstProposalError(proposal) {
  return validateProposal(proposal).errors[0];
}

function loadWorkspacePrefs() {
  try {
    const raw = localStorage.getItem(WORKSPACE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (parsed?.clauseDensity === "compact" || parsed?.clauseDensity === "comfortable") clauseDensity = parsed.clauseDensity;
    vetoGroupsOnly = parsed?.vetoGroupsOnly === true;
    lockedClausesOnly = parsed?.lockedClausesOnly === true;
    hideUnlockedClauses = parsed?.hideUnlockedClauses === true;
    hideLockedClauses = parsed?.hideLockedClauses === true;
    changedClausesOnly = parsed?.changedClausesOnly === true;
    belowFloorGroupsOnly = parsed?.belowFloorGroupsOnly === true;
    overBudgetClausesOnly = parsed?.overBudgetClausesOnly === true;
    hideGroupsAtFloor = parsed?.hideGroupsAtFloor === true;
    hideGroupsWithoutFloors = parsed?.hideGroupsWithoutFloors === true;
    hideGroupsMeetingThreshold = parsed?.hideGroupsMeetingThreshold === true;
    hideGroupsBelowThreshold = parsed?.hideGroupsBelowThreshold === true;
    hideVetoGroups = parsed?.hideVetoGroups === true;
    hideNonVetoGroups = parsed?.hideNonVetoGroups === true;
    hideFirstVetoGroup = parsed?.hideFirstVetoGroup === true;
    hideLastVetoGroup = parsed?.hideLastVetoGroup === true;
    hideFirstNonVetoGroup = parsed?.hideFirstNonVetoGroup === true;
    hideLastNonVetoGroup = parsed?.hideLastNonVetoGroup === true;
    hideLastGroupBelowThreshold = parsed?.hideLastGroupBelowThreshold === true;
    hideFirstGroupBelowThreshold = parsed?.hideFirstGroupBelowThreshold === true;
    hideLastGroupAtOrAboveThreshold = parsed?.hideLastGroupAtOrAboveThreshold === true;
    hideFirstGroupAtOrAboveThreshold = parsed?.hideFirstGroupAtOrAboveThreshold === true;
    hideLastGroupAtFloor = parsed?.hideLastGroupAtFloor === true;
    hideFirstGroupAtFloor = parsed?.hideFirstGroupAtFloor === true;
    hideFirstGroupBelowFloor = parsed?.hideFirstGroupBelowFloor === true;
    hideLastGroupBelowFloor = parsed?.hideLastGroupBelowFloor === true;
    hideLastGroupWithoutFloor = parsed?.hideLastGroupWithoutFloor === true;
    hideFirstGroupWithoutFloor = parsed?.hideFirstGroupWithoutFloor === true;
    noCheaperRemainingClausesOnly = parsed?.noCheaperRemainingClausesOnly === true;
  } catch {
    /* storage may be unavailable or invalid */
  }
}

function persistWorkspacePrefs() {
  try {
    localStorage.setItem(WORKSPACE_KEY, JSON.stringify({ clauseDensity, vetoGroupsOnly, lockedClausesOnly, hideUnlockedClauses, hideLockedClauses, changedClausesOnly, belowFloorGroupsOnly, overBudgetClausesOnly, hideGroupsAtFloor, hideGroupsWithoutFloors, hideGroupsMeetingThreshold, hideGroupsBelowThreshold, hideVetoGroups, hideNonVetoGroups, hideFirstVetoGroup, hideLastVetoGroup, hideFirstNonVetoGroup, hideLastNonVetoGroup, hideLastGroupBelowThreshold, hideFirstGroupBelowThreshold, hideLastGroupAtOrAboveThreshold, hideFirstGroupAtOrAboveThreshold, hideLastGroupAtFloor, hideFirstGroupAtFloor, hideFirstGroupBelowFloor, hideLastGroupBelowFloor, hideLastGroupWithoutFloor, hideFirstGroupWithoutFloor, noCheaperRemainingClausesOnly }));
  } catch {
    /* storage may be unavailable */
  }
}

function applyClauseDensity() {
  const editor = $("#clauses-editor");
  if (editor) {
    editor.classList.toggle("clause-density-compact", clauseDensity === "compact");
    editor.classList.toggle("clause-density-comfortable", clauseDensity === "comfortable");
  }
  const select = $("#clause-density");
  if (select) select.value = clauseDensity;
}

function parseProposalJson(text) {
  let proposal;
  try {
    proposal = JSON.parse(text);
  } catch (error) {
    return { cause: error instanceof SyntaxError ? "the text is not valid JSON." : "it could not be parsed." };
  }
  const cause = firstProposalError(proposal);
  return cause ? { cause } : { proposal: canonicalProposal(proposal) };
}

function makeId(prefix) {
  const used = new Set([
    ...state.proposal.groups.map((group) => group.id),
    ...state.proposal.clauses.flatMap((clause) => [clause.id, ...clause.options.map((option) => option.id)]),
    ...(state.proposal.relationships ?? []).map((rule) => rule.id),
  ]);
  do { idNumber += 1; } while (used.has(`${prefix}-${idNumber}`));
  return `${prefix}-${idNumber}`;
}

function firstOptionOutside(clauseId, excludeId = null) {
  for (const clause of state.proposal.clauses) {
    if (clause.id === clauseId) continue;
    const match = clause.options.find((option) => option.id !== excludeId);
    if (match) return match.id;
  }
  const fallback = state.proposal.clauses.flatMap((clause) => clause.options).find((option) => option.id !== excludeId);
  return fallback?.id ?? null;
}

function defaultSupport(groups, value = 50) {
  return Object.fromEntries(groups.map((group) => [group.id, value]));
}

function loadInitialProposal() {
  const shared = parseHash();
  let raw;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
  } catch {
    draftStorageBlocked = true;
    initialLoadMessage = "Browser storage could not be read. Export to keep current edits.";
    return shared ?? clone(presets.neighbourhood);
  }
  if (raw === null) return shared ?? clone(presets.neighbourhood);
  const parsed = parseProposalJson(raw);
  if (parsed.cause) {
    draftStorageBlocked = true;
    initialLoadMessage = `Local draft could not be read and is preserved: ${parsed.cause} Export to keep current edits.`;
    return shared ?? clone(presets.neighbourhood);
  }
  if (shared) return shared;
  initialLoadMessage = "Loaded local draft.";
  return parsed.proposal;
}

function parseHash() {
  if (!location.hash.startsWith(HASH_PREFIX)) return null;
  if (location.hash.length > 60_000) {
    initialLoadMessage = "Share link ignored: it is larger than 60 KB.";
    return null;
  }
  let encoded;
  try {
    encoded = decodeURIComponent(location.hash.slice(HASH_PREFIX.length))
      .replaceAll("-", "+")
      .replaceAll("_", "/");
  } catch {
    initialLoadMessage = "Share link ignored: the URL encoding is invalid.";
    return null;
  }
  const padded = encoded.padEnd(encoded.length + ((4 - (encoded.length % 4)) % 4), "=");
  let binary;
  try {
    binary = atob(padded);
  } catch {
    initialLoadMessage = "Share link ignored: it is not valid base64.";
    return null;
  }
  let text;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(binary, (character) => character.charCodeAt(0)));
  } catch {
    initialLoadMessage = "Share link ignored: it is not valid UTF-8.";
    return null;
  }
  const parsed = parseProposalJson(text);
  if (parsed.cause) {
    initialLoadMessage = `Share link ignored: ${parsed.cause}`;
    return null;
  }
  initialLoadMessage = "Loaded proposal from the share link.";
  return parsed.proposal;
}

function encodeHash(proposal) {
  const bytes = new TextEncoder().encode(JSON.stringify(proposal));
  let binary = "";
  bytes.forEach((byte) => { binary += String.fromCharCode(byte); });
  const encoded = btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/u, "");
  return `${HASH_PREFIX}${encoded}`;
}

function updateHistoryButtons() {
  $("#undo-button").disabled = undoStack.length === 0;
  $("#redo-button").disabled = redoStack.length === 0;
}

function save(recordHistory = true) {
  clearAgreementReview();
  hasUnsavedEdits = true;
  const snapshot = JSON.stringify(state.proposal);
  if (recordHistory && snapshot !== historySnapshot) {
    undoStack.push(historySnapshot);
    if (undoStack.length > 50) undoStack.shift();
    redoStack.length = 0;
  }
  historySnapshot = snapshot;
  updateHistoryButtons();
  importSequence += 1;
  const error = firstProposalError(state.proposal);
  if (error) {
    state.saveMessage = `Invalid edits are not saved: ${error}`;
    return;
  }
  if (location.hash.startsWith(HASH_PREFIX)) history.replaceState(null, "", `${location.pathname}${location.search}`);
  if (draftStorageBlocked) {
    state.saveMessage = "Previous local draft bytes are preserved. Export to keep current edits.";
    return;
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(canonicalProposal(state.proposal)));
    hasUnsavedEdits = false;
    state.saveMessage = "Saved in this browser.";
  } catch {
    state.saveMessage = "Browser storage is unavailable. Export to keep this draft.";
  }
}

function currentResult() {
  const key = JSON.stringify(state.proposal);
  if (key !== cachedResultKey) {
    cachedResult = findSmallestAgreement(state.proposal, { maxCombinations: MAX_COMBINATIONS, alternativesLimit: 5 });
    cachedResultKey = key;
  }
  return cachedResult;
}

function number(value, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function formatMargin(value) {
  const rounded = Number(value.toFixed(1));
  return [rounded > 0 ? "+" : "", rounded.toFixed(1), " points"].join("");
}

function render() {
  clearAgreementReview();
  const proposal = state.proposal;
  $("[data-action=\"add-group\"]").disabled = proposal.groups.length >= MAX_GROUPS;
  $("[data-action=\"add-clause\"]").disabled = proposal.clauses.length >= MAX_CLAUSES;
  $("#clear-locks").disabled = !proposal.clauses.some((clause) => clause.lockedOptionId !== undefined);
  $("#proposal-title").value = proposal.title;
  $("#threshold").value = proposal.threshold;
  $("#threshold-number").value = Number.isFinite(proposal.threshold) ? proposal.threshold : "";
  $("#threshold-output").textContent = `${proposal.threshold}%`;
  $("#max-change-cost").value = proposal.maxChangeCost ?? "";
  $("#proposal-heading").textContent = proposal.title;
  $("#autosave-status").textContent = state.saveMessage;
  updateHistoryButtons();
  renderScenarios();
  renderRounds();
  const result = currentResult();
  const vetoBlocks = blockingVetoIds(result);
  renderGroups(vetoBlocks);
  renderRelationships();
  renderWeightPreview();
  $("#clause-filter").value = clauseFilter;
  renderClauses();
  applyClauseDensity();
  renderBallot(vetoBlocks);
  renderResults(result, vetoBlocks);
  renderCopyFallbacks(result);
  renderPrintKicker();
  updateActiveCounts();
}

function inspectedPackage(result) {
  return result.agreement?.options ?? result.baseline?.options ?? null;
}

function blockingVetoIds(result) {
  const options = inspectedPackage(result);
  if (!options) return new Set();
  const blocking = vetoBlockingGroups(state.proposal, options);
  if (blocking.status !== "ok") return new Set();
  return new Set(blocking.groups.map((group) => group.id));
}

function hiddenGroupsEmptyState() {
  if (hideVetoGroups && hideNonVetoGroups) {
    return "No groups remain after hiding veto groups and non-veto groups. Hidden groups still count in the model. A veto is a number you entered, not a legal right.";
  }
  const hideOnly = !vetoGroupsOnly && !belowFloorGroupsOnly;
  if (hideOnly) {
    const reasons = [];
    if (hideGroupsMeetingThreshold) reasons.push("currently meet the numeric approval threshold");
    if (hideGroupsBelowThreshold) reasons.push("are below the numeric approval threshold");
    if (hideVetoGroups) reasons.push("are marked as a veto group");
    if (hideNonVetoGroups) reasons.push("are not marked as a veto group");
    if (hideFirstVetoGroup) reasons.push("are the first veto group");
    if (hideLastVetoGroup) reasons.push("are the last veto group");
    if (hideFirstNonVetoGroup) reasons.push("are the first non-veto group");
    if (hideLastNonVetoGroup) reasons.push("are the last non-veto group");
    if (hideLastGroupBelowThreshold) reasons.push("are the last group below the numeric approval threshold");
    if (hideFirstGroupBelowThreshold) reasons.push("are the first group below the numeric approval threshold");
    if (hideLastGroupAtOrAboveThreshold) reasons.push("are the last group at or above the numeric approval threshold");
    if (hideFirstGroupAtOrAboveThreshold) reasons.push("are the first group at or above the numeric approval threshold");
    if (hideGroupsAtFloor) reasons.push("currently meet their support floor");
    if (hideLastGroupAtFloor) reasons.push("are the last group currently meeting their support floor");
    if (hideFirstGroupAtFloor) reasons.push("are the first group currently meeting their support floor");
    if (hideFirstGroupBelowFloor) reasons.push("are the first group currently below their support floor");
    if (hideLastGroupBelowFloor) reasons.push("are the last group currently below their support floor");
    if (hideFirstGroupWithoutFloor) reasons.push("are the first group without a support floor");
    if (hideLastGroupWithoutFloor) reasons.push("are the last group without a support floor");
    if (hideGroupsWithoutFloors) reasons.push("have no support floor");
    if (reasons.length === 1 && hideGroupsBelowThreshold) {
      return "No groups remain after hiding groups whose average is below the numeric approval threshold. Hidden groups still count in the model.";
    }
    if (reasons.length === 1 && hideVetoGroups) {
      return "No groups remain after hiding veto groups. Hidden groups still count in the model. A veto is a number you entered, not a legal right.";
    }
    if (reasons.length === 1 && hideNonVetoGroups) {
      return "No groups remain after hiding groups that are not marked as a veto group. Hidden groups still count in the model. A veto is a number you entered, not a legal right.";
    }
    if (reasons.length === 1 && hideFirstVetoGroup) {
      return "No groups remain after hiding the first veto group. Hidden groups still count in the model. A veto is a number you entered, not a legal right.";
    }
    if (reasons.length === 1 && hideLastVetoGroup) {
      return "No groups remain after hiding the last veto group. Hidden groups still count in the model. A veto is a number you entered, not a legal right.";
    }
    if (reasons.length === 1 && hideFirstNonVetoGroup) {
      return "No groups remain after hiding the first non-veto group. Hidden groups still count in the model. A veto is a number you entered, not a legal right.";
    }
    if (reasons.length === 1 && hideLastNonVetoGroup) {
      return "No groups remain after hiding the last non-veto group. Hidden groups still count in the model. A veto is a number you entered, not a legal right.";
    }
    if (reasons.length === 1 && hideLastGroupBelowThreshold) {
      return "No groups remain after hiding the last group whose average is below the numeric approval threshold. Hidden groups still count in the model.";
    }
    if (reasons.length === 1 && hideFirstGroupBelowThreshold) {
      return "No groups remain after hiding the first group whose average is below the numeric approval threshold. Hidden groups still count in the model.";
    }
    if (reasons.length === 1 && hideLastGroupAtOrAboveThreshold) {
      return "No groups remain after hiding the last group whose average is at or above the numeric approval threshold. Hidden groups still count in the model.";
    }
    if (reasons.length === 1 && hideFirstGroupAtOrAboveThreshold) {
      return "No groups remain after hiding the first group whose average is at or above the numeric approval threshold. Hidden groups still count in the model.";
    }
    if (reasons.length === 1 && hideLastGroupAtFloor) {
      return "No groups remain after hiding the last group whose average currently meets their support floor. Hidden groups still count in the model. A floor is a number you entered, not a legal quorum.";
    }
    if (reasons.length === 1 && hideFirstGroupAtFloor) {
      return "No groups remain after hiding the first group whose average currently meets their support floor. Hidden groups still count in the model. A floor is a number you entered, not a legal quorum.";
    }
    if (reasons.length === 1 && hideFirstGroupBelowFloor) {
      return "No groups remain after hiding the first group whose average is currently below their support floor. Hidden groups still count in the model. A floor is a number you entered, not a legal quorum.";
    }
    if (reasons.length === 1 && hideLastGroupBelowFloor) {
      return "No groups remain after hiding the last group whose average is currently below their support floor. Hidden groups still count in the model. A floor is a number you entered, not a legal quorum.";
    }
    if (reasons.length === 1 && hideFirstGroupWithoutFloor) {
      return "No groups remain after hiding the first group without a support floor. Hidden groups still count in the model. A floor is a number you entered, not a legal quorum.";
    }
    if (reasons.length === 1 && hideLastGroupWithoutFloor) {
      return "No groups remain after hiding the last group without a support floor. Hidden groups still count in the model. A floor is a number you entered, not a legal quorum.";
    }
    if (reasons.length === 2 && hideVetoGroups && hideFirstVetoGroup) {
      return "No groups remain after hiding veto groups and the first veto group. Hidden groups still count in the model. A veto is a number you entered, not a legal right.";
    }
    if (reasons.length === 2 && hideVetoGroups && hideLastVetoGroup) {
      return "No groups remain after hiding veto groups and the last veto group. Hidden groups still count in the model. A veto is a number you entered, not a legal right.";
    }
    if (reasons.length === 2 && hideNonVetoGroups && hideFirstNonVetoGroup) {
      return "No groups remain after hiding non-veto groups and the first non-veto group. Hidden groups still count in the model. A veto is a number you entered, not a legal right.";
    }
    if (reasons.length === 2 && hideNonVetoGroups && hideLastNonVetoGroup) {
      return "No groups remain after hiding non-veto groups and the last non-veto group. Hidden groups still count in the model. A veto is a number you entered, not a legal right.";
    }
    if (reasons.length === 2 && hideFirstNonVetoGroup && hideLastNonVetoGroup) {
      return "No groups remain after hiding the first non-veto group and the last non-veto group. Hidden groups still count in the model. A veto is a number you entered, not a legal right.";
    }
    if (reasons.length === 2 && hideGroupsBelowThreshold && hideLastGroupBelowThreshold) {
      return "No groups remain after hiding groups whose average is below the numeric approval threshold and the last group below the numeric approval threshold. Hidden groups still count in the model.";
    }
    if (reasons.length === 2 && hideGroupsBelowThreshold && hideFirstGroupBelowThreshold) {
      return "No groups remain after hiding groups whose average is below the numeric approval threshold and the first group below the numeric approval threshold. Hidden groups still count in the model.";
    }
    if (reasons.length === 2 && hideLastGroupBelowThreshold && hideFirstGroupBelowThreshold) {
      return "No groups remain after hiding the last group below the numeric approval threshold and the first group below the numeric approval threshold. Hidden groups still count in the model.";
    }
    if (reasons.length === 2 && hideGroupsMeetingThreshold && hideLastGroupAtOrAboveThreshold) {
      return "No groups remain after hiding groups whose average currently meets the numeric approval threshold and the last group at or above the numeric approval threshold. Hidden groups still count in the model.";
    }
    if (reasons.length === 2 && hideGroupsMeetingThreshold && hideFirstGroupAtOrAboveThreshold) {
      return "No groups remain after hiding groups whose average currently meets the numeric approval threshold and the first group at or above the numeric approval threshold. Hidden groups still count in the model.";
    }
    if (reasons.length === 2 && hideLastGroupAtOrAboveThreshold && hideFirstGroupAtOrAboveThreshold) {
      return "No groups remain after hiding the last group at or above the numeric approval threshold and the first group at or above the numeric approval threshold. Hidden groups still count in the model.";
    }
    if (reasons.length === 2 && hideGroupsAtFloor && hideLastGroupAtFloor) {
      return "No groups remain after hiding groups whose average currently meets their support floor and the last group currently meeting their support floor. Hidden groups still count in the model. A floor is a number you entered, not a legal quorum.";
    }
    if (reasons.length === 2 && hideGroupsAtFloor && hideFirstGroupAtFloor) {
      return "No groups remain after hiding groups whose average currently meets their support floor and the first group currently meeting their support floor. Hidden groups still count in the model. A floor is a number you entered, not a legal quorum.";
    }
    if (reasons.length === 2 && hideLastGroupAtFloor && hideFirstGroupAtFloor) {
      return "No groups remain after hiding the last group currently meeting their support floor and the first group currently meeting their support floor. Hidden groups still count in the model. A floor is a number you entered, not a legal quorum.";
    }
    if (reasons.length === 2 && hideFirstGroupAtFloor && hideFirstGroupBelowFloor) {
      return "No groups remain after hiding the first group currently meeting their support floor and the first group currently below their support floor. Hidden groups still count in the model. A floor is a number you entered, not a legal quorum.";
    }
    if (reasons.length === 2 && hideFirstGroupBelowThreshold && hideFirstGroupBelowFloor) {
      return "No groups remain after hiding the first group below the numeric approval threshold and the first group currently below their support floor. Hidden groups still count in the model. A floor is a number you entered, not a legal quorum.";
    }
    if (reasons.length === 2 && hideFirstGroupBelowFloor && hideLastGroupBelowFloor) {
      return "No groups remain after hiding the first group currently below their support floor and the last group currently below their support floor. Hidden groups still count in the model. A floor is a number you entered, not a legal quorum.";
    }
    if (reasons.length === 2 && hideLastGroupBelowThreshold && hideLastGroupBelowFloor) {
      return "No groups remain after hiding the last group below the numeric approval threshold and the last group currently below their support floor. Hidden groups still count in the model. A floor is a number you entered, not a legal quorum.";
    }
    if (reasons.length === 2 && hideLastGroupAtFloor && hideLastGroupBelowFloor) {
      return "No groups remain after hiding the last group currently meeting their support floor and the last group currently below their support floor. Hidden groups still count in the model. A floor is a number you entered, not a legal quorum.";
    }
    if (reasons.length === 2 && hideGroupsWithoutFloors && hideLastGroupWithoutFloor) {
      return "No groups remain after hiding groups that have no support floor and the last group without a support floor. Hidden groups still count in the model. A floor is a number you entered, not a legal quorum.";
    }
    if (reasons.length === 2 && hideGroupsWithoutFloors && hideFirstGroupWithoutFloor) {
      return "No groups remain after hiding groups that have no support floor and the first group without a support floor. Hidden groups still count in the model. A floor is a number you entered, not a legal quorum.";
    }
    if (reasons.length === 2 && hideFirstGroupWithoutFloor && hideLastGroupWithoutFloor) {
      return "No groups remain after hiding the first group without a support floor and the last group without a support floor. Hidden groups still count in the model. A floor is a number you entered, not a legal quorum.";
    }
    if (reasons.length === 2 && hideLastGroupBelowFloor && hideLastGroupWithoutFloor) {
      return "No groups remain after hiding the last group currently below their support floor and the last group without a support floor. Hidden groups still count in the model. A floor is a number you entered, not a legal quorum.";
    }
    if (reasons.length === 1) {
      return `No groups remain after hiding groups that ${reasons[0]}. Hidden groups still count in the model.`;
    }
    if (reasons.length > 1) {
      const joined = reasons.length === 2
        ? `${reasons[0]} or ${reasons[1]}`
        : `${reasons.slice(0, -1).join(", ")}, or ${reasons[reasons.length - 1]}`;
      return `No groups remain after hiding groups that ${joined}. Hidden groups still count in the model.`;
    }
  }
  if (belowFloorGroupsOnly && vetoGroupsOnly) {
    return "No groups match the veto and below-floor filters. Hidden groups still count in the model.";
  }
  if (vetoGroupsOnly && hideVetoGroups) {
    return "No groups remain after hiding veto groups. Hidden groups still count in the model. A veto is a number you entered, not a legal right.";
  }
  if (belowFloorGroupsOnly) {
    return "No groups are below their support floor or the approval threshold on the inspected package. Hidden groups still count in the model.";
  }
  if (vetoGroupsOnly) {
    return "No veto groups match this filter. Clear it to see every group. Hidden groups still count in the model.";
  }
  return "Add a participant group to begin.";
}

function visibleParticipantGroups() {
  const inspected = inspectedPackage(currentResult());
  const below = inspected
    ? groupsBelowSupportRequirement(state.proposal, inspected)
    : { status: "ok", groups: [] };
  const belowIds = new Set(below.status === "ok" ? below.groups.map((group) => group.id) : []);
  const meeting = inspected
    ? groupsMeetingDeclaredSupportFloor(state.proposal, inspected)
    : { status: "ok", groups: [] };
  const meetingIds = new Set(meeting.status === "ok" ? meeting.groups.map((group) => group.id) : []);
  const meetingThreshold = inspected
    ? groupsMeetingApprovalThreshold(state.proposal, inspected)
    : { status: "ok", groups: [] };
  const meetingThresholdIds = new Set(meetingThreshold.status === "ok" ? meetingThreshold.groups.map((group) => group.id) : []);
  const belowThreshold = inspected
    ? groupsBelowApprovalThreshold(state.proposal, inspected)
    : { status: "ok", groups: [] };
  const belowThresholdIds = new Set(belowThreshold.status === "ok" ? belowThreshold.groups.map((group) => group.id) : []);
  const declaredBelowFloor = inspected
    ? groupsBelowDeclaredSupportFloor(state.proposal, inspected)
    : { status: "ok", groups: [] };
  const visible = state.proposal.groups.filter((group) => {
    if (vetoGroupsOnly && group.veto !== true) return false;
    if (belowFloorGroupsOnly && !belowIds.has(group.id)) return false;
    if (hideGroupsAtFloor && meetingIds.has(group.id)) return false;
    if (hideGroupsWithoutFloors && !Object.hasOwn(group, "minSupport")) return false;
    if (hideGroupsMeetingThreshold && meetingThresholdIds.has(group.id)) return false;
    if (hideGroupsBelowThreshold && belowThresholdIds.has(group.id)) return false;
    if (hideVetoGroups && group.veto === true) return false;
    if (hideNonVetoGroups && group.veto !== true) return false;
    if (hideFirstVetoGroup) {
      const firstVeto = state.proposal.groups.find((row) => row.veto === true);
      if (firstVeto && group.id === firstVeto.id) return false;
    }
    if (hideLastVetoGroup) {
      const vetoGroups = state.proposal.groups.filter((row) => row.veto === true);
      const lastVeto = vetoGroups[vetoGroups.length - 1];
      if (lastVeto && group.id === lastVeto.id) return false;
    }
    if (hideFirstNonVetoGroup) {
      const firstNonVeto = state.proposal.groups.find((row) => row.veto !== true);
      if (firstNonVeto && group.id === firstNonVeto.id) return false;
    }
    if (hideLastNonVetoGroup) {
      const nonVetoGroups = state.proposal.groups.filter((row) => row.veto !== true);
      const lastNonVeto = nonVetoGroups[nonVetoGroups.length - 1];
      if (lastNonVeto && group.id === lastNonVeto.id) return false;
    }
    if (hideLastGroupBelowThreshold) {
      const lastBelow = belowThreshold.status === "ok" ? belowThreshold.groups[belowThreshold.groups.length - 1] : null;
      if (lastBelow && group.id === lastBelow.id) return false;
    }
    if (hideFirstGroupBelowThreshold) {
      const firstBelow = belowThreshold.status === "ok" ? belowThreshold.groups[0] : null;
      if (firstBelow && group.id === firstBelow.id) return false;
    }
    if (hideLastGroupAtOrAboveThreshold) {
      const lastAtOrAbove = meetingThreshold.status === "ok" ? meetingThreshold.groups[meetingThreshold.groups.length - 1] : null;
      if (lastAtOrAbove && group.id === lastAtOrAbove.id) return false;
    }
    if (hideFirstGroupAtOrAboveThreshold) {
      const firstAtOrAbove = meetingThreshold.status === "ok" ? meetingThreshold.groups[0] : null;
      if (firstAtOrAbove && group.id === firstAtOrAbove.id) return false;
    }
    if (hideLastGroupAtFloor) {
      const lastAtFloor = meeting.status === "ok" ? meeting.groups[meeting.groups.length - 1] : null;
      if (lastAtFloor && group.id === lastAtFloor.id) return false;
    }
    if (hideFirstGroupAtFloor) {
      const firstAtFloor = meeting.status === "ok" ? meeting.groups[0] : null;
      if (firstAtFloor && group.id === firstAtFloor.id) return false;
    }
    if (hideFirstGroupBelowFloor) {
      const firstBelowFloor = declaredBelowFloor.status === "ok" ? declaredBelowFloor.groups[0] : null;
      if (firstBelowFloor && group.id === firstBelowFloor.id) return false;
    }
    if (hideLastGroupBelowFloor) {
      const lastBelowFloor = declaredBelowFloor.status === "ok" ? declaredBelowFloor.groups[declaredBelowFloor.groups.length - 1] : null;
      if (lastBelowFloor && group.id === lastBelowFloor.id) return false;
    }
    if (hideFirstGroupWithoutFloor) {
      const withoutFloor = groupsWithoutDeclaredSupportFloor(state.proposal);
      const firstWithoutFloor = withoutFloor.status === "ok" ? withoutFloor.groups[0] : null;
      if (firstWithoutFloor && group.id === firstWithoutFloor.id) return false;
    }
    if (hideLastGroupWithoutFloor) {
      const withoutFloor = groupsWithoutDeclaredSupportFloor(state.proposal);
      const lastWithoutFloor = withoutFloor.status === "ok" ? withoutFloor.groups[withoutFloor.groups.length - 1] : null;
      if (lastWithoutFloor && group.id === lastWithoutFloor.id) return false;
    }
    return true;
  });
  return { visible, belowIds };
}

function renderGroups(vetoBlocks = new Set()) {
  const checkbox = $("#veto-groups-only");
  if (checkbox) checkbox.checked = vetoGroupsOnly;
  const belowCheckbox = $("#below-floor-groups-only");
  if (belowCheckbox) belowCheckbox.checked = belowFloorGroupsOnly;
  const hideAtFloorCheckbox = $("#hide-groups-at-floor");
  if (hideAtFloorCheckbox) hideAtFloorCheckbox.checked = hideGroupsAtFloor;
  const hideWithoutFloorsCheckbox = $("#hide-groups-without-floors");
  if (hideWithoutFloorsCheckbox) hideWithoutFloorsCheckbox.checked = hideGroupsWithoutFloors;
  const hideMeetingThresholdCheckbox = $("#hide-groups-meeting-threshold");
  if (hideMeetingThresholdCheckbox) hideMeetingThresholdCheckbox.checked = hideGroupsMeetingThreshold;
  const hideBelowThresholdCheckbox = $("#hide-groups-below-threshold");
  if (hideBelowThresholdCheckbox) hideBelowThresholdCheckbox.checked = hideGroupsBelowThreshold;
  const hideVetoGroupsCheckbox = $("#hide-veto-groups");
  if (hideVetoGroupsCheckbox) hideVetoGroupsCheckbox.checked = hideVetoGroups;
  const hideNonVetoGroupsCheckbox = $("#hide-non-veto-groups");
  if (hideNonVetoGroupsCheckbox) hideNonVetoGroupsCheckbox.checked = hideNonVetoGroups;
  const hideFirstVetoGroupCheckbox = $("#hide-first-veto-group");
  if (hideFirstVetoGroupCheckbox) hideFirstVetoGroupCheckbox.checked = hideFirstVetoGroup;
  const hideLastVetoGroupCheckbox = $("#hide-last-veto-group");
  if (hideLastVetoGroupCheckbox) hideLastVetoGroupCheckbox.checked = hideLastVetoGroup;
  const hideFirstNonVetoGroupCheckbox = $("#hide-first-non-veto-group");
  if (hideFirstNonVetoGroupCheckbox) hideFirstNonVetoGroupCheckbox.checked = hideFirstNonVetoGroup;
  const hideLastNonVetoGroupCheckbox = $("#hide-last-non-veto-group");
  if (hideLastNonVetoGroupCheckbox) hideLastNonVetoGroupCheckbox.checked = hideLastNonVetoGroup;
  const hideLastGroupBelowThresholdCheckbox = $("#hide-last-group-below-threshold");
  if (hideLastGroupBelowThresholdCheckbox) hideLastGroupBelowThresholdCheckbox.checked = hideLastGroupBelowThreshold;
  const hideFirstGroupBelowThresholdCheckbox = $("#hide-first-group-below-threshold");
  if (hideFirstGroupBelowThresholdCheckbox) hideFirstGroupBelowThresholdCheckbox.checked = hideFirstGroupBelowThreshold;
  const hideLastGroupAtOrAboveThresholdCheckbox = $("#hide-last-group-at-or-above-threshold");
  if (hideLastGroupAtOrAboveThresholdCheckbox) hideLastGroupAtOrAboveThresholdCheckbox.checked = hideLastGroupAtOrAboveThreshold;
  const hideFirstGroupAtOrAboveThresholdCheckbox = $("#hide-first-group-at-or-above-threshold");
  if (hideFirstGroupAtOrAboveThresholdCheckbox) hideFirstGroupAtOrAboveThresholdCheckbox.checked = hideFirstGroupAtOrAboveThreshold;
  const hideLastGroupAtFloorCheckbox = $("#hide-last-group-at-floor");
  if (hideLastGroupAtFloorCheckbox) hideLastGroupAtFloorCheckbox.checked = hideLastGroupAtFloor;
  const hideFirstGroupAtFloorCheckbox = $("#hide-first-group-at-floor");
  if (hideFirstGroupAtFloorCheckbox) hideFirstGroupAtFloorCheckbox.checked = hideFirstGroupAtFloor;
  const hideFirstGroupBelowFloorCheckbox = $("#hide-first-group-below-floor");
  if (hideFirstGroupBelowFloorCheckbox) hideFirstGroupBelowFloorCheckbox.checked = hideFirstGroupBelowFloor;
  const hideLastGroupBelowFloorCheckbox = $("#hide-last-group-below-floor");
  if (hideLastGroupBelowFloorCheckbox) hideLastGroupBelowFloorCheckbox.checked = hideLastGroupBelowFloor;
  const hideLastGroupWithoutFloorCheckbox = $("#hide-last-group-without-floor");
  if (hideLastGroupWithoutFloorCheckbox) hideLastGroupWithoutFloorCheckbox.checked = hideLastGroupWithoutFloor;
  const hideFirstGroupWithoutFloorCheckbox = $("#hide-first-group-without-floor");
  if (hideFirstGroupWithoutFloorCheckbox) hideFirstGroupWithoutFloorCheckbox.checked = hideFirstGroupWithoutFloor;
  const { visible, belowIds } = visibleParticipantGroups();
  const status = $("#veto-groups-status");
  const groupFiltersOn = vetoGroupsOnly || belowFloorGroupsOnly || hideGroupsAtFloor || hideGroupsWithoutFloors || hideGroupsMeetingThreshold || hideGroupsBelowThreshold || hideVetoGroups || hideNonVetoGroups || hideFirstVetoGroup || hideLastVetoGroup || hideFirstNonVetoGroup || hideLastNonVetoGroup || hideLastGroupBelowThreshold || hideFirstGroupBelowThreshold || hideLastGroupAtOrAboveThreshold || hideFirstGroupAtOrAboveThreshold || hideLastGroupAtFloor || hideFirstGroupAtFloor || hideFirstGroupBelowFloor || hideLastGroupBelowFloor || hideLastGroupWithoutFloor || hideFirstGroupWithoutFloor;
  if (!visible.length) {
    const message = hiddenGroupsEmptyState();
    if (status) status.textContent = groupFiltersOn ? message : "";
    $("#groups-editor").innerHTML = `<p class="empty-state">${message}</p>`;
  } else {
    if (status) status.textContent = groupFiltersOn ? `Showing ${visible.length} of ${state.proposal.groups.length} groups. Hidden groups still count in the model.` : "";
    $("#groups-editor").innerHTML = visible.map((group) => `
    <div class="group-row${vetoBlocks.has(group.id) ? " veto-blocking" : ""}"${vetoBlocks.has(group.id) ? ` data-veto-block="${escapeHtml(group.id)}"` : ""}${belowIds.has(group.id) ? ` data-below-floor="${escapeHtml(group.id)}"` : ""}${vetoBlocks.has(group.id) || belowIds.has(group.id) ? " tabindex=\"-1\"" : ""}>
      <label>Group<input data-field="group-name" data-group-id="${escapeHtml(group.id)}" value="${escapeHtml(group.name)}" maxlength="80" aria-label="Group name"></label>
      <label>Weight<input data-field="group-weight" data-group-id="${escapeHtml(group.id)}" type="number" min="0" max="1000000" step="any" required value="${group.weight}" aria-label="${escapeHtml(group.name)} weight"></label>
      <label class="group-floor">Minimum support (%)<input data-field="group-floor" data-group-id="${escapeHtml(group.id)}" type="number" min="0" max="100" step="any" value="${group.minSupport ?? ""}" placeholder="No floor" aria-label="${escapeHtml(group.name)} minimum support" aria-describedby="floor-note"></label>
      <label class="group-floor">Downside margin (points)<input data-field="group-uncertainty" data-group-id="${escapeHtml(group.id)}" type="number" min="0" max="100" step="any" value="${group.supportUncertainty ?? ""}" placeholder="No margin" aria-label="${escapeHtml(group.name)} downside margin in support points" aria-describedby="uncertainty-note"></label>
      <label class="group-veto"><input data-field="group-veto" data-group-id="${escapeHtml(group.id)}" type="checkbox" ${group.veto === true ? "checked" : ""} aria-describedby="veto-note" aria-label="${escapeHtml(group.name)} veto"> Veto group (average support must meet the threshold)</label>
      ${vetoBlocks.has(group.id) ? '<p class="veto-blocking-note">Veto not met on the inspected package. This is a numerical constraint, not a legal right.</p>' : ""}
      <div class="group-actions">
      <button class="text-button" type="button" data-action="duplicate-group" data-group-id="${escapeHtml(group.id)}" ${state.proposal.groups.length >= MAX_GROUPS ? "disabled" : ""}>Duplicate</button>
      <button class="text-button" type="button" data-action="reset-group-support" data-group-id="${escapeHtml(group.id)}">Clear scores</button>
      <button class="text-button danger" type="button" data-action="remove-group" data-group-id="${escapeHtml(group.id)}" ${state.proposal.groups.length <= 1 ? "disabled" : ""}>Remove</button>
      </div>
    </div>`).join("");
  }
  const total = state.proposal.groups.reduce((sum, group) => sum + (Number.isFinite(group.weight) && group.weight > 0 ? group.weight : 0), 0);
  if (!(total > 0)) {
    $("#weight-shares").innerHTML = '<p class="field-note">Weight shares need positive finite weights.</p>';
    return;
  }
  $("#weight-shares").innerHTML = `<p class="field-note">Each share is that group's weight divided by the total (${total}). Shares are mixing weights in the approval formula, not voting rights.</p><div class="options-table-wrap" tabindex="0" role="region" aria-label="Weight shares table"><table class="coalition-table"><thead><tr><th scope="col">Group</th><th scope="col">Weight</th><th scope="col">Share of total</th></tr></thead><tbody>${state.proposal.groups.map((group) => `<tr><th scope="row">${escapeHtml(group.name)}</th><td>${group.weight}</td><td>${Number.isFinite(group.weight) && group.weight > 0 ? `${((group.weight / total) * 100).toFixed(1)}%` : "Invalid"}</td></tr>`).join("")}</tbody></table></div>`;
  updateActiveCounts();
}

function renderRelationships() {
  const rules = state.proposal.relationships ?? [];
  const editor = $("#relationships-editor");
  const status = $("#relationships-status");
  if (!editor) return;
  if (!rules.length) {
    editor.innerHTML = `<p class="empty-state">No relationships. Every combination of one option per clause stays eligible.</p>`;
    if (status) status.textContent = "";
    return;
  }
  const optionChoices = (selectedId, slotLabel) => `<select data-field="relationship-option" data-rule-id="${escapeHtml(selectedId.ruleId)}" data-slot="${slotLabel}" aria-label="${escapeHtml(slotLabel)} option for rule ${escapeHtml(selectedId.ruleId)}">${state.proposal.clauses.map((clause) => `<optgroup label="${escapeHtml(clause.title)}">${clause.options.map((option) => `<option value="${escapeHtml(option.id)}" ${option.id === selectedId.optionId ? "selected" : ""}>${escapeHtml(option.label)}</option>`).join("")}</optgroup>`).join("")}</select>`;
  editor.innerHTML = rules.map((rule) => {
    const head = rule.kind === "requires" ? "Prerequisite" : rule.kind === "excludes" ? "Incompatible pair" : "Linked set";
    let body = "";
    if (rule.kind === "requires") {
      body = `<label>Option ${optionChoices({ ruleId: rule.id, optionId: rule.option }, "option")}</label><span aria-hidden="true">requires</span><label>Required option ${optionChoices({ ruleId: rule.id, optionId: rule.requires }, "requires")}</label>`;
    } else if (rule.kind === "excludes") {
      body = rule.options.map((optionId, index) => `<label>Option ${index + 1} ${optionChoices({ ruleId: rule.id, optionId }, `option-${index}`)}</label>`).join(`<span aria-hidden="true">excludes</span>`);
    } else {
      body = rule.options.map((optionId, index) => `<label>Option ${index + 1} ${optionChoices({ ruleId: rule.id, optionId }, `option-${index}`)}</label>`).join("") + (rule.options.length < 8 ? `<button class="text-button" type="button" data-action="add-linked-option" data-rule-id="${escapeHtml(rule.id)}">Add option</button>` : "");
    }
    return `<div class="group-row"><strong>${head}</strong> ${body} <button class="text-button danger" type="button" data-action="remove-relationship" data-rule-id="${escapeHtml(rule.id)}">Remove</button></div>`;
  }).join("");
  if (status) {
    const result = currentResult();
    status.textContent = result.status === "invalid"
      ? "Resolve the invalid rule before searching; the message names the problem."
      : `${rules.length} relationship${rules.length === 1 ? "" : "s"} in force. The search honors every rule.`;
  }
}

function currentWeightKey() {
  return JSON.stringify(state.proposal.groups.map((group) => [group.id, group.weight]));
}

function renderWeightPreview() {
  const target = $("#weight-renorm");
  if (!target) return;
  if (weightPreview && weightPreviewKey !== currentWeightKey()) {
    weightPreview = null;
    weightPreviewKey = "";
  }
  if (!weightPreview) {
    target.innerHTML = '<p class="field-note">Renormalize divides each weight by the current total so the weights sum to 1. Preview first. Apply is an ordinary undoable edit. Mixing weights are not voting rights.</p><button class="text-button" type="button" data-action="preview-renorm">Preview renormalize weights</button>';
    return;
  }
  if (weightPreview.status !== "ok") {
    target.innerHTML = `<p class="field-note">${escapeHtml(weightPreview.errors[0])}</p><button class="text-button" type="button" data-action="preview-renorm">Preview renormalize weights</button>`;
    return;
  }
  target.innerHTML = `<p class="field-note">Current total ${weightPreview.total}. After apply, weights sum to 1. Mixing weights are not voting rights.</p><div class="options-table-wrap" tabindex="0" role="region" aria-label="Weights after apply table"><table class="coalition-table"><thead><tr><th scope="col">Group</th><th scope="col">Current weight</th><th scope="col">Weight after apply</th></tr></thead><tbody>${weightPreview.rows.map((row) => `<tr><th scope="row">${escapeHtml(row.name)}</th><td>${row.current}</td><td>${row.next}</td></tr>`).join("")}</tbody></table></div><div class="scenario-actions"><button class="button button-brick" type="button" data-action="apply-renorm">Apply renormalized weights</button> <button class="text-button" type="button" data-action="dismiss-renorm">Dismiss preview</button></div>`;
}

function clauseMatchesFilter(clause, query) {
  if (query === "") return true;
  if (clause.title.toLowerCase().includes(query)) return true;
  return clause.options.some((option) => option.label.toLowerCase().includes(query));
}

function renderClauses() {
  const { groups } = state.proposal;
  const query = clauseFilter.trim().toLowerCase();
  const checkbox = $("#locked-clauses-only");
  if (checkbox) checkbox.checked = lockedClausesOnly;
  const hideUnlockedCheckbox = $("#hide-unlocked-clauses");
  if (hideUnlockedCheckbox) hideUnlockedCheckbox.checked = hideUnlockedClauses;
  const hideLockedCheckbox = $("#hide-locked-clauses");
  if (hideLockedCheckbox) hideLockedCheckbox.checked = hideLockedClauses;
  const changedCheckbox = $("#changed-clauses-only");
  if (changedCheckbox) changedCheckbox.checked = changedClausesOnly;
  const overBudgetCheckbox = $("#over-budget-clauses-only");
  if (overBudgetCheckbox) overBudgetCheckbox.checked = overBudgetClausesOnly;
  const noCheaperCheckbox = $("#no-cheaper-remaining-clauses-only");
  if (noCheaperCheckbox) noCheaperCheckbox.checked = noCheaperRemainingClausesOnly;
  const changed = changedClauseIds(state.proposal, currentResult());
  const changedIds = new Set(changed.status === "ok" ? changed.clauseIds : []);
  const overBudget = overBudgetClauseIds(state.proposal, currentResult());
  const overBudgetIds = new Set(overBudget.status === "ok" ? overBudget.clauseIds : []);
  const noCheaper = clausesWithoutCheaperRemainingOption(state.proposal, currentResult());
  const noCheaperIds = new Set(noCheaper.status === "ok" ? noCheaper.clauseIds : []);
  const recommendedIds = new Set((currentResult().agreement?.options ?? []).map((option) => option.id));
  const visible = state.proposal.clauses.filter((clause) => {
    if (lockedClausesOnly && clause.lockedOptionId === undefined) return false;
    if (hideUnlockedClauses && clause.lockedOptionId === undefined) return false;
    if (hideLockedClauses && clause.lockedOptionId !== undefined) return false;
    if (changedClausesOnly && !changedIds.has(clause.id)) return false;
    if (overBudgetClausesOnly && !overBudgetIds.has(clause.id)) return false;
    if (noCheaperRemainingClausesOnly && !noCheaperIds.has(clause.id)) return false;
    return clauseMatchesFilter(clause, query);
  });
  const status = $("#clause-filter-status");
  const clauseFiltersIdle = query === "" && !lockedClausesOnly && !hideUnlockedClauses && !hideLockedClauses && !changedClausesOnly && !overBudgetClausesOnly && !noCheaperRemainingClausesOnly;
  if (!visible.length) {
    const message = noCheaperRemainingClausesOnly && query === "" && !lockedClausesOnly && !changedClausesOnly && !overBudgetClausesOnly
      ? "No clauses lack a remaining cheaper option than the recommendation. Hidden cards still count in the model."
      : overBudgetClausesOnly && query === "" && !lockedClausesOnly && !changedClausesOnly
      ? "No clauses have a cheapest remaining change that exceeds the remaining budget. Hidden cards still count in the model."
      : changedClausesOnly && query === "" && !lockedClausesOnly
      ? "No clauses differ between the original and recommended packages. Hidden cards still count in the model."
      : hideUnlockedClauses && query === ""
        ? "No clauses remain after hiding unlocked clauses. Hidden cards still count in the model."
      : hideLockedClauses && query === ""
        ? "No clauses remain after hiding locked clauses. Hidden cards still count in the model."
      : lockedClausesOnly && query === ""
        ? "No locked clauses match this filter. Clear it to see every clause. Hidden cards still count in the model."
        : "No clauses match this filter. Clear the search to see every clause. Hidden cards still count in the model.";
    if (status) status.textContent = message;
    $("#clauses-editor").innerHTML = `<p class="empty-state">${message}</p>`;
    return;
  }
  if (status) status.textContent = clauseFiltersIdle ? "" : `Showing ${visible.length} of ${state.proposal.clauses.length} clauses. Hidden cards still count in the model.`;
  $("#clauses-editor").innerHTML = visible.map((clause, clauseIndex) => `
    <article class="clause-card" data-clause-id="${escapeHtml(clause.id)}" aria-label="${escapeHtml(clause.title)}">
      <div class="clause-top">
        <label><span class="visually-hidden">Clause title</span><input class="clause-title-input" data-field="clause-title" data-clause-id="${escapeHtml(clause.id)}" value="${escapeHtml(clause.title)}" maxlength="120" aria-label="Clause ${clauseIndex + 1} title"></label>
        <div class="clause-tools">
          <button class="text-button" type="button" data-action="move-clause" data-direction="up" data-clause-id="${escapeHtml(clause.id)}" ${state.proposal.clauses[0].id === clause.id ? "disabled" : ""}>Move up</button>
          <button class="text-button" type="button" data-action="move-clause" data-direction="down" data-clause-id="${escapeHtml(clause.id)}" ${state.proposal.clauses.at(-1).id === clause.id ? "disabled" : ""}>Move down</button>
          <button class="text-button" type="button" data-action="duplicate-clause" data-clause-id="${escapeHtml(clause.id)}" ${state.proposal.clauses.length >= MAX_CLAUSES ? "disabled" : ""}>Duplicate clause</button>
          <button class="text-button danger" type="button" data-action="remove-clause" data-clause-id="${escapeHtml(clause.id)}" ${state.proposal.clauses.length <= 1 ? "disabled" : ""}>Remove clause</button>
        </div>
      </div>
      <div class="clause-settings">
      <label class="clause-lock">Lock clause to an option
        <select data-field="clause-lock" data-clause-id="${escapeHtml(clause.id)}" aria-label="${escapeHtml(clause.title)} locked option">
          <option value="">No lock, search all options</option>
          ${clause.options.map((option) => `<option value="${escapeHtml(option.id)}" ${clause.lockedOptionId === option.id ? "selected" : ""}>${escapeHtml(option.label)}</option>`).join("")}
        </select>
      </label>
      <label class="clause-note">Facilitator note (optional)
        <input data-field="clause-note" data-clause-id="${escapeHtml(clause.id)}" type="text" maxlength="240" value="${escapeHtml(clause.note ?? "")}" placeholder="Not used by the solver" aria-label="${escapeHtml(clause.title)} facilitator note">
      </label>
      </div>
      <div class="options-table-wrap" tabindex="0" role="region" aria-label="Options table for ${escapeHtml(clause.title)}"><table class="options-table">
        <thead><tr><th scope="col" class="option-column">Option</th><th scope="col">Change cost</th>${groups.map((group) => `<th scope="col">${escapeHtml(group.name)}<br>support</th>`).join("")}<th scope="col"><span class="visually-hidden">Actions</span></th></tr></thead>
        <tbody>${clause.options.map((option) => `
          <tr>
            <td class="option-cell"><input class="option-label-input" data-field="option-label" data-clause-id="${escapeHtml(clause.id)}" data-option-id="${escapeHtml(option.id)}"${recommendedIds.has(option.id) ? ` data-recommended-option="${escapeHtml(option.id)}"` : ""} value="${escapeHtml(option.label)}" maxlength="240" aria-label="${escapeHtml(clause.title)}, ${escapeHtml(option.label)} label">${option.original ? '<span class="original-marker">Original option</span>' : ""}${recommendedIds.has(option.id) ? '<span class="original-marker">Recommended option</span>' : ""}</td>
            <td data-label="Change cost">${option.original ? '<span class="original-marker">0</span>' : `<input data-field="option-cost" data-clause-id="${escapeHtml(clause.id)}" data-option-id="${escapeHtml(option.id)}" type="number" min="0" max="1000000000" step="any" required value="${option.changeCost}" aria-label="${escapeHtml(option.label)} change cost">`}</td>
            ${groups.map((group) => `<td data-label="${escapeHtml(group.name)} support"><input data-field="option-support" data-clause-id="${escapeHtml(clause.id)}" data-option-id="${escapeHtml(option.id)}" data-group-id="${escapeHtml(group.id)}" type="number" min="0" max="100" step="any" required value="${Number.isFinite(option.support[group.id]) ? option.support[group.id] : ""}" aria-label="${escapeHtml(option.label)}, ${escapeHtml(group.name)} support"></td>`).join("")}
            <td><div class="option-tools">${option.original ? "" : `<button class="text-button" type="button" data-action="try-option" data-clause-id="${escapeHtml(clause.id)}" data-option-id="${escapeHtml(option.id)}" aria-label="Try ${escapeHtml(option.label)}">Try</button>`}<button class="text-button" type="button" data-action="toggle-clause-lock" data-clause-id="${escapeHtml(clause.id)}" data-option-id="${escapeHtml(option.id)}" aria-label="${clause.lockedOptionId === option.id ? "Unlock" : "Lock"} ${escapeHtml(option.label)}">${clause.lockedOptionId === option.id ? "Unlock" : "Lock"}</button><button class="text-button" type="button" data-action="duplicate-option" data-clause-id="${escapeHtml(clause.id)}" data-option-id="${escapeHtml(option.id)}" ${clause.options.length >= MAX_OPTIONS_PER_CLAUSE ? "disabled" : ""} aria-label="Duplicate ${escapeHtml(option.label)}">Duplicate</button>${option.original ? "" : `<button class="text-button danger" type="button" data-action="remove-option" data-clause-id="${escapeHtml(clause.id)}" data-option-id="${escapeHtml(option.id)}" ${clause.options.length <= 3 || clause.lockedOptionId === option.id ? "disabled" : ""} aria-label="Remove ${escapeHtml(option.label)}">Remove</button>`}${clause.lockedOptionId === option.id ? '<span class="original-marker">Locked</span>' : ""}</div></td>
          </tr>`).join("")}</tbody>
      </table></div>
      <button class="text-button add-alternative" type="button" data-action="add-option" data-clause-id="${escapeHtml(clause.id)}" ${clause.options.length >= MAX_OPTIONS_PER_CLAUSE ? "disabled" : ""}>Add alternative</button>
    </article>`).join("");
  updateActiveCounts();
}

function renderBallot(vetoBlocks = blockingVetoIds(currentResult())) {
  const proposal = state.proposal;
  const result = currentResult();
  const recommendedIds = new Set((result.agreement?.options ?? []).map((option) => option.id));
  const blocking = proposal.groups.filter((group) => vetoBlocks.has(group.id));
  const vetoNote = blocking.length
    ? `<p class="veto-blocking-note">Veto not met on the inspected package for: ${blocking.map((group) => escapeHtml(groupDisplayName(group))).join(", ")}. This is a numerical constraint, not a legal right.</p>`
    : "";
  const recommendedNote = recommendedIds.size
    ? "<p>Recommended package option labels are marked on each clause. This is a decision aid, not a recorded vote.</p>"
    : "<p>No recommended package is available to mark. This is a decision aid, not a recorded vote.</p>";
  const remaining = formatRemainingChangeBudgetMarkdown(proposal, result);
  const remainingLine = remaining.status === "ok" || remaining.status === "unavailable"
    ? `<p>${escapeHtml(remaining.text.trim())}</p>`
    : "";
  const threshold = formatApprovalThresholdMarkdown(proposal);
  const thresholdLine = threshold.status === "ok"
    ? `<p>${escapeHtml(threshold.text.trim())}</p>`
    : "";
  const lockCount = formatCurrentLockCountMarkdown(proposal);
  const lockCountLine = lockCount.status === "ok"
    ? `<p>${escapeHtml(lockCount.text.trim())}</p>`
    : "";
  const firstLocked = formatFirstLockedClauseOptionLabelMarkdown(proposal);
  const firstLockedLine = firstLocked.status === "ok"
    ? `<p>${escapeHtml(firstLocked.text.trim())}</p>`
    : "";
  const belowFloorCount = formatGroupsBelowSupportFloorCountMarkdown(proposal, inspectedPackage(result));
  const belowFloorCountLine = belowFloorCount.status === "ok" || belowFloorCount.status === "unavailable"
    ? `<p>${escapeHtml(belowFloorCount.text.trim())}</p>`
    : "";
  const firstBelowFloor = formatFirstBelowSupportFloorGroupLabelMarkdown(proposal, inspectedPackage(result));
  let firstBelowFloorLine = "";
  if (firstBelowFloor.status === "ok" || firstBelowFloor.status === "unavailable") {
    if (printRedacted && firstBelowFloor.status === "ok" && !firstBelowFloor.empty) {
      const below = groupsBelowDeclaredSupportFloor(proposal, inspectedPackage(result));
      const first = below.status === "ok" ? below.groups[0] : null;
      const group = first ? proposal.groups.find((row) => row.id === first.id) : null;
      const name = group ? groupDisplayName(group) : "Group";
      firstBelowFloorLine = `<p>First below-floor group: ${escapeHtml(name)}. A floor is a number you entered, not a legal quorum. The label is not a legal identity.</p>`;
    } else {
      firstBelowFloorLine = `<p>${escapeHtml(firstBelowFloor.text.trim())}</p>`;
    }
  }
  const thresholdGroupCount = formatGroupsMeetingApprovalThresholdCountMarkdown(proposal, inspectedPackage(result));
  const thresholdGroupCountLine = thresholdGroupCount.status === "ok" || thresholdGroupCount.status === "unavailable"
    ? `<p>${escapeHtml(thresholdGroupCount.text.trim())}</p>`
    : "";
  const firstVeto = formatFirstVetoGroupLabelMarkdown(proposal);
  let firstVetoLine = "";
  if (firstVeto.status === "ok") {
    if (printRedacted && !firstVeto.empty) {
      const first = proposal.groups.find((row) => row.veto === true);
      const name = first ? groupDisplayName(first) : "Group";
      firstVetoLine = `<p>First veto group: ${escapeHtml(name)}. A veto is a number you entered, not a legal right.</p>`;
    } else {
      firstVetoLine = `<p>${escapeHtml(firstVeto.text.trim())}</p>`;
    }
  }
  const vetoCount = formatVetoGroupCountMarkdown(proposal);
  const vetoCountLine = vetoCount.status === "ok"
    ? `<p>${escapeHtml(vetoCount.text.trim())}</p>`
    : "";
  const firstNonVeto = formatFirstNonVetoGroupLabelMarkdown(proposal);
  let firstNonVetoLine = "";
  if (firstNonVeto.status === "ok") {
    if (printRedacted && !firstNonVeto.empty) {
      const first = proposal.groups.find((row) => row.veto !== true);
      const name = first ? groupDisplayName(first) : "Group";
      firstNonVetoLine = `<p>First non-veto group: ${escapeHtml(name)}. A veto is a number you entered, not a legal right. The label is not a legal identity.</p>`;
    } else {
      firstNonVetoLine = `<p>${escapeHtml(firstNonVeto.text.trim())}</p>`;
    }
  }
  const lastVeto = formatLastVetoGroupLabelMarkdown(proposal);
  let lastVetoLine = "";
  if (lastVeto.status === "ok") {
    if (printRedacted && !lastVeto.empty) {
      const vetoGroups = proposal.groups.filter((row) => row.veto === true);
      const last = vetoGroups[vetoGroups.length - 1];
      const name = last ? groupDisplayName(last) : "Group";
      lastVetoLine = `<p>Last veto group: ${escapeHtml(name)}. A veto is a number you entered, not a legal right.</p>`;
    } else {
      lastVetoLine = `<p>${escapeHtml(lastVeto.text.trim())}</p>`;
    }
  }
  const groupList = proposal.groups.map((group) => escapeHtml(groupDisplayName(group))).join(", ");
  $("#ballot-body").innerHTML = `<p><strong>${escapeHtml(proposal.title || "Untitled proposal")}</strong>. Threshold ${Number.isFinite(proposal.threshold) ? `${proposal.threshold}%` : "invalid"}.</p><p>Participant groups: ${groupList}.</p>${recommendedNote}${remainingLine}${thresholdLine}${lockCountLine}${firstLockedLine}${belowFloorCountLine}${firstBelowFloorLine}${thresholdGroupCountLine}${firstVetoLine}${vetoCountLine}${firstNonVetoLine}${lastVetoLine}${vetoNote}${proposal.clauses.map((clause) => {
    const recommended = clause.options.find((option) => recommendedIds.has(option.id));
    const recommendedLine = recommended ? `<p>Recommended: ${escapeHtml(recommended.label)}</p>` : "";
    return `<section class="ballot-clause"><h3>${escapeHtml(clause.title)}</h3>${clause.note ? `<p>Facilitator note: ${escapeHtml(clause.note)}</p>` : ""}${recommendedLine}<ul>${clause.options.map((option) => `<li><span class="ballot-box" aria-hidden="true"></span>${escapeHtml(option.label)}${option.original ? " (original)" : ""}${recommendedIds.has(option.id) ? " (recommended)" : ""}${option.changeCost ? ` · cost ${option.changeCost}` : ""}</li>`).join("")}</ul></section>`;
  }).join("")}`;
}

function renderResults(result, vetoBlocks = blockingVetoIds(result)) {
  const { proposal } = state;
  renderAlternatives(result);
  renderManualPackage(result);
  renderStressTest(result);
  renderScenarioComparison(result);
  renderSupportTolerance(result);
  refreshTradeoffs(result);
  const alert = $("#result-alert");
  const meta = $("#search-meta");
  $("#export-button").disabled = result.status === "invalid";
  $("#export-workspace-button").disabled = result.status === "invalid";
  $("#csv-button").disabled = result.status === "invalid";
  $("#matrix-export-button").disabled = result.status === "invalid";
  $("#groups-export-button").disabled = result.status === "invalid";
  $("#clauses-export-button").disabled = result.status === "invalid";
  $("#worksheet-button").disabled = result.status === "invalid";
  $("#worksheet-csv-button").disabled = result.status === "invalid";
  $("#copy-package-button").disabled = result.status === "invalid";
  $("#copy-option-count-button").disabled = result.status === "invalid";
  $("#copy-original-versus-recommended-button").disabled = result.status === "invalid";
  $("#copy-group-support-button").disabled = result.status === "invalid" || result.status === "too_large";
  $("#copy-remaining-budget-button").disabled = result.status === "invalid";
  $("#copy-approval-threshold-button").disabled = result.status === "invalid";
  $("#copy-packages-table-button").disabled = result.status === "invalid";
  $("#copy-locks-button").disabled = result.status === "invalid";
  $("#copy-lock-count-button").disabled = result.status === "invalid";
  $("#copy-first-locked-option-button").disabled = result.status === "invalid";
  $("#copy-below-floor-count-button").disabled = result.status === "invalid";
  $("#copy-first-below-floor-group-button").disabled = result.status === "invalid";
  $("#copy-threshold-group-count-button").disabled = result.status === "invalid";
  $("#copy-first-veto-group-button").disabled = result.status === "invalid";
  $("#copy-veto-group-count-button").disabled = result.status === "invalid";
  $("#copy-first-non-veto-group-button").disabled = result.status === "invalid";
  $("#copy-last-veto-group-button").disabled = result.status === "invalid";
  $("#copy-last-non-veto-group-button").disabled = result.status === "invalid";
  $("#copy-last-below-threshold-group-button").disabled = result.status === "invalid";
  $("#copy-first-below-threshold-group-button").disabled = result.status === "invalid";
  $("#copy-last-group-at-or-above-threshold-button").disabled = result.status === "invalid";
  $("#copy-first-group-at-or-above-threshold-button").disabled = result.status === "invalid";
  $("#copy-groups-without-floor-count-button").disabled = result.status === "invalid";
  $("#copy-groups-without-floor-remaining-button").disabled = result.status === "invalid";
  $("#copy-last-group-without-floor-remaining-button").disabled = result.status === "invalid";
  $("#copy-first-group-without-floor-remaining-button").disabled = result.status === "invalid";
  $("#copy-first-group-without-floor-cost-button").disabled = result.status === "invalid";
  $("#copy-last-group-without-floor-cost-button").disabled = result.status === "invalid";
  $("#copy-change-cost-button").disabled = result.status === "invalid" || !result.agreement;
  $("#copy-veto-button").disabled = result.status === "invalid" || result.status === "too_large";
  $("#share-button").disabled = result.status === "invalid";
  $("#constraint-checks").textContent = "Constraints have not been evaluated.";
  if (result.status === "too_large") {
    alert.textContent = `Search paused: more than ${MAX_COMBINATIONS.toLocaleString()} combinations. Reduce alternatives or clauses to evaluate every combination.`;
    meta.textContent = `More than ${MAX_COMBINATIONS.toLocaleString()} combinations`;
    renderApprovalMeter(null, null);
    $("#result-summary").innerHTML = emptyResults();
    $("#changed-clauses").innerHTML = '<p class="empty-state">No recommendation was evaluated.</p>';
    $("#support-shifts").innerHTML = "";
    $("#near-misses-list").innerHTML = '<p class="empty-state">Near misses are unavailable when the full search is over the safety bound.</p>';
    $("#clause-contribution").innerHTML = '<p class="empty-state">Clause contribution is unavailable when the full search is over the safety bound.</p>';
    $("#lock-preview").innerHTML = '<p class="empty-state">Option previews are unavailable when the full search is over the safety bound.</p>';
    $("#leave-one-out").innerHTML = '<p class="empty-state">Leave-one-group-out is unavailable when the full search is over the safety bound.</p>';
    $("#group-contribution").innerHTML = '<p class="empty-state">Group contribution is unavailable when the full search is over the safety bound.</p>';
    $("#side-by-side").innerHTML = '<p class="empty-state">Side-by-side comparison is unavailable when the full search is over the safety bound.</p>';
    drawCoalition(null, null);
    $("#coalition-table").innerHTML = '<p class="empty-state">No coalition values were evaluated.</p>';
    return;
  }
  if (result.status === "invalid") {
    alert.textContent = `Fix the proposal before searching: ${result.errors[0]}`;
    meta.textContent = "Waiting for valid inputs";
    renderApprovalMeter(null, null);
    $("#result-summary").innerHTML = emptyResults();
    $("#changed-clauses").innerHTML = '<p class="empty-state">No recommendation was evaluated.</p>';
    $("#support-shifts").innerHTML = "";
    $("#near-misses-list").innerHTML = '<p class="empty-state">Near misses are unavailable for invalid inputs.</p>';
    $("#clause-contribution").innerHTML = '<p class="empty-state">Clause contribution is unavailable for invalid inputs.</p>';
    $("#lock-preview").innerHTML = '<p class="empty-state">Option previews are unavailable for invalid inputs.</p>';
    $("#leave-one-out").innerHTML = '<p class="empty-state">Leave-one-group-out is unavailable for invalid inputs.</p>';
    $("#group-contribution").innerHTML = '<p class="empty-state">Group contribution is unavailable for invalid inputs.</p>';
    $("#side-by-side").innerHTML = '<p class="empty-state">Side-by-side comparison is unavailable for invalid inputs.</p>';
    drawCoalition(null, null);
    $("#coalition-table").innerHTML = '<p class="empty-state">No coalition values were evaluated.</p>';
    return;
  }
  meta.textContent = `${result.checkedCombinations.toLocaleString()} checked, ${result.possibleCombinations.toLocaleString()} lock-permitted combinations`;
  const agreement = result.agreement;
  const current = result.baseline;
  if (result.status === "already_passing") alert.textContent = "The original proposal crosses the threshold and meets every constraint. No clause change is recommended.";
  else if (result.status === "infeasible") alert.textContent = `No permitted combination meets both the threshold and every configured constraint. ${infeasibleBudgetNote(result)}Review the constraint checks and near misses.`;
  else alert.textContent = "A lowest-cost passing combination was found. It meets every configured constraint.";

  const closestMiss = result.nearMisses[0];
  const closestGap = closestMiss ? proposal.threshold - closestMiss.approval : null;
  const leftover = proposal.maxChangeCost === undefined || !agreement ? null : proposal.maxChangeCost - agreement.changeCost;
  const leftoverLabel = leftover === null
    ? (proposal.maxChangeCost === undefined ? "No budget" : "No recommendation")
    : formatChangeCost(leftover);
  const leftoverClass = leftover === null ? "" : leftover + 1e-9 >= 0 ? "positive" : "negative";
  const leftoverMetric = `<div class="metric" id="budget-remaining" tabindex="-1"><span class="metric-label">Budget remaining</span><strong class="${leftoverClass}">${leftoverLabel}</strong></div>`;
  $("#result-summary").innerHTML = agreement ? `
    <div class="metric"><span class="metric-label">Current approval</span><strong>${formatPercent(current.approval)}</strong></div>
    <div class="metric"><span class="metric-label">Recommended approval</span><strong>${formatPercent(agreement.approval)}</strong></div>
    <div class="metric"><span class="metric-label">Threshold margin</span><strong class="positive">${formatMargin(agreement.approval - proposal.threshold)}</strong></div>
    <div class="metric cost"><span class="metric-label">Total change cost</span><strong>${formatChangeCost(agreement.changeCost)}</strong></div>
    ${leftoverMetric}` : `
    <div class="metric"><span class="metric-label">Current approval</span><strong>${formatPercent(current.approval)}</strong></div>
    <div class="metric cost"><span class="metric-label">Threshold</span><strong>${proposal.threshold}%</strong></div>
    <div class="metric cost"><span class="metric-label">Closest gap</span><strong>${closestGap === null ? "Not found" : formatApprovalGap(closestGap) + " points"}</strong></div>
    <div class="metric cost"><span class="metric-label">Best result</span><strong>Not found</strong></div>
    ${leftoverMetric}`;
  renderApprovalMeter(current, agreement);
  renderChanges(agreement, current);
  renderConstraints(result, vetoBlocks);
  renderNearMissExplorer(result);
  renderClauseContribution(result);
  renderLockPreview();
  renderLeaveOneOut(result);
  renderGroupContribution(result);
  renderSideBySide(result);
  drawCoalition(current, agreement);
  renderCoalitionTable(current, agreement, vetoBlocks);
}

function infeasibleBudgetNote(result) {
  if (result.minimumPassingCost === undefined) return "";
  return result.minimumPassingCost === null
    ? "A larger budget alone does not help: nothing passes the other requirements at any cost. "
    : `The lowest passing cost with every other requirement unchanged is ${formatChangeCost(result.minimumPassingCost)}, over the budget of ${formatChangeCost(state.proposal.maxChangeCost)}. `;
}

function renderSupportTolerance(result) {
  const readout = $("#robustness-result");
  const agreement = result.agreement;
  const baseline = result.baseline;
  const margins = state.proposal.groups.some((group) => group.supportUncertainty > 0);
  const marginNote = (summary, label) => margins && summary?.nominalApproval !== undefined
    ? `${label} approval is ${formatPercent(summary.nominalApproval)} as entered and ${formatPercent(summary.approval)} after the declared downside margins. `
    : "";
  if (!agreement) {
    readout.textContent = `${marginNote(baseline, "Original")}A passing package is needed to calculate how much support it could lose.`;
    return;
  }
  const analysis = analyzeSupportRobustness(state.proposal, agreement.options.map((option) => option.id));
  if (analysis.status !== "passing") {
    readout.textContent = "The tolerance of this package could not be calculated.";
    return;
  }
  // Round down: the drop shown on screen must itself still pass.
  const drop = Math.floor(analysis.additionalDropPoints * 100) / 100;
  const amount = drop === 0 && analysis.additionalDropPoints > 0 ? "less than 0.01" : String(drop);
  readout.textContent = `${marginNote(agreement, "Recommended")}${drop >= 100
    ? "This package passes even if every support score falls to zero."
    : analysis.additionalDropPoints === 0
      ? "This exact package has no room left: any further fall across every support score makes it fail."
      : `This exact package still passes if every support score falls by up to ${amount} points${margins ? " beyond those margins" : ""}.`}`;
}

let tradeoffReport = null;

function setTradeoffMessage(message) {
  tradeoffReport = null;
  $("#tradeoff-results").hidden = true;
  $("#tradeoff-export").disabled = true;
  $("#tradeoff-summary").textContent = message;
  $("#tradeoff-copy-status").textContent = "";
}

function refreshTradeoffs(result) {
  $("#recommendation-copy").disabled = !result.agreement;
  const run = $("#tradeoff-run");
  run.hidden = true;
  if (result.status === "invalid") return setTradeoffMessage("Fix the draft before analyzing trade-offs.");
  if (result.status === "too_large") return setTradeoffMessage(`More than ${MAX_COMBINATIONS.toLocaleString()} combinations. Reduce alternatives or lock choices before analyzing trade-offs.`);
  if (result.possibleCombinations > AUTO_TRADEOFF_COMBINATIONS) {
    run.hidden = false;
    return setTradeoffMessage(`${result.possibleCombinations.toLocaleString()} combinations to compare. Run the analysis when the draft is ready. Each edit clears it.`);
  }
  renderTradeoffs(result);
}

function renderTradeoffs(result) {
  const analysis = analyzeAgreementFrontier(state.proposal);
  if (analysis.status === "invalid") return setTradeoffMessage(analysis.errors[0]);
  if (!analysis.frontier?.length) return setTradeoffMessage("No permitted combination meets every budget, floor, veto, relationship and lock, so there is no trade-off to show.");
  tradeoffReport = { format: "smallest-agreement-frontier", version: 2, proposal: canonicalProposal(state.proposal), result: analysis };
  const { frontier } = analysis;
  $("#tradeoff-results").hidden = false;
  $("#tradeoff-export").disabled = false;
  $("#tradeoff-copy-status").textContent = "";
  $("#tradeoff-summary").textContent = `${analysis.eligibleCombinations.toLocaleString()} of ${analysis.checkedCombinations.toLocaleString()} combinations meet every budget, floor, veto, relationship and lock. ${frontier.length === 1 ? "One package is" : `${frontier.length} packages are`} worth comparing: nothing cheaper reaches equal or higher approval. The highest approval within reach is ${formatPercent(analysis.maximumApproval)}.`;
  $("#tradeoff-table").innerHTML = `<table class="coalition-table"><caption>Lowest cost to reach each approval level under the current constraints</caption><thead><tr><th scope="col">Approval level</th><th scope="col">Lowest cost</th></tr></thead><tbody>${approvalLevels(analysis.thresholds).map((row) => `<tr><th scope="row">${row.label}</th><td>${row.cost === null ? "Out of reach" : formatChangeCost(row.cost)}</td></tr>`).join("")}</tbody></table>`;
  $("#tradeoff-picker").innerHTML = frontier.map((point, index) => `<option value="${index}">Cost ${formatChangeCost(point.changeCost)}, ${formatPercent(point.approval)} approval, ${point.changedClauseCount} changed ${point.changedClauseCount === 1 ? "clause" : "clauses"}</option>`).join("");
  const recommended = result.agreement?.options.map((option) => option.id).join("|");
  const start = frontier.findIndex((point) => point.optionIds.join("|") === recommended);
  $("#tradeoff-picker").value = String(start === -1 ? frontier.length - 1 : start);
  renderTradeoffDetails();
}

// Levels that share a cost read as one row: every level up to the first cost
// step, and every level beyond the highest approval within reach.
function approvalLevels(thresholds) {
  const rows = [];
  for (const { threshold, minimumChangeCost: cost } of thresholds) {
    const previous = rows.at(-1);
    if (previous && previous.cost === cost) previous.to = threshold;
    else rows.push({ from: threshold, to: threshold, cost });
  }
  return rows.map(({ from, to, cost }) => ({
    cost,
    label: cost !== null ? `Up to ${to}%` : from === 100 ? "100%" : `${from}% or more`,
  }));
}

function inspectedTradeoff() {
  const index = $("#tradeoff-picker").value;
  return tradeoffReport && index !== "" ? tradeoffReport.result.frontier[Number(index)] ?? null : null;
}

function tradeoffChart(frontier, threshold, selected) {
  const box = { left: 58, right: 624, top: 16, bottom: 206 };
  const maxCost = frontier.at(-1).changeCost || 1;
  const low = Math.floor(Math.min(threshold, frontier[0].approval) / 10) * 10;
  const high = Math.max(low + 10, Math.ceil(Math.max(threshold, frontier.at(-1).approval) / 10) * 10);
  const x = (cost) => box.left + 8 + (cost / maxCost) * (box.right - box.left - 16);
  const y = (approval) => box.bottom - ((approval - low) / (high - low)) * (box.bottom - box.top);
  const at = (value) => value.toFixed(1);
  const step = high - low > 50 ? 20 : 10;
  const levels = Array.from({ length: Math.floor((high - low) / step) + 1 }, (_, index) => low + index * step);
  const path = frontier.map((point, index) => index
    ? `H${at(x(point.changeCost))}V${at(y(point.approval))}`
    : `M${at(x(point.changeCost))} ${at(y(point.approval))}`).join("") + `H${box.right}`;
  const costs = [...new Set([frontier[0].changeCost, frontier[selected].changeCost, frontier.at(-1).changeCost])]
    // Drop the middle label when it would collide with an end label.
    .filter((cost, index, all) => index === 0 || index === all.length - 1 || (x(cost) - x(all[0]) > 150 && x(all.at(-1)) - x(cost) > 150));
  return `<svg class="tradeoff-chart" viewBox="0 0 640 240" role="img" aria-label="Approval against total change cost for ${frontier.length} ${frontier.length === 1 ? "package" : "packages"}. The table and the picker give the same values.">
    ${levels.map((level) => `<line class="tradeoff-grid" x1="${box.left}" x2="${box.right}" y1="${at(y(level))}" y2="${at(y(level))}"></line><text class="tradeoff-tick" x="${box.left - 8}" y="${at(y(level) + 4)}" text-anchor="end">${level}%</text>`).join("")}
    <line class="tradeoff-threshold" x1="${box.left}" x2="${box.right}" y1="${at(y(threshold))}" y2="${at(y(threshold))}"></line>
    <text class="tradeoff-threshold-label" x="${box.right}" y="${at(y(threshold) + (y(threshold) < box.top + 14 ? 14 : -5))}" text-anchor="end">Threshold ${threshold}%</text>
    <path class="tradeoff-line" d="${path}"></path>
    ${frontier.map((point, index) => `<circle class="tradeoff-point${index === selected ? " is-selected" : ""}${point.approval + 1e-9 >= threshold ? " is-passing" : ""}" cx="${at(x(point.changeCost))}" cy="${at(y(point.approval))}" r="${index === selected ? 7 : 4}"><title>Cost ${formatChangeCost(point.changeCost)}, ${formatPercent(point.approval)} approval</title></circle>`).join("")}
    ${costs.map((cost) => `<text class="tradeoff-tick" x="${at(x(cost))}" y="228" text-anchor="${cost === frontier.at(-1).changeCost && costs.length > 1 ? "end" : cost === frontier[0].changeCost ? "start" : "middle"}">Cost ${formatChangeCost(cost)}</text>`).join("")}
  </svg>`;
}

function renderTradeoffDetails() {
  const point = inspectedTradeoff();
  $("#tradeoff-copy").disabled = !point;
  $("#tradeoff-copy-status").textContent = "";
  if (!point) return;
  const { proposal, result } = tradeoffReport;
  const passes = point.approval + 1e-9 >= proposal.threshold;
  const { summary } = evaluatePackage(proposal, point.optionIds);
  $("#tradeoff-chart").innerHTML = tradeoffChart(result.frontier, proposal.threshold, result.frontier.indexOf(point));
  $("#tradeoff-details").innerHTML = `<p><strong>${passes ? "Meets" : "Below"} the ${proposal.threshold}% threshold.</strong> Approval ${formatPercent(point.approval)}${point.nominalApproval === point.approval ? "" : ` after downside margins, ${formatPercent(point.nominalApproval)} as entered`}. Total change cost ${formatChangeCost(point.changeCost)}.</p>
    <ul>${summary.options.map((option, index) => `<li>${escapeHtml(proposal.clauses[index].title)}: ${escapeHtml(option.label)} (${option.original ? "original" : `cost ${formatChangeCost(option.changeCost)}`})</li>`).join("")}</ul>
    <div class="options-table-wrap" tabindex="0" role="region" aria-label="Group support for the inspected package"><table class="coalition-table"><caption>Group support for this package</caption><thead><tr><th scope="col">Group</th><th scope="col">Original</th><th scope="col">This package</th><th scope="col">Change</th></tr></thead><tbody>${summary.groupDeltas.map((group) => `<tr><th scope="row">${escapeHtml(groupDisplayName(group))}</th><td>${formatPercent(group.before)}</td><td>${formatPercent(group.after)}</td><td>${formatMargin(group.delta)}</td></tr>`).join("")}</tbody></table></div>
    <p>${lockPackageButton(point.optionIds, "Lock this package in the draft")}</p>`;
}

function renderApprovalMeter(current, agreement) {
  const meter = $("#approval-meter");
  if (!meter) return;
  if (!current) { meter.innerHTML = ""; return; }
  const { threshold } = state.proposal;
  const bar = (label, value, className) => `<div class="meter-row"><span class="meter-label">${label}</span><span class="meter-track"><span class="meter-fill ${className}" style="width:${Math.min(100, Math.max(0, value))}%"></span><span class="meter-threshold" style="left:${threshold}%"></span></span><strong>${formatPercent(value)}</strong></div>`;
  meter.innerHTML = `${bar("Original", current.approval, "meter-original")}${agreement ? bar("Recommended", agreement.approval, "meter-recommended") : ""}<p class="meter-note"><span class="meter-key" aria-hidden="true"></span> Approval threshold: ${formatPercent(threshold)}${agreement?.changedClauseCount === 0 ? ". Raise it to see the cheapest change that reaches the new number." : ""}</p>`;
}

function renderScenarioComparison(result) {
  const selected = $("#comparison-select").value;
  const row = selected === "" ? null : scenarios[Number(selected)];
  if (!row || result.status === "invalid") {
    $("#scenario-comparison").textContent = result.status === "invalid" ? "Fix the draft before comparing snapshots." : "Save a snapshot, then select it here to compare with the working draft.";
    return;
  }
  if (!savedResults.has(row.proposal)) savedResults.set(row.proposal, findSmallestAgreement(row.proposal));
  const previous = savedResults.get(row.proposal);
  const changes = compareScenarioInputs(row.proposal, state.proposal);
  const metric = (label, get) => '<tr><th scope="row">' + label + '</th><td>' + get(row.proposal, previous) + '</td><td>' + get(state.proposal, result) + '</td></tr>';
  const value = (input) => input === undefined ? 'Not set / absent' : escapeHtml(input);
  $("#scenario-comparison").innerHTML = '<p>Comparing <strong>' + escapeHtml(row.name) + '</strong> with the working draft. Changes to groups, weights, or clauses change what approval measures; review the assumptions before interpreting differences.</p><div class="options-table-wrap" tabindex="0" role="region" aria-label="Saved snapshot comparison table"><table class="coalition-table"><thead><tr><th scope="col">Metric</th><th scope="col">Saved snapshot</th><th scope="col">Working draft</th></tr></thead><tbody>' +
    metric('Search status', (_, evaluated) => escapeHtml(evaluated.status.replaceAll('_', ' '))) +
    metric('Threshold', (proposal) => formatPercent(proposal.threshold)) +
    metric('Recommended approval', (_, evaluated) => evaluated.agreement ? formatPercent(evaluated.agreement.approval) : 'No recommendation') +
    metric('Change cost', (_, evaluated) => evaluated.agreement ? formatChangeCost(evaluated.agreement.changeCost) : 'No recommendation') +
    metric('Changed clauses', (_, evaluated) => evaluated.agreement ? evaluated.agreement.changedClauseCount : 'No recommendation') +
    '</tbody></table></div><details><summary>' + changes.length + ' changed input fields</summary>' + (changes.length ? '<ul>' + changes.slice(0, 100).map((change) => '<li><strong>' + escapeHtml(change.field) + '</strong>: ' + value(change.before) + ' → ' + value(change.after) + '</li>').join('') + '</ul>' + (changes.length > 100 ? '<p>Showing the first 100 changes. Export each scenario as JSON for the complete inputs.</p>' : '') : '<p>The saved and working assumptions match.</p>') + '</details>';
}
let compareLeftText = "";
let compareRightText = "";

function listItems(items) {
  return items.length ? `<ul>${items.join("")}</ul>` : "<p>None.</p>";
}

function renderFileComparison(result) {
  const target = $("#file-comparison");
  if (!target) return;
  if (!result) {
    target.innerHTML = '<p class="empty-state">Choose two workshop JSON files to compare groups and clauses by identifier.</p>';
    return;
  }
  if (result.status !== "ok") {
    const first = result.errors[0];
    target.innerHTML = `<p>Compare failed (${escapeHtml(first.code)}): ${escapeHtml(first.message)}</p>`;
    return;
  }
  const groupItems = [
    ...result.groups.onlyLeft.map((row) => `<li>Group ${escapeHtml(row.id)} (${escapeHtml(row.name)}) is only in the first file.</li>`),
    ...result.groups.onlyRight.map((row) => `<li>Group ${escapeHtml(row.id)} (${escapeHtml(row.name)}) is only in the second file.</li>`),
    ...result.groups.fieldChanges.map((row) => `<li>Group ${escapeHtml(row.id)} ${escapeHtml(row.field)}: ${escapeHtml(row.left)} vs ${escapeHtml(row.right)}.</li>`),
  ];
  const clauseItems = [
    ...result.clauses.onlyLeft.map((row) => `<li>Clause ${escapeHtml(row.id)} (${escapeHtml(row.title)}) is only in the first file.</li>`),
    ...result.clauses.onlyRight.map((row) => `<li>Clause ${escapeHtml(row.id)} (${escapeHtml(row.title)}) is only in the second file.</li>`),
    ...result.clauses.fieldChanges.map((row) => {
      const option = row.optionId ? ` option ${escapeHtml(row.optionId)}` : "";
      const group = row.groupId ? ` group ${escapeHtml(row.groupId)}` : "";
      const left = row.left === undefined ? "absent" : String(row.left);
      const right = row.right === undefined ? "absent" : String(row.right);
      return `<li>Clause ${escapeHtml(row.id)}${option}${group} ${escapeHtml(row.field)}: ${escapeHtml(left)} vs ${escapeHtml(right)}.</li>`;
    }),
  ];
  const aligned = result.aligned
    ? "Both files declare the same group and clause identifiers, so field differences can be read directly."
    : "The files do not share the same group and clause identifiers. Missing ids are listed rather than filled with zeros.";
  const order = result.clauseOrderChanged ? " Clause order differs, which can change the model's tie breaker." : "";
  target.innerHTML = `<p>Comparing <strong>${escapeHtml(result.leftTitle)}</strong> with <strong>${escapeHtml(result.rightTitle)}</strong>. ${aligned}${order}</p><h4>Groups</h4>${listItems(groupItems)}<h4>Clauses</h4>${listItems(clauseItems)}`;
}

async function readCompareFile(file, label) {
  if (!file) return { text: "", error: `Choose the ${label} workshop JSON file.` };
  if (file.size > 250_000) return { text: "", error: `${label} file must be 250 KB or smaller.` };
  try {
    return { text: await file.text() };
  } catch {
    return { text: "", error: `The ${label} file could not be read.` };
  }
}

$("#compare-files-button").addEventListener("click", async () => {
  const leftFile = $("#compare-file-left")?.files?.[0];
  const rightFile = $("#compare-file-right")?.files?.[0];
  const left = compareLeftText || (await readCompareFile(leftFile, "first"));
  const right = compareRightText || (await readCompareFile(rightFile, "second"));
  if (left.error) return notifyDraft(left.error);
  if (right.error) return notifyDraft(right.error);
  const compared = compareWorkshopFiles(left.text ?? left, right.text ?? right);
  renderFileComparison(compared);
  if (compared.status !== "ok") notifyDraft(`Compare failed (${compared.errors[0].code}): ${compared.errors[0].message}`);
  else notifyDraft("Compared the two workshop JSON files. Missing group and clause ids are listed rather than filled with zeros.");
});
$("#compare-file-left").addEventListener("change", async (event) => {
  const file = event.target.files?.[0];
  event.target.value = "";
  if (!file) {
    compareLeftText = "";
    return;
  }
  const read = await readCompareFile(file, "first");
  if (read.error) {
    compareLeftText = "";
    return notifyDraft(read.error);
  }
  compareLeftText = read.text;
});
$("#compare-file-right").addEventListener("change", async (event) => {
  const file = event.target.files?.[0];
  event.target.value = "";
  if (!file) {
    compareRightText = "";
    return;
  }
  const read = await readCompareFile(file, "second");
  if (read.error) {
    compareRightText = "";
    return notifyDraft(read.error);
  }
  compareRightText = read.text;
});
$("#comparison-select").addEventListener("change", () => renderScenarioComparison(currentResult()));

function renderStressTest(result) {
  const input = $("#support-drop");
  const slider = $("#support-drop-range");
  const drop = input.value === "" ? NaN : Number(input.value);
  if (Number.isFinite(drop)) {
    slider.value = Math.min(100, Math.max(0, drop));
    $("#support-drop-output").textContent = `${drop} points`;
  } else {
    $("#support-drop-output").textContent = "Invalid drop";
  }
  if (!result.agreement) {
    $("#stress-result").textContent = "A passing recommendation is needed before testing its resilience.";
    return;
  }
  const stressed = stressPackage(state.proposal, result.agreement.options.map((option) => option.id), drop);
  if (stressed.status === "invalid") {
    $("#stress-result").textContent = stressed.errors[0];
    return;
  }
  const summary = stressed.summary;
  const original = stressed.original;
  $("#stress-result").innerHTML = `<div class="result-summary"><div class="metric"><span class="metric-label">Entered approval</span><strong>${formatPercent(original.approval)}</strong></div><div class="metric"><span class="metric-label">Downside approval</span><strong>${formatPercent(summary.approval)}</strong></div><div class="metric"><span class="metric-label">Downside margin</span><strong class="${summary.approval + 1e-9 >= state.proposal.threshold ? "positive" : "negative"}">${formatMargin(summary.approval - state.proposal.threshold)}</strong></div><div class="metric cost"><span class="metric-label">Drop applied</span><strong>${drop} points</strong></div></div><p><strong>${stressed.status === "passing" ? "The same recommendation still passes this downside scenario." : "The recommendation fails this downside scenario."}</strong> Every score was reduced by ${drop} points and stopped at zero. This is not a probability of consent.</p><div class="options-table-wrap" tabindex="0" role="region" aria-label="Downside support by group table"><table class="coalition-table"><thead><tr><th scope="col">Group</th><th scope="col">Entered support</th><th scope="col">Downside support</th><th scope="col">Floor</th></tr></thead><tbody>${summary.byGroup.map((group, index) => {
    const floor = summary.constraints.floors.find((row) => row.id === group.id);
    return `<tr><th scope="row">${escapeHtml(groupDisplayName(group))}</th><td>${formatPercent(original.byGroup[index].approval)}</td><td>${formatPercent(group.approval)}</td><td>${floor ? `${floor.minimum}%: ${floor.met ? "met" : "not met"}` : "None"}</td></tr>`;
  }).join("")}</tbody></table></div>`;
}
$("#support-drop").addEventListener("input", () => renderStressTest(currentResult()));
$("#support-drop-range").addEventListener("input", (event) => {
  $("#support-drop").value = event.target.value;
  renderStressTest(currentResult());
});

function renderManualPackage(result) {
  const valid = result.status !== "invalid";
  $("#use-recommendation").disabled = !result.agreement;
  if (!valid) {
    $("#manual-options").innerHTML = "";
    $("#manual-result").textContent = "Fix the draft before comparing a custom package.";
    return;
  }
  for (const clause of state.proposal.clauses) {
    if (!clause.options.some((option) => option.id === manualSelection[clause.id])) manualSelection[clause.id] = clause.options.find((option) => option.original).id;
  }
  $("#manual-options").innerHTML = state.proposal.clauses.map((clause) => '<label>' + escapeHtml(clause.title) + '<select data-field="manual-option" data-clause-id="' + escapeHtml(clause.id) + '">' + clause.options.map((option) => '<option value="' + escapeHtml(option.id) + '" ' + (manualSelection[clause.id] === option.id ? 'selected' : '') + '>' + escapeHtml(option.label) + '</option>').join('') + '</select></label>').join('');
  const evaluated = evaluatePackage(state.proposal, state.proposal.clauses.map((clause) => manualSelection[clause.id]));
  const summary = evaluated.summary;
  const failures = [];
  if (summary.approval + 1e-9 < state.proposal.threshold) failures.push('Below the overall threshold');
  if (summary.constraints.budget && !summary.constraints.budget.met) failures.push('Over the cost budget');
  for (const floor of summary.constraints.floors) if (!floor.met) failures.push(escapeHtml(groupDisplayName(floor)) + ' below its support floor');
  for (const veto of summary.constraints.vetoes ?? []) if (!veto.met) failures.push(escapeHtml(groupDisplayName(veto)) + ' below its veto threshold');
  for (const lock of summary.constraints.locks) if (!lock.met) failures.push(escapeHtml(lock.clauseTitle) + ' does not use its locked option');
  $("#manual-result").innerHTML = '<p><strong>' + (evaluated.status === 'passing' ? 'Passes all configured requirements.' : 'Does not pass: ' + failures.join('; ') + '.') + '</strong></p><p>Approval ' + formatPercent(summary.approval) + '. Change cost ' + formatChangeCost(summary.changeCost) + '. ' + summary.changedClauseCount + ' changed clauses.' + (result.agreement ? ' Cost difference from the recommendation: ' + formatChangeCost(summary.changeCost - result.agreement.changeCost) + '.' : '') + '</p><div class="options-table-wrap" tabindex="0" role="region" aria-label="Custom package by group table"><table class="coalition-table"><thead><tr><th scope="col">Group</th><th scope="col">Custom support</th><th scope="col">Change from original</th></tr></thead><tbody>' + summary.groupDeltas.map((group) => '<tr><th scope="row">' + escapeHtml(groupDisplayName(group)) + '</th><td>' + formatPercent(group.after) + '</td><td>' + formatMargin(group.delta) + '</td></tr>').join('') + '</tbody></table></div>';
}

$("#use-recommendation").addEventListener("click", () => {
  const result = currentResult();
  if (!result.agreement) return;
  manualSelection = Object.fromEntries(state.proposal.clauses.map((clause, index) => [clause.id, result.agreement.options[index].id]));
  renderManualPackage(result);
  renderSideBySide(result);
});

function renderAlternatives(result) {
  const candidates = result.alternatives ?? [];
  if (!candidates.length) {
    $("#passing-alternatives").innerHTML = '<p class="empty-state">No passing packages available to compare. Review the inputs and constraints.</p>';
    return;
  }
  const rows = candidates.map((candidate, index) => {
    const packageLines = candidate.options.map((option, i) => {
      const clause = state.proposal.clauses[i];
      return `${escapeHtml(clause.title)}: ${escapeHtml(option.label)} <button class="text-button" type="button" data-action="try-option" data-clause-id="${escapeHtml(clause.id)}" data-option-id="${escapeHtml(option.id)}">Try this option</button>`;
    }).join("<br>");
    return `<tr><th scope="row">${index + 1}. ${packageLines}</th><td>${formatChangeCost(candidate.changeCost)}</td><td>${formatPercent(candidate.approval)}</td><td>${formatPercent(Math.min(...candidate.byGroup.map((group) => group.approval)))}</td><td>${candidate.supportersLost.map((group) => escapeHtml(groupDisplayName(group))).join(", ") || "None"}</td></tr>`;
  }).join("");
  $("#passing-alternatives").innerHTML = `<p>${result.passingCombinations} passing combinations. Showing the first ${candidates.length} by lowest cost, fewest changes, higher approval, then option IDs. These are ranked choices, not a fairness ranking. Try this option locks one choice and re-solves the rest.</p><div class="options-table-wrap" tabindex="0" role="region" aria-label="Passing alternatives table"><table class="coalition-table"><thead><tr><th scope="col">Rank and package</th><th scope="col">Cost</th><th scope="col">Approval</th><th scope="col">Lowest group support</th><th scope="col">Groups losing support</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

function renderLockPreview() {
  const target = $("#lock-preview");
  if (!lockPreview) {
    target.innerHTML = '<p class="empty-state">Choose Try on an option to preview a lock. The draft does not change until you apply it.</p>';
    return;
  }
  if (lockPreview.status !== "preview") {
    target.innerHTML = `<p>Preview failed: ${escapeHtml(lockPreview.errors?.[0] ?? "the option could not be locked.")}</p>`;
    return;
  }
  const previewResult = lockPreview.result;
  const agreement = previewResult.agreement;
  const packageText = agreement
    ? agreement.options.map((option, index) => `${escapeHtml(lockPreview.proposal.clauses[index].title)}: ${escapeHtml(option.label)}`).join("; ")
    : "No passing package was found with this lock.";
  const statusText = previewResult.status === "found" || previewResult.status === "already_passing"
    ? `Preview status: ${previewResult.status.replaceAll("_", " ")}. Approval ${formatPercent(agreement.approval)}. Cost ${formatChangeCost(agreement.changeCost)}.`
    : `Preview status: ${previewResult.status.replaceAll("_", " ")}.`;
  target.innerHTML = `<p>Lock <strong>${escapeHtml(lockPreview.clauseTitle)}</strong> to <strong>${escapeHtml(lockPreview.optionLabel)}</strong> and keep every other current lock.</p><p>${statusText}</p><p>${packageText}</p><p>This is a preview of the solver under that lock. It is not a decision.</p><div class="scenario-actions"><button class="button button-brick" type="button" data-action="apply-lock-preview">Apply lock</button> <button class="button button-secondary" type="button" data-action="dismiss-lock-preview">Dismiss preview</button></div>`;
}

function renderLeaveOneOut(result) {
  const packageOptions = result.agreement?.options ?? result.baseline?.options;
  if (!packageOptions) {
    $("#leave-one-out").innerHTML = '<p class="empty-state">Leave-one-group-out needs a valid package to inspect.</p>';
    return;
  }
  const table = leaveOneGroupOut(state.proposal, packageOptions);
  if (table.status !== "ok") {
    $("#leave-one-out").innerHTML = `<p class="empty-state">${escapeHtml(table.errors[0])}</p>`;
    return;
  }
  const source = result.agreement ? "recommended package" : "original package";
  $("#leave-one-out").innerHTML = `<p>Inspecting the ${source}. Full weighted approval ${formatPercent(table.fullApproval)}.</p><div class="options-table-wrap" tabindex="0" role="region" aria-label="Approval without each group table"><table class="coalition-table"><thead><tr><th scope="col">Omitted group</th><th scope="col">Weight</th><th scope="col">Approval without the group</th><th scope="col">Change from full approval</th></tr></thead><tbody>${table.rows.map((row) => `<tr><th scope="row">${escapeHtml(groupDisplayName(row))}</th><td>${row.weight}</td><td>${row.approval == null ? "Not defined with one group" : formatPercent(row.approval)}</td><td class="${row.delta > 0.0001 ? "positive" : row.delta < -0.0001 ? "negative" : ""}">${row.delta == null ? "Not defined" : formatMargin(row.delta)}</td></tr>`).join("")}</tbody></table></div>`;
}

function renderGroupContribution(result) {
  const packageOptions = result.agreement?.options ?? result.baseline?.options;
  if (!packageOptions) {
    $("#group-contribution").innerHTML = '<p class="empty-state">Group contribution needs a valid package to inspect.</p>';
    return;
  }
  const analysis = groupContributions(state.proposal, packageOptions);
  if (analysis.status !== "ok") {
    $("#group-contribution").innerHTML = `<p class="empty-state">${escapeHtml(analysis.errors[0])}</p>`;
    return;
  }
  const source = result.agreement ? "recommended package" : "original package";
  $("#group-contribution").innerHTML = `<p>Inspecting the ${source}. Overall approval ${formatPercent(analysis.overallApproval)}. Original ${formatPercent(analysis.originalApproval)}. Method: weight share times group average. Pulls sum to the change in overall approval.</p><div class="options-table-wrap" tabindex="0" role="region" aria-label="Group contribution table"><table class="coalition-table"><thead><tr><th scope="col">Group</th><th scope="col">Weight share</th><th scope="col">Selected support</th><th scope="col">Original support</th><th scope="col">Contribution</th><th scope="col">Pull on overall approval</th></tr></thead><tbody>${analysis.rows.map((row) => `<tr><th scope="row">${escapeHtml(groupDisplayName(row))}</th><td>${(row.share * 100).toFixed(1)}%</td><td>${formatPercent(row.selectedApproval)}</td><td>${formatPercent(row.originalApproval)}</td><td>${formatPercent(row.contribution)}</td><td class="${row.overallPull > 0.0001 ? "positive" : row.overallPull < -0.0001 ? "negative" : ""}">${formatMargin(row.overallPull)}</td></tr>`).join("")}</tbody></table></div>`;
}

function customOptionIds() {
  return state.proposal.clauses.map((clause) => {
    if (clause.options.some((option) => option.id === manualSelection[clause.id])) return manualSelection[clause.id];
    return clause.options.find((option) => option.original)?.id;
  });
}

function choiceCell(choice, note = "") {
  if (!choice) return "Not set";
  return `${escapeHtml(choice.label)}<br><small>Cost ${formatChangeCost(choice.changeCost)}${note}</small>`;
}

function renderSideBySide(result) {
  const current = result.baseline;
  if (!current) {
    $("#side-by-side").innerHTML = '<p class="empty-state">Side-by-side comparison needs a valid original package.</p>';
    return;
  }
  const recommendedIds = result.agreement ? result.agreement.options.map((option) => option.id) : null;
  const comparison = comparePinnedPackages(state.proposal, recommendedIds, customOptionIds());
  if (comparison.status !== "ok") {
    $("#side-by-side").innerHTML = `<p class="empty-state">${escapeHtml(comparison.errors[0])}</p>`;
    return;
  }
  const clauseRows = comparison.clauses.map((row) => {
    const changed = row.recommended && row.recommended.optionId !== row.original.optionId;
    const customNote = row.custom && row.custom.optionId !== row.original.optionId ? " (custom)" : "";
    const note = state.proposal.clauses.find((clause) => clause.id === row.clauseId)?.note;
    const title = `${escapeHtml(row.clauseTitle)}${note ? `<br><small>Facilitator note: ${escapeHtml(note)}</small>` : ""}`;
    return `<tr><th scope="row">${title}</th><td>${choiceCell(row.original)}</td><td>${row.recommended ? choiceCell(row.recommended, changed ? " (changed)" : "") : "No recommendation"}</td><td>${choiceCell(row.custom, customNote)}</td></tr>`;
  }).join("");
  const groupRows = comparison.groups.map((group) => `<tr><th scope="row">${escapeHtml(groupDisplayName(group))}</th><td>${formatPercent(group.original)}</td><td>${group.recommended == null ? "No recommendation" : formatPercent(group.recommended)}</td><td>${formatPercent(group.custom)}</td></tr>`).join("");
  const recommendedLock = recommendedIds ? `<p>${lockPackageButton(recommendedIds, "Lock recommended package")} Applying locks is one draft edit, so undo restores the previous locks. Locked search still reports a deliberation aid, not a decision.</p>` : "";
  $("#side-by-side").innerHTML = `<p>Original overall approval ${formatPercent(comparison.originalApproval)}. Recommended ${comparison.recommendedApproval == null ? "not found" : formatPercent(comparison.recommendedApproval)}. Custom ${formatPercent(comparison.customApproval)}. Original cost ${formatChangeCost(comparison.originalCost)}. Recommended cost ${comparison.recommendedCost == null ? "not found" : formatChangeCost(comparison.recommendedCost)}. Custom cost ${formatChangeCost(comparison.customCost)}.</p>${recommendedLock}<div class="options-table-wrap" tabindex="0" role="region" aria-label="Clause options compared table"><table class="coalition-table"><thead><tr><th scope="col">Clause</th><th scope="col">Current original</th><th scope="col">Solver recommendation</th><th scope="col">Custom package</th></tr></thead><tbody>${clauseRows}</tbody></table></div><div class="options-table-wrap" tabindex="0" role="region" aria-label="Original against recommended by group table"><table class="coalition-table"><thead><tr><th scope="col">Group</th><th scope="col">Current approval</th><th scope="col">Recommended approval</th><th scope="col">Custom approval</th></tr></thead><tbody>${groupRows}</tbody></table></div>`;
  const table = formatPinnedPackagesMarkdown(state.proposal, recommendedIds, customOptionIds());
  const fallback = $("#package-table-fallback");
  if (fallback) fallback.value = table.status === "ok" ? table.text : "";
}

function renderConstraints(result, vetoBlocks = new Set()) {
  const checks = result.agreement?.constraints ?? result.baseline.constraints;
  const rows = [];
  const mark = (met) => met ? "Met" : "Not met";
  if (checks.budget) rows.push(`<tr><th scope="row">Total change cost</th><td>At most ${checks.budget.maximum}</td><td>${checks.budget.actual}</td><td>${mark(checks.budget.met)}</td></tr>`);
  for (const floor of checks.floors) rows.push(`<tr><th scope="row">${escapeHtml(groupDisplayName(floor))} support</th><td>At least ${floor.minimum}%</td><td>${formatPercent(floor.actual)}</td><td>${mark(floor.met)}</td></tr>`);
  for (const veto of checks.vetoes ?? []) rows.push(`<tr class="${vetoBlocks.has(veto.id) ? "veto-blocking" : ""}"><th scope="row">${escapeHtml(groupDisplayName(veto))} veto</th><td>At least ${veto.required}%</td><td>${formatPercent(veto.actual)}</td><td>${mark(veto.met)}</td></tr>`);
  for (const lock of checks.locks) rows.push(`<tr><th scope="row">${escapeHtml(lock.clauseTitle)}</th><td>${escapeHtml(lock.label)}</td><td>Locked option</td><td>${mark(lock.met)}</td></tr>`);
  for (const violation of checks.relationships?.violations ?? []) rows.push(`<tr><th scope="row">Option relationship ${escapeHtml(violation.ruleId)}</th><td>${escapeHtml(violation.kind)}</td><td>${escapeAttribute(violation.reason)}</td><td>${mark(false)}</td></tr>`);
  if ((checks.relationships?.violations ?? []).length === 0 && (state.proposal.relationships ?? []).length > 0) rows.push(`<tr><th scope="row">Option relationships</th><td>All declared rules hold</td><td>${(state.proposal.relationships ?? []).length} rules checked</td><td>${mark(true)}</td></tr>`);
  const inspected = result.agreement ? "Recommended combination" : "Original proposal, no recommendation found";
  const counts = result.checkedCombinations === 1 && result.status === "already_passing" ? "The original proposal meets every requirement with zero changes. No further enumeration is needed." : `${result.eligibleCombinations.toLocaleString()} combinations meet all constraints. ${result.rejected.anyConstraint.toLocaleString()} rejected: ${result.rejected.budget.toLocaleString()} over budget, ${result.rejected.floors.toLocaleString()} below a group floor, ${result.rejected.vetoes.toLocaleString()} below a veto, and ${result.rejected.relationships.toLocaleString()} breaking an option relationship. These counts can overlap. Locks exclude other options before enumeration.`;
  const blockingNote = vetoBlocks.size
    ? `<p class="veto-blocking-note">Highlighted veto rows failed on the inspected package. That is a numerical constraint, not a legal right or a legitimacy claim.</p>`
    : "";
  $("#constraint-checks").innerHTML = `<p>${counts}</p>${blockingNote}${rows.length ? `<p>${inspected}</p><div class="options-table-wrap" tabindex="0" role="region" aria-label="Constraint checks table"><table class="coalition-table"><thead><tr><th scope="col">Constraint</th><th scope="col">Required</th><th scope="col">Actual</th><th scope="col">Status</th></tr></thead><tbody>${rows.join("")}</tbody></table></div>` : '<p>No group floors, vetoes, budget, or clause locks set.</p>'}`;
}

function emptyResults() {
  return '<div class="metric"><span class="metric-label">Current approval</span><strong>Not evaluated</strong></div><div class="metric"><span class="metric-label">Recommended approval</span><strong>Not evaluated</strong></div><div class="metric cost"><span class="metric-label">Total change cost</span><strong>Not evaluated</strong></div><div class="metric" id="budget-remaining" tabindex="-1"><span class="metric-label">Budget remaining</span><strong>Not evaluated</strong></div>';
}

function renderChanges(agreement, current) {
  const changes = $("#changed-clauses");
  const shifts = $("#support-shifts");
  if (!agreement) {
    changes.innerHTML = '<p class="empty-state">No passing combination was found.</p>';
    shifts.innerHTML = "";
    return;
  }
  changes.innerHTML = agreement.changes.length ? agreement.changes.map((change) => `<div class="change-item"><strong>${escapeHtml(change.clauseTitle)}</strong><span>${escapeHtml(change.from)} to ${escapeHtml(change.to)}. Cost ${formatChangeCost(change.changeCost)}.</span></div>`).join("") : '<p class="empty-state">Keep every original option.</p>';
  const deltas = agreement.groupDeltas.filter((group) => Math.abs(group.delta) > 0.0001);
  shifts.innerHTML = deltas.length ? deltas.map((group) => `<div class="shift-item"><strong>${escapeHtml(groupDisplayName(group))}</strong> <span class="${group.delta > 0 ? "positive" : "negative"}">${group.delta > 0 ? "+" : ""}${group.delta.toFixed(1)} points</span><br><span>${formatPercent(group.before)} to ${formatPercent(group.after)}</span></div>`).join("") : '<p class="empty-state">No group support changes.</p>';
}

function lockPackageButton(optionIds, label) {
  if (!Array.isArray(optionIds) || !optionIds.length) return "";
  return ` <button class="text-button" type="button" data-action="lock-package" data-option-ids="${escapeHtml(optionIds.join("|"))}">${escapeHtml(label)}</button>`;
}

function packageGapRow(row, kind) {
  const gap = row.approvalGap;
  const approvalNote = row.meetsThreshold
    ? `Over the threshold by ${formatApprovalGap(-gap)} points.`
    : `Short of the threshold by ${formatApprovalGap(gap)} points.`;
  const costNote = row.costVsRecommended == null
    ? `Cost ${formatChangeCost(row.changeCost)}.`
    : row.costVsRecommended === 0
      ? `Same cost as the recommendation (${formatChangeCost(row.changeCost)}).`
      : row.costVsRecommended < 0
        ? `Costs ${formatChangeCost(-row.costVsRecommended)} less than the recommendation (cost ${formatChangeCost(row.changeCost)}).`
        : `Costs ${formatChangeCost(row.costVsRecommended)} more than the recommendation (cost ${formatChangeCost(row.changeCost)}).`;
  return `<div class="miss-item"><span class="miss-score">${formatPercent(row.approval)}</span><span>${escapeHtml(row.labels)}<br><small>${escapeHtml(kind)} ${approvalNote} ${costNote}</small>${lockPackageButton(row.optionIds, "Lock this package")}</span></div>`;
}

function orderedGapRows(rows) {
  const sorted = sortPackageGapRows(rows, nearMissSort);
  return sorted.status === "ok" ? sorted.rows : rows;
}

function renderNearMissExplorer(result) {
  const gaps = explorePackageGaps(state.proposal, result);
  if (gaps.status !== "ok") {
    $("#near-misses-list").innerHTML = '<p class="empty-state">Near-miss comparison is unavailable for this search result.</p>';
    return;
  }
  const cheaperMisses = orderedGapRows(gaps.cheaperMisses);
  const closestMisses = orderedGapRows(gaps.closestMisses);
  const parts = [];
  if (cheaperMisses.length) {
    parts.push("<h4>Cheaper packages that miss the threshold</h4>");
    parts.push("<p>These combinations cost less than the recommended package and remain below the threshold. They are not adoptable under the current rules.</p>");
    parts.push(cheaperMisses.map((row) => packageGapRow(row, "Cheaper miss.")).join(""));
  } else {
    parts.push('<p class="empty-state">No cheaper constraint-compliant package in the near-miss list falls below the threshold.</p>');
  }
  if (closestMisses.length) {
    parts.push("<h4>Closest misses</h4>");
    parts.push("<p>Ranked by the selected sort among constraint-compliant combinations that miss the threshold. Sorting changes display order only; the solver still keeps the closest misses.</p>");
    parts.push(closestMisses.map((row) => packageGapRow(row, "Closest miss.")).join(""));
  }
  if (gaps.nextOverThreshold.length) {
    parts.push("<h4>Next packages over the threshold</h4>");
    parts.push("<p>These passing combinations come after the lowest-cost recommendation. Extra cost buys a different package, not a fairer one.</p>");
    parts.push(gaps.nextOverThreshold.map((row) => packageGapRow(row, "Next passing package.")).join(""));
  } else {
    parts.push('<p class="empty-state">No later passing package is available to compare.</p>');
  }
  $("#near-misses-list").innerHTML = parts.join("");
}

function contributionBarSvg(rows) {
  const width = 420;
  const rowHeight = 32;
  const height = Math.max(rowHeight * rows.length + 8, 40);
  const mid = 285;
  const maxAbs = Math.max(5, ...rows.map((row) => Math.abs(row.overallPull)));
  const scale = 120 / maxAbs;
  const bars = rows.map((row, index) => {
    const y = 10 + index * rowHeight;
    const pull = row.overallPull;
    const barWidth = Math.abs(pull) * scale;
    const x = pull >= 0 ? mid : mid - barWidth;
    const fill = Math.abs(pull) < 1e-9 ? "#9c907d" : pull > 0 ? "#286842" : "#a64431";
    return `<text x="8" y="${y + 12}" fill="#19352d" font-size="11">${escapeHtml(row.clauseTitle.slice(0, 24))}</text><rect x="${x.toFixed(1)}" y="${y}" width="${Math.max(barWidth, 1).toFixed(1)}" height="14" fill="${fill}"></rect>`;
  }).join("");
  return `<svg class="contribution-chart" viewBox="0 0 ${width} ${height}" width="100%" height="${height}" role="img" aria-label="Clause contribution to overall approval versus the original options">${bars}<line x1="${mid}" y1="0" x2="${mid}" y2="${height}" stroke="#9c907d" stroke-width="1"></line></svg>`;
}

function renderClauseContribution(result) {
  const packageOptions = result.agreement?.options ?? result.baseline?.options;
  if (!packageOptions) {
    $("#clause-contribution").innerHTML = '<p class="empty-state">Clause contribution needs a valid package to inspect.</p>';
    return;
  }
  const analysis = clauseContributions(state.proposal, packageOptions);
  if (analysis.status !== "ok") {
    $("#clause-contribution").innerHTML = `<p class="empty-state">${escapeHtml(analysis.errors[0])}</p>`;
    return;
  }
  const source = result.agreement ? "recommended package" : "original package";
  $("#clause-contribution").innerHTML = `<p>Inspecting the ${source}. Overall approval ${formatPercent(analysis.overallApproval)}. Original ${formatPercent(analysis.originalApproval)}. Green bars raise overall approval versus the original options; brick bars lower it. The zero line is no change from the original wording.</p>${contributionBarSvg(analysis.rows)}<div class="options-table-wrap" tabindex="0" role="region" aria-label="Clause contribution table"><table class="coalition-table"><thead><tr><th scope="col">Clause</th><th scope="col">Selected option</th><th scope="col">Clause support</th><th scope="col">Original support</th><th scope="col">Pull on overall approval</th></tr></thead><tbody>${analysis.rows.map((row) => `<tr><th scope="row">${escapeHtml(row.clauseTitle)}</th><td>${escapeHtml(row.optionLabel)}</td><td>${formatPercent(row.selectedSupport)}</td><td>${formatPercent(row.originalSupport)}</td><td class="${row.overallPull > 0.0001 ? "positive" : row.overallPull < -0.0001 ? "negative" : ""}">${formatMargin(row.overallPull)}</td></tr>`).join("")}</tbody></table></div>`;
}

function drawCoalition(current, agreement) {
  const canvas = $("#coalition-canvas");
  const context = canvas.getContext("2d");
  if (!context) return;
  const width = Math.max(280, Math.floor(canvas.clientWidth));
  const rows = current?.byGroup ?? [];
  const height = 12 + Math.max(1, rows.length) * 58;
  const ratio = window.devicePixelRatio || 1;
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.clearRect(0, 0, width, height);
  if (!current) return;

  const rowHeight = (height - 12) / rows.length;
  const threshold = state.proposal.threshold / 100;
  const bar = (y, share, color) => {
    context.fillStyle = "#eae2d3";
    context.fillRect(0, y, width, 9);
    context.fillStyle = color;
    context.fillRect(0, y, width * share, 9);
  };
  context.textBaseline = "middle";
  rows.forEach((group, index) => {
    const y = 6 + index * rowHeight;
    const next = agreement ? agreement.byGroup[index].approval : null;
    context.font = "13px system-ui, sans-serif";
    context.fillStyle = "#466054";
    context.textAlign = "right";
    const value = next === null ? group.approval.toFixed(0) : `${group.approval.toFixed(0)} to ${next.toFixed(0)}`;
    context.fillText(value, width, y + 10);
    context.textAlign = "left";
    context.font = "600 13px system-ui, sans-serif";
    context.fillStyle = "#19352d";
    const limit = Math.max(8, Math.floor((width - value.length * 8 - 20) / 8));
    const name = groupDisplayName(group);
    context.fillText(name.length > limit ? `${name.slice(0, limit - 1)}\u2026` : name, 0, y + 10);
    bar(y + 22, group.approval / 100, "#3778a6");
    if (next !== null) bar(y + 33, next / 100, "#a64431");
    context.fillStyle = "#19352d";
    context.fillRect(Math.min(width - 2, width * threshold - 1), y + 19, 2, next === null ? 15 : 26);
  });
}

function renderCoalitionTable(current, agreement, vetoBlocks = new Set()) {
  if (!current) return;
  $("#coalition-table").innerHTML = `<table class="coalition-table"><thead><tr><th scope="col">Group</th><th scope="col">Weight</th><th scope="col">Current</th><th scope="col">Recommended</th></tr></thead><tbody>${current.byGroup.map((group, index) => `<tr class="${vetoBlocks.has(group.id) ? "veto-blocking" : ""}"><th scope="row">${escapeHtml(groupDisplayName(group))}</th><td>${group.weight}</td><td>${formatPercent(group.approval)}</td><td>${agreement ? formatPercent(agreement.byGroup[index].approval) : "Not found"}</td></tr>`).join("")}</tbody></table>`;
}

function groupById(id) { return state.proposal.groups.find((group) => group.id === id); }
function clauseById(id) { return state.proposal.clauses.find((clause) => clause.id === id); }
function optionById(clause, id) { return clause?.options.find((option) => option.id === id); }

function changeAndRender(mutator) {
  const active = document.activeElement;
  const context = active?.dataset;
  mutator();
  save();
  render();
  if (!context?.action) return;
  let selector;
  if (context.action === "add-group") selector = '[data-field="group-name"][data-group-id="' + state.proposal.groups.at(-1).id + '"]';
  if (context.action === "add-clause") selector = '[data-field="clause-title"][data-clause-id="' + state.proposal.clauses.at(-1).id + '"]';
  if (context.action === "add-option" || context.action === "duplicate-option") selector = '[data-field="option-label"][data-clause-id="' + context.clauseId + '"][data-option-id="' + clauseById(context.clauseId).options.at(-1).id + '"]';
  if (context.action === "remove-group") selector = '[data-action="add-group"]';
  if (context.action === "duplicate-group") {
    const sourceIndex = state.proposal.groups.findIndex((group) => group.id === context.groupId);
    const copy = state.proposal.groups[sourceIndex + 1];
    if (copy) selector = '[data-field="group-name"][data-group-id="' + copy.id + '"]';
  }
  if (context.action === "remove-clause") selector = '[data-action="add-clause"]';
  if (context.action === "duplicate-clause") {
    const sourceIndex = state.proposal.clauses.findIndex((clause) => clause.id === context.clauseId);
    const copy = state.proposal.clauses[sourceIndex + 1];
    if (copy) selector = '[data-field="clause-title"][data-clause-id="' + copy.id + '"]';
  }
  if (context.action === "move-clause") selector = '[data-field="clause-title"][data-clause-id="' + context.clauseId + '"]';
  if (context.action === "remove-option") selector = '[data-action="add-option"][data-clause-id="' + context.clauseId + '"]';
  if (selector) focusNode($(selector));
}

document.addEventListener("input", (event) => {
  const target = event.target;
  const field = target.dataset.field;
  if (!field) return;
  if (field === "clause-lock" || field === "manual-option" || field === "group-veto") return;
  if (field === "group-floor") {
    const group = groupById(target.dataset.groupId);
    if (target.value === "" && !target.validity.badInput) delete group.minSupport;
    else group.minSupport = target.valueAsNumber;
  }
  if (field === "group-uncertainty") {
    const group = groupById(target.dataset.groupId);
    if (target.value === "" && !target.validity.badInput) delete group.supportUncertainty;
    else group.supportUncertainty = target.valueAsNumber;
  }
  if (field === "group-name") groupById(target.dataset.groupId).name = target.value;
  if (field === "group-weight") groupById(target.dataset.groupId).weight = target.valueAsNumber;
  if (field === "clause-title") clauseById(target.dataset.clauseId).title = target.value;
  if (field === "clause-note") {
    const clause = clauseById(target.dataset.clauseId);
    if (target.value === "") delete clause.note;
    else clause.note = target.value;
  }
  if (field === "option-label") optionById(clauseById(target.dataset.clauseId), target.dataset.optionId).label = target.value;
  if (field === "option-label") {
    const select = [...document.querySelectorAll('[data-field="clause-lock"]')].find((element) => element.dataset.clauseId === target.dataset.clauseId);
    const choice = [...select.options].find((element) => element.value === target.dataset.optionId);
    choice.textContent = target.value || "Untitled option";
  }
  if (field === "option-cost") optionById(clauseById(target.dataset.clauseId), target.dataset.optionId).changeCost = target.valueAsNumber;
  if (field === "option-support") optionById(clauseById(target.dataset.clauseId), target.dataset.optionId).support[target.dataset.groupId] = target.valueAsNumber;
  target.setAttribute?.("aria-invalid", String(!target.validity.valid));
  save();
  $("#proposal-heading").textContent = state.proposal.title;
  $("#autosave-status").textContent = state.saveMessage;
  renderBallot();
  renderResults(currentResult());
});

$("#clause-filter").addEventListener("input", (event) => {
  clauseFilter = event.target.value;
  renderClauses();
  applyClauseDensity();
});
$("#locked-clauses-only").addEventListener("change", (event) => {
  lockedClausesOnly = event.target.checked === true;
  persistWorkspacePrefs();
  renderClauses();
  applyClauseDensity();
});
function setHideUnlockedClauses(next) {
  hideUnlockedClauses = next === true;
  const checkbox = $("#hide-unlocked-clauses");
  if (checkbox) checkbox.checked = hideUnlockedClauses;
  persistWorkspacePrefs();
  renderClauses();
  applyClauseDensity();
}
$("#hide-unlocked-clauses").addEventListener("change", (event) => {
  setHideUnlockedClauses(event.target.checked === true);
});
function setHideLockedClauses(next) {
  hideLockedClauses = next === true;
  const checkbox = $("#hide-locked-clauses");
  if (checkbox) checkbox.checked = hideLockedClauses;
  persistWorkspacePrefs();
  renderClauses();
  applyClauseDensity();
}
$("#hide-locked-clauses").addEventListener("change", (event) => {
  setHideLockedClauses(event.target.checked === true);
});
$("#changed-clauses-only").addEventListener("change", (event) => {
  changedClausesOnly = event.target.checked === true;
  persistWorkspacePrefs();
  renderClauses();
  applyClauseDensity();
});
$("#over-budget-clauses-only").addEventListener("change", (event) => {
  overBudgetClausesOnly = event.target.checked === true;
  persistWorkspacePrefs();
  renderClauses();
  applyClauseDensity();
});
$("#no-cheaper-remaining-clauses-only").addEventListener("change", (event) => {
  noCheaperRemainingClausesOnly = event.target.checked === true;
  persistWorkspacePrefs();
  renderClauses();
  applyClauseDensity();
});
$("#clause-density").addEventListener("change", (event) => {
  clauseDensity = event.target.value === "compact" ? "compact" : "comfortable";
  persistWorkspacePrefs();
  applyClauseDensity();
});
function setVetoGroupsOnly(next) {
  vetoGroupsOnly = next === true;
  const checkbox = $("#veto-groups-only");
  if (checkbox) checkbox.checked = vetoGroupsOnly;
  persistWorkspacePrefs();
  renderGroups(blockingVetoIds(currentResult()));
}

function setBelowFloorGroupsOnly(next) {
  belowFloorGroupsOnly = next === true;
  const checkbox = $("#below-floor-groups-only");
  if (checkbox) checkbox.checked = belowFloorGroupsOnly;
  persistWorkspacePrefs();
  renderGroups(blockingVetoIds(currentResult()));
}

function setHideGroupsAtFloor(next) {
  hideGroupsAtFloor = next === true;
  const checkbox = $("#hide-groups-at-floor");
  if (checkbox) checkbox.checked = hideGroupsAtFloor;
  persistWorkspacePrefs();
  renderGroups(blockingVetoIds(currentResult()));
}

function setHideGroupsWithoutFloors(next) {
  hideGroupsWithoutFloors = next === true;
  const checkbox = $("#hide-groups-without-floors");
  if (checkbox) checkbox.checked = hideGroupsWithoutFloors;
  persistWorkspacePrefs();
  renderGroups(blockingVetoIds(currentResult()));
}

function setHideGroupsMeetingThreshold(next) {
  hideGroupsMeetingThreshold = next === true;
  const checkbox = $("#hide-groups-meeting-threshold");
  if (checkbox) checkbox.checked = hideGroupsMeetingThreshold;
  persistWorkspacePrefs();
  renderGroups(blockingVetoIds(currentResult()));
}

function setHideGroupsBelowThreshold(next) {
  hideGroupsBelowThreshold = next === true;
  const checkbox = $("#hide-groups-below-threshold");
  if (checkbox) checkbox.checked = hideGroupsBelowThreshold;
  persistWorkspacePrefs();
  renderGroups(blockingVetoIds(currentResult()));
}

function setHideVetoGroups(next) {
  hideVetoGroups = next === true;
  const checkbox = $("#hide-veto-groups");
  if (checkbox) checkbox.checked = hideVetoGroups;
  persistWorkspacePrefs();
  renderGroups(blockingVetoIds(currentResult()));
}

function setHideNonVetoGroups(next) {
  hideNonVetoGroups = next === true;
  const checkbox = $("#hide-non-veto-groups");
  if (checkbox) checkbox.checked = hideNonVetoGroups;
  persistWorkspacePrefs();
  renderGroups(blockingVetoIds(currentResult()));
}

function setHideFirstVetoGroup(next) {
  hideFirstVetoGroup = next === true;
  const checkbox = $("#hide-first-veto-group");
  if (checkbox) checkbox.checked = hideFirstVetoGroup;
  persistWorkspacePrefs();
  renderGroups(blockingVetoIds(currentResult()));
}

function setHideLastVetoGroup(next) {
  hideLastVetoGroup = next === true;
  const checkbox = $("#hide-last-veto-group");
  if (checkbox) checkbox.checked = hideLastVetoGroup;
  persistWorkspacePrefs();
  renderGroups(blockingVetoIds(currentResult()));
}

function setHideFirstNonVetoGroup(next) {
  hideFirstNonVetoGroup = next === true;
  const checkbox = $("#hide-first-non-veto-group");
  if (checkbox) checkbox.checked = hideFirstNonVetoGroup;
  persistWorkspacePrefs();
  renderGroups(blockingVetoIds(currentResult()));
}

function setHideLastNonVetoGroup(next) {
  hideLastNonVetoGroup = next === true;
  const checkbox = $("#hide-last-non-veto-group");
  if (checkbox) checkbox.checked = hideLastNonVetoGroup;
  persistWorkspacePrefs();
  renderGroups(blockingVetoIds(currentResult()));
}

function setHideLastGroupBelowThreshold(next) {
  hideLastGroupBelowThreshold = next === true;
  const checkbox = $("#hide-last-group-below-threshold");
  if (checkbox) checkbox.checked = hideLastGroupBelowThreshold;
  persistWorkspacePrefs();
  renderGroups(blockingVetoIds(currentResult()));
}

function setHideFirstGroupBelowThreshold(next) {
  hideFirstGroupBelowThreshold = next === true;
  const checkbox = $("#hide-first-group-below-threshold");
  if (checkbox) checkbox.checked = hideFirstGroupBelowThreshold;
  persistWorkspacePrefs();
  renderGroups(blockingVetoIds(currentResult()));
}

function setHideLastGroupAtOrAboveThreshold(next) {
  hideLastGroupAtOrAboveThreshold = next === true;
  const checkbox = $("#hide-last-group-at-or-above-threshold");
  if (checkbox) checkbox.checked = hideLastGroupAtOrAboveThreshold;
  persistWorkspacePrefs();
  renderGroups(blockingVetoIds(currentResult()));
}

function setHideFirstGroupAtOrAboveThreshold(next) {
  hideFirstGroupAtOrAboveThreshold = next === true;
  const checkbox = $("#hide-first-group-at-or-above-threshold");
  if (checkbox) checkbox.checked = hideFirstGroupAtOrAboveThreshold;
  persistWorkspacePrefs();
  renderGroups(blockingVetoIds(currentResult()));
}

function setHideLastGroupAtFloor(next) {
  hideLastGroupAtFloor = next === true;
  const checkbox = $("#hide-last-group-at-floor");
  if (checkbox) checkbox.checked = hideLastGroupAtFloor;
  persistWorkspacePrefs();
  renderGroups(blockingVetoIds(currentResult()));
}

function setHideFirstGroupAtFloor(next) {
  hideFirstGroupAtFloor = next === true;
  const checkbox = $("#hide-first-group-at-floor");
  if (checkbox) checkbox.checked = hideFirstGroupAtFloor;
  persistWorkspacePrefs();
  renderGroups(blockingVetoIds(currentResult()));
}

function setHideFirstGroupBelowFloor(next) {
  hideFirstGroupBelowFloor = next === true;
  const checkbox = $("#hide-first-group-below-floor");
  if (checkbox) checkbox.checked = hideFirstGroupBelowFloor;
  persistWorkspacePrefs();
  renderGroups(blockingVetoIds(currentResult()));
}

function setHideLastGroupBelowFloor(next) {
  hideLastGroupBelowFloor = next === true;
  const checkbox = $("#hide-last-group-below-floor");
  if (checkbox) checkbox.checked = hideLastGroupBelowFloor;
  persistWorkspacePrefs();
  renderGroups(blockingVetoIds(currentResult()));
}

function setHideLastGroupWithoutFloor(next) {
  hideLastGroupWithoutFloor = next === true;
  const checkbox = $("#hide-last-group-without-floor");
  if (checkbox) checkbox.checked = hideLastGroupWithoutFloor;
  persistWorkspacePrefs();
  renderGroups(blockingVetoIds(currentResult()));
}

function setHideFirstGroupWithoutFloor(next) {
  hideFirstGroupWithoutFloor = next === true;
  const checkbox = $("#hide-first-group-without-floor");
  if (checkbox) checkbox.checked = hideFirstGroupWithoutFloor;
  persistWorkspacePrefs();
  renderGroups(blockingVetoIds(currentResult()));
}

$("#veto-groups-only").addEventListener("change", (event) => {
  setVetoGroupsOnly(event.target.checked === true);
});
$("#below-floor-groups-only").addEventListener("change", (event) => {
  setBelowFloorGroupsOnly(event.target.checked === true);
});
$("#hide-groups-at-floor").addEventListener("change", (event) => {
  setHideGroupsAtFloor(event.target.checked === true);
});
$("#hide-groups-without-floors").addEventListener("change", (event) => {
  setHideGroupsWithoutFloors(event.target.checked === true);
});
$("#hide-groups-meeting-threshold").addEventListener("change", (event) => {
  setHideGroupsMeetingThreshold(event.target.checked === true);
});
$("#hide-groups-below-threshold").addEventListener("change", (event) => {
  setHideGroupsBelowThreshold(event.target.checked === true);
});
$("#hide-veto-groups").addEventListener("change", (event) => {
  setHideVetoGroups(event.target.checked === true);
});
$("#hide-non-veto-groups").addEventListener("change", (event) => {
  setHideNonVetoGroups(event.target.checked === true);
});
$("#hide-first-veto-group").addEventListener("change", (event) => {
  setHideFirstVetoGroup(event.target.checked === true);
});
$("#hide-last-veto-group").addEventListener("change", (event) => {
  setHideLastVetoGroup(event.target.checked === true);
});
$("#hide-first-non-veto-group").addEventListener("change", (event) => {
  setHideFirstNonVetoGroup(event.target.checked === true);
});
$("#hide-last-non-veto-group").addEventListener("change", (event) => {
  setHideLastNonVetoGroup(event.target.checked === true);
});
$("#hide-last-group-below-threshold").addEventListener("change", (event) => {
  setHideLastGroupBelowThreshold(event.target.checked === true);
});
$("#hide-first-group-below-threshold").addEventListener("change", (event) => {
  setHideFirstGroupBelowThreshold(event.target.checked === true);
});
$("#hide-last-group-at-or-above-threshold").addEventListener("change", (event) => {
  setHideLastGroupAtOrAboveThreshold(event.target.checked === true);
});
$("#hide-first-group-at-or-above-threshold").addEventListener("change", (event) => {
  setHideFirstGroupAtOrAboveThreshold(event.target.checked === true);
});
$("#hide-last-group-at-floor").addEventListener("change", (event) => {
  setHideLastGroupAtFloor(event.target.checked === true);
});
$("#hide-first-group-at-floor").addEventListener("change", (event) => {
  setHideFirstGroupAtFloor(event.target.checked === true);
});
$("#hide-first-group-below-floor").addEventListener("change", (event) => {
  setHideFirstGroupBelowFloor(event.target.checked === true);
});
$("#hide-last-group-below-floor").addEventListener("change", (event) => {
  setHideLastGroupBelowFloor(event.target.checked === true);
});
$("#hide-last-group-without-floor").addEventListener("change", (event) => {
  setHideLastGroupWithoutFloor(event.target.checked === true);
});
$("#hide-first-group-without-floor").addEventListener("change", (event) => {
  setHideFirstGroupWithoutFloor(event.target.checked === true);
});
$("#near-miss-sort").addEventListener("change", (event) => {
  nearMissSort = event.target.value === "change_cost" ? "change_cost" : "approval_gap";
  renderNearMissExplorer(currentResult());
});

$("#proposal-title").addEventListener("input", (event) => {
  state.proposal.title = event.target.value;
  save();
  $("#proposal-heading").textContent = state.proposal.title;
  $("#autosave-status").textContent = state.saveMessage;
  renderResults(currentResult());
});
$("#threshold").addEventListener("input", (event) => {
  state.proposal.threshold = Math.min(100, Math.max(0, number(event.target.value)));
  save();
  $("#threshold-output").textContent = `${state.proposal.threshold}%`;
  $("#threshold-number").value = state.proposal.threshold;
  $("#autosave-status").textContent = state.saveMessage;
  renderResults(currentResult());
});
$("#threshold-number").addEventListener("input", (event) => {
  state.proposal.threshold = event.target.valueAsNumber;
  save();
  $("#threshold").value = Number.isFinite(state.proposal.threshold) ? state.proposal.threshold : 0;
  $("#threshold-output").textContent = Number.isFinite(state.proposal.threshold) ? state.proposal.threshold + '%' : 'Invalid';
  $("#autosave-status").textContent = state.saveMessage;
  renderResults(currentResult());
});
$("#max-change-cost").addEventListener("input", (event) => {
  const target = event.target;
  if (target.value === "" && !target.validity.badInput) delete state.proposal.maxChangeCost;
  else state.proposal.maxChangeCost = target.valueAsNumber;
  save();
  $("#autosave-status").textContent = state.saveMessage;
  renderResults(currentResult());
});
document.addEventListener("change", (event) => {
  const target = event.target;
  if (target.dataset.field === "group-veto") {
    const group = groupById(target.dataset.groupId);
    if (target.checked) group.veto = true;
    else delete group.veto;
    save();
    $("#autosave-status").textContent = state.saveMessage;
    renderResults(currentResult());
    return;
  }
  if (target.dataset.field === "manual-option") {
    manualSelection[target.dataset.clauseId] = target.value;
    const result = currentResult();
    renderManualPackage(result);
    renderSideBySide(result);
    focusNode([...document.querySelectorAll('[data-field="manual-option"]')].find((element) => element.dataset.clauseId === target.dataset.clauseId));
    return;
  }
  if (target.dataset.field !== "clause-lock") {
    if (target.dataset.field === "relationship-option") {
      changeAndRender(() => {
        const rule = (state.proposal.relationships ?? []).find((entry) => entry.id === target.dataset.ruleId);
        if (!rule) return;
        if (rule.kind === "requires") {
          if (target.dataset.slot === "option") rule.option = target.value;
          else rule.requires = target.value;
        } else if (Array.isArray(rule.options)) {
          const index = Number(target.dataset.slot.replace("option-", ""));
          if (Number.isInteger(index) && index >= 0 && index < rule.options.length) rule.options[index] = target.value;
        }
      });
      const restored = [...document.querySelectorAll('[data-field="relationship-option"]')].find((element) => element.dataset.ruleId === target.dataset.ruleId && element.dataset.slot === target.dataset.slot);
      focusNode(restored);
    }
    return;
  }
  changeAndRender(() => {
    const clause = clauseById(target.dataset.clauseId);
    if (target.value === "") delete clause.lockedOptionId;
    else clause.lockedOptionId = target.value;
  });
  const restored = [...document.querySelectorAll('[data-field="clause-lock"]')].find((element) => element.dataset.clauseId === target.dataset.clauseId);
  focusNode(restored);
});

document.addEventListener("click", (event) => {
  const button = event.target.closest("[data-action]");
  if (!button || button.disabled) return;
  const action = button.dataset.action;
  if (action === "try-option") {
    lockPreview = previewLockedOption(state.proposal, button.dataset.clauseId, button.dataset.optionId, { maxCombinations: MAX_COMBINATIONS, alternativesLimit: 5 });
    renderLockPreview();
    $("#lock-preview-heading").focus?.();
    return;
  }
  if (action === "lock-package") {
    const optionIds = typeof button.dataset.optionIds === "string" && button.dataset.optionIds
      ? button.dataset.optionIds.split("|")
      : [];
    const locked = lockPackage(state.proposal, optionIds);
    if (locked.status !== "ok") {
      notifyDraft(`Could not lock that package: ${locked.errors[0]}`);
      return;
    }
    const fromTradeoffs = Boolean(button.closest?.(".tradeoff-card"));
    changeAndRender(() => { state.proposal = locked.proposal; });
    // The redraw replaces the button, so return the keyboard to its panel.
    if (fromTradeoffs) $("#tradeoff-heading").focus();
    notifyDraft("Locked every clause to that package. Undo restores the previous draft.");
    return;
  }
  if (action === "clear-locks") {
    const cleared = clearAllLocks(state.proposal);
    if (cleared.status !== "ok") {
      notifyDraft(`Could not clear locks: ${cleared.errors[0]}`);
      return;
    }
    if (cleared.cleared === 0) {
      notifyDraft("No clause locks were set.");
      return;
    }
    changeAndRender(() => { state.proposal = cleared.proposal; });
    notifyDraft("Cleared every clause lock. Undo restores the previous draft.");
    return;
  }
  if (action === "toggle-clause-lock") {
    const toggled = toggleClauseLock(state.proposal, button.dataset.clauseId, button.dataset.optionId);
    if (toggled.status !== "ok") {
      notifyDraft(`Could not toggle that lock: ${toggled.errors[0]}`);
      return;
    }
    changeAndRender(() => { state.proposal = toggled.proposal; });
    notifyDraft(toggled.locked
      ? "Locked that clause to the selected option. Undo restores the previous draft."
      : "Unlocked that clause. Undo restores the previous draft.");
    return;
  }
  if (action === "preview-renorm") {
    weightPreview = previewRenormalizedWeights(state.proposal);
    weightPreviewKey = currentWeightKey();
    renderWeightPreview();
    if (weightPreview.status !== "ok") notifyDraft(`Could not preview renormalized weights: ${weightPreview.errors[0]}`);
    return;
  }
  if (action === "dismiss-renorm") {
    weightPreview = null;
    weightPreviewKey = "";
    renderWeightPreview();
    return;
  }
  if (action === "apply-renorm") {
    const applied = applyRenormalizedWeights(state.proposal);
    if (applied.status !== "ok") {
      notifyDraft(`Could not renormalize weights: ${applied.errors[0]}`);
      weightPreview = applied;
      renderWeightPreview();
      return;
    }
    weightPreview = null;
    weightPreviewKey = "";
    changeAndRender(() => { state.proposal = applied.proposal; });
    notifyDraft("Renormalized group weights so they sum to 1. Undo restores the previous draft.");
    return;
  }
  if (action === "dismiss-lock-preview") {
    lockPreview = null;
    renderLockPreview();
    return;
  }
  if (action === "apply-lock-preview") {
    if (!lockPreview || lockPreview.status !== "preview") return;
    const clauseId = lockPreview.clauseId;
    const optionId = lockPreview.optionId;
    lockPreview = null;
    changeAndRender(() => {
      const clause = clauseById(clauseId);
      if (clause) clause.lockedOptionId = optionId;
    });
    notifyDraft("Locked " + clauseById(clauseId).title + ". Undo restores the previous draft.");
    return;
  }
  if (action === "add-group") changeAndRender(() => {
    const group = { id: makeId("group"), name: "New group", weight: 1 };
    state.proposal.groups.push(group);
    state.proposal.clauses.forEach((clause) => clause.options.forEach((option) => { option.support[group.id] = 50; }));
  });
  if (action === "remove-group") changeAndRender(() => {
    const id = button.dataset.groupId;
    state.proposal.groups = state.proposal.groups.filter((group) => group.id !== id);
    state.proposal.clauses.forEach((clause) => clause.options.forEach((option) => { delete option.support[id]; }));
  });
  if (action === "duplicate-group") changeAndRender(() => {
    const duplicated = duplicateParticipantGroup(state.proposal, button.dataset.groupId);
    if (duplicated.status === "ok") state.proposal = duplicated.proposal;
  });
  if (action === "reset-group-support") {
    const group = groupById(button.dataset.groupId);
    const reset = resetGroupSupport(state.proposal, button.dataset.groupId);
    if (reset.status !== "ok") {
      notifyDraft(`Could not reset support: ${reset.errors[0]}`);
      return;
    }
    changeAndRender(() => { state.proposal = reset.proposal; });
    notifyDraft(`Cleared ${group.name} support scores to blank. Fill every cell. Undo restores the previous scores.`);
    return;
  }
  if (action === "add-requires") {
    changeAndRender(() => {
      const first = state.proposal.clauses[0]?.options[0]?.id;
      const second = first === undefined ? null : firstOptionOutside(state.proposal.clauses[0].id, first);
      const rules = (state.proposal.relationships ??= []);
      rules.push({ id: makeId("rule"), kind: "requires", option: first, requires: second ?? first });
    });
    notifyDraft("Prerequisite added. Choose both options; same-clause pairs are rejected with a reason.");
    return;
  }
  if (action === "add-excludes") {
    changeAndRender(() => {
      const first = state.proposal.clauses[0]?.options[0]?.id;
      const second = first === undefined ? null : firstOptionOutside(state.proposal.clauses[0].id, first);
      const rules = (state.proposal.relationships ??= []);
      rules.push({ id: makeId("rule"), kind: "excludes", options: [first, second ?? first] });
    });
    notifyDraft("Incompatible pair added. Choose both options.");
    return;
  }
  if (action === "add-linked") {
    changeAndRender(() => {
      const first = state.proposal.clauses[0]?.options[0]?.id;
      const second = first === undefined ? null : firstOptionOutside(state.proposal.clauses[0].id, first);
      const rules = (state.proposal.relationships ??= []);
      rules.push({ id: makeId("rule"), kind: "linked", options: [first, second ?? first] });
    });
    notifyDraft("Linked set added. All selected options must be chosen together or not at all.");
    return;
  }
  if (action === "add-linked-option") {
    changeAndRender(() => {
      const rule = (state.proposal.relationships ?? []).find((entry) => entry.id === button.dataset.ruleId);
      if (!rule || rule.kind !== "linked" || rule.options.length >= 8) return;
      const existing = new Set(rule.options);
      const next = state.proposal.clauses.flatMap((clause) => clause.options).find((option) => !existing.has(option.id))?.id;
      if (next !== undefined) rule.options.push(next);
    });
    notifyDraft("Linked option added.");
    return;
  }
  if (action === "remove-relationship") {
    changeAndRender(() => {
      state.proposal.relationships = (state.proposal.relationships ?? []).filter((rule) => rule.id !== button.dataset.ruleId);
      if (state.proposal.relationships.length === 0) delete state.proposal.relationships;
    });
    notifyDraft("Relationship removed. Undo restores it.");
    return;
  }
  if (action === "add-clause") changeAndRender(() => {
    const support = defaultSupport(state.proposal.groups);
    state.proposal.clauses.push({ id: makeId("clause"), title: "New clause", options: [
      { id: makeId("original"), original: true, label: "Keep the current wording", changeCost: 0, support: { ...support } },
      { id: makeId("alternative"), original: false, label: "Add a first structured alternative", changeCost: 1, support: { ...support } },
      { id: makeId("alternative"), original: false, label: "Add a second structured alternative", changeCost: 2, support: { ...support } },
    ] });
  });
  if (action === "remove-clause") changeAndRender(() => { state.proposal.clauses = state.proposal.clauses.filter((clause) => clause.id !== button.dataset.clauseId); });
  if (action === "move-clause") {
    const moved = moveClause(state.proposal, button.dataset.clauseId, button.dataset.direction);
    if (moved.status !== "ok") {
      notifyDraft(`Could not move that clause: ${moved.errors[0]}`);
      return;
    }
    changeAndRender(() => { state.proposal = moved.proposal; });
    return;
  }
  if (action === "duplicate-clause") changeAndRender(() => {
    if (state.proposal.clauses.length >= MAX_CLAUSES) return;
    const source = clauseById(button.dataset.clauseId);
    if (!source) return;
    const copy = {
      id: makeId("clause"),
      title: source.title.length + 7 > 120 ? `${source.title.slice(0, 113)} (copy)` : `${source.title} (copy)`,
      ...(source.note ? { note: source.note } : {}),
      options: source.options.map((option) => ({
        id: makeId(option.original ? "original" : "alternative"),
        label: option.label,
        original: option.original === true,
        changeCost: option.changeCost,
        support: { ...option.support },
      })),
    };
    if (source.lockedOptionId) {
      const lockedIndex = source.options.findIndex((option) => option.id === source.lockedOptionId);
      if (lockedIndex >= 0) copy.lockedOptionId = copy.options[lockedIndex].id;
    }
    const sourceIndex = state.proposal.clauses.findIndex((clause) => clause.id === source.id);
    state.proposal.clauses.splice(sourceIndex + 1, 0, copy);
  });
  if (action === "add-option") changeAndRender(() => {
    const clause = clauseById(button.dataset.clauseId);
    clause.options.push({ id: makeId("alternative"), original: false, label: "New alternative", changeCost: 1, support: { ...defaultSupport(state.proposal.groups) } });
  });
  if (action === "duplicate-option") {
    const duplicated = duplicateClauseOption(state.proposal, button.dataset.clauseId, button.dataset.optionId);
    if (duplicated.status !== "ok") {
      notifyDraft(`Could not duplicate that option: ${duplicated.errors[0]}`);
      return;
    }
    changeAndRender(() => { state.proposal = duplicated.proposal; });
    return;
  }
  if (action === "remove-option") changeAndRender(() => {
    const clause = clauseById(button.dataset.clauseId);
    if (clause.lockedOptionId === button.dataset.optionId) return;
    clause.options = clause.options.filter((option) => option.id !== button.dataset.optionId);
  });
});

function readRoundsRaw() {
  try {
    return localStorage.getItem(ROUNDS_KEY);
  } catch {
    roundsBlocked = true;
    return null;
  }
}

function loadRounds() {
  try {
    const raw = localStorage.getItem(ROUNDS_KEY);
    if (raw === null) return [];
    if (raw.length > 5_000_000) throw new Error("Rounds exceed their storage bound.");
    const rows = JSON.parse(raw);
    if (!Array.isArray(rows) || rows.length > MAX_ROUNDS) throw new Error("Invalid rounds.");
    return rows.map((row) => {
      const created = createRound(row.proposal, { id: row.id, name: row.name ?? undefined, notes: row.notes ?? undefined, decision: row.decision ?? undefined, recordedAt: row.recordedAt ?? undefined });
      if (created.status !== "ok") throw new Error("Invalid round.");
      return created.round;
    });
  } catch {
    roundsBlocked = true;
    return [];
  }
}

function persistRounds(next) {
  if (roundsBlocked) {
    notifyDraft("Saved rounds are unavailable or invalid. Existing stored bytes are preserved; the workspace was not changed.");
    return false;
  }
  try {
    if (localStorage.getItem(ROUNDS_KEY) !== roundsRaw) {
      notifyDraft("The rounds list changed in another tab. Export this draft, then reload before saving a round.");
      return false;
    }
    const serialized = JSON.stringify(next);
    localStorage.setItem(ROUNDS_KEY, serialized);
    roundsRaw = serialized;
    rounds = next;
    renderRounds();
    return true;
  } catch {
    notifyDraft("Round could not be saved. Export JSON to keep this draft.");
    return false;
  }
}

function roundSummaryLine(summary) {
  if (summary.status === "invalid") return `Invalid: ${summary.note}`;
  if (summary.status === "too_large") return "Search over bound; no optimum claimed";
  if (summary.status === "infeasible") return "Infeasible; nothing passes";
  return `Cost ${formatChangeCost(summary.changeCost)}, approval ${summary.approval.toFixed(1)}%`;
}

function renderRounds() {
  const select = $("#round-select");
  const selected = select.value;
  select.innerHTML = '<option value="">Choose a saved round</option>' + rounds.map((row, index) => '<option value="' + index + '">' + escapeHtml(row.name ?? row.id) + '</option>').join("");
  if (selected !== "" && rounds[Number(selected)]) select.value = selected;
  const comparison = $("#round-compare");
  const previousComparison = comparison.value;
  comparison.innerHTML = '<option value="">Choose a round to compare</option>' + rounds.map((row, index) => '<option value="' + index + '">' + escapeHtml(row.name ?? row.id) + '</option>').join("");
  if (previousComparison !== "" && rounds[Number(previousComparison)]) comparison.value = previousComparison;
  $("#round-count").textContent = roundsBlocked ? "Round storage is unavailable or invalid. Existing stored bytes are preserved. Export JSON to keep your work." : rounds.length + " of " + MAX_ROUNDS + " rounds saved in this browser. Loading can be undone.";
  $("#save-round").disabled = roundsBlocked || rounds.length >= MAX_ROUNDS;
  $("#load-round").disabled = !rounds.length;
  $("#delete-round").disabled = !rounds.length;
  renderRoundComparison();
}

function renderRoundComparison() {
  const target = $("#round-comparison");
  const value = $("#round-compare").value;
  const round = value === "" ? null : rounds[Number(value)];
  if (!round) {
    target.innerHTML = "";
    return;
  }
  let comparison;
  try {
    comparison = compareRounds(round, createRound(state.proposal, {}).status === "ok" ? createRound(state.proposal, {}).round : round);
  } catch {
    target.innerHTML = '<p class="field-note">Fix the draft before comparing rounds.</p>';
    return;
  }
  const statusLine = (summary) => summary.status === "invalid" ? `Invalid: ${escapeHtml(summary.note)}` : `${escapeHtml(summary.status)}; ${escapeHtml(roundSummaryLine(summary))}`;
  const supportRows = comparison.supportDeltas.map((row) => `<tr><th scope="row">${escapeHtml(row.name)}</th><td>${row.before.toFixed(1)}%</td><td>${row.after.toFixed(1)}%</td><td>${row.delta >= 0 ? "+" : ""}${row.delta.toFixed(1)}</td></tr>`).join("");
  const labelOf = (selections, clauseId) => (selections ?? []).find((entry) => entry.clauseId === clauseId) ?? null;
  const clauseTitles = new Map();
  for (const clause of round.proposal.clauses) clauseTitles.set(clause.id, clause.title);
  for (const clause of state.proposal.clauses) {
    if (!clauseTitles.has(clause.id)) clauseTitles.set(clause.id, clause.title);
  }
  const optionRows = [...clauseTitles].map(([clauseId, title]) => {
    const left = labelOf(comparison.left.selections, clauseId);
    const right = labelOf(comparison.right.selections, clauseId);
    if (left && right && left.optionId === right.optionId) return "";
    return `<tr><th scope="row">${escapeHtml(title)}</th><td>${escapeHtml(left?.optionLabel ?? "—")}</td><td>${escapeHtml(right?.optionLabel ?? "—")}</td></tr>`;
  }).join("");
  target.innerHTML = `<div class="options-table-wrap" tabindex="0" role="region" aria-label="Negotiation round comparison table"><table class="coalition-table"><caption>Calculated comparison of ${escapeHtml(round.name ?? round.id)} against the current draft. Human notes stay separate below.</caption>
    <thead><tr><th scope="col">Measure</th><th scope="col">Round</th><th scope="col">Current draft</th></tr></thead><tbody>
    <tr><th scope="row">Status</th><td>${statusLine(comparison.left)}</td><td>${statusLine(comparison.right)}</td></tr>
    <tr><th scope="row">Change cost</th><td>${comparison.left.changeCost ?? "—"}</td><td>${comparison.right.changeCost ?? "—"}</td></tr>
    <tr><th scope="row">Approval</th><td>${comparison.left.approval === null ? "—" : comparison.left.approval.toFixed(1) + "%"}</td><td>${comparison.right.approval === null ? "—" : comparison.right.approval.toFixed(1) + "%"}</td></tr>
    ${supportRows}
    ${optionRows}
    </tbody></table></div>
    ${comparison.inputChanges.length ? `<p class="field-note">Input changes: ${escapeHtml(comparison.inputChanges.join(" "))}</p>` : '<p class="field-note">No input changes; only the recorded notes may differ.</p>'}
    ${comparison.optionChangeCount > comparison.optionChanges.length ? `<p class="field-note">Showing ${comparison.optionChanges.length} of ${comparison.optionChangeCount} option-level changes.</p>` : ""}
    ${round.notes ? `<p class="field-note">Human-authored round notes: ${escapeHtml(round.notes)}</p>` : ""}
    ${round.decision ? `<p class="field-note">Human-recorded outcome: ${escapeHtml(round.decision)}</p>` : ""}`;
}

function loadScenarios() {  try {
    const raw = localStorage.getItem(LIBRARY_KEY);
    libraryRaw = raw;
    if (raw === null) return [];
    if (raw.length > 5_000_000) throw new Error("Library exceeds its storage bound.");
    const rows = JSON.parse(raw);
    if (!Array.isArray(rows) || rows.length > MAX_SCENARIOS) throw new Error("Invalid library.");
    return rows.map((row) => {
      if (!row || typeof row.name !== "string" || !row.name.trim() || row.name.length > 120) throw new Error("Invalid scenario name.");
      return { name: row.name, proposal: canonicalProposal(row.proposal) };
    });
  } catch {
    libraryBlocked = true;
    return [];
  }
}

function notifyDraft(message) {
  state.saveMessage = message;
  $("#autosave-status").textContent = message;
}

function renderScenarios() {
  const select = $("#scenario-select");
  const selected = select.value;
  select.innerHTML = '<option value="">Choose a saved scenario</option>' + scenarios.map((row, index) => '<option value="' + index + '">' + escapeHtml(row.name) + '</option>').join("");
  if (selected !== "" && scenarios[Number(selected)]) select.value = selected;
  const comparison = $("#comparison-select");
  const previousComparison = comparison.value;
  comparison.innerHTML = '<option value="">Choose a snapshot to compare</option>' + scenarios.map((row, index) => '<option value="' + index + '">' + escapeHtml(row.name) + '</option>').join("");
  if (previousComparison !== "" && scenarios[Number(previousComparison)]) comparison.value = previousComparison;
  $("#scenario-count").textContent = libraryBlocked ? "Scenario storage is unavailable or invalid. Existing stored bytes are preserved. Export JSON to keep your work." : scenarios.length + " of " + MAX_SCENARIOS + " snapshots saved in this browser. Loading can be undone.";
  $("#save-scenario").disabled = libraryBlocked || scenarios.length >= MAX_SCENARIOS;
  $("#load-scenario").disabled = !scenarios.length;
  $("#delete-scenario").disabled = !scenarios.length;
}

function persistScenarios(next) {
  try {
    if (localStorage.getItem(LIBRARY_KEY) !== libraryRaw) {
      notifyDraft("The scenario library changed in another tab. Export this draft, then reload before saving a snapshot.");
      return false;
    }
    const serialized = JSON.stringify(next);
    localStorage.setItem(LIBRARY_KEY, serialized);
    libraryRaw = serialized;
    scenarios = next;
    renderScenarios();
    return true;
  } catch {
    notifyDraft("Scenario could not be saved. Export JSON to keep this draft.");
    return false;
  }
}

$("#save-scenario").addEventListener("click", () => {
  if (libraryBlocked || scenarios.length >= MAX_SCENARIOS) return;
  const cause = firstProposalError(state.proposal);
  if (cause) return notifyDraft("Fix the draft before saving a scenario: " + cause);
  const name = $("#scenario-name").value.trim() || state.proposal.title;
  if (name.length > 120) return notifyDraft("Scenario names must be 120 characters or fewer.");
  if (persistScenarios([...scenarios, { name, proposal: canonicalProposal(state.proposal) }])) {
    $("#scenario-select").value = String(scenarios.length - 1);
    notifyDraft("Scenario saved as an independent snapshot: " + name);
  }
});
$("#load-scenario").addEventListener("click", () => {
  const value = $("#scenario-select").value;
  const row = value === "" ? null : scenarios[Number(value)];
  if (!row) return notifyDraft("Choose a saved scenario first.");
  changeAndRender(() => { state.proposal = clone(row.proposal); });
  notifyDraft("Loaded scenario: " + row.name + ". Undo restores the previous draft.");
});
$("#delete-scenario").addEventListener("click", () => {
  const value = $("#scenario-select").value;
  const row = value === "" ? null : scenarios[Number(value)];
  if (!row) return notifyDraft("Choose a saved scenario first.");
  if (!window.confirm("Delete saved scenario: " + row.name + "? The current draft is retained.")) return;
  if (persistScenarios(scenarios.filter((_, index) => index !== Number(value)))) notifyDraft("Saved scenario deleted. The current draft is retained.");
});

$("#save-round").addEventListener("click", () => {
  if (roundsBlocked || rounds.length >= MAX_ROUNDS) return;
  const cause = firstProposalError(state.proposal);
  if (cause) return notifyDraft("Fix the draft before saving a round: " + cause);
  const fields = {
    name: $("#round-name").value.trim() || undefined,
    notes: $("#round-notes").value.trim() || undefined,
    decision: $("#round-decision").value.trim() || undefined,
  };
  const created = createRound(state.proposal, fields);
  if (created.status !== "ok") return notifyDraft("Round was not saved: " + created.errors[0]);
  if (persistRounds([...rounds, created.round])) {
    $("#round-select").value = String(rounds.length - 1);
    $("#round-name").value = "";
    $("#round-notes").value = "";
    $("#round-decision").value = "";
    notifyDraft("Round saved as an immutable baseline: " + (created.round.name ?? created.round.id));
  }
});
$("#load-round").addEventListener("click", () => {
  const value = $("#round-select").value;
  const row = value === "" ? null : rounds[Number(value)];
  if (!row) return notifyDraft("Choose a saved round first.");
  changeAndRender(() => { state.proposal = clone(row.proposal); });
  notifyDraft("Loaded round: " + (row.name ?? row.id) + ". Undo restores the previous draft.");
});
$("#delete-round").addEventListener("click", () => {
  const value = $("#round-select").value;
  const row = value === "" ? null : rounds[Number(value)];
  if (!row) return notifyDraft("Choose a saved round first.");
  if (!window.confirm("Delete saved round: " + (row.name ?? row.id) + "? The current draft is retained.")) return;
  if (persistRounds(rounds.filter((_, index) => index !== Number(value)))) notifyDraft("Saved round deleted. The current draft is retained.");
});
$("#round-compare").addEventListener("change", () => {
  renderRoundComparison();
});

function restoreHistory(from, to) {
  if (!from.length) return;
  to.push(JSON.stringify(state.proposal));
  state.proposal = JSON.parse(from.pop());
  save(false);
  render();
}
$("#undo-button").addEventListener("click", () => restoreHistory(undoStack, redoStack));
$("#redo-button").addEventListener("click", () => restoreHistory(redoStack, undoStack));

$("#load-preset").addEventListener("click", () => {
  changeAndRender(() => { state.proposal = clone(presets[$("#preset-select").value]); state.saveMessage = "Preset loaded and saved locally."; });
});
function downloadText(filename, content, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  // Revoking in the same task can cancel the save before the browser reads the
  // blob. The other three workbenches already defer the revoke; keep the same
  // contract here so a Firefox download is not lost.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Indented JSON is easier to read, but indentation alone can push a valid draft
// over the import limit. Fall back to compact JSON so an export can come back.
function importableJson(text) {
  return new Blob([text]).size > MAX_IMPORT_BYTES ? JSON.stringify(JSON.parse(text)) : text;
}

function downloadLockedCopy(proposal, optionIds, filename) {
  const locked = lockPackage(proposal, optionIds);
  if (locked.status !== "ok") return `Could not export that package: ${locked.errors[0]}`;
  const json = importableJson(JSON.stringify(locked.proposal, null, 2));
  if (new Blob([json]).size > MAX_IMPORT_BYTES) {
    return "This copy is over the 250 KB import limit. Shorten the draft before exporting a locked copy.";
  }
  downloadText(filename, json, "application/json");
  return "Locked copy exported. Your draft is unchanged.";
}

$("#recommendation-copy").addEventListener("click", () => {
  const { agreement } = currentResult();
  if (!agreement) return;
  notifyDraft(downloadLockedCopy(state.proposal, agreement.options.map((option) => option.id), "smallest-agreement-recommendation.json"));
});
$("#tradeoff-run").addEventListener("click", () => {
  renderTradeoffs(currentResult());
  $("#tradeoff-heading").focus();
});
$("#tradeoff-picker").addEventListener("change", renderTradeoffDetails);
$("#tradeoff-copy").addEventListener("click", () => {
  const point = inspectedTradeoff();
  if (point) $("#tradeoff-copy-status").textContent = downloadLockedCopy(tradeoffReport.proposal, point.optionIds, "smallest-agreement-trade-off.json");
});
$("#tradeoff-export").addEventListener("click", () => {
  if (tradeoffReport) downloadText("smallest-agreement-trade-offs.json", JSON.stringify(tradeoffReport, null, 2), "application/json");
});
$("#export-button").addEventListener("click", () => {
  if (!validateProposal(state.proposal).valid) {
    $("#autosave-status").textContent = "Correct invalid inputs before exporting JSON.";
    return;
  }
  downloadText("smallest-agreement.json", importableJson(JSON.stringify(canonicalProposal(state.proposal), null, 2)), "application/json");
});
$("#export-workspace-button").addEventListener("click", () => {
  const exported = formatWorkspaceJson(state.proposal, { clauseDensity, vetoGroupsOnly, lockedClausesOnly, hideUnlockedClauses, hideLockedClauses, changedClausesOnly, belowFloorGroupsOnly, overBudgetClausesOnly, hideGroupsAtFloor, hideGroupsWithoutFloors, hideGroupsMeetingThreshold, hideGroupsBelowThreshold, hideVetoGroups, hideNonVetoGroups, hideFirstVetoGroup, hideLastVetoGroup, hideFirstNonVetoGroup, hideLastNonVetoGroup, hideLastGroupBelowThreshold, hideFirstGroupBelowThreshold, hideLastGroupAtOrAboveThreshold, hideFirstGroupAtOrAboveThreshold, hideLastGroupAtFloor, hideFirstGroupAtFloor, hideFirstGroupBelowFloor, hideLastGroupBelowFloor, hideLastGroupWithoutFloor, hideFirstGroupWithoutFloor, noCheaperRemainingClausesOnly }, rounds);
  if (exported.status !== "ok") return notifyDraft("Fix the draft before exporting workspace JSON.");
  const json = importableJson(exported.json);
  downloadText("smallest-agreement-workspace.json", json, "application/json");
  if (new Blob([json]).size > MAX_IMPORT_BYTES) notifyDraft("Workspace exported, but it is over the 250 KB import limit. Remove saved rounds and export again if you need to import it.");
  notifyDraft("Workspace JSON downloaded with the current draft, clause card density, and display filters. The solver ignores those filters.");
});
$("#export-locks-button").addEventListener("click", () => {
  const exported = formatLocksJson(state.proposal);
  if (exported.status !== "ok") return notifyDraft("Fix the draft before exporting locks JSON.");
  downloadText("smallest-agreement-locks.json", exported.json, "application/json");
  notifyDraft(exported.locks.length
    ? `Locks JSON downloaded with ${exported.locks.length} locked clause${exported.locks.length === 1 ? "" : "s"}. Import replaces every lock.`
    : "Locks JSON downloaded with no locked clauses. Importing it clears every lock.");
});
$("#import-locks-button").addEventListener("click", () => $("#locks-import-file").click());
$("#locks-import-file").addEventListener("change", async (event) => {
  const sequence = ++importSequence;
  const file = event.target.files?.[0];
  event.target.value = "";
  if (!file) return;
  if (file.size > 250_000) return notifyDraft("Locks JSON import failed: files must be 250 KB or smaller.");
  let text;
  try {
    text = await file.text();
  } catch {
    if (sequence !== importSequence) return;
    return notifyDraft("Locks JSON import failed: the file could not be read.");
  }
  if (sequence !== importSequence) return;
  const parsed = parseLocksJson(text, state.proposal);
  if (parsed.status !== "ok") {
    const first = parsed.errors[0];
    return notifyDraft(`Locks JSON import failed (${first.code}): ${first.message}`);
  }
  changeAndRender(() => { state.proposal = parsed.proposal; });
  notifyDraft(`Imported ${parsed.applied} clause lock${parsed.applied === 1 ? "" : "s"}. Every previous lock was replaced. Undo restores the previous draft.`);
});
function printFacilitatorPack(redacted) {
  printRedacted = redacted === true;
  render();
  window.print();
}
$("#print-button").addEventListener("click", () => printFacilitatorPack(false));
$("#print-redacted-button").addEventListener("click", () => printFacilitatorPack(true));
window.addEventListener("afterprint", () => {
  if (!printRedacted) return;
  printRedacted = false;
  render();
});
$("#worksheet-button").addEventListener("click", () => {
  const worksheet = formatDiscussionWorksheet(state.proposal);
  if (worksheet.status !== "ok") return notifyDraft("Fix the draft before exporting the discussion worksheet.");
  downloadText("smallest-agreement-worksheet.txt", worksheet.text, "text/plain");
  notifyDraft("Discussion worksheet downloaded. It is a conversation aid, not a recorded vote.");
});
$("#worksheet-csv-button").addEventListener("click", () => {
  const worksheet = formatDiscussionWorksheetCsv(state.proposal);
  if (worksheet.status !== "ok") return notifyDraft("Fix the draft before exporting the discussion worksheet CSV.");
  downloadText("smallest-agreement-worksheet.csv", "\uFEFF" + worksheet.csv, "text/csv;charset=utf-8");
  notifyDraft("Discussion worksheet CSV downloaded. Groups, weights, options, and notes are text. It is a conversation aid, not a recorded vote.");
});
window.addEventListener("beforeunload", (event) => {
  if (!hasUnsavedEdits) return;
  event.preventDefault();
  event.returnValue = "";
});

$("#csv-button").addEventListener("click", () => {
  if (!validateProposal(state.proposal).valid) return notifyDraft("Fix the draft before exporting CSV.");
  downloadText("smallest-agreement-evidence.csv", "\uFEFF" + formatEvidenceCsv(state.proposal, currentResult()), "text/csv;charset=utf-8");
  notifyDraft("CSV downloaded with every option, group, constraint, support score, and recommendation marker.");
});
$("#matrix-export-button").addEventListener("click", () => {
  if (!validateProposal(state.proposal).valid) return notifyDraft("Fix the draft before exporting the support matrix.");
  downloadText("smallest-agreement-support.csv", "\uFEFF" + formatSupportMatrixCsv(state.proposal), "text/csv;charset=utf-8");
  notifyDraft("Support matrix CSV downloaded. Import it to replace group scores without changing labels or costs.");
});
$("#matrix-import-button").addEventListener("click", () => $("#matrix-import-file").click());
$("#matrix-import-file").addEventListener("change", async (event) => {
  const sequence = ++importSequence;
  const file = event.target.files?.[0];
  event.target.value = "";
  if (!file) return;
  if (file.size > 250_000) return notifyDraft("Support CSV import failed: files must be 250 KB or smaller.");
  let text;
  try {
    text = await file.text();
  } catch {
    if (sequence !== importSequence) return;
    return notifyDraft("Support CSV import failed: the file could not be read.");
  }
  if (sequence !== importSequence) return;
  const parsed = parseSupportMatrixCsv(text, state.proposal);
  if (parsed.status !== "ok") {
    const first = parsed.errors[0];
    return notifyDraft(`Support CSV import failed (${first.code}): ${first.message}`);
  }
  state.proposal = parsed.proposal;
  state.saveMessage = `Imported ${parsed.updatedCells} support scores from CSV.`;
  save();
  render();
});
$("#groups-export-button").addEventListener("click", () => {
  if (!validateProposal(state.proposal).valid) return notifyDraft("Fix the draft before exporting the groups CSV.");
  downloadText("smallest-agreement-groups.csv", "\uFEFF" + formatParticipantGroupsCsv(state.proposal), "text/csv;charset=utf-8");
  notifyDraft("Groups CSV downloaded. Import it to replace participant groups, weights, optional floors and vetoes, and support scores. The id column keeps group ids, so the support CSV still fits.");
});
$("#groups-import-button").addEventListener("click", () => $("#groups-import-file").click());
$("#groups-import-file").addEventListener("change", async (event) => {
  const sequence = ++importSequence;
  const file = event.target.files?.[0];
  event.target.value = "";
  if (!file) return;
  if (file.size > 250_000) return notifyDraft("Groups CSV import failed: files must be 250 KB or smaller.");
  let text;
  try {
    text = await file.text();
  } catch {
    if (sequence !== importSequence) return;
    return notifyDraft("Groups CSV import failed: the file could not be read.");
  }
  if (sequence !== importSequence) return;
  const parsed = parseParticipantGroupsCsv(text, state.proposal);
  if (parsed.status !== "ok") {
    const first = parsed.errors[0];
    return notifyDraft(`Groups CSV import failed (${first.code}): ${first.message}`);
  }
  changeAndRender(() => { state.proposal = parsed.proposal; });
  notifyDraft(`Imported ${parsed.importedGroups} participant groups from CSV. Undo restores the previous draft.`);
});
$("#clauses-export-button").addEventListener("click", () => {
  const exported = formatClauseOptionsCsv(state.proposal);
  if (exported.status !== "ok") return notifyDraft("Fix the draft before exporting the clauses CSV.");
  downloadText("smallest-agreement-clauses.csv", "\uFEFF" + exported.csv, "text/csv;charset=utf-8");
  notifyDraft("Clauses CSV downloaded. Import it to replace clause titles, option labels, costs, original flags, notes, and locks. Matching scores are kept.");
});
$("#clauses-import-button").addEventListener("click", () => $("#clauses-import-file").click());
$("#clauses-import-file").addEventListener("change", async (event) => {
  const sequence = ++importSequence;
  const file = event.target.files?.[0];
  event.target.value = "";
  if (!file) return;
  if (file.size > 250_000) return notifyDraft("Clauses CSV import failed: files must be 250 KB or smaller.");
  let text;
  try {
    text = await file.text();
  } catch {
    if (sequence !== importSequence) return;
    return notifyDraft("Clauses CSV import failed: the file could not be read.");
  }
  if (sequence !== importSequence) return;
  const parsed = parseClauseOptionsCsv(text, state.proposal);
  if (parsed.status !== "ok") {
    const first = parsed.errors[0];
    return notifyDraft(`Clauses CSV import failed (${first.code}): ${first.message}`);
  }
  changeAndRender(() => { state.proposal = parsed.proposal; });
  notifyDraft(`Imported ${parsed.importedClauses} clauses (${parsed.importedOptions} options) from CSV. Undo restores the previous draft.`);
});
$("#clause-paste-button").addEventListener("click", () => {
  const pasted = $("#clause-paste")?.value ?? "";
  const parsed = parseClauseOptionsCsv(pasted, state.proposal);
  if (parsed.status !== "ok") {
    const first = parsed.errors[0];
    return notifyDraft(`Pasted clauses failed (${first.code}): ${first.message}`);
  }
  changeAndRender(() => { state.proposal = parsed.proposal; });
  notifyDraft(`Imported ${parsed.importedClauses} clauses (${parsed.importedOptions} options) from the pasted table. Undo restores the previous draft.`);
});
$("#brief-button").addEventListener("click", () => {
  downloadText("smallest-agreement-brief.md", formatDecisionBrief(state.proposal, currentResult()), "text/markdown");
  state.saveMessage = "Decision brief downloaded.";
  $("#autosave-status").textContent = state.saveMessage;
});
$("#copy-package-button").addEventListener("click", async () => {
  const packaged = formatRecommendedPackageMarkdown(state.proposal, currentResult());
  if (packaged.status === "invalid") return notifyDraft("Fix the draft before copying the recommended package.");
  if (packaged.status !== "ok") return notifyDraft(packaged.text.trim());
  const fallback = $("#package-markdown-fallback");
  if (fallback) fallback.value = packaged.text;
  try {
    await navigator.clipboard.writeText(packaged.text);
    notifyDraft("Recommended package copied as Markdown. It is a decision aid, not a recorded vote.");
  } catch {
    focusNode(fallback);
    notifyDraft("Clipboard is blocked. Copy the recommended package from the Markdown box. It is not a recorded vote.");
  }
});
async function copyRecommendedOptionCount() {
  const listed = formatRecommendedPackageOptionCountMarkdown(state.proposal, currentResult());
  if (listed.status === "invalid") return notifyDraft("Fix the draft before copying the recommended package option count.");
  const fallback = $("#option-count-fallback");
  if (fallback) fallback.value = listed.text;
  notifyDraft("Recommended package option count copied as Markdown. It is a decision aid, not a recorded vote.");
  try {
    await navigator.clipboard.writeText(listed.text);
  } catch {
    focusNode(fallback);
    notifyDraft("Clipboard is blocked. Copy the recommended package option count from the Markdown box. It is not a recorded vote.");
  }
}
$("#copy-option-count-button").addEventListener("click", copyRecommendedOptionCount);
async function copyOriginalVersusRecommended() {
  const listed = formatOriginalVersusRecommendedMarkdown(state.proposal, currentResult());
  if (listed.status === "invalid") return notifyDraft("Fix the draft before copying original versus recommended labels and costs.");
  const fallback = $("#original-versus-recommended-fallback");
  if (fallback) fallback.value = listed.text;
  try {
    await navigator.clipboard.writeText(listed.text);
    notifyDraft("Original versus recommended labels and costs copied as Markdown. It is a decision aid, not a recorded vote.");
  } catch {
    focusNode(fallback);
    notifyDraft("Clipboard is blocked. Copy original versus recommended labels and costs from the Markdown box. It is not a recorded vote.");
  }
}
$("#copy-original-versus-recommended-button").addEventListener("click", copyOriginalVersusRecommended);
$("#copy-group-support-button").addEventListener("click", async () => {
  const listed = formatGroupSupportMarkdown(state.proposal, inspectedPackage(currentResult()));
  if (listed.status === "invalid") return notifyDraft("Fix the draft before copying the group support table.");
  if (listed.status !== "ok") return notifyDraft(listed.text.trim());
  const fallback = $("#group-support-fallback");
  if (fallback) fallback.value = listed.text;
  try {
    await navigator.clipboard.writeText(listed.text);
    notifyDraft("Group support copied as Markdown. Mixing weights are not a legal right.");
  } catch {
    focusNode(fallback);
    notifyDraft("Clipboard is blocked. Copy the group support table from the Markdown box. Mixing weights are not a legal right.");
  }
});
async function copyRemainingBudget() {
  const listed = formatRemainingChangeBudgetMarkdown(state.proposal, currentResult());
  if (listed.status === "invalid") return notifyDraft("Fix the draft before copying remaining change-budget.");
  const fallback = $("#remaining-budget-fallback");
  if (fallback) fallback.value = listed.text;
  try {
    await navigator.clipboard.writeText(listed.text);
    notifyDraft("Remaining change-budget copied as Markdown. It is a draft accounting line, not a legal appropriation.");
  } catch {
    focusNode(fallback);
    notifyDraft("Clipboard is blocked. Copy remaining change-budget from the Markdown box. It is not a legal appropriation.");
  }
}
$("#copy-remaining-budget-button").addEventListener("click", copyRemainingBudget);
async function copyApprovalThreshold() {
  const listed = formatApprovalThresholdMarkdown(state.proposal);
  if (listed.status === "invalid") return notifyDraft("Fix the draft before copying the approval threshold.");
  const fallback = $("#approval-threshold-fallback");
  if (fallback) fallback.value = listed.text;
  try {
    await navigator.clipboard.writeText(listed.text);
    notifyDraft("Approval threshold copied as Markdown. It is a number you entered, not a legal quorum.");
  } catch {
    focusNode(fallback);
    notifyDraft("Clipboard is blocked. Copy the approval threshold from the Markdown box. It is a number you entered, not a legal quorum.");
  }
}
$("#copy-approval-threshold-button").addEventListener("click", copyApprovalThreshold);
$("#copy-packages-table-button").addEventListener("click", async () => {
  const result = currentResult();
  if (result.status === "invalid") return notifyDraft("Fix the draft before copying the package table.");
  const recommendedIds = result.agreement ? result.agreement.options.map((option) => option.id) : null;
  const packaged = formatPinnedPackagesMarkdown(state.proposal, recommendedIds, customOptionIds());
  if (packaged.status !== "ok") return notifyDraft(packaged.errors?.[0] ?? "Could not build the package table.");
  const fallback = $("#package-table-fallback");
  if (fallback) fallback.value = packaged.text;
  try {
    await navigator.clipboard.writeText(packaged.text);
    notifyDraft("Package table copied as Markdown. It is a decision aid, not a recorded vote.");
  } catch {
    focusNode(fallback);
    notifyDraft("Clipboard is blocked. Copy the package table from the Markdown box. It is not a recorded vote.");
  }
});
$("#copy-veto-button").addEventListener("click", async () => {
  const options = inspectedPackage(currentResult());
  const listed = formatVetoBlockersMarkdown(state.proposal, options);
  if (listed.status === "invalid") return notifyDraft("Fix the draft before copying the veto constraint list.");
  if (listed.status !== "ok") return notifyDraft(listed.text.trim());
  try {
    await navigator.clipboard.writeText(listed.text);
    notifyDraft("Veto constraint list copied as Markdown. It is a numerical constraint list, not a legitimacy claim.");
  } catch {
    notifyDraft("Could not copy to the clipboard. Export the brief instead.");
  }
});
$("#copy-locks-button").addEventListener("click", async () => {
  const listed = formatCurrentLocksMarkdown(state.proposal);
  if (listed.status !== "ok") return notifyDraft("Fix the draft before copying the current locks.");
  const fallback = $("#locks-markdown-fallback");
  if (fallback) fallback.value = listed.text;
  try {
    await navigator.clipboard.writeText(listed.text);
    notifyDraft("Current locks copied as Markdown. It is a draft choice list, not a legal hold.");
  } catch {
    focusNode(fallback);
    notifyDraft("Clipboard is blocked. Copy the current locks from the Markdown box. It is not a legal hold.");
  }
});
async function copyLockCount() {
  const listed = formatCurrentLockCountMarkdown(state.proposal);
  if (listed.status !== "ok") return notifyDraft("Fix the draft before copying the current lock count.");
  const fallback = $("#lock-count-fallback");
  if (fallback) fallback.value = listed.text;
  try {
    await navigator.clipboard.writeText(listed.text);
    notifyDraft("Current lock count copied as Markdown. Locks are draft choices, not a legal hold.");
  } catch {
    focusNode(fallback);
    notifyDraft("Clipboard is blocked. Copy the current lock count from the Markdown box. Locks are draft choices, not a legal hold.");
  }
}
$("#copy-lock-count-button").addEventListener("click", copyLockCount);
async function copyFirstLockedOption() {
  const listed = formatFirstLockedClauseOptionLabelMarkdown(state.proposal);
  if (listed.status !== "ok") return notifyDraft("Fix the draft before copying the first locked option label.");
  const fallback = $("#first-locked-option-fallback");
  if (fallback) fallback.value = listed.text;
  notifyDraft(listed.empty
    ? "No clause is locked. Copied an honest empty first-locked-option line. Locks are draft choices, not a legal hold."
    : "First locked option label copied as Markdown. Locks are draft choices, not a legal hold.");
  try {
    await navigator.clipboard.writeText(listed.text);
  } catch {
    focusNode(fallback);
    notifyDraft("Clipboard is blocked. Copy the first locked option label from the Markdown box. Locks are draft choices, not a legal hold.");
  }
}
$("#copy-first-locked-option-button").addEventListener("click", copyFirstLockedOption);
async function copyBelowFloorCount() {
  const listed = formatGroupsBelowSupportFloorCountMarkdown(state.proposal, inspectedPackage(currentResult()));
  if (listed.status === "invalid") return notifyDraft("Fix the draft before copying the below-floor group count.");
  const fallback = $("#below-floor-count-fallback");
  if (fallback) fallback.value = listed.text;
  notifyDraft(listed.status === "unavailable"
    ? "No inspected package is available. Copied an honest empty below-floor group count. A floor is a number you entered, not a legal quorum."
    : listed.empty
    ? "No groups are below their support floor. Copied an honest zero. A floor is a number you entered, not a legal quorum."
    : "Below-floor group count copied as Markdown. A floor is a number you entered, not a legal quorum.");
  try {
    await navigator.clipboard.writeText(listed.text);
  } catch {
    focusNode(fallback);
    notifyDraft("Clipboard is blocked. Copy the below-floor group count from the Markdown box. A floor is a number you entered, not a legal quorum.");
  }
}
$("#copy-below-floor-count-button").addEventListener("click", copyBelowFloorCount);
async function copyFirstBelowFloorGroup() {
  const listed = formatFirstBelowSupportFloorGroupLabelMarkdown(state.proposal, inspectedPackage(currentResult()));
  if (listed.status === "invalid") return notifyDraft("Fix the draft before copying the first below-floor group label.");
  const fallback = $("#first-below-floor-group-fallback");
  if (fallback) fallback.value = listed.text;
  notifyDraft(listed.status === "unavailable"
    ? "No inspected package is available. Copied an honest empty first below-floor group label. A floor is a number you entered, not a legal quorum. The label is not a legal identity."
    : listed.empty
    ? "No group is below its support floor. Copied an honest empty first below-floor group label. A floor is a number you entered, not a legal quorum. The label is not a legal identity."
    : "First below-floor group label copied as Markdown. A floor is a number you entered, not a legal quorum. The label is not a legal identity.");
  try {
    await navigator.clipboard.writeText(listed.text);
  } catch {
    focusNode(fallback);
    notifyDraft("Clipboard is blocked. Copy the first below-floor group label from the Markdown box. A floor is a number you entered, not a legal quorum. The label is not a legal identity.");
  }
}
$("#copy-first-below-floor-group-button").addEventListener("click", copyFirstBelowFloorGroup);
async function copyThresholdGroupCount() {
  const listed = formatGroupsMeetingApprovalThresholdCountMarkdown(state.proposal, inspectedPackage(currentResult()));
  if (listed.status === "invalid") return notifyDraft("Fix the draft before copying the groups-meeting-threshold count.");
  const fallback = $("#threshold-group-count-fallback");
  if (fallback) fallback.value = listed.text;
  notifyDraft(listed.status === "unavailable"
    ? "No inspected package is available. Copied an honest empty groups-meeting-threshold count. A threshold is a number you entered, not a legal quorum."
    : listed.empty
    ? "No groups currently meet the approval threshold. Copied an honest zero. A threshold is a number you entered, not a legal quorum."
    : "Groups-meeting-threshold count copied as Markdown. A threshold is a number you entered, not a legal quorum.");
  try {
    await navigator.clipboard.writeText(listed.text);
  } catch {
    focusNode(fallback);
    notifyDraft("Clipboard is blocked. Copy the groups-meeting-threshold count from the Markdown box. A threshold is a number you entered, not a legal quorum.");
  }
}
$("#copy-threshold-group-count-button").addEventListener("click", copyThresholdGroupCount);
async function copyFirstVetoGroup() {
  const listed = formatFirstVetoGroupLabelMarkdown(state.proposal);
  if (listed.status !== "ok") return notifyDraft("Fix the draft before copying the first veto group label.");
  const fallback = $("#first-veto-group-fallback");
  if (fallback) fallback.value = listed.text;
  notifyDraft(listed.empty
    ? "No veto group is marked. Copied an honest empty first veto group label. A veto is a number you entered, not a legal right."
    : "First veto group label copied as Markdown. A veto is a number you entered, not a legal right.");
  try {
    await navigator.clipboard.writeText(listed.text);
  } catch {
    focusNode(fallback);
    notifyDraft("Clipboard is blocked. Copy the first veto group label from the Markdown box. A veto is a number you entered, not a legal right.");
  }
}
$("#copy-first-veto-group-button").addEventListener("click", copyFirstVetoGroup);
async function copyVetoGroupCount() {
  const listed = formatVetoGroupCountMarkdown(state.proposal);
  if (listed.status !== "ok") return notifyDraft("Fix the draft before copying the veto-group count.");
  const fallback = $("#veto-group-count-fallback");
  if (fallback) fallback.value = listed.text;
  notifyDraft(listed.empty
    ? "No veto group is marked. Copied an honest zero. A veto is a number you entered, not a legal right."
    : "Veto-group count copied as Markdown. A veto is a number you entered, not a legal right.");
  try {
    await navigator.clipboard.writeText(listed.text);
  } catch {
    focusNode(fallback);
    notifyDraft("Clipboard is blocked. Copy the veto-group count from the Markdown box. A veto is a number you entered, not a legal right.");
  }
}
$("#copy-veto-group-count-button").addEventListener("click", copyVetoGroupCount);
async function copyFirstNonVetoGroup() {
  const listed = formatFirstNonVetoGroupLabelMarkdown(state.proposal);
  if (listed.status !== "ok") return notifyDraft("Fix the draft before copying the first non-veto group label.");
  const fallback = $("#first-non-veto-group-fallback");
  if (fallback) fallback.value = listed.text;
  notifyDraft(listed.empty
    ? "No non-veto group is marked. Copied an honest empty first non-veto group label. A veto is a number you entered, not a legal right. The label is not a legal identity."
    : "First non-veto group label copied as Markdown. A veto is a number you entered, not a legal right. The label is not a legal identity.");
  try {
    await navigator.clipboard.writeText(listed.text);
  } catch {
    focusNode(fallback);
    notifyDraft("Clipboard is blocked. Copy the first non-veto group label from the Markdown box. A veto is a number you entered, not a legal right. The label is not a legal identity.");
  }
}
$("#copy-first-non-veto-group-button").addEventListener("click", copyFirstNonVetoGroup);
async function copyLastVetoGroup() {
  const listed = formatLastVetoGroupLabelMarkdown(state.proposal);
  if (listed.status !== "ok") return notifyDraft("Fix the draft before copying the last veto group label.");
  const fallback = $("#last-veto-group-fallback");
  if (fallback) fallback.value = listed.text;
  notifyDraft(listed.empty
    ? "No veto group is marked. Copied an honest empty last veto group label. A veto is a number you entered, not a legal right."
    : "Last veto group label copied as Markdown. A veto is a number you entered, not a legal right.");
  try {
    await navigator.clipboard.writeText(listed.text);
  } catch {
    focusNode(fallback);
    notifyDraft("Clipboard is blocked. Copy the last veto group label from the Markdown box. A veto is a number you entered, not a legal right.");
  }
}
$("#copy-last-veto-group-button").addEventListener("click", copyLastVetoGroup);
async function copyLastNonVetoGroup() {
  const listed = formatLastNonVetoGroupLabelMarkdown(state.proposal);
  if (listed.status !== "ok") return notifyDraft("Fix the draft before copying the last non-veto group label.");
  const fallback = $("#last-non-veto-group-fallback");
  if (fallback) fallback.value = listed.text;
  notifyDraft(listed.empty
    ? "No non-veto group is marked. Copied an honest empty last non-veto group label. A veto is a number you entered, not a legal right. The label is not a legal identity."
    : "Last non-veto group label copied as Markdown. A veto is a number you entered, not a legal right. The label is not a legal identity.");
  try {
    await navigator.clipboard.writeText(listed.text);
  } catch {
    focusNode(fallback);
    notifyDraft("Clipboard is blocked. Copy the last non-veto group label from the Markdown box. A veto is a number you entered, not a legal right. The label is not a legal identity.");
  }
}
$("#copy-last-non-veto-group-button").addEventListener("click", copyLastNonVetoGroup);
async function copyLastBelowThresholdGroup() {
  const listed = formatLastBelowThresholdGroupLabelMarkdown(state.proposal, inspectedPackage(currentResult()));
  if (listed.status === "invalid") return notifyDraft("Fix the draft before copying the last below-threshold group label.");
  const fallback = $("#last-below-threshold-group-fallback");
  if (fallback) fallback.value = listed.text;
  notifyDraft(listed.status === "unavailable"
    ? "No inspected package is available. Copied an honest empty last below-threshold group label. A threshold is a number you entered, not a legal quorum. The label is not a legal identity."
    : listed.empty
    ? "No group is below the approval threshold. Copied an honest empty last below-threshold group label. A threshold is a number you entered, not a legal quorum. The label is not a legal identity."
    : "Last below-threshold group label copied as Markdown. A threshold is a number you entered, not a legal quorum. The label is not a legal identity.");
  try {
    await navigator.clipboard.writeText(listed.text);
  } catch {
    focusNode(fallback);
    notifyDraft("Clipboard is blocked. Copy the last below-threshold group label from the Markdown box. A threshold is a number you entered, not a legal quorum. The label is not a legal identity.");
  }
}
$("#copy-last-below-threshold-group-button").addEventListener("click", copyLastBelowThresholdGroup);
async function copyFirstBelowThresholdGroup() {
  const listed = formatFirstBelowThresholdGroupLabelMarkdown(state.proposal, inspectedPackage(currentResult()));
  if (listed.status === "invalid") return notifyDraft("Fix the draft before copying the first below-threshold group label.");
  const fallback = $("#first-below-threshold-group-fallback");
  if (fallback) fallback.value = listed.text;
  notifyDraft(listed.status === "unavailable"
    ? "No inspected package is available. Copied an honest empty first below-threshold group label. A threshold is a number you entered, not a legal quorum. The label is not a legal identity."
    : listed.empty
    ? "No group is below the approval threshold. Copied an honest empty first below-threshold group label. A threshold is a number you entered, not a legal quorum. The label is not a legal identity."
    : "First below-threshold group label copied as Markdown. A threshold is a number you entered, not a legal quorum. The label is not a legal identity.");
  try {
    await navigator.clipboard.writeText(listed.text);
  } catch {
    focusNode(fallback);
    notifyDraft("Clipboard is blocked. Copy the first below-threshold group label from the Markdown box. A threshold is a number you entered, not a legal quorum. The label is not a legal identity.");
  }
}
$("#copy-first-below-threshold-group-button").addEventListener("click", copyFirstBelowThresholdGroup);
async function copyLastGroupAtOrAboveThreshold() {
  const listed = formatLastGroupAtOrAboveThresholdLabelMarkdown(state.proposal, inspectedPackage(currentResult()));
  if (listed.status === "invalid") return notifyDraft("Fix the draft before copying the last at-or-above-threshold group label.");
  const fallback = $("#last-group-at-or-above-threshold-fallback");
  if (fallback) fallback.value = listed.text;
  notifyDraft(listed.status === "unavailable"
    ? "No inspected package is available. Copied an honest empty last at-or-above-threshold group label. A threshold is a number you entered, not a legal quorum. The label is not a legal identity."
    : listed.empty
    ? "No group is at or above the approval threshold. Copied an honest empty last at-or-above-threshold group label. A threshold is a number you entered, not a legal quorum. The label is not a legal identity."
    : "Last at-or-above-threshold group label copied as Markdown. A threshold is a number you entered, not a legal quorum. The label is not a legal identity.");
  try {
    await navigator.clipboard.writeText(listed.text);
  } catch {
    focusNode(fallback);
    notifyDraft("Clipboard is blocked. Copy the last at-or-above-threshold group label from the Markdown box. A threshold is a number you entered, not a legal quorum. The label is not a legal identity.");
  }
}
$("#copy-last-group-at-or-above-threshold-button").addEventListener("click", copyLastGroupAtOrAboveThreshold);
async function copyFirstGroupAtOrAboveThreshold() {
  const listed = formatFirstGroupAtOrAboveThresholdLabelMarkdown(state.proposal, inspectedPackage(currentResult()));
  if (listed.status === "invalid") return notifyDraft("Fix the draft before copying the first at-or-above-threshold group label.");
  const fallback = $("#first-group-at-or-above-threshold-fallback");
  if (fallback) fallback.value = listed.text;
  notifyDraft(listed.status === "unavailable"
    ? "No inspected package is available. Copied an honest empty first at-or-above-threshold group label. A threshold is a number you entered, not a legal quorum. The label is not a legal identity."
    : listed.empty
    ? "No group is at or above the approval threshold. Copied an honest empty first at-or-above-threshold group label. A threshold is a number you entered, not a legal quorum. The label is not a legal identity."
    : "First at-or-above-threshold group label copied as Markdown. A threshold is a number you entered, not a legal quorum. The label is not a legal identity.");
  try {
    await navigator.clipboard.writeText(listed.text);
  } catch {
    focusNode(fallback);
    notifyDraft("Clipboard is blocked. Copy the first at-or-above-threshold group label from the Markdown box. A threshold is a number you entered, not a legal quorum. The label is not a legal identity.");
  }
}
$("#copy-first-group-at-or-above-threshold-button").addEventListener("click", copyFirstGroupAtOrAboveThreshold);
async function copyLastGroupAtFloor() {
  const listed = formatLastGroupAtFloorLabelMarkdown(state.proposal, inspectedPackage(currentResult()));
  if (listed.status === "invalid") return notifyDraft("Fix the draft before copying the last at-floor group label.");
  const fallback = $("#last-group-at-floor-fallback");
  if (fallback) fallback.value = listed.text;
  notifyDraft(listed.status === "unavailable"
    ? "No inspected package is available. Copied an honest empty last at-floor group label. A floor is a number you entered, not a legal quorum. The label is not a legal identity."
    : listed.empty
    ? "No group currently meets their support floor. Copied an honest empty last at-floor group label. A floor is a number you entered, not a legal quorum. The label is not a legal identity."
    : "Last at-floor group label copied as Markdown. A floor is a number you entered, not a legal quorum. The label is not a legal identity.");
  try {
    await navigator.clipboard.writeText(listed.text);
  } catch {
    focusNode(fallback);
    notifyDraft("Clipboard is blocked. Copy the last at-floor group label from the Markdown box. A floor is a number you entered, not a legal quorum. The label is not a legal identity.");
  }
}
$("#copy-last-group-at-floor-button").addEventListener("click", copyLastGroupAtFloor);
async function copyFirstGroupAtFloor() {
  const listed = formatFirstGroupAtFloorLabelMarkdown(state.proposal, inspectedPackage(currentResult()));
  if (listed.status === "invalid") return notifyDraft("Fix the draft before copying the first at-floor group label.");
  const fallback = $("#first-group-at-floor-fallback");
  if (fallback) fallback.value = listed.text;
  notifyDraft(listed.status === "unavailable"
    ? "No inspected package is available. Copied an honest empty first at-floor group label. A floor is a number you entered, not a legal quorum. The label is not a legal identity."
    : listed.empty
    ? "No group currently meets their support floor. Copied an honest empty first at-floor group label. A floor is a number you entered, not a legal quorum. The label is not a legal identity."
    : "First at-floor group label copied as Markdown. A floor is a number you entered, not a legal quorum. The label is not a legal identity.");
  try {
    await navigator.clipboard.writeText(listed.text);
  } catch {
    focusNode(fallback);
    notifyDraft("Clipboard is blocked. Copy the first at-floor group label from the Markdown box. A floor is a number you entered, not a legal quorum. The label is not a legal identity.");
  }
}
$("#copy-first-group-at-floor-button").addEventListener("click", copyFirstGroupAtFloor);
async function copyLastBelowFloorGroup() {
  const listed = formatLastBelowSupportFloorGroupLabelMarkdown(state.proposal, inspectedPackage(currentResult()));
  if (listed.status === "invalid") return notifyDraft("Fix the draft before copying the last below-floor group label.");
  const fallback = $("#last-below-floor-group-fallback");
  if (fallback) fallback.value = listed.text;
  notifyDraft(listed.status === "unavailable"
    ? "No inspected package is available. Copied an honest empty last below-floor group label. A floor is a number you entered, not a legal quorum. The label is not a legal identity."
    : listed.empty
    ? "No group is below its support floor. Copied an honest empty last below-floor group label. A floor is a number you entered, not a legal quorum. The label is not a legal identity."
    : "Last below-floor group label copied as Markdown. A floor is a number you entered, not a legal quorum. The label is not a legal identity.");
  try {
    await navigator.clipboard.writeText(listed.text);
  } catch {
    focusNode(fallback);
    notifyDraft("Clipboard is blocked. Copy the last below-floor group label from the Markdown box. A floor is a number you entered, not a legal quorum. The label is not a legal identity.");
  }
}
$("#copy-last-below-floor-group-button").addEventListener("click", copyLastBelowFloorGroup);
async function copyLastGroupWithoutFloor() {
  const listed = formatLastGroupWithoutFloorLabelMarkdown(state.proposal, inspectedPackage(currentResult()));
  if (listed.status === "invalid") return notifyDraft("Fix the draft before copying the last group-without-floor label.");
  const fallback = $("#last-group-without-floor-fallback");
  if (fallback) fallback.value = listed.text;
  notifyDraft(listed.status === "unavailable"
    ? "No inspected package is available. Copied an honest empty last group-without-floor label. A floor is a number you entered, not a legal quorum. The label is not a legal identity."
    : listed.empty
    ? "No group is without a support floor. Copied an honest empty last group-without-floor label. A floor is a number you entered, not a legal quorum. The label is not a legal identity."
    : "Last group-without-floor label copied as Markdown. A floor is a number you entered, not a legal quorum. The label is not a legal identity.");
  try {
    await navigator.clipboard.writeText(listed.text);
  } catch {
    focusNode(fallback);
    notifyDraft("Clipboard is blocked. Copy the last group-without-floor label from the Markdown box. A floor is a number you entered, not a legal quorum. The label is not a legal identity.");
  }
}
$("#copy-last-group-without-floor-button").addEventListener("click", copyLastGroupWithoutFloor);
async function copyFirstGroupWithoutFloor() {
  const listed = formatFirstGroupWithoutFloorLabelMarkdown(state.proposal, inspectedPackage(currentResult()));
  if (listed.status === "invalid") return notifyDraft("Fix the draft before copying the first group-without-floor label.");
  const fallback = $("#first-group-without-floor-fallback");
  if (fallback) fallback.value = listed.text;
  notifyDraft(listed.status === "unavailable"
    ? "No inspected package is available. Copied an honest empty first group-without-floor label. A floor is a number you entered, not a legal quorum. The label is not a legal identity."
    : listed.empty
    ? "No group is without a support floor. Copied an honest empty first group-without-floor label. A floor is a number you entered, not a legal quorum. The label is not a legal identity."
    : "First group-without-floor label copied as Markdown. A floor is a number you entered, not a legal quorum. The label is not a legal identity.");
  try {
    await navigator.clipboard.writeText(listed.text);
  } catch {
    focusNode(fallback);
    notifyDraft("Clipboard is blocked. Copy the first group-without-floor label from the Markdown box. A floor is a number you entered, not a legal quorum. The label is not a legal identity.");
  }
}
$("#copy-first-group-without-floor-button").addEventListener("click", copyFirstGroupWithoutFloor);
async function copyGroupsWithoutFloorCount() {
  const listed = formatGroupsWithoutFloorCountMarkdown(state.proposal, inspectedPackage(currentResult()));
  if (listed.status === "invalid") return notifyDraft("Fix the draft before copying the groups-without-floor count.");
  const fallback = $("#groups-without-floor-count-fallback");
  if (fallback) fallback.value = listed.text;
  notifyDraft(listed.status === "unavailable"
    ? "No inspected package is available. Copied an honest empty groups-without-floor count. A floor is a number you entered, not a legal quorum."
    : listed.empty
    ? "No groups are without a support floor. Copied an honest zero. A floor is a number you entered, not a legal quorum."
    : "Groups-without-floor count copied as Markdown. A floor is a number you entered, not a legal quorum.");
  try {
    await navigator.clipboard.writeText(listed.text);
  } catch {
    focusNode(fallback);
    notifyDraft("Clipboard is blocked. Copy the groups-without-floor count from the Markdown box. A floor is a number you entered, not a legal quorum.");
  }
}
$("#copy-groups-without-floor-count-button").addEventListener("click", copyGroupsWithoutFloorCount);
async function copyGroupsWithoutFloorRemaining() {
  const listed = formatGroupsWithoutFloorRemainingMarkdown(state.proposal, inspectedPackage(currentResult()));
  if (listed.status === "invalid") return notifyDraft("Fix the draft before copying the groups-without-floor remaining.");
  const fallback = $("#groups-without-floor-remaining-fallback");
  if (fallback) fallback.value = listed.text;
  notifyDraft(listed.status === "unavailable"
    ? "No inspected package is available. Copied an honest empty groups-without-floor remaining. A floor is a number you entered, not a legal quorum."
    : listed.empty
    ? "No groups are without a support floor. Copied an honest zero. A floor is a number you entered, not a legal quorum."
    : "Groups-without-floor remaining copied as Markdown. A floor is a number you entered, not a legal quorum.");
  try {
    await navigator.clipboard.writeText(listed.text);
  } catch {
    focusNode(fallback);
    notifyDraft("Clipboard is blocked. Copy the groups-without-floor remaining from the Markdown box. A floor is a number you entered, not a legal quorum.");
  }
}
$("#copy-groups-without-floor-remaining-button").addEventListener("click", copyGroupsWithoutFloorRemaining);
async function copyLastGroupWithoutFloorRemaining() {
  const listed = formatLastGroupWithoutFloorRemainingMarkdown(state.proposal, inspectedPackage(currentResult()));
  if (listed.status === "invalid") return notifyDraft("Fix the draft before copying the last-without-floor remaining.");
  const fallback = $("#last-group-without-floor-remaining-fallback");
  if (fallback) fallback.value = listed.text;
  notifyDraft(listed.status === "unavailable"
    ? "No inspected package is available. Copied an honest empty last-without-floor remaining. A floor is a number you entered, not a legal quorum."
    : listed.empty
    ? "No group is without a support floor. Copied an honest zero. A floor is a number you entered, not a legal quorum."
    : "Last-without-floor remaining copied as Markdown. A floor is a number you entered, not a legal quorum.");
  try {
    await navigator.clipboard.writeText(listed.text);
  } catch {
    focusNode(fallback);
    notifyDraft("Clipboard is blocked. Copy the last-without-floor remaining from the Markdown box. A floor is a number you entered, not a legal quorum.");
  }
}
$("#copy-last-group-without-floor-remaining-button").addEventListener("click", copyLastGroupWithoutFloorRemaining);
async function copyFirstGroupWithoutFloorRemaining() {
  const listed = formatFirstGroupWithoutFloorRemainingMarkdown(state.proposal, inspectedPackage(currentResult()));
  if (listed.status === "invalid") return notifyDraft("Fix the draft before copying the first-without-floor remaining.");
  const fallback = $("#first-group-without-floor-remaining-fallback");
  if (fallback) fallback.value = listed.text;
  notifyDraft(listed.status === "unavailable"
    ? "No inspected package is available. Copied an honest empty first-without-floor remaining. A floor is a number you entered, not a legal quorum."
    : listed.empty
    ? "No group is without a support floor. Copied an honest zero. A floor is a number you entered, not a legal quorum."
    : "First-without-floor remaining copied as Markdown. A floor is a number you entered, not a legal quorum.");
  try {
    await navigator.clipboard.writeText(listed.text);
  } catch {
    focusNode(fallback);
    notifyDraft("Clipboard is blocked. Copy the first-without-floor remaining from the Markdown box. A floor is a number you entered, not a legal quorum.");
  }
}
$("#copy-first-group-without-floor-remaining-button").addEventListener("click", copyFirstGroupWithoutFloorRemaining);
async function copyFirstGroupWithoutFloorCost() {
  const listed = formatFirstGroupWithoutFloorCostMarkdown(state.proposal, inspectedPackage(currentResult()));
  if (listed.status === "invalid") return notifyDraft("Fix the draft before copying the first-without-floor cost.");
  const fallback = $("#first-group-without-floor-cost-fallback");
  if (fallback) fallback.value = listed.text;
  notifyDraft(listed.status === "unavailable"
    ? "No inspected package is available. Copied an honest empty first-without-floor cost. A floor is a number you entered, not a legal quorum."
    : listed.empty
    ? "No group is without a support floor. Copied an honest zero. A floor is a number you entered, not a legal quorum."
    : "First-without-floor cost copied as Markdown. A floor is a number you entered, not a legal quorum.");
  try {
    await navigator.clipboard.writeText(listed.text);
  } catch {
    focusNode(fallback);
    notifyDraft("Clipboard is blocked. Copy the first-without-floor cost from the Markdown box. A floor is a number you entered, not a legal quorum.");
  }
}
$("#copy-first-group-without-floor-cost-button").addEventListener("click", copyFirstGroupWithoutFloorCost);
async function copyLastGroupWithoutFloorCost() {
  const listed = formatLastGroupWithoutFloorCostMarkdown(state.proposal, inspectedPackage(currentResult()));
  if (listed.status === "invalid") return notifyDraft("Fix the draft before copying the last-without-floor cost.");
  const fallback = $("#last-group-without-floor-cost-fallback");
  if (fallback) fallback.value = listed.text;
  notifyDraft(listed.status === "unavailable"
    ? "No inspected package is available. Copied an honest empty last-without-floor cost. A floor is a number you entered, not a legal quorum."
    : listed.empty
    ? "No group is without a support floor. Copied an honest zero. A floor is a number you entered, not a legal quorum."
    : "Last-without-floor cost copied as Markdown. A floor is a number you entered, not a legal quorum.");
  try {
    await navigator.clipboard.writeText(listed.text);
  } catch {
    focusNode(fallback);
    notifyDraft("Clipboard is blocked. Copy the last-without-floor cost from the Markdown box. A floor is a number you entered, not a legal quorum.");
  }
}
$("#copy-last-group-without-floor-cost-button").addEventListener("click", copyLastGroupWithoutFloorCost);
$("#copy-change-cost-button").addEventListener("click", async () => {
  const exported = formatRecommendedChangeCostCsv(state.proposal, currentResult());
  if (exported.status === "invalid") return notifyDraft("Fix the draft before copying the change-cost table.");
  if (exported.status !== "ok") return notifyDraft(exported.text.trim());
  const fallback = $("#change-cost-csv-fallback");
  if (fallback) fallback.value = exported.csv;
  try {
    await navigator.clipboard.writeText(exported.csv);
    notifyDraft("Recommended versus original change-cost table copied as CSV.");
  } catch {
    focusNode(fallback);
    notifyDraft("Clipboard is blocked. Copy the change-cost table from the CSV box.");
  }
});
$("#groups-paste-button").addEventListener("click", () => {
  const pasted = $("#groups-paste")?.value ?? "";
  const parsed = parseParticipantGroupsCsv(pasted, state.proposal);
  if (parsed.status !== "ok") {
    const first = parsed.errors[0];
    return notifyDraft(`Pasted groups failed (${first.code}): ${first.message}`);
  }
  changeAndRender(() => { state.proposal = parsed.proposal; });
  notifyDraft(`Imported ${parsed.importedGroups} participant groups from the pasted table. Undo restores the previous draft.`);
});
$("#import-button").addEventListener("click", () => $("#import-file").click());
$("#import-file").addEventListener("change", async (event) => {
  const sequence = ++importSequence;
  const file = event.target.files?.[0];
  event.target.value = "";
  if (!file) return;
  if (file.size > 250_000) {
    state.saveMessage = "Import failed: files must be 250 KB or smaller.";
    $("#autosave-status").textContent = state.saveMessage;
    return;
  }
  let text;
  try {
    text = await file.text();
  } catch {
    if (sequence !== importSequence) return;
    state.saveMessage = "Import failed: the file could not be read.";
    $("#autosave-status").textContent = state.saveMessage;
    return;
  }
  if (sequence !== importSequence) return;
  const workspace = parseWorkspaceJson(text);
  if (workspace.status === "ok") {
    if (workspace.kind === "workspace" && !persistRounds(workspace.rounds ?? [])) return;
    state.proposal = workspace.proposal;
    if (workspace.kind === "workspace") {
      if (workspace.clauseDensity === "compact" || workspace.clauseDensity === "comfortable") clauseDensity = workspace.clauseDensity;
      vetoGroupsOnly = workspace.vetoGroupsOnly === true;
      lockedClausesOnly = workspace.lockedClausesOnly === true;
      hideUnlockedClauses = workspace.hideUnlockedClauses === true;
      hideLockedClauses = workspace.hideLockedClauses === true;
      changedClausesOnly = workspace.changedClausesOnly === true;
      belowFloorGroupsOnly = workspace.belowFloorGroupsOnly === true;
      overBudgetClausesOnly = workspace.overBudgetClausesOnly === true;
      hideGroupsAtFloor = workspace.hideGroupsAtFloor === true;
      hideGroupsWithoutFloors = workspace.hideGroupsWithoutFloors === true;
      hideGroupsMeetingThreshold = workspace.hideGroupsMeetingThreshold === true;
      hideGroupsBelowThreshold = workspace.hideGroupsBelowThreshold === true;
      hideVetoGroups = workspace.hideVetoGroups === true;
      hideNonVetoGroups = workspace.hideNonVetoGroups === true;
      hideFirstVetoGroup = workspace.hideFirstVetoGroup === true;
      hideLastVetoGroup = workspace.hideLastVetoGroup === true;
      hideFirstNonVetoGroup = workspace.hideFirstNonVetoGroup === true;
      hideLastNonVetoGroup = workspace.hideLastNonVetoGroup === true;
      hideLastGroupBelowThreshold = workspace.hideLastGroupBelowThreshold === true;
      hideFirstGroupBelowThreshold = workspace.hideFirstGroupBelowThreshold === true;
      hideLastGroupAtOrAboveThreshold = workspace.hideLastGroupAtOrAboveThreshold === true;
      hideFirstGroupAtOrAboveThreshold = workspace.hideFirstGroupAtOrAboveThreshold === true;
      hideLastGroupAtFloor = workspace.hideLastGroupAtFloor === true;
      hideFirstGroupAtFloor = workspace.hideFirstGroupAtFloor === true;
      hideFirstGroupBelowFloor = workspace.hideFirstGroupBelowFloor === true;
      hideLastGroupBelowFloor = workspace.hideLastGroupBelowFloor === true;
      hideLastGroupWithoutFloor = workspace.hideLastGroupWithoutFloor === true;
      hideFirstGroupWithoutFloor = workspace.hideFirstGroupWithoutFloor === true;
      noCheaperRemainingClausesOnly = workspace.noCheaperRemainingClausesOnly === true;
      persistWorkspacePrefs();
    } else if (workspace.clauseDensity === "compact" || workspace.clauseDensity === "comfortable") {      clauseDensity = workspace.clauseDensity;
      persistWorkspacePrefs();
    }
    save();
    state.saveMessage = `Imported ${workspace.kind}. ${state.saveMessage}`;
    render();
    return;
  }
  if (workspace.errors?.[0]?.code === "invalid_density" || workspace.errors?.[0]?.code === "invalid_format" || workspace.errors?.[0]?.code === "invalid_filter" || workspace.errors?.[0]?.code === "unknown_key") {
    state.saveMessage = `Import failed (${workspace.errors[0].code}): ${workspace.errors[0].message}`;
    $("#autosave-status").textContent = state.saveMessage;
    return;
  }
  const parsed = parseProposalJson(text);
  if (parsed.cause) {
    state.saveMessage = `Import failed: ${parsed.cause}`;
    $("#autosave-status").textContent = state.saveMessage;
    return;
  }
  state.proposal = parsed.proposal;
  save();
  state.saveMessage = `Imported proposal. ${state.saveMessage}`;
  render();
});
$("#share-button").addEventListener("click", async () => {
  if (!validateProposal(state.proposal).valid) {
    $("#autosave-status").textContent = "Correct invalid inputs before sharing.";
    return;
  }
  if (location.protocol === "file:") {
    state.saveMessage = "Share links are not portable from a local file. Export JSON to share this draft.";
    $("#autosave-status").textContent = state.saveMessage;
    return;
  }
  const encoded = encodeHash(state.proposal);
  if (encoded.length > 60_000) {
    state.saveMessage = "This draft is too large for a share link. Export JSON instead.";
    $("#autosave-status").textContent = state.saveMessage;
    return;
  }
  location.hash = encoded;
  const link = location.href;
  try { await navigator.clipboard.writeText(link); state.saveMessage = "Share link copied. It contains this draft in the URL."; }
  catch { state.saveMessage = "Share link is now in the address bar. Copy it to share this draft."; }
  $("#autosave-status").textContent = state.saveMessage;
});
$("#reset-button").addEventListener("click", () => {
  if (!window.confirm("Reset this local draft to the Neighbourhood Plan preset?")) return;
  state.proposal = clone(presets.neighbourhood);
  location.hash = "";
  state.saveMessage = "Draft reset and saved locally.";
  save();
  render();
});
window.addEventListener("resize", () => {
  const result = currentResult();
  if (result.baseline) drawCoalition(result.baseline, result.agreement);
});

// Menus and disclosures keep secondary controls one click away. Each filter
// disclosure says how many of its controls are active, so a closed one never
// hides a filter that is changing the list.
function openAncestors(node) {
  for (let parent = node?.parentElement; parent; parent = parent.parentElement) {
    if (parent.tagName === "DETAILS" && !parent.open) parent.open = true;
  }
}

function focusNode(node) {
  openAncestors(node);
  node?.focus?.();
}

function closeMenus(except = null) {
  let closed = null;
  for (const menu of document.querySelectorAll("details.menu[open]")) {
    if (menu === except) continue;
    menu.open = false;
    closed = menu;
  }
  return closed;
}

// A menu near the right edge of the window slides left until it fits.
function keepMenuInside(menu) {
  const body = menu.querySelector(".menu-body");
  if (!body?.getBoundingClientRect) return;
  body.style.translate = "";
  const edge = document.documentElement.clientWidth - 8;
  const { left, right } = body.getBoundingClientRect();
  if (right > edge) body.style.translate = `${Math.max(edge - right, 8 - left)}px 0`;
}

function countActiveControls(details) {
  const controls = [...details.querySelectorAll("input[type=checkbox], select")].filter((control) => !control.id.endsWith("-sort-mode"));
  return controls.filter((control) => control.tagName === "SELECT" ? control.selectedIndex > 0 : control.checked).length;
}

function updateActiveCounts() {
  for (const details of document.querySelectorAll("details[data-count-active]")) {
    const summary = details.querySelector("summary");
    summary.dataset.label ||= summary.textContent;
    const count = countActiveControls(details);
    const text = count ? `${summary.dataset.label} (${count} active)` : summary.dataset.label;
    if (summary.textContent !== text) summary.textContent = text;
  }
}

// A dialog hands focus back to the control that opened it. A command in a
// menu is hidden once the menu closes, so the menu itself stands in for it.
let dialogOpener = null;

function rememberOpener() {
  const active = document.activeElement;
  dialogOpener ??= active?.closest?.("details.menu")?.querySelector("summary") ?? active;
}

function restoreOpener() {
  const opener = dialogOpener;
  dialogOpener = null;
  opener?.focus?.();
}

function wireDisclosures() {
  document.addEventListener("click", (event) => {
    const menu = event.target.closest?.("details.menu");
    closeMenus(menu);
    if (menu && event.target.closest(".menu-body button")) {
      menu.open = false;
      if (!(coachOpen || shortcutOpen) && menu.contains(document.activeElement)) menu.querySelector("summary").focus();
    }
  });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    const closed = closeMenus();
    if (closed) closed.querySelector("summary").focus();
  });
  document.addEventListener("toggle", (event) => {
    if (event.target.matches?.("details.menu[open]")) keepMenuInside(event.target);
  }, true);
  document.addEventListener("change", updateActiveCounts);
  window.addEventListener("beforeprint", () => {
    for (const details of document.querySelectorAll("details.disclosure:not([open])")) {
      details.open = true;
      details.dataset.openedForPrint = "true";
    }
  });
  window.addEventListener("afterprint", () => {
    for (const details of document.querySelectorAll("[data-opened-for-print]")) {
      details.open = false;
      delete details.dataset.openedForPrint;
    }
  });
}

const coachSteps = [
  { title: "Set the approval threshold", copy: "The solver looks for the lowest-cost package that reaches this number and every constraint. The threshold is a working rule you chose, not a recorded vote.", highlight: "#threshold-setup" },
  { title: "Lock clauses that are not open", copy: "A lock keeps that option in every searched combination. Unlock an option before removing it. Locks shrink the search; they do not grant authority.", highlight: "#clauses-heading" },
  { title: "Optionally cap total change cost", copy: "Leave the budget blank for no limit. Zero is a real limit that only allows zero-cost changes.", highlight: "#max-change-cost" },
  { title: "Review the recommendation", copy: "Search runs as you edit. Read the constraint checks, near misses, and contribution table before taking the package to a human discussion.", highlight: "#results-heading" },
];
let coachIndex = 0;
let coachOpen = false;

function setCoachHighlight(selector) {
  for (const id of ["#threshold-setup", "#clauses-heading", "#max-change-cost", "#results-heading"]) {
    const node = $(id);
    if (!node || !node.classList) continue;
    node.classList.toggle("coach-highlight", selector === id);
  }
}

function dismissCoach() {
  const wasOpen = coachOpen;
  coachOpen = false;
  const overlay = $("#coach-overlay");
  if (overlay) overlay.hidden = true;
  setCoachHighlight("");
  if (wasOpen) restoreOpener();
}

function showCoachStep() {
  const step = coachSteps[coachIndex];
  $("#coach-title").textContent = step.title;
  $("#coach-copy").textContent = step.copy;
  $("#coach-step").textContent = `Step ${coachIndex + 1} of ${coachSteps.length}`;
  $("#coach-next").textContent = coachIndex === coachSteps.length - 1 ? "Done" : "Next";
  setCoachHighlight(step.highlight);
  rememberOpener();
  const overlay = $("#coach-overlay");
  overlay.hidden = false;
  coachOpen = true;
  focusNode($("#coach-skip"));
}

$("#coach-skip").addEventListener("click", dismissCoach);
$("#coach-again").addEventListener("click", () => {
  coachIndex = 0;
  showCoachStep();
});
$("#coach-next").addEventListener("click", () => {
  if (coachIndex >= coachSteps.length - 1) dismissCoach();
  else {
    coachIndex += 1;
    showCoachStep();
  }
});

let shortcutOpen = false;
function typingInField(target) {
  const tag = target?.tagName;
  return tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA" || target?.isContentEditable === true;
}
function setShortcutOpen(open) {
  const wasOpen = shortcutOpen;
  if (open) rememberOpener();
  shortcutOpen = open;
  const overlay = $("#shortcut-overlay");
  if (overlay) overlay.hidden = !open;
  if (open) focusNode($("#shortcut-close"));
  else if (wasOpen) restoreOpener();
}
function jumpToLocks() {
  const firstLocked = state.proposal.clauses.find((clause) => clause.lockedOptionId !== undefined);
  if (!firstLocked) {
    focusNode($("#clear-locks"));
    notifyDraft("No clause is locked. Use the lock control on a clause card to pin an option.");
    return;
  }
  const query = clauseFilter.trim().toLowerCase();
  let needsRender = false;
  if (!clauseMatchesFilter(firstLocked, query)) {
    clauseFilter = "";
    const filter = $("#clause-filter");
    if (filter) filter.value = "";
    needsRender = true;
  }
  if (hideLockedClauses) {
    hideLockedClauses = false;
    persistWorkspacePrefs();
    needsRender = true;
  }
  if (needsRender) {
    renderClauses();
    applyClauseDensity();
  }
  const selector = `[data-field="clause-lock"][data-clause-id="${firstLocked.id}"]`;
  const target = $(selector);
  if (target?.focus) {
    focusNode(target);
    return;
  }
  focusNode($("#clear-locks"));
}

function jumpToLockedClauseCard() {
  const firstLocked = state.proposal.clauses.find((clause) => clause.lockedOptionId !== undefined);
  if (!firstLocked) {
    focusNode($("#clauses-heading"));
    return;
  }
  const query = clauseFilter.trim().toLowerCase();
  const changed = changedClauseIds(state.proposal, currentResult());
  const changedIds = new Set(changed.status === "ok" ? changed.clauseIds : []);
  const overBudget = overBudgetClauseIds(state.proposal, currentResult());
  const overBudgetIds = new Set(overBudget.status === "ok" ? overBudget.clauseIds : []);
  const noCheaper = clausesWithoutCheaperRemainingOption(state.proposal, currentResult());
  const noCheaperIds = new Set(noCheaper.status === "ok" ? noCheaper.clauseIds : []);
  let needsRender = false;
  if (!clauseMatchesFilter(firstLocked, query)) {
    clauseFilter = "";
    const filter = $("#clause-filter");
    if (filter) filter.value = "";
    needsRender = true;
  }
  if (hideLockedClauses) {
    hideLockedClauses = false;
    persistWorkspacePrefs();
    needsRender = true;
  }
  if (changedClausesOnly && !changedIds.has(firstLocked.id)) {
    changedClausesOnly = false;
    persistWorkspacePrefs();
    needsRender = true;
  }
  if (overBudgetClausesOnly && !overBudgetIds.has(firstLocked.id)) {
    overBudgetClausesOnly = false;
    persistWorkspacePrefs();
    needsRender = true;
  }
  if (noCheaperRemainingClausesOnly && !noCheaperIds.has(firstLocked.id)) {
    noCheaperRemainingClausesOnly = false;
    persistWorkspacePrefs();
    needsRender = true;
  }
  if (needsRender) {
    renderClauses();
    applyClauseDensity();
  }
  const target = $(`[data-field="clause-title"][data-clause-id="${firstLocked.id}"]`);
  if (target?.focus) {
    focusNode(target);
    return;
  }
  focusNode($("#clauses-heading"));
}
function jumpToGroups() {
  const { visible } = visibleParticipantGroups();
  if (visible.length) {
    const first = visible[0];
    const target = $(`[data-field="group-name"][data-group-id="${first.id}"]`);
    if (target?.focus) {
      focusNode(target);
      return;
    }
  }
  focusNode($("#groups-heading"));
}

function jumpToUnlocked() {
  const firstUnlocked = state.proposal.clauses.find((clause) => clause.lockedOptionId === undefined);
  if (!firstUnlocked) {
    focusNode($("#clear-locks"));
    notifyDraft("Every clause is locked. Use the lock controls to unlock an option.");
    return;
  }
  const query = clauseFilter.trim().toLowerCase();
  const changed = changedClauseIds(state.proposal, currentResult());
  const changedIds = new Set(changed.status === "ok" ? changed.clauseIds : []);
  const overBudget = overBudgetClauseIds(state.proposal, currentResult());
  const overBudgetIds = new Set(overBudget.status === "ok" ? overBudget.clauseIds : []);
  const noCheaper = clausesWithoutCheaperRemainingOption(state.proposal, currentResult());
  const noCheaperIds = new Set(noCheaper.status === "ok" ? noCheaper.clauseIds : []);
  let needsRender = false;
  if (!clauseMatchesFilter(firstUnlocked, query)) {
    clauseFilter = "";
    const filter = $("#clause-filter");
    if (filter) filter.value = "";
    needsRender = true;
  }
  if (lockedClausesOnly) {
    lockedClausesOnly = false;
    persistWorkspacePrefs();
    needsRender = true;
  }
  if (hideUnlockedClauses) {
    hideUnlockedClauses = false;
    persistWorkspacePrefs();
    needsRender = true;
  }
  if (changedClausesOnly && !changedIds.has(firstUnlocked.id)) {
    changedClausesOnly = false;
    persistWorkspacePrefs();
    needsRender = true;
  }
  if (overBudgetClausesOnly && !overBudgetIds.has(firstUnlocked.id)) {
    overBudgetClausesOnly = false;
    persistWorkspacePrefs();
    needsRender = true;
  }
  if (noCheaperRemainingClausesOnly && !noCheaperIds.has(firstUnlocked.id)) {
    noCheaperRemainingClausesOnly = false;
    persistWorkspacePrefs();
    needsRender = true;
  }
  if (needsRender) {
    renderClauses();
    applyClauseDensity();
  }
  const target = $(`[data-field="clause-title"][data-clause-id="${firstUnlocked.id}"]`);
  if (target?.focus) {
    focusNode(target);
    return;
  }
  focusNode($("#clear-locks"));
}

function jumpToVetoBlockers() {
  const blocking = blockingVetoIds(currentResult());
  const first = state.proposal.groups.find((group) => blocking.has(group.id));
  if (first) {
    const target = $(`[data-veto-block="${first.id}"]`);
    if (target?.focus) {
      focusNode(target);
      return;
    }
  }
  focusNode($("#constraint-checks"));
  notifyDraft("No veto-blocker highlight is on screen. Review the veto list in Constraint checks. A veto is a numerical constraint, not a legal right.");
}

function jumpToWeights() {
  const preview = $('[data-action="preview-renorm"]') || $('[data-action="apply-renorm"]');
  if (preview?.focus) {
    focusNode(preview);
    return;
  }
  focusNode($("#weight-renorm"));
}

function firstGroupBelowSupportFloor() {
  const inspected = inspectedPackage(currentResult());
  if (!inspected) return null;
  const below = groupsBelowSupportRequirement(state.proposal, inspected);
  if (below.status !== "ok" || !below.groups.length) return null;
  return state.proposal.groups.find((group) => group.id === below.groups[0].id) ?? null;
}

function jumpToBelowFloor() {
  const first = firstGroupBelowSupportFloor();
  if (!first) {
    focusNode($("#groups-heading"));
    return;
  }
  let needsRender = false;
  if (vetoGroupsOnly && first.veto !== true) {
    vetoGroupsOnly = false;
    persistWorkspacePrefs();
    needsRender = true;
  }
  if (hideGroupsAtFloor) {
    const inspected = inspectedPackage(currentResult());
    const meeting = inspected
      ? groupsMeetingDeclaredSupportFloor(state.proposal, inspected)
      : { status: "ok", groups: [] };
    const meetingIds = new Set(meeting.status === "ok" ? meeting.groups.map((group) => group.id) : []);
    if (meetingIds.has(first.id)) {
      hideGroupsAtFloor = false;
      persistWorkspacePrefs();
      needsRender = true;
    }
  }
  if (hideGroupsWithoutFloors && !Object.hasOwn(first, "minSupport")) {
    hideGroupsWithoutFloors = false;
    persistWorkspacePrefs();
    needsRender = true;
  }
  if (hideGroupsMeetingThreshold) {
    const inspected = inspectedPackage(currentResult());
    const meetingThreshold = inspected
      ? groupsMeetingApprovalThreshold(state.proposal, inspected)
      : { status: "ok", groups: [] };
    const meetingThresholdIds = new Set(meetingThreshold.status === "ok" ? meetingThreshold.groups.map((group) => group.id) : []);
    if (meetingThresholdIds.has(first.id)) {
      hideGroupsMeetingThreshold = false;
      persistWorkspacePrefs();
      needsRender = true;
    }
  }
  if (hideGroupsBelowThreshold) {
    const inspected = inspectedPackage(currentResult());
    const belowThreshold = inspected
      ? groupsBelowApprovalThreshold(state.proposal, inspected)
      : { status: "ok", groups: [] };
    const belowThresholdIds = new Set(belowThreshold.status === "ok" ? belowThreshold.groups.map((group) => group.id) : []);
    if (belowThresholdIds.has(first.id)) {
      hideGroupsBelowThreshold = false;
      persistWorkspacePrefs();
      needsRender = true;
    }
  }
  if (hideVetoGroups && first.veto === true) {
    hideVetoGroups = false;
    persistWorkspacePrefs();
    needsRender = true;
  }
  if (hideNonVetoGroups && first.veto !== true) {
    hideNonVetoGroups = false;
    persistWorkspacePrefs();
    needsRender = true;
  }
  if (hideFirstVetoGroup) {
    const firstVeto = state.proposal.groups.find((group) => group.veto === true);
    if (firstVeto && first.id === firstVeto.id) {
      hideFirstVetoGroup = false;
      persistWorkspacePrefs();
      needsRender = true;
    }
  }
  if (hideLastVetoGroup) {
    const vetoGroups = state.proposal.groups.filter((group) => group.veto === true);
    const lastVeto = vetoGroups[vetoGroups.length - 1];
    if (lastVeto && first.id === lastVeto.id) {
      hideLastVetoGroup = false;
      persistWorkspacePrefs();
      needsRender = true;
    }
  }
  if (hideFirstNonVetoGroup) {
    const firstNonVeto = state.proposal.groups.find((group) => group.veto !== true);
    if (firstNonVeto && first.id === firstNonVeto.id) {
      hideFirstNonVetoGroup = false;
      persistWorkspacePrefs();
      needsRender = true;
    }
  }
  if (hideLastNonVetoGroup) {
    const nonVetoGroups = state.proposal.groups.filter((group) => group.veto !== true);
    const lastNonVeto = nonVetoGroups[nonVetoGroups.length - 1];
    if (lastNonVeto && first.id === lastNonVeto.id) {
      hideLastNonVetoGroup = false;
      persistWorkspacePrefs();
      needsRender = true;
    }
  }
  if (hideLastGroupBelowThreshold) {
    const inspected = inspectedPackage(currentResult());
    const belowThreshold = inspected
      ? groupsBelowApprovalThreshold(state.proposal, inspected)
      : { status: "ok", groups: [] };
    const lastBelow = belowThreshold.status === "ok" ? belowThreshold.groups[belowThreshold.groups.length - 1] : null;
    if (lastBelow && first.id === lastBelow.id) {
      hideLastGroupBelowThreshold = false;
      persistWorkspacePrefs();
      needsRender = true;
    }
  }
  if (hideFirstGroupBelowThreshold) {
    const inspected = inspectedPackage(currentResult());
    const belowThreshold = inspected
      ? groupsBelowApprovalThreshold(state.proposal, inspected)
      : { status: "ok", groups: [] };
    const firstBelow = belowThreshold.status === "ok" ? belowThreshold.groups[0] : null;
    if (firstBelow && first.id === firstBelow.id) {
      hideFirstGroupBelowThreshold = false;
      persistWorkspacePrefs();
      needsRender = true;
    }
  }
  if (hideLastGroupAtOrAboveThreshold) {
    const inspected = inspectedPackage(currentResult());
    const meetingThreshold = inspected
      ? groupsMeetingApprovalThreshold(state.proposal, inspected)
      : { status: "ok", groups: [] };
    const lastAtOrAbove = meetingThreshold.status === "ok" ? meetingThreshold.groups[meetingThreshold.groups.length - 1] : null;
    if (lastAtOrAbove && first.id === lastAtOrAbove.id) {
      hideLastGroupAtOrAboveThreshold = false;
      persistWorkspacePrefs();
      needsRender = true;
    }
  }
  if (hideFirstGroupAtOrAboveThreshold) {
    const inspected = inspectedPackage(currentResult());
    const meetingThreshold = inspected
      ? groupsMeetingApprovalThreshold(state.proposal, inspected)
      : { status: "ok", groups: [] };
    const firstAtOrAbove = meetingThreshold.status === "ok" ? meetingThreshold.groups[0] : null;
    if (firstAtOrAbove && first.id === firstAtOrAbove.id) {
      hideFirstGroupAtOrAboveThreshold = false;
      persistWorkspacePrefs();
      needsRender = true;
    }
  }
  if (hideLastGroupAtFloor) {
    const inspected = inspectedPackage(currentResult());
    const meetingFloor = inspected
      ? groupsMeetingDeclaredSupportFloor(state.proposal, inspected)
      : { status: "ok", groups: [] };
    const lastAtFloor = meetingFloor.status === "ok" ? meetingFloor.groups[meetingFloor.groups.length - 1] : null;
    if (lastAtFloor && first.id === lastAtFloor.id) {
      hideLastGroupAtFloor = false;
      persistWorkspacePrefs();
      needsRender = true;
    }
  }
  if (hideFirstGroupAtFloor) {
    const inspected = inspectedPackage(currentResult());
    const meetingFloor = inspected
      ? groupsMeetingDeclaredSupportFloor(state.proposal, inspected)
      : { status: "ok", groups: [] };
    const firstAtFloor = meetingFloor.status === "ok" ? meetingFloor.groups[0] : null;
    if (firstAtFloor && first.id === firstAtFloor.id) {
      hideFirstGroupAtFloor = false;
      persistWorkspacePrefs();
      needsRender = true;
    }
  }
  if (hideFirstGroupBelowFloor) {
    const inspected = inspectedPackage(currentResult());
    const declaredBelowFloor = inspected
      ? groupsBelowDeclaredSupportFloor(state.proposal, inspected)
      : { status: "ok", groups: [] };
    const firstBelowFloor = declaredBelowFloor.status === "ok" ? declaredBelowFloor.groups[0] : null;
    if (firstBelowFloor && first.id === firstBelowFloor.id) {
      hideFirstGroupBelowFloor = false;
      persistWorkspacePrefs();
      needsRender = true;
    }
  }
  if (hideLastGroupBelowFloor) {
    const inspected = inspectedPackage(currentResult());
    const declaredBelowFloor = inspected
      ? groupsBelowDeclaredSupportFloor(state.proposal, inspected)
      : { status: "ok", groups: [] };
    const lastBelowFloor = declaredBelowFloor.status === "ok" ? declaredBelowFloor.groups[declaredBelowFloor.groups.length - 1] : null;
    if (lastBelowFloor && first.id === lastBelowFloor.id) {
      hideLastGroupBelowFloor = false;
      persistWorkspacePrefs();
      needsRender = true;
    }
  }
  if (hideLastGroupWithoutFloor) {
    const withoutFloor = groupsWithoutDeclaredSupportFloor(state.proposal);
    const lastWithoutFloor = withoutFloor.status === "ok" ? withoutFloor.groups[withoutFloor.groups.length - 1] : null;
    if (lastWithoutFloor && first.id === lastWithoutFloor.id) {
      hideLastGroupWithoutFloor = false;
      persistWorkspacePrefs();
      needsRender = true;
    }
  }
  if (hideFirstGroupWithoutFloor) {
    const withoutFloor = groupsWithoutDeclaredSupportFloor(state.proposal);
    const firstWithoutFloor = withoutFloor.status === "ok" ? withoutFloor.groups[0] : null;
    if (firstWithoutFloor && first.id === firstWithoutFloor.id) {
      hideFirstGroupWithoutFloor = false;
      persistWorkspacePrefs();
      needsRender = true;
    }
  }
  if (needsRender) renderGroups(blockingVetoIds(currentResult()));
  const target = $(`[data-field="group-name"][data-group-id="${first.id}"]`);
  if (target?.focus) {
    focusNode(target);
    return;
  }
  focusNode($("#groups-heading"));
}

function jumpToVetoGroup() {
  const first = state.proposal.groups.find((group) => group.veto === true);
  if (!first) {
    focusNode($("#groups-heading"));
    return;
  }
  let needsRender = false;
  if (hideVetoGroups) {
    hideVetoGroups = false;
    persistWorkspacePrefs();
    needsRender = true;
  }
  if (hideFirstVetoGroup) {
    hideFirstVetoGroup = false;
    persistWorkspacePrefs();
    needsRender = true;
  }
  if (hideLastVetoGroup) {
    const vetoGroups = state.proposal.groups.filter((group) => group.veto === true);
    const lastVeto = vetoGroups[vetoGroups.length - 1];
    if (lastVeto && first.id === lastVeto.id) {
      hideLastVetoGroup = false;
      persistWorkspacePrefs();
      needsRender = true;
    }
  }
  if (belowFloorGroupsOnly) {
    const inspected = inspectedPackage(currentResult());
    const below = inspected
      ? groupsBelowSupportRequirement(state.proposal, inspected)
      : { status: "ok", groups: [] };
    const belowIds = new Set(below.status === "ok" ? below.groups.map((group) => group.id) : []);
    if (!belowIds.has(first.id)) {
      belowFloorGroupsOnly = false;
      persistWorkspacePrefs();
      needsRender = true;
    }
  }
  if (hideGroupsAtFloor) {
    const inspected = inspectedPackage(currentResult());
    const meeting = inspected
      ? groupsMeetingDeclaredSupportFloor(state.proposal, inspected)
      : { status: "ok", groups: [] };
    const meetingIds = new Set(meeting.status === "ok" ? meeting.groups.map((group) => group.id) : []);
    if (meetingIds.has(first.id)) {
      hideGroupsAtFloor = false;
      persistWorkspacePrefs();
      needsRender = true;
    }
  }
  if (hideGroupsWithoutFloors && !Object.hasOwn(first, "minSupport")) {
    hideGroupsWithoutFloors = false;
    persistWorkspacePrefs();
    needsRender = true;
  }
  if (hideGroupsMeetingThreshold) {
    const inspected = inspectedPackage(currentResult());
    const meetingThreshold = inspected
      ? groupsMeetingApprovalThreshold(state.proposal, inspected)
      : { status: "ok", groups: [] };
    const meetingThresholdIds = new Set(meetingThreshold.status === "ok" ? meetingThreshold.groups.map((group) => group.id) : []);
    if (meetingThresholdIds.has(first.id)) {
      hideGroupsMeetingThreshold = false;
      persistWorkspacePrefs();
      needsRender = true;
    }
  }
  if (hideGroupsBelowThreshold) {
    const inspected = inspectedPackage(currentResult());
    const belowThreshold = inspected
      ? groupsBelowApprovalThreshold(state.proposal, inspected)
      : { status: "ok", groups: [] };
    const belowThresholdIds = new Set(belowThreshold.status === "ok" ? belowThreshold.groups.map((group) => group.id) : []);
    if (belowThresholdIds.has(first.id)) {
      hideGroupsBelowThreshold = false;
      persistWorkspacePrefs();
      needsRender = true;
    }
  }
  if (hideLastGroupBelowThreshold) {
    const inspected = inspectedPackage(currentResult());
    const belowThreshold = inspected
      ? groupsBelowApprovalThreshold(state.proposal, inspected)
      : { status: "ok", groups: [] };
    const lastBelow = belowThreshold.status === "ok" ? belowThreshold.groups[belowThreshold.groups.length - 1] : null;
    if (lastBelow && first.id === lastBelow.id) {
      hideLastGroupBelowThreshold = false;
      persistWorkspacePrefs();
      needsRender = true;
    }
  }
  if (hideFirstGroupBelowThreshold) {
    const inspected = inspectedPackage(currentResult());
    const belowThreshold = inspected
      ? groupsBelowApprovalThreshold(state.proposal, inspected)
      : { status: "ok", groups: [] };
    const firstBelow = belowThreshold.status === "ok" ? belowThreshold.groups[0] : null;
    if (firstBelow && first.id === firstBelow.id) {
      hideFirstGroupBelowThreshold = false;
      persistWorkspacePrefs();
      needsRender = true;
    }
  }
  if (hideLastGroupAtOrAboveThreshold) {
    const inspected = inspectedPackage(currentResult());
    const meetingThreshold = inspected
      ? groupsMeetingApprovalThreshold(state.proposal, inspected)
      : { status: "ok", groups: [] };
    const lastAtOrAbove = meetingThreshold.status === "ok" ? meetingThreshold.groups[meetingThreshold.groups.length - 1] : null;
    if (lastAtOrAbove && first.id === lastAtOrAbove.id) {
      hideLastGroupAtOrAboveThreshold = false;
      persistWorkspacePrefs();
      needsRender = true;
    }
  }
  if (hideFirstGroupAtOrAboveThreshold) {
    const inspected = inspectedPackage(currentResult());
    const meetingThreshold = inspected
      ? groupsMeetingApprovalThreshold(state.proposal, inspected)
      : { status: "ok", groups: [] };
    const firstAtOrAbove = meetingThreshold.status === "ok" ? meetingThreshold.groups[0] : null;
    if (firstAtOrAbove && first.id === firstAtOrAbove.id) {
      hideFirstGroupAtOrAboveThreshold = false;
      persistWorkspacePrefs();
      needsRender = true;
    }
  }
  if (hideLastGroupAtFloor) {
    const inspected = inspectedPackage(currentResult());
    const meetingFloor = inspected
      ? groupsMeetingDeclaredSupportFloor(state.proposal, inspected)
      : { status: "ok", groups: [] };
    const lastAtFloor = meetingFloor.status === "ok" ? meetingFloor.groups[meetingFloor.groups.length - 1] : null;
    if (lastAtFloor && first.id === lastAtFloor.id) {
      hideLastGroupAtFloor = false;
      persistWorkspacePrefs();
      needsRender = true;
    }
  }
  if (hideFirstGroupAtFloor) {
    const inspected = inspectedPackage(currentResult());
    const meetingFloor = inspected
      ? groupsMeetingDeclaredSupportFloor(state.proposal, inspected)
      : { status: "ok", groups: [] };
    const firstAtFloor = meetingFloor.status === "ok" ? meetingFloor.groups[0] : null;
    if (firstAtFloor && first.id === firstAtFloor.id) {
      hideFirstGroupAtFloor = false;
      persistWorkspacePrefs();
      needsRender = true;
    }
  }
  if (hideFirstGroupBelowFloor) {
    const inspected = inspectedPackage(currentResult());
    const declaredBelowFloor = inspected
      ? groupsBelowDeclaredSupportFloor(state.proposal, inspected)
      : { status: "ok", groups: [] };
    const firstBelowFloor = declaredBelowFloor.status === "ok" ? declaredBelowFloor.groups[0] : null;
    if (firstBelowFloor && first.id === firstBelowFloor.id) {
      hideFirstGroupBelowFloor = false;
      persistWorkspacePrefs();
      needsRender = true;
    }
  }
  if (hideLastGroupBelowFloor) {
    const inspected = inspectedPackage(currentResult());
    const declaredBelowFloor = inspected
      ? groupsBelowDeclaredSupportFloor(state.proposal, inspected)
      : { status: "ok", groups: [] };
    const lastBelowFloor = declaredBelowFloor.status === "ok" ? declaredBelowFloor.groups[declaredBelowFloor.groups.length - 1] : null;
    if (lastBelowFloor && first.id === lastBelowFloor.id) {
      hideLastGroupBelowFloor = false;
      persistWorkspacePrefs();
      needsRender = true;
    }
  }
  if (hideLastGroupWithoutFloor) {
    const withoutFloor = groupsWithoutDeclaredSupportFloor(state.proposal);
    const lastWithoutFloor = withoutFloor.status === "ok" ? withoutFloor.groups[withoutFloor.groups.length - 1] : null;
    if (lastWithoutFloor && first.id === lastWithoutFloor.id) {
      hideLastGroupWithoutFloor = false;
      persistWorkspacePrefs();
      needsRender = true;
    }
  }
  if (hideFirstGroupWithoutFloor) {
    const withoutFloor = groupsWithoutDeclaredSupportFloor(state.proposal);
    const firstWithoutFloor = withoutFloor.status === "ok" ? withoutFloor.groups[0] : null;
    if (firstWithoutFloor && first.id === firstWithoutFloor.id) {
      hideFirstGroupWithoutFloor = false;
      persistWorkspacePrefs();
      needsRender = true;
    }
  }
  if (needsRender) renderGroups(blockingVetoIds(currentResult()));
  const target = $(`[data-field="group-name"][data-group-id="${first.id}"]`);
  if (target?.focus) {
    focusNode(target);
    return;
  }
  focusNode($("#groups-heading"));
}

function jumpToChangedClause() {
  const result = currentResult();
  const changed = changedClauseIds(state.proposal, result);
  const changedIds = changed.status === "ok" ? changed.clauseIds : [];
  const firstId = changedIds[0];
  if (!firstId) {
    focusNode($("#clauses-heading"));
    return;
  }
  const first = state.proposal.clauses.find((clause) => clause.id === firstId);
  if (!first) {
    focusNode($("#clauses-heading"));
    return;
  }
  const query = clauseFilter.trim().toLowerCase();
  const overBudget = overBudgetClauseIds(state.proposal, result);
  const overBudgetIds = new Set(overBudget.status === "ok" ? overBudget.clauseIds : []);
  const noCheaper = clausesWithoutCheaperRemainingOption(state.proposal, result);
  const noCheaperIds = new Set(noCheaper.status === "ok" ? noCheaper.clauseIds : []);
  let needsRender = false;
  if (!clauseMatchesFilter(first, query)) {
    clauseFilter = "";
    const filter = $("#clause-filter");
    if (filter) filter.value = "";
    needsRender = true;
  }
  if (lockedClausesOnly && first.lockedOptionId === undefined) {
    lockedClausesOnly = false;
    persistWorkspacePrefs();
    needsRender = true;
  }
  if (hideUnlockedClauses && first.lockedOptionId === undefined) {
    hideUnlockedClauses = false;
    persistWorkspacePrefs();
    needsRender = true;
  }
  if (hideLockedClauses && first.lockedOptionId !== undefined) {
    hideLockedClauses = false;
    persistWorkspacePrefs();
    needsRender = true;
  }
  if (overBudgetClausesOnly && !overBudgetIds.has(first.id)) {
    overBudgetClausesOnly = false;
    persistWorkspacePrefs();
    needsRender = true;
  }
  if (noCheaperRemainingClausesOnly && !noCheaperIds.has(first.id)) {
    noCheaperRemainingClausesOnly = false;
    persistWorkspacePrefs();
    needsRender = true;
  }
  if (needsRender) {
    renderClauses();
    applyClauseDensity();
  }
  const target = $(`[data-field="clause-title"][data-clause-id="${first.id}"]`);
  if (target?.focus) {
    focusNode(target);
    return;
  }
  focusNode($("#clauses-heading"));
}

function jumpToMethod() {
  focusNode($("#method-heading"));
}

function jumpToNumericThreshold() {
  const field = $("#threshold-number");
  if (field?.focus) {
    focusNode(field);
    return;
  }
  jumpToMethod();
}

function jumpToLockCountCopy() {
  const control = $("#copy-lock-count-button");
  if (control?.focus) {
    focusNode(control);
    return;
  }
  focusNode($("#locks-heading"));
}

function jumpToFirstLockedOptionCopy() {
  const control = $("#copy-first-locked-option-button");
  if (control?.focus) {
    focusNode(control);
    return;
  }
  focusNode($("#clauses-heading"));
}

function jumpToHideLockedClauses() {
  const control = $("#hide-locked-clauses");
  if (control?.focus) {
    focusNode(control);
    return;
  }
  focusNode($("#clauses-heading"));
}

function jumpToBelowFloorCountCopy() {
  const control = $("#copy-below-floor-count-button");
  if (control?.focus) {
    focusNode(control);
    return;
  }
  focusNode($("#groups-heading"));
}

function jumpToHideGroupsMeetingThreshold() {
  const control = $("#hide-groups-meeting-threshold");
  if (control?.focus) {
    focusNode(control);
    return;
  }
  focusNode($("#groups-heading"));
}

function jumpToFirstBelowFloorGroupCopy() {
  const control = $("#copy-first-below-floor-group-button");
  if (control?.focus) {
    focusNode(control);
    return;
  }
  focusNode($("#groups-heading"));
}

function jumpToHideGroupsBelowThreshold() {
  const control = $("#hide-groups-below-threshold");
  if (control?.focus) {
    focusNode(control);
    return;
  }
  focusNode($("#groups-heading"));
}

function jumpToThresholdGroupCountCopy() {
  const control = $("#copy-threshold-group-count-button");
  if (control?.focus) {
    focusNode(control);
    return;
  }
  const heading = $("#groups-heading") || $("#results-heading");
  focusNode(heading);
}

function jumpToHideVetoGroups() {
  const control = $("#hide-veto-groups");
  if (control?.focus) {
    focusNode(control);
    return;
  }
  focusNode($("#groups-heading"));
}

function jumpToFirstVetoGroupCopy() {
  const control = $("#copy-first-veto-group-button");
  if (control?.focus) {
    focusNode(control);
    return;
  }
  focusNode($("#groups-heading"));
}

function jumpToHideNonVetoGroups() {
  const control = $("#hide-non-veto-groups");
  if (control?.focus) {
    focusNode(control);
    return;
  }
  focusNode($("#groups-heading"));
}

function jumpToVetoGroupCountCopy() {
  const control = $("#copy-veto-group-count-button");
  if (control?.focus) {
    focusNode(control);
    return;
  }
  focusNode($("#groups-heading"));
}

function jumpToHideFirstVetoGroup() {
  const control = $("#hide-first-veto-group");
  if (control?.focus) {
    focusNode(control);
    return;
  }
  focusNode($("#groups-heading"));
}

function jumpToFirstNonVetoGroupCopy() {
  const control = $("#copy-first-non-veto-group-button");
  if (control?.focus) {
    focusNode(control);
    return;
  }
  focusNode($("#groups-heading"));
}

function jumpToHideLastVetoGroup() {
  const control = $("#hide-last-veto-group");
  if (control?.focus) {
    focusNode(control);
    return;
  }
  focusNode($("#groups-heading"));
}

function jumpToLastVetoGroupCopy() {
  const control = $("#copy-last-veto-group-button");
  if (control?.focus) {
    focusNode(control);
    return;
  }
  focusNode($("#groups-heading"));
}

function jumpToHideFirstNonVetoGroup() {
  const control = $("#hide-first-non-veto-group");
  if (control?.focus) {
    focusNode(control);
    return;
  }
  focusNode($("#groups-heading"));
}

function jumpToLastNonVetoGroupCopy() {
  const control = $("#copy-last-non-veto-group-button");
  if (control?.focus) {
    focusNode(control);
    return;
  }
  focusNode($("#groups-heading"));
}

function jumpToHideLastGroupBelowThreshold() {
  const control = $("#hide-last-group-below-threshold");
  if (control?.focus) {
    focusNode(control);
    return;
  }
  focusNode($("#groups-heading"));
}

function jumpToLastBelowThresholdGroupCopy() {
  const control = $("#copy-last-below-threshold-group-button");
  if (control?.focus) {
    focusNode(control);
    return;
  }
  focusNode($("#groups-heading"));
}

function jumpToHideFirstGroupBelowThreshold() {
  const control = $("#hide-first-group-below-threshold");
  if (control?.focus) {
    focusNode(control);
    return;
  }
  focusNode($("#groups-heading"));
}

function jumpToFirstBelowThresholdGroupCopy() {
  const control = $("#copy-first-below-threshold-group-button");
  if (control?.focus) {
    focusNode(control);
    return;
  }
  focusNode($("#groups-heading"));
}

function jumpToHideLastGroupAtOrAboveThreshold() {
  const control = $("#hide-last-group-at-or-above-threshold");
  if (control?.focus) {
    focusNode(control);
    return;
  }
  focusNode($("#groups-heading"));
}

function jumpToLastGroupAtOrAboveThresholdCopy() {
  const control = $("#copy-last-group-at-or-above-threshold-button");
  if (control?.focus) {
    focusNode(control);
    return;
  }
  focusNode($("#groups-heading"));
}

function jumpToHideFirstGroupAtOrAboveThreshold() {
  const control = $("#hide-first-group-at-or-above-threshold");
  if (control?.focus) {
    focusNode(control);
    return;
  }
  focusNode($("#groups-heading"));
}

function jumpToFirstGroupAtOrAboveThresholdCopy() {
  const control = $("#copy-first-group-at-or-above-threshold-button");
  if (control?.focus) {
    focusNode(control);
    return;
  }
  focusNode($("#groups-heading"));
}

function jumpToHideLastGroupAtFloor() {
  const control = $("#hide-last-group-at-floor");
  if (control?.focus) {
    focusNode(control);
    return;
  }
  focusNode($("#groups-heading"));
}

function jumpToLastGroupAtFloorCopy() {
  const control = $("#copy-last-group-at-floor-button");
  if (control?.focus) {
    focusNode(control);
    return;
  }
  focusNode($("#groups-heading"));
}

function jumpToFirstGroupAtFloorCopy() {
  const control = $("#copy-first-group-at-floor-button");
  if (control?.focus) {
    focusNode(control);
    return;
  }
  focusNode($("#groups-heading"));
}

function jumpToHideFirstGroupAtFloor() {
  const control = $("#hide-first-group-at-floor");
  if (control?.focus) {
    focusNode(control);
    return;
  }
  focusNode($("#groups-heading"));
}

function jumpToLastBelowFloorGroupCopy() {
  const control = $("#copy-last-below-floor-group-button");
  if (control?.focus) {
    focusNode(control);
    return;
  }
  focusNode($("#groups-heading"));
}

function jumpToHideFirstGroupBelowFloor() {
  const control = $("#hide-first-group-below-floor");
  if (control?.focus) {
    focusNode(control);
    return;
  }
  focusNode($("#groups-heading"));
}

function jumpToHideLastGroupBelowFloor() {
  const control = $("#hide-last-group-below-floor");
  if (control?.focus) {
    focusNode(control);
    return;
  }
  focusNode($("#groups-heading"));
}

function jumpToLastGroupWithoutFloorCopy() {
  const control = $("#copy-last-group-without-floor-button");
  if (control?.focus) {
    focusNode(control);
    return;
  }
  focusNode($("#groups-heading"));
}

function jumpToHideLastGroupWithoutFloor() {
  const control = $("#hide-last-group-without-floor");
  if (control?.focus) {
    focusNode(control);
    return;
  }
  focusNode($("#groups-heading"));
}

function jumpToFirstGroupWithoutFloorCopy() {
  const control = $("#copy-first-group-without-floor-button");
  if (control?.focus) {
    focusNode(control);
    return;
  }
  focusNode($("#groups-heading"));
}

function jumpToHideFirstGroupWithoutFloor() {
  const control = $("#hide-first-group-without-floor");
  if (control?.focus) {
    focusNode(control);
    return;
  }
  focusNode($("#groups-heading"));
}

function jumpToGroupsWithoutFloorCountCopy() {
  const control = $("#copy-groups-without-floor-count-button");
  if (control?.focus) {
    focusNode(control);
    return;
  }
  focusNode($("#groups-heading"));
}

function jumpToGroupsWithoutFloorRemainingCopy() {
  const control = $("#copy-groups-without-floor-remaining-button");
  if (control?.focus) {
    focusNode(control);
    return;
  }
  focusNode($("#groups-heading"));
}

function jumpToLastGroupWithoutFloorRemainingCopy() {
  const control = $("#copy-last-group-without-floor-remaining-button");
  if (control?.focus) {
    focusNode(control);
    return;
  }
  focusNode($("#groups-heading"));
}

function jumpToFirstGroupWithoutFloorRemainingCopy() {
  const control = $("#copy-first-group-without-floor-remaining-button");
  if (control?.focus) {
    focusNode(control);
    return;
  }
  focusNode($("#groups-heading"));
}

function jumpToFirstGroupWithoutFloorCostCopy() {
  const control = $("#copy-first-group-without-floor-cost-button");
  if (control?.focus) {
    focusNode(control);
    return;
  }
  focusNode($("#groups-heading"));
}

function jumpToLastGroupWithoutFloorCostCopy() {
  const control = $("#copy-last-group-without-floor-cost-button");
  if (control?.focus) {
    focusNode(control);
    return;
  }
  focusNode($("#groups-heading"));
}

function jumpToPrintPack() {
  const control = $("#print-button");
  if (control?.focus) {
    focusNode(control);
    return;
  }
  focusNode($("#print-heading"));
}

function jumpToRecommendedOption() {
  const result = currentResult();
  const recommended = result.agreement?.options;
  const first = recommended?.[0];
  if (!first) {
    focusNode($("#clauses-heading"));
    return;
  }
  const clause = state.proposal.clauses[0];
  const query = clauseFilter.trim().toLowerCase();
  const changed = changedClauseIds(state.proposal, result);
  const changedIds = new Set(changed.status === "ok" ? changed.clauseIds : []);
  const overBudget = overBudgetClauseIds(state.proposal, result);
  const overBudgetIds = new Set(overBudget.status === "ok" ? overBudget.clauseIds : []);
  const noCheaper = clausesWithoutCheaperRemainingOption(state.proposal, result);
  const noCheaperIds = new Set(noCheaper.status === "ok" ? noCheaper.clauseIds : []);
  let needsRender = false;
  if (clause && !clauseMatchesFilter(clause, query)) {
    clauseFilter = "";
    const filter = $("#clause-filter");
    if (filter) filter.value = "";
    needsRender = true;
  }
  if (clause && lockedClausesOnly && clause.lockedOptionId === undefined) {
    lockedClausesOnly = false;
    persistWorkspacePrefs();
    needsRender = true;
  }
  if (clause && hideUnlockedClauses && clause.lockedOptionId === undefined) {
    hideUnlockedClauses = false;
    persistWorkspacePrefs();
    needsRender = true;
  }
  if (clause && hideLockedClauses && clause.lockedOptionId !== undefined) {
    hideLockedClauses = false;
    persistWorkspacePrefs();
    needsRender = true;
  }
  if (clause && changedClausesOnly && !changedIds.has(clause.id)) {
    changedClausesOnly = false;
    persistWorkspacePrefs();
    needsRender = true;
  }
  if (clause && overBudgetClausesOnly && !overBudgetIds.has(clause.id)) {
    overBudgetClausesOnly = false;
    persistWorkspacePrefs();
    needsRender = true;
  }
  if (clause && noCheaperRemainingClausesOnly && !noCheaperIds.has(clause.id)) {
    noCheaperRemainingClausesOnly = false;
    persistWorkspacePrefs();
    needsRender = true;
  }
  if (needsRender) {
    renderClauses();
    applyClauseDensity();
  }
  const target = $(`[data-recommended-option="${first.id}"]`);
  if (target?.focus) {
    focusNode(target);
    return;
  }
  focusNode($("#clauses-heading"));
}

function findAgreement() {
  focusNode($("#results-heading"));
  notifyDraft("Search already runs as you edit. This is the current recommendation.");
}
$("#find-agreement").addEventListener("click", findAgreement);
$("#shortcut-help-button").addEventListener("click", () => setShortcutOpen(true));
$("#shortcut-close").addEventListener("click", () => setShortcutOpen(false));
document.addEventListener("keydown", (event) => {
  if (event.defaultPrevented) return;
  if (event.key === "Escape") {
    if (coachOpen) {
      event.preventDefault();
      dismissCoach();
      return;
    }
    if (shortcutOpen) {
      event.preventDefault();
      setShortcutOpen(false);
    }
    return;
  }
  if (typingInField(event.target) || event.ctrlKey || event.metaKey || event.altKey) return;
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  if (key === "?") {
    event.preventDefault();
    if (coachOpen) return;
    setShortcutOpen(true);
    return;
  }
  if (shortcutOpen) return;
  if (event.key === "u" || event.key === "U") {
    event.preventDefault();
    if (!$("#undo-button").disabled) $("#undo-button").click();
  } else if (event.key === "r" || event.key === "R") {
    event.preventDefault();
    if (!$("#redo-button").disabled) $("#redo-button").click();
  } else if (event.key === "e" || event.key === "E") {
    event.preventDefault();
    $("#export-button").click();
  } else if (event.key === "s" || event.key === "S") {
    event.preventDefault();
    findAgreement();
  } else if (event.key === "f" || event.key === "F" || event.key === "/") {
    event.preventDefault();
    focusNode($("#clause-filter"));
  } else if (event.key === "n" || event.key === "N") {
    event.preventDefault();
    focusNode($("#add-group"));
  } else if (event.key === "l" || event.key === "L") {
    event.preventDefault();
    jumpToLocks();
  } else if (event.key === "v" || event.key === "V") {
    event.preventDefault();
    setVetoGroupsOnly(!vetoGroupsOnly);
  } else if (event.key === "b" || event.key === "B") {
    event.preventDefault();
    jumpToVetoBlockers();
  } else if (event.key === "g" || event.key === "G") {
    event.preventDefault();
    jumpToGroups();
  } else if (event.key === "c" || event.key === "C") {
    event.preventDefault();
    focusNode($("#max-change-cost"));
  } else if (event.key === "p" || event.key === "P") {
    event.preventDefault();
    printFacilitatorPack(false);
  } else if (event.key === "k" || event.key === "K") {
    event.preventDefault();
    jumpToUnlocked();
  } else if (event.key === "t" || event.key === "T") {
    event.preventDefault();
    focusNode($("#threshold-number"));
  } else if (event.key === "a" || event.key === "A") {
    event.preventDefault();
    focusNode($("#add-clause"));
  } else if (event.key === "w" || event.key === "W") {
    event.preventDefault();
    jumpToWeights();
  } else if (event.key === "m" || event.key === "M") {
    event.preventDefault();
    focusNode($("#budget-remaining"));
  } else if (event.key === "d" || event.key === "D") {
    event.preventDefault();
    jumpToBelowFloor();
  } else if (event.key === "o" || event.key === "O") {
    event.preventDefault();
    jumpToRecommendedOption();
  } else if (event.key === "j" || event.key === "J") {
    event.preventDefault();
    copyRemainingBudget();
  } else if (event.key === "x" || event.key === "X") {
    event.preventDefault();
    focusNode($("#export-button"));
  } else if (event.key === "h" || event.key === "H") {
    event.preventDefault();
    jumpToMethod();
  } else if (event.key === "i" || event.key === "I") {
    event.preventDefault();
    copyOriginalVersusRecommended();
  } else if (event.key === "q" || event.key === "Q") {
    event.preventDefault();
    jumpToChangedClause();
  } else if (event.key === "y" || event.key === "Y") {
    event.preventDefault();
    jumpToVetoGroup();
  } else if (event.key === "z" || event.key === "Z") {
    event.preventDefault();
    jumpToNumericThreshold();
  } else if (event.key === "," && !event.shiftKey) {
    event.preventDefault();
    copyRecommendedOptionCount();
  } else if (event.key === "." && !event.shiftKey) {
    event.preventDefault();
    jumpToLockedClauseCard();
  } else if (event.key === ";") {
    event.preventDefault();
    copyLockCount();
  } else if (event.key === "[") {
    event.preventDefault();
    jumpToLockCountCopy();
  } else if (event.key === "]") {
    event.preventDefault();
    jumpToPrintPack();
  } else if (event.key === "'") {
    event.preventDefault();
    copyFirstLockedOption();
  } else if (event.key === "<") {
    event.preventDefault();
    jumpToFirstLockedOptionCopy();
  } else if (event.key === ">") {
    event.preventDefault();
    jumpToHideLockedClauses();
  } else if (event.key === ":") {
    event.preventDefault();
    copyBelowFloorCount();
  } else if (event.key === "\"") {
    event.preventDefault();
    copyFirstBelowFloorGroup();
  } else if (event.key === "-") {
    event.preventDefault();
    jumpToBelowFloorCountCopy();
  } else if (event.key === "_") {
    event.preventDefault();
    jumpToFirstBelowFloorGroupCopy();
  } else if (event.key === "=") {
    event.preventDefault();
    jumpToHideGroupsMeetingThreshold();
  } else if (event.key === "{") {
    event.preventDefault();
    jumpToHideGroupsBelowThreshold();
  } else if (event.key === "}") {
    event.preventDefault();
    copyThresholdGroupCount();
  } else if (event.key === "+") {
    event.preventDefault();
    jumpToThresholdGroupCountCopy();
  } else if (event.key === "|") {
    event.preventDefault();
    jumpToHideVetoGroups();
  } else if (event.key === "~") {
    event.preventDefault();
    copyFirstVetoGroup();
  } else if (event.key === "!") {
    event.preventDefault();
    jumpToFirstVetoGroupCopy();
  } else if (event.key === "@") {
    event.preventDefault();
    jumpToHideNonVetoGroups();
  } else if (event.key === "(") {
    event.preventDefault();
    copyVetoGroupCount();
  } else if (event.key === ")") {
    event.preventDefault();
    jumpToVetoGroupCountCopy();
  } else if (event.key === "#") {
    event.preventDefault();
    jumpToHideFirstVetoGroup();
  } else if (event.key === "*") {
    event.preventDefault();
    copyFirstNonVetoGroup();
  } else if (event.key === "&") {
    event.preventDefault();
    jumpToFirstNonVetoGroupCopy();
  } else if (event.key === "%") {
    event.preventDefault();
    jumpToHideLastVetoGroup();
  } else if (event.key === "$") {
    event.preventDefault();
    copyLastVetoGroup();
  } else if (event.key === "^") {
    event.preventDefault();
    jumpToLastVetoGroupCopy();
  } else if (event.key === "`") {
    event.preventDefault();
    jumpToHideFirstNonVetoGroup();
  } else if (event.key === "5") {
    event.preventDefault();
    copyLastNonVetoGroup();
  } else if (event.key === "6") {
    event.preventDefault();
    jumpToLastNonVetoGroupCopy();
  } else if (event.key === "7") {
    event.preventDefault();
    jumpToHideLastGroupBelowThreshold();
  } else if (event.key === "8") {
    event.preventDefault();
    copyLastBelowThresholdGroup();
  } else if (event.key === "9") {
    event.preventDefault();
    jumpToLastBelowThresholdGroupCopy();
  } else if (event.key === "0") {
    event.preventDefault();
    jumpToHideFirstGroupBelowThreshold();
  } else if (event.key === "1") {
    event.preventDefault();
    copyFirstBelowThresholdGroup();
  } else if (event.key === "2") {
    event.preventDefault();
    jumpToFirstBelowThresholdGroupCopy();
  } else if (event.key === "3") {
    event.preventDefault();
    jumpToHideLastGroupAtOrAboveThreshold();
  } else if (key === "4") {
    event.preventDefault();
    copyLastGroupAtOrAboveThreshold();
  }
});

clauseDensity = "comfortable";
loadWorkspacePrefs();
render();
wireDisclosures();

function clearAgreementReview() {
 agreementReviewPacket=null;agreementReviewSequence++;
 const exportButton=document.querySelector('#agreement-review-export');if(exportButton)exportButton.disabled=true;
 const origin=document.querySelector('#agreement-review-origin');if(origin)origin.textContent='';
 const output=document.querySelector('#agreement-review-output');
 if(output) output.textContent='Run a review for the current valid inputs. Results clear when the case changes.';
}
function showAgreementReview(review) {
 const output=document.querySelector('#agreement-review-output');output.replaceChildren();
 const title=document.createElement('h2');title.textContent=review.title;const note=document.createElement('p');note.textContent=review.note;output.append(title,note);
 const scroll=document.createElement('div');scroll.className='review-scroll';scroll.tabIndex=0;
 const table=document.createElement('table');const caption=document.createElement('caption');caption.textContent='Declared-input review. Monetary values use '+review.currency+'. Blank cells mean unavailable or unbounded as explained above.';table.append(caption);
 const head=document.createElement('thead');const headings=document.createElement('tr');for(const label of review.columns){const th=document.createElement('th');th.scope='col';th.textContent=label;headings.append(th);}head.append(headings);table.append(head);
 const body=document.createElement('tbody');for(const values of review.rows){const row=document.createElement('tr');for(const value of values){const cell=document.createElement('td');cell.textContent=value===null?'':typeof value==='number'?new Intl.NumberFormat('en-US',{maximumSignificantDigits:10}).format(value):value;row.append(cell);}body.append(row);}table.append(body);scroll.append(table);output.append(scroll);
}
function initializeAgreementReview(){
 const select=document.querySelector('#agreement-review-tool');if(!select)return;
 for(const tool of AGREEMENT_REVIEW_TOOLS){const option=document.createElement('option');option.value=tool.id;option.textContent=tool.title;select.append(option);}
 select.value='margin';select.addEventListener('change',clearAgreementReview);
 document.querySelector('#agreement-review-run').addEventListener('click',()=>{clearAgreementReview();try{agreementReviewPacket=createAgreementReviewPacket(state.proposal,select.value);showAgreementReview(agreementReviewPacket.review);document.querySelector('#agreement-review-export').disabled=false;document.querySelector('#agreement-review-origin').textContent='Current case: '+(state.proposal.title);}catch(error){clearAgreementReview();document.querySelector('#agreement-review-output').textContent='Review unavailable. '+(error.errors?.join(' ')||error.message);}});
}
initializeAgreementReview();

function initializeAgreementReviewPacket(){
 const button=document.querySelector('#agreement-review-export');if(!button)return;
 button.addEventListener('click',()=>{if(agreementReviewPacket)downloadText('agreement-review.json',JSON.stringify(agreementReviewPacket),'application/json');});
 document.querySelector('#agreement-review-import').addEventListener('click',()=>document.querySelector('#agreement-review-file').click());
 document.querySelector('#agreement-review-file').addEventListener('change',async event=>{
  const file=event.target.files[0];event.target.value='';if(!file)return;clearAgreementReview();const sequence=agreementReviewSequence;
  try{
   if(file.size>1048576)throw new Error('Review packet exceeds 1 MiB.');
   const text=await file.text();if(sequence!==agreementReviewSequence)return;
   const packet=replayAgreementReviewPacket(JSON.parse(text));agreementReviewPacket=packet;
   document.querySelector('#agreement-review-tool').value=packet.tool;showAgreementReview(packet.review);button.disabled=false;
   document.querySelector('#agreement-review-origin').textContent='Inspected saved case: '+(packet.scenario.title)+'. Current case and autosave unchanged.';
  }catch(error){if(sequence!==agreementReviewSequence)return;clearAgreementReview();document.querySelector('#agreement-review-output').textContent='Review rejected: '+(error.errors?.join(' ')||error.message);}
 });
}
initializeAgreementReviewPacket();
