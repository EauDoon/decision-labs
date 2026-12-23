import {
  createCartReviewPacket,
  replayCartReviewPacket,
  CART_REVIEW_TOOLS,
  analyzeCartReview,
  ScenarioError,
  aggregateDemand,
  deliveryHeatmap,
  variantOverlapMatrix,
  applyBuyerSort,
  previewBuyerSort,
  previewOfferSort,
  applyOfferSort,
  filterOfferIdsByFulfillment,
  filterOfferIdsHidingUnwinnable,
  filterOfferIdsHidingZeroRemainingCapacity,
  filterOfferIdsHidingOffersWithRemainingCapacity,
  acceptedVariantFilterOptions,
  filterBuyerIdsByAcceptedVariant,
  filterBuyerIdsHidingExcluded,
  filterBuyerIdsHidingFullyFilled,
  filterBuyerIdsHidingBuyersWithLeftover,
  filterBuyerIdsHidingUnservedBuyers,
  filterBuyerIdsHidingLeftoverOnlyBuyers,
  filterBuyerIdsHidingWinnerAllocatedBuyers,
  filterBuyerIdsHidingBuyersFilledByLeftoverFill,
  filterBuyerIdsHidingLastBuyerFilledByLeftoverFill,
  filterBuyerIdsHidingFirstBuyerFilledByLeftoverFill,
  filterBuyerIdsHidingFirstBuyerFilledByTertiaryFill,
  filterBuyerIdsHidingLastBuyerFilledByTertiaryFill,
  filterBuyerIdsHidingLastUnservedBuyer,
  filterBuyerIdsHidingFirstUnservedBuyer,
  filterBuyerIdsHidingLastLeftoverOnlyBuyer,
  filterBuyerIdsHidingFirstLeftoverOnlyBuyer,
  filterBuyerIdsHidingLastWinnerAllocatedBuyer,
  filterBuyerIdsHidingFirstWinnerAllocatedBuyer,
  filterBuyerIdsHidingFirstUncoveredLeftoverBuyer,
  filterBuyerIdsHidingLastUncoveredLeftoverBuyer,
  organizerBuyerVariantCounts,
  restoreRemovedBuyer,
  restoreExampleOffers,
  duplicateRoom,
  winnerBudgetLeftover,
  clonePreset,
  compareScenarios,
  compareThreeRooms,
  computeResidualCoverage,
  comparePlans,
  planningForBuyers,
  planPurchases,
  scenarioFromFile,
  createMerchantPlanReport,
  multiMerchantPlanCsv,
  planContingency,
  standardContingencySet,
  createMerchantContingencyReport,
  createScenarioHistory,
  createMerchantReport,
  createMerchantResidualReport,
  createBuyerCsv,
  createDeliveryHeatmapCsv,
  createVariantOverlapCsv,
  createVariantOverlapMarkdown,
  importBuyersFromCsv,
  importBuyersFromTable,
  importOffersFromCsv,
  buyerCsvTemplate,
  createOrganizerBuyerCsv,
  offerCsvTemplate,
  createOfferCsv,
  redactBuyerLabels,
  createOrganizerBriefing,
  createWinnerAggregatesMarkdown,
  leftoverFillEvidenceToMarkdown,
  uncoveredLeftoverEvidenceToMarkdown,
  leftoverOnlyEvidenceToMarkdown,
  tertiaryFillEvidenceToMarkdown,
  winningOfferEvidenceToMarkdown,
  EDGE_ROW_OPTIONS,
  leftoverCoverageRows,
  filterLeftoverCoverageRowsHidingCovered,
  filterLeftoverCoverageRowsHidingTertiary,
  filterLeftoverCoverageRowsHidingLeftoverFill,
  createLeftoverCoverageMarkdown,
  createRequestedUnitsMarkdown,
  organizerLeftoverRows,
  createWinnerInspectorSummaryMarkdown,
  createLeftoverHeadroomMarkdown,
  createOfferIdentityCompareMarkdown,
  decodeScenario,
  duplicateEntry,
  copyOfferAsNewTierSet,
  copyOfferAsPickup,
  encodeScenario,
  encodeRedactedScenario,
  evaluateMarket,
  unitsToNextTier,
  capacityBar,
  groupExclusionReasons,
  createExclusionCountsMarkdown,
  validateWorkspace,
  validateScenario
} from "./model.js";

const STORAGE_KEY = "common-cart.scenario.v1";
const WORKSPACE_KEY = "common-cart.workspace.v1";
const elements = {
  title: document.querySelector("#scenario-title"),
  currency: document.querySelector("#currency"),
  status: document.querySelector("#status"),
  buyerRows: document.querySelector("#buyer-rows"),
  offerRows: document.querySelector("#offer-rows"),
  tierEditors: document.querySelector("#tier-editors"),
  tierRows: document.querySelector("#tier-progress-rows"),
  merchantResults: document.querySelector("#merchant-result-rows"),
  buyerTemplate: document.querySelector("#buyer-row-template"),
  offerTemplate: document.querySelector("#offer-row-template"),
  resultRows: document.querySelector("#result-rows"),
  inspector: document.querySelector("#offer-inspector"),
  inspectorRows: document.querySelector("#inspector-rows"),
  inspectorSummary: document.querySelector("#inspector-summary"),
  demandGroups: document.querySelector("#demand-groups"),
  chart: document.querySelector("#offer-chart"),
  winner: document.querySelector("#metric-winner"),
  winnerNote: document.querySelector("#metric-winner-note"),
  units: document.querySelector("#metric-units"),
  buyers: document.querySelector("#metric-buyers"),
  fulfilled: document.querySelector("#metric-fulfilled"),
  delivered: document.querySelector("#metric-delivered"),
  savings: document.querySelector("#metric-savings"),
  importFile: document.querySelector("#import-file")
};

let scenarioReadFailed = false;
let scenario = loadInitialScenario();
const history = createScenarioHistory(scenario);
let invalidDraft = false;
let workspaceReadFailed = false;
let offerFulfillmentFilter = "all";
let baseline = null;
let savedState = "pending";
let inspectedOfferId = scenario.offers[0]?.id ?? "";
let screenshotMode = false;
let cartReviewPacket = null;
let cartReviewSequence = 0;
let buyerSortPreviewIds = null;
let offerSortPreviewIds = null;
let buyerVariantFilter = "";
let hideExcludedBuyers = false;
let hideUnwinnableOffers = false;
let hideCoveredLeftoverRows = false;
let hideTertiaryLeftoverRow = false;
let hideLeftoverFillRow = false;
let hideZeroRemainingCapacityOffers = false;
let hideOffersWithRemainingCapacity = false;
let hideFullyFilledBuyers = false;
let hideBuyersWithLeftover = false;
let hideUnservedBuyers = false;
let hideLeftoverOnlyBuyers = false;
let hideWinnerAllocatedBuyers = false;
let hideBuyersFilledByLeftoverFill = false;
let edgeLeftoverFill = "all";
let edgeTertiaryFill = "all";
let edgeUnserved = "all";
let edgeLeftoverOnly = "all";
let edgeWinnerAllocated = "all";
let edgeUncoveredLeftover = "all";
// Loading a saved workspace assigns the display settings above.
let savedRooms = loadWorkspace();
let lastRemovedBuyer = null;
let saveTimer;
let importSequence = 0;
let offerComparisonSequence = 0;
let scenarioRevision = 0;
let contingencyRuns = [];
let comparedRoom = null;
let comparisonTimer;
let planFileSequence = 0;
renderEditor();
refresh();
bindStaticEvents();
renderWorkspace();
updateActiveCounts();

function loadWorkspace() {
  try {
    const raw = localStorage.getItem(WORKSPACE_KEY);
    if (!raw) return [];
    const workspace = validateWorkspace(JSON.parse(raw));
    offerFulfillmentFilter = workspace.fulfillmentFilter;
    hideExcludedBuyers = workspace.hideExcludedBuyers;
    hideUnwinnableOffers = workspace.hideUnwinnableOffers;
    hideCoveredLeftoverRows = workspace.hideCoveredLeftoverRows;
    hideTertiaryLeftoverRow = workspace.hideTertiaryLeftoverRow;
    hideLeftoverFillRow = workspace.hideLeftoverFillRow;
    hideZeroRemainingCapacityOffers = workspace.hideZeroRemainingCapacityOffers;
    hideOffersWithRemainingCapacity = workspace.hideOffersWithRemainingCapacity;
    hideFullyFilledBuyers = workspace.hideFullyFilledBuyers;
    hideBuyersWithLeftover = workspace.hideBuyersWithLeftover;
    hideUnservedBuyers = workspace.hideUnservedBuyers;
    hideLeftoverOnlyBuyers = workspace.hideLeftoverOnlyBuyers;
    hideWinnerAllocatedBuyers = workspace.hideWinnerAllocatedBuyers;
    hideBuyersFilledByLeftoverFill = workspace.hideBuyersFilledByLeftoverFill;
    edgeLeftoverFill = workspace.edgeLeftoverFill;
    edgeTertiaryFill = workspace.edgeTertiaryFill;
    edgeUnserved = workspace.edgeUnserved;
    edgeLeftoverOnly = workspace.edgeLeftoverOnly;
    edgeWinnerAllocated = workspace.edgeWinnerAllocated;
    edgeUncoveredLeftover = workspace.edgeUncoveredLeftover;
    return workspace.rooms;
  } catch (error) {
    workspaceReadFailed = true;
    queueMicrotask(() => setStatus(`Saved rooms could not be opened: ${messageOf(error)} Export your current room before closing.`));
    return [];
  }
}

function renderWorkspace() {
  const picker = document.querySelector("#saved-rooms");
  picker.replaceChildren(...savedRooms.map((room, index) => {
    const option = document.createElement("option");
    option.value = String(index);
    option.textContent = `${index + 1}. ${room.title}`;
    return option;
  }));
  picker.disabled = savedRooms.length === 0;
  document.querySelector("#load-room").disabled = savedRooms.length === 0;
  document.querySelector("#delete-room").disabled = savedRooms.length === 0;
  document.querySelector("#save-room").disabled = workspaceReadFailed || savedRooms.length >= 12;
  const duplicateRoomButton = document.querySelector("#duplicate-room");
  if (duplicateRoomButton) duplicateRoomButton.disabled = workspaceReadFailed || savedRooms.length >= 12;
  for (const id of ["compare-room-a", "compare-room-b"]) {
    const select = document.querySelector(`#${id}`);
    if (!select) continue;
    select.replaceChildren(...savedRooms.map((room, index) => {
      const option = document.createElement("option");
      option.value = String(index);
      option.textContent = `${index + 1}. ${room.title}`;
      return option;
    }));
    select.disabled = savedRooms.length < 2;
  }
  const selectB = document.querySelector("#compare-room-b");
  if (selectB && savedRooms.length > 1 && selectB.value === document.querySelector("#compare-room-a")?.value) {
    selectB.value = "1";
  }
  const compareThree = document.querySelector("#compare-three");
  if (compareThree) compareThree.disabled = savedRooms.length < 2;
}

function writeWorkspace(rooms) {
  const clean = validateWorkspace({ version: 1, rooms, fulfillmentFilter: offerFulfillmentFilter, hideExcludedBuyers, hideUnwinnableOffers, hideCoveredLeftoverRows, hideTertiaryLeftoverRow, hideLeftoverFillRow, hideZeroRemainingCapacityOffers, hideOffersWithRemainingCapacity, hideFullyFilledBuyers, hideBuyersWithLeftover, hideUnservedBuyers, hideLeftoverOnlyBuyers, hideWinnerAllocatedBuyers, hideBuyersFilledByLeftoverFill, edgeLeftoverFill, edgeTertiaryFill, edgeUnserved, edgeLeftoverOnly, edgeWinnerAllocated, edgeUncoveredLeftover });
  localStorage.setItem(WORKSPACE_KEY, JSON.stringify(clean));
  return clean.rooms;
}

function replaceSavedRooms(rooms) {
  savedRooms = writeWorkspace(rooms);
  renderWorkspace();
}

function persistWorkspaceDisplaySettings() {
  if (workspaceReadFailed) return;
  try {
    // Rebuilding the snapshot selectors would reset the load, delete and comparison targets.
    writeWorkspace(savedRooms);
  } catch (error) {
    setStatus(`Could not save display settings: ${messageOf(error)}`);
  }
}

function persistFulfillmentFilter() {
  persistWorkspaceDisplaySettings();
}

function loadInitialScenario() {
  const hashValue = window.location.hash.startsWith("#scenario=") ? window.location.hash.slice(10) : "";
  let shareFailed = false;
  if (hashValue) {
    try {
      return decodeScenario(hashValue);
    } catch (error) {
      shareFailed = true;
      queueMicrotask(() => setStatus(`Share link could not be opened: ${messageOf(error)}`));
    }
  }
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return clonePreset();
    let parsed;
    try {
      parsed = JSON.parse(stored);
    } catch (error) {
      throw new ScenarioError(`the saved JSON is not valid${appJsonSyntaxHint(error)}.`);
    }
    return validateScenario(parsed);
  } catch (error) {
    if (!shareFailed) {
      queueMicrotask(() => setStatus(`Saved room could not be restored: ${messageOf(error)} Starting from the neighbourhood example.`));
    }
    scenarioReadFailed = true;
    return clonePreset();
  }
}

function bindStaticEvents() {
  document.querySelector("#buyer-report").addEventListener("click", () => {
    try {
      downloadFile(createBuyerCsv(scenario, inspectedOfferId), "common-cart-private-buyer-report.csv", "text/csv;charset=utf-8");
      setStatus("Private buyer report exported for the inspected offer (organizer private). It contains labels and individual allocations. This is not a merchant export.", true);
    } catch (error) { setStatus(`Report failed: ${messageOf(error)}`); }
  });
  document.querySelector("#organizer-briefing").addEventListener("click", () => {
    try {
      downloadFile(createOrganizerBriefing(scenario), "common-cart-organizer-briefing.md", "text/markdown;charset=utf-8");
      setStatus("Organizer briefing exported. It uses aggregates only and omits private buyer rows.", true);
    } catch (error) { setStatus(`Briefing failed: ${messageOf(error)}`); }
  });
  document.querySelector("#merchant-report").addEventListener("click", () => {
    try {
      downloadFile(`${JSON.stringify(createMerchantReport(scenario), null, 2)}\n`, "common-cart-merchant-report.json", "application/json");
      setStatus("Aggregate merchant report exported. It omits buyer labels, budgets, IDs, and individual allocations.", true);
    } catch (error) { setStatus(`Report failed: ${messageOf(error)}`); }
  });
  document.querySelector("#merchant-residual-report").addEventListener("click", () => {
    try {
      downloadFile(`${JSON.stringify(createMerchantResidualReport(scenario), null, 2)}\n`, "common-cart-residual-coverage.json", "application/json");
      setStatus("Residual coverage exported as aggregates. Buyer IDs and labels are omitted. This is not a dual checkout.", true);
    } catch (error) { setStatus(`Report failed: ${messageOf(error)}`); }
  });
  bindPurchaseLimits();
  document.querySelector("#export-multi-merchant-plan").addEventListener("click", () => {
    try {
      downloadFile(`${JSON.stringify(planPurchases(scenario), null, 2)}\n`, "common-cart-multi-merchant-plan.json", "application/json");
      setStatus("Multi-merchant plan exported (organizer private). It contains buyer IDs and allocations. This is not a merchant export.", true);
    } catch (error) { setStatus(`Plan export failed: ${messageOf(error)}`); }
  });
  document.querySelector("#export-multi-merchant-csv").addEventListener("click", () => {
    try {
      downloadFile(multiMerchantPlanCsv(scenario), "common-cart-multi-merchant-plan.csv", "text/csv;charset=utf-8");
      setStatus("Multi-merchant plan CSV exported (organizer private). It contains buyer labels. This is not a merchant export.", true);
    } catch (error) { setStatus(`Plan export failed: ${messageOf(error)}`); }
  });
  document.querySelector("#export-merchant-plan-summary").addEventListener("click", () => {
    try {
      downloadFile(`${JSON.stringify(createMerchantPlanReport(planPurchases(scenario), scenario), null, 2)}\n`, "common-cart-merchant-plan-summary.json", "application/json");
      setStatus("Merchant plan summary exported. Per-merchant aggregates only; buyer IDs, labels, and allocations are omitted.", true);
    } catch (error) { setStatus(`Plan export failed: ${messageOf(error)}`); }
  });
  document.querySelector("#contingency-type").addEventListener("change", renderContingencyOffers);
  document.querySelector("#run-contingency").addEventListener("click", () => {
    try {
      const result = planContingency(scenario, contingencyExperimentFromBuilder());
      contingencyRuns = [result];
      renderContingencyResults();
      setStatus("Contingency experiment complete. Identical demand, one declared supplier change.", true);
    } catch (error) { setStatus(`Contingency failed: ${messageOf(error)}`); }
  });
  document.querySelector("#run-standard-contingencies").addEventListener("click", () => {
    try {
      contingencyRuns = standardContingencySet(scenario).flatMap(({ experiments }) =>
        experiments.map((experiment) => planContingency(scenario, experiment)));
      renderContingencyResults();
      setStatus(contingencyRuns.length
        ? `Withdrew each planned merchant in turn: ${contingencyRuns.length} experiment${contingencyRuns.length === 1 ? "" : "s"}.`
        : "The baseline plan uses no merchant, so there is nothing to withdraw.", true);
    } catch (error) { setStatus(`Contingency failed: ${messageOf(error)}`); }
  });
  document.querySelector("#export-contingency-plan").addEventListener("click", () => {
    try {
      if (!contingencyRuns.length) throw new Error("Run an experiment before exporting.");
      downloadFile(`${JSON.stringify({ format: "common-cart-contingency", version: 1, scenario, runs: contingencyRuns }, null, 2)}\n`, "common-cart-contingency.json", "application/json");
      setStatus("Contingency experiments exported (organizer private). They contain buyer labels for lost and newly feasible orders.", true);
    } catch (error) { setStatus(`Contingency export failed: ${messageOf(error)}`); }
  });
  document.querySelector("#export-merchant-contingency-summary").addEventListener("click", () => {
    try {
      if (!contingencyRuns.length) throw new Error("Run an experiment before exporting.");
      const summaries = contingencyRuns.map((result) => createMerchantContingencyReport(scenario, result.experiment));
      downloadFile(`${JSON.stringify(summaries, null, 2)}\n`, "common-cart-merchant-contingency-summary.json", "application/json");
      setStatus("Merchant contingency summary exported. Aggregate deltas only; buyer records are omitted.", true);
    } catch (error) { setStatus(`Contingency export failed: ${messageOf(error)}`); }
  });
  for (const side of ["left", "right"]) {
    document.querySelector("#compare-offer-json-" + side).addEventListener("change", clearOfferComparison);
  }
  document.querySelector("#compare-offer-identity").addEventListener("click", compareOfferIdentityFiles);
  document.querySelector("#heatmap-csv").addEventListener("click", () => {
    try {
      downloadFile(createDeliveryHeatmapCsv(scenario), "common-cart-delivery-heatmap.csv", "text/csv;charset=utf-8");
      setStatus("Delivery heatmap CSV exported. It contains aggregate deadline buckets only.", true);
    } catch (error) { setStatus(`Heatmap export failed: ${messageOf(error)}`); }
  });
  document.querySelector("#overlap-csv").addEventListener("click", () => {
    try {
      const csv = createVariantOverlapCsv(scenario);
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(csv).then(
          () => setStatus("Overlap CSV copied. It contains buyer counts only, with formula-like text escaped.", true),
          () => {
            downloadFile(csv, "common-cart-variant-overlap.csv", "text/csv;charset=utf-8");
            setStatus("Clipboard was blocked, so the overlap CSV was downloaded instead. Counts only.", true);
          }
        );
        return;
      }
      downloadFile(csv, "common-cart-variant-overlap.csv", "text/csv;charset=utf-8");
      setStatus("Overlap CSV downloaded. It contains buyer counts only.", true);
    } catch (error) { setStatus(`Overlap copy failed: ${messageOf(error)}`); }
  });
  document.querySelector("#overlap-markdown").addEventListener("click", () => {
    try {
      copyTextWithFallback(
        createVariantOverlapMarkdown(scenario),
        "Overlap Markdown copied. It contains buyer counts only. Labels, IDs, budgets, and allocations are omitted.",
        "Clipboard was blocked. Overlap Markdown is in the textarea. Counts only. Labels, IDs, budgets, and allocations are omitted."
      );
    } catch (error) { setStatus(`Overlap Markdown copy failed: ${messageOf(error)}`); }
  });
  document.querySelector("#copy-winner-aggregates").addEventListener("click", () => {
    try {
      const markdown = createWinnerAggregatesMarkdown(scenario);
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(markdown).then(
          () => setStatus("Winner aggregates copied as Markdown. Counts and totals only. Buyer labels, IDs, budgets, and allocations are omitted.", true),
          () => {
            downloadFile(markdown, "common-cart-winner-aggregates.md", "text/markdown;charset=utf-8");
            setStatus("Clipboard was blocked, so winner aggregates were downloaded instead. Aggregates only.", true);
          }
        );
        return;
      }
      downloadFile(markdown, "common-cart-winner-aggregates.md", "text/markdown;charset=utf-8");
      setStatus("Winner aggregates downloaded as Markdown. Counts and totals only.", true);
    } catch (error) { setStatus(`Winner copy failed: ${messageOf(error)}`); }
  });
  document.querySelector("#copy-leftover-coverage").addEventListener("click", copyLeftoverCoverage);
  document.querySelector("#copy-leftover-fill-evidence").addEventListener("click", copyLeftoverFillEvidence);
  document.querySelector("#copy-uncovered-leftover-evidence").addEventListener("click", copyUncoveredLeftoverEvidence);
  document.querySelector("#copy-leftover-only-evidence").addEventListener("click", copyLeftoverOnlyEvidence);
  document.querySelector("#copy-tertiary-fill-evidence").addEventListener("click", copyTertiaryFillEvidence);
  document.querySelector("#copy-winning-offer-evidence").addEventListener("click", copyWinningOfferEvidence);
  document.querySelector("#copy-winner-inspector").addEventListener("click", () => {
    try {
      copyTextWithFallback(
        createWinnerInspectorSummaryMarkdown(scenario),
        "Winner inspector summary copied as organizer-private Markdown. Winning offer label, leftover counts, and residual coverage. Buyer identities omitted.",
        "Clipboard was blocked. Organizer-private winner inspector Markdown is in the textarea. Buyer identities omitted."
      );
    } catch (error) { setStatus(`Winner inspector copy failed: ${messageOf(error)}`); }
  });
  document.querySelector("#copy-exclusion-counts").addEventListener("click", () => {
    try {
      const markdown = createExclusionCountsMarkdown(scenario, inspectedOfferId);
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(markdown).then(
          () => setStatus("Exclusion counts copied as Markdown. Reason counts only. Labels, IDs, budgets, and allocations are omitted.", true),
          () => {
            downloadFile(markdown, "common-cart-exclusion-counts.md", "text/markdown;charset=utf-8");
            setStatus("Clipboard was blocked, so exclusion counts were downloaded instead. Counts only.", true);
          }
        );
        return;
      }
      downloadFile(markdown, "common-cart-exclusion-counts.md", "text/markdown;charset=utf-8");
      setStatus("Exclusion counts downloaded as Markdown. Counts only.", true);
    } catch (error) { setStatus(`Exclusion copy failed: ${messageOf(error)}`); }
  });
  document.querySelector("#pin-baseline").addEventListener("click", () => {
    try { baseline = validateScenario(scenario); renderComparison(); setStatus("Baseline pinned for this session.", true); }
    catch (error) { setStatus(messageOf(error)); }
  });
  document.querySelector("#clear-baseline").addEventListener("click", () => {
    baseline = null; renderComparison();
  });
  document.querySelector("#compare-three").addEventListener("click", () => {
    try {
      const first = savedRooms[Number(document.querySelector("#compare-room-a").value)];
      const second = savedRooms[Number(document.querySelector("#compare-room-b").value)];
      if (!first || !second) return setStatus("Save at least two snapshots to compare three rooms.");
      const comparison = compareThreeRooms(scenario, first, second);
      renderThreeRoomComparison(comparison);
      setStatus("Compared the open room with two snapshots. Totals are not savings.", true);
    } catch (error) { setStatus(messageOf(error)); }
  });
  document.querySelector("#save-room").addEventListener("click", () => {
    try {
      replaceSavedRooms([...savedRooms, validateScenario(scenario)]);
      document.querySelector("#saved-rooms").value = String(savedRooms.length - 1);
      setStatus("Named snapshot saved locally. Later edits do not alter it.", true);
    } catch (error) { setStatus(`Could not save snapshot: ${messageOf(error)}`); }
  });
  document.querySelector("#duplicate-room").addEventListener("click", () => {
    try {
      const copy = duplicateRoom(scenario, savedRooms.map((room) => room.title));
      replaceSavedRooms([...savedRooms, copy]);
      document.querySelector("#saved-rooms").value = String(savedRooms.length - 1);
      setStatus(`Duplicated this room as snapshot "${copy.title}". Compare uses the copy, not live edits.`, true);
    } catch (error) { setStatus(`Could not duplicate room: ${messageOf(error)}`); }
  });
  document.querySelector("#load-room").addEventListener("click", () => {
    if (!allowReplaceDraft()) return;
    const room = savedRooms[Number(document.querySelector("#saved-rooms").value)];
    if (!room) return;
    scenario = validateScenario(room);
    renderReplacedRoom();
    setStatus("Saved snapshot loaded. Undo returns to the previous valid room.", true);
  });
  document.querySelector("#delete-room").addEventListener("click", () => {
    const index = Number(document.querySelector("#saved-rooms").value);
    if (!savedRooms[index] || !window.confirm(`Delete saved snapshot "${savedRooms[index].title}"? The open room stays available.`)) return;
    try { replaceSavedRooms(savedRooms.filter((_, i) => i !== index)); setStatus("Saved snapshot deleted.", true); }
    catch (error) { setStatus(`Could not delete snapshot: ${messageOf(error)}`); }
  });
  document.querySelector("#show-coach").addEventListener("click", () => openCoach());
  const coachDialog = document.querySelector("#coach-dialog");
  coachDialog.addEventListener("keydown", (event) => {
    if (event.key === "Escape") coachDialog.close("dismiss");
  });
  document.querySelector("#show-shortcuts").addEventListener("click", openShortcutHelp);
  document.querySelector("#undo-button").addEventListener("click", () => restoreHistory(false));
  document.querySelector("#redo-button").addEventListener("click", () => restoreHistory(true));
  elements.title.addEventListener("input", (event) => updateRoot("title", event.target.value));
  elements.currency.addEventListener("input", (event) => updateRoot("currency", event.target.value.toUpperCase()));
  elements.inspector.addEventListener("change", () => {
    inspectedOfferId = elements.inspector.value;
    try { renderInspector(evaluateMarket(scenario)); } catch { /* Invalid edits already have a visible message. */ }
    applyBuyerDisplayFilters();
  });

  document.querySelectorAll("[data-preset]").forEach((button) => {
    button.addEventListener("click", () => {
      if (!allowReplaceDraft()) return;
      scenario = clonePreset(button.dataset.preset);
      inspectedOfferId = scenario.offers[0]?.id ?? "";
      document.querySelectorAll("[data-preset]").forEach((entry) => entry.classList.toggle("active", entry === button));
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
      renderReplacedRoom();
      setStatus(`${button.textContent} example loaded.`, true);
    });
  });

  document.querySelector("#restore-removed-buyer").addEventListener("click", () => {
    try {
      if (!lastRemovedBuyer) return setStatus("No buyer was removed in this session.");
      scenario = restoreRemovedBuyer(scenario, lastRemovedBuyer);
      buyerSortPreviewIds = null;
      renderEditor();
      refresh();
      focusNewEntry(elements.buyerRows, "Last removed buyer restored. Undo returns to the list without that buyer.");
    } catch (error) {
      setStatus(messageOf(error));
    }
  });

  document.querySelector("#add-buyer").addEventListener("click", () => {
    if (scenario.buyers.length >= 40) return setStatus("Local matching cap: a room can have at most 40 buyers. That is not a server quota.");
    const next = nextId(scenario.buyers, "B");
    scenario.buyers.push({
      id: next,
      label: `Buyer ${scenario.buyers.length + 1}`,
      category: scenario.buyers[0]?.category ?? scenario.offers[0]?.category ?? "Product",
      quantity: 1,
      maxUnitPrice: 100,
      latestDeliveryDays: 7,
      allowedVariants: [scenario.offers[0]?.variant ?? "Standard"]
    });
    buyerSortPreviewIds = null;
    renderEditor();
    refresh();
    focusNewEntry(elements.buyerRows);
  });

  document.querySelector("#restore-neighbourhood").addEventListener("click", () => {
    if (!allowReplaceDraft()) return;
    scenario = clonePreset("neighbourhood");
    inspectedOfferId = scenario.offers[0]?.id ?? "";
    document.querySelectorAll("[data-preset]").forEach((entry) => entry.classList.toggle("active", entry.dataset.preset === "neighbourhood"));
    window.history.replaceState(null, "", window.location.pathname + window.location.search);
    renderReplacedRoom();
    setStatus("Neighbourhood example restored. Undo returns to the empty buyer room.", true);
    focusVisibleRow(elements.buyerRows, "#buyer-variant-filter");
  });

  document.querySelector("#restore-example-offers").addEventListener("click", () => {
    if (!allowReplaceDraft()) return;
    try {
      scenario = restoreExampleOffers(scenario, "neighbourhood");
      inspectedOfferId = scenario.offers[0]?.id ?? "";
      offerSortPreviewIds = null;
      renderEditor();
      refresh();
      setStatus("Example offers restored. Buyers were left unchanged. Undo returns to the empty offer list.", true);
      focusVisibleRow(elements.offerRows, "#offer-fulfillment-filter");
    } catch (error) {
      setStatus(messageOf(error));
    }
  });

  document.querySelector("#add-offer").addEventListener("click", () => {
    if (scenario.offers.length >= 40) return setStatus("Local matching cap: a room can have at most 40 offers. That is not a server quota.");
    const next = nextId(scenario.offers, "O");
    scenario.offers.push({
      id: next,
      merchant: `Merchant ${scenario.offers.length + 1}`,
      category: scenario.buyers[0]?.category ?? "Product",
      variant: scenario.buyers[0]?.allowedVariants[0] ?? "Standard",
      unitPrice: 80,
      minimumUnits: 5,
      deliveryDays: 7,
      capacity: 20,
      shippingPerBuyer: 0,
      fulfillment: "shipping"
    });
    inspectedOfferId = next;
    offerSortPreviewIds = null;
    renderEditor();
    refresh();
    focusNewEntry(elements.offerRows);
  });

  document.querySelector("#import-button").addEventListener("click", () => elements.importFile.click());
  elements.importFile.addEventListener("change", importScenario);
  document.querySelector("#import-buyers").addEventListener("click", () => document.querySelector("#import-buyers-file").click());
  document.querySelector("#buyer-csv-template").addEventListener("click", () => {
    downloadFile(buyerCsvTemplate(), "common-cart-buyers-template.csv", "text/csv;charset=utf-8");
    setStatus("Buyer CSV template downloaded. Fill the header row, then import.", true);
  });
  document.querySelector("#export-buyers-csv").addEventListener("click", () => {
    try {
      downloadFile(createOrganizerBuyerCsv(scenario), "common-cart-organizer-buyers.csv", "text/csv;charset=utf-8");
      setStatus("Organizer buyer CSV exported. Private labels and budgets are included. This is not a merchant export. Formula-like text is escaped.", true);
    } catch (error) {
      setStatus(`Organizer buyer CSV export failed: ${messageOf(error)}`);
    }
  });
  document.querySelector("#import-buyers-file").addEventListener("change", importBuyersCsv);
  document.querySelector("#paste-buyers-apply").addEventListener("click", pasteBuyersTable);
  const showBuyerSortPreview = () => {
    try {
      const mode = document.querySelector("#buyer-sort-mode").value;
      const preview = previewBuyerSort(scenario, mode);
      buyerSortPreviewIds = preview.map((buyer) => buyer.id);
      renderEditor();
      setStatus(mode === "quantity"
        ? "Previewing quantity high to low. Saved order is unchanged until you apply the sort."
        : "Previewing labels A to Z. Saved order is unchanged until you apply the sort.", true);
    } catch (error) {
      setStatus(messageOf(error));
    }
  };
  document.querySelector("#preview-buyer-sort").addEventListener("click", showBuyerSortPreview);
  document.querySelector("#buyer-sort-mode").addEventListener("change", () => {
    if (buyerSortPreviewIds) showBuyerSortPreview();
  });
  document.querySelector("#apply-buyer-sort").addEventListener("click", () => {
    try {
      const mode = document.querySelector("#buyer-sort-mode").value;
      const sorted = applyBuyerSort(scenario, mode);
      const unchanged = sorted.buyers.every((row, index) => row.id === scenario.buyers[index].id);
      buyerSortPreviewIds = null;
      scenario = sorted;
      renderEditor();
      if (unchanged) return setStatus("Buyer list is already in this order. No undo step added.", true);
      refresh();
      setStatus("Buyer list order applied. Undo restores the previous saved order. IDs are unchanged.", true);
    } catch (error) {
      setStatus(messageOf(error));
    }
  });
  const showOfferSortPreview = () => {
    try {
      const mode = document.querySelector("#offer-sort-mode").value;
      const preview = previewOfferSort(scenario, mode);
      offerSortPreviewIds = preview.map((offer) => offer.id);
      renderEditor();
      setStatus(mode === "capacity"
        ? "Previewing capacity high to low. Saved order is unchanged until you apply the sort."
        : "Previewing unit price low to high. Saved order is unchanged until you apply the sort.", true);
    } catch (error) {
      setStatus(messageOf(error));
    }
  };
  document.querySelector("#preview-offer-sort").addEventListener("click", showOfferSortPreview);
  document.querySelector("#offer-sort-mode").addEventListener("change", () => {
    if (offerSortPreviewIds) showOfferSortPreview();
  });
  document.querySelector("#apply-offer-sort").addEventListener("click", () => {
    try {
      const mode = document.querySelector("#offer-sort-mode").value;
      const sorted = applyOfferSort(scenario, mode);
      const unchanged = sorted.offers.every((row, index) => row.id === scenario.offers[index].id);
      offerSortPreviewIds = null;
      scenario = sorted;
      renderEditor();
      if (unchanged) return setStatus("Offer list is already in this order. No undo step added.", true);
      refresh();
      setStatus("Offer list order applied. Undo restores the previous saved order. IDs are unchanged.", true);
    } catch (error) {
      setStatus(messageOf(error));
    }
  });
  document.querySelector("#import-offers").addEventListener("click", () => document.querySelector("#import-offers-file").click());
  document.querySelector("#offer-csv-template").addEventListener("click", () => {
    downloadFile(offerCsvTemplate(), "common-cart-offers-template.csv", "text/csv;charset=utf-8");
    setStatus("Offer CSV template downloaded. Fill name, capacity, unit price, shipping, fulfillment, and variants, then import.", true);
  });
  document.querySelector("#export-offers-csv").addEventListener("click", () => {
    try {
      downloadFile(createOfferCsv(scenario), "common-cart-offers.csv", "text/csv;charset=utf-8");
      setStatus("Offer CSV exported with every offer term, including category, minimum, delivery, price tiers and offer ID, so it imports back unchanged. Formula-like text is escaped. Buyer labels, IDs, budgets, and allocations are omitted.", true);
    } catch (error) {
      setStatus(`Offer CSV export failed: ${messageOf(error)}`);
    }
  });
  document.querySelector("#import-offers-file").addEventListener("change", importOffersCsv);
  document.querySelector("#offer-fulfillment-filter").addEventListener("change", (event) => {
    offerFulfillmentFilter = event.target.value;
    persistFulfillmentFilter();
    try {
      const { shown, error } = applyOfferFulfillmentFilter();
      if (error) return setStatus(messageOf(error));
      setStatus(`Showing ${shown} of ${scenario.offers.length} offers. Saved offers and matching stay unchanged. The last fulfillment filter is kept in this browser.`, true);
    } catch (error) {
      setStatus(messageOf(error));
    }
  });
  document.querySelector("#hide-unwinnable-offers").addEventListener("change", (event) => {
    hideUnwinnableOffers = event.target.checked;
    persistWorkspaceDisplaySettings();
    try {
      applyOfferFulfillmentFilter();
      setStatus(hideUnwinnableOffers
        ? "Hiding offers that cannot currently win. Display only. Saved offers and matching stay unchanged. Merchant views still show counts only."
        : "Showing locked and zero-unlock offers again. Saved offers and matching stay unchanged.", true);
    } catch (error) {
      setStatus(messageOf(error));
    }
  });
  document.querySelector("#restore-unwinnable-offers").addEventListener("click", () => {
    hideUnwinnableOffers = false;
    persistWorkspaceDisplaySettings();
    const hideControl = document.querySelector("#hide-unwinnable-offers");
    if (hideControl) hideControl.checked = false;
    try {
      applyOfferFulfillmentFilter();
      setStatus("Restored unwinnable offers on screen. Saved offers and matching stay unchanged. Merchant views still show counts only.", true);
    } catch (error) {
      setStatus(messageOf(error));
    }
  });
  document.querySelector("#hide-zero-remaining-capacity-offers").addEventListener("change", (event) => {
    hideZeroRemainingCapacityOffers = event.target.checked;
    persistWorkspaceDisplaySettings();
    try {
      applyOfferFulfillmentFilter();
      setStatus(hideZeroRemainingCapacityOffers
        ? "Hiding offers with no remaining capacity after the winner. Display only. Saved offers and matching stay unchanged. Merchant views still show counts only."
        : "Showing zero remaining-capacity offers again. Saved offers and matching stay unchanged.", true);
    } catch (error) {
      setStatus(messageOf(error));
    }
  });
  document.querySelector("#restore-zero-remaining-capacity-offers").addEventListener("click", () => {
    hideZeroRemainingCapacityOffers = false;
    persistWorkspaceDisplaySettings();
    const hideControl = document.querySelector("#hide-zero-remaining-capacity-offers");
    if (hideControl) hideControl.checked = false;
    try {
      applyOfferFulfillmentFilter();
      setStatus("Restored remaining-capacity offers on screen. Saved offers and matching stay unchanged. Merchant views still show counts only.", true);
    } catch (error) {
      setStatus(messageOf(error));
    }
  });
  document.querySelector("#hide-offers-with-remaining-capacity").addEventListener("change", (event) => {
    hideOffersWithRemainingCapacity = event.target.checked;
    persistWorkspaceDisplaySettings();
    try {
      applyOfferFulfillmentFilter();
      setStatus(hideOffersWithRemainingCapacity
        ? "Hiding offers whose remaining capacity after the winner is greater than zero. Display only. Saved offers and matching stay unchanged. Merchant views still show counts only."
        : "Showing remaining-capacity-positive offers again. Saved offers and matching stay unchanged.", true);
    } catch (error) {
      setStatus(messageOf(error));
    }
  });
  document.querySelector("#restore-offers-with-remaining-capacity").addEventListener("click", () => {
    hideOffersWithRemainingCapacity = false;
    persistWorkspaceDisplaySettings();
    const hideControl = document.querySelector("#hide-offers-with-remaining-capacity");
    if (hideControl) hideControl.checked = false;
    try {
      applyOfferFulfillmentFilter();
      setStatus("Restored remaining-capacity-positive offers on screen. Saved offers and matching stay unchanged. Merchant views still show counts only.", true);
    } catch (error) {
      setStatus(messageOf(error));
    }
  });
  document.querySelector("#buyer-variant-filter").addEventListener("change", (event) => {
    buyerVariantFilter = event.target.value;
    try {
      const shown = applyBuyerDisplayFilters();
      setStatus(`Showing ${shown} of ${scenario.buyers.length} buyers. Saved buyers and matching are unchanged.`, true);
    } catch (error) {
      setStatus(messageOf(error));
    }
  });
  document.querySelector("#hide-excluded-buyers").addEventListener("change", (event) => {
    hideExcludedBuyers = event.target.checked;
    persistWorkspaceDisplaySettings();
    try {
      applyBuyerDisplayFilters();
      setStatus(hideExcludedBuyers
        ? "Hiding buyers excluded from the inspected offer. Display only. Saved buyers and matching stay unchanged. Merchant views still show counts only. The last hide choice is kept in this browser."
        : "Showing excluded buyers again. Saved buyers and matching stay unchanged. The last hide choice is kept in this browser.", true);
    } catch (error) {
      setStatus(messageOf(error));
    }
  });
  document.querySelector("#hide-fully-filled-buyers").addEventListener("change", (event) => {
    hideFullyFilledBuyers = event.target.checked;
    persistWorkspaceDisplaySettings();
    try {
      applyBuyerDisplayFilters();
      setStatus(hideFullyFilledBuyers
        ? "Hiding buyers with no leftover after the winner. Display only. Saved buyers and matching stay unchanged. Merchant views still show counts only. The last hide choice is kept in this browser."
        : "Showing fully filled buyers again. Saved buyers and matching stay unchanged. The last hide choice is kept in this browser.", true);
    } catch (error) {
      setStatus(messageOf(error));
    }
  });
  document.querySelector("#hide-buyers-with-leftover").addEventListener("change", (event) => {
    hideBuyersWithLeftover = event.target.checked;
    persistWorkspaceDisplaySettings();
    try {
      applyBuyerDisplayFilters();
      setStatus(hideBuyersWithLeftover
        ? "Hiding buyers that still have leftover after the winner. Display only. Saved buyers and matching stay unchanged. Merchant views still show counts only. The last hide choice is kept in this browser."
        : "Showing buyers with leftover again. Saved buyers and matching stay unchanged. The last hide choice is kept in this browser.", true);
    } catch (error) {
      setStatus(messageOf(error));
    }
  });
  document.querySelector("#hide-unserved-buyers").addEventListener("change", (event) => {
    hideUnservedBuyers = event.target.checked;
    persistWorkspaceDisplaySettings();
    try {
      applyBuyerDisplayFilters();
      setStatus(hideUnservedBuyers
        ? "Hiding buyers with zero allocated units after the winner. Display only. Saved buyers and matching stay unchanged. Merchant views still show counts only. The last hide choice is kept in this browser."
        : "Showing unserved buyers again. Saved buyers and matching stay unchanged. The last hide choice is kept in this browser.", true);
    } catch (error) {
      setStatus(messageOf(error));
    }
  });
  document.querySelector("#hide-leftover-only-buyers").addEventListener("change", (event) => {
    hideLeftoverOnlyBuyers = event.target.checked;
    persistWorkspaceDisplaySettings();
    try {
      applyBuyerDisplayFilters();
      setStatus(hideLeftoverOnlyBuyers
        ? "Hiding leftover-only buyers. Display only. Saved buyers and matching stay unchanged. Merchant views still show counts only. The last hide choice is kept in this browser."
        : "Showing leftover-only buyers again. Saved buyers and matching stay unchanged. The last hide choice is kept in this browser.", true);
    } catch (error) {
      setStatus(messageOf(error));
    }
  });
  document.querySelector("#hide-winner-allocated-buyers").addEventListener("change", (event) => {
    hideWinnerAllocatedBuyers = event.target.checked;
    persistWorkspaceDisplaySettings();
    try {
      applyBuyerDisplayFilters();
      setStatus(hideWinnerAllocatedBuyers
        ? "Hiding buyers that received winner units. Display only. Leftover-only and unserved buyers stay visible. Saved buyers and matching stay unchanged. Merchant views still show counts only. The last hide choice is kept in this browser."
        : "Showing winner-allocated buyers again. Saved buyers and matching stay unchanged. The last hide choice is kept in this browser.", true);
    } catch (error) {
      setStatus(messageOf(error));
    }
  });
  document.querySelector("#hide-buyers-filled-by-leftover-fill").addEventListener("change", (event) => {
    hideBuyersFilledByLeftoverFill = event.target.checked;
    persistWorkspaceDisplaySettings();
    try {
      applyBuyerDisplayFilters();
      setStatus(hideBuyersFilledByLeftoverFill
        ? "Hiding buyers filled by leftover fill. Display only. Winner-allocated and unserved buyers stay visible. Saved buyers and matching stay unchanged. Merchant views still show counts only. The last hide choice is kept in this browser."
        : "Showing leftover-fill buyers again. Saved buyers and matching stay unchanged. The last hide choice is kept in this browser.", true);
    } catch (error) {
      setStatus(messageOf(error));
    }
  });
  const EDGE_ROW_LABELS = {
    "edge-leftover-fill": "leftover-fill",
    "edge-tertiary-fill": "tertiary-fill",
    "edge-unserved": "unserved",
    "edge-leftover-only": "leftover-only",
    "edge-winner-allocated": "winner-allocated",
    "edge-uncovered-leftover": "uncovered leftover"
  };
  function edgeRowStatus(id, value, shown) {
    const group = EDGE_ROW_LABELS[id] ?? "edge";
    if (value === "hide-first") return `Hiding the first ${group} buyer. Display only. Saved buyers and matching stay unchanged. Merchant views still show counts only. The last hide choice is kept in this browser.`;
    if (value === "hide-last") return `Hiding the last ${group} buyer. Display only. Saved buyers and matching stay unchanged. Merchant views still show counts only. The last hide choice is kept in this browser.`;
    if (value === "hide-first-last") return `Hiding the first and last ${group} buyers. Display only. Saved buyers and matching stay unchanged. Merchant views still show counts only. The last hide choice is kept in this browser.`;
    return `Showing ${shown} of ${scenario.buyers.length} buyers. Saved buyers and matching stay unchanged. The last hide choice is kept in this browser.`;
  }
  function bindEdgeRowSelect(id, assign) {
    document.querySelector(`#${id}`).addEventListener("change", (event) => {
      const value = EDGE_ROW_OPTIONS.includes(event.target.value) ? event.target.value : "all";
      assign(value);
      persistWorkspaceDisplaySettings();
      try {
        const shown = applyBuyerDisplayFilters();
        setStatus(edgeRowStatus(id, value, shown), true);
      } catch (error) {
        setStatus(messageOf(error));
      }
    });
  }
  bindEdgeRowSelect("edge-leftover-fill", (value) => { edgeLeftoverFill = value; });
  bindEdgeRowSelect("edge-tertiary-fill", (value) => { edgeTertiaryFill = value; });
  bindEdgeRowSelect("edge-unserved", (value) => { edgeUnserved = value; });
  bindEdgeRowSelect("edge-leftover-only", (value) => { edgeLeftoverOnly = value; });
  bindEdgeRowSelect("edge-winner-allocated", (value) => { edgeWinnerAllocated = value; });
  bindEdgeRowSelect("edge-uncovered-leftover", (value) => { edgeUncoveredLeftover = value; });

  document.querySelector("#hide-covered-leftover-rows").addEventListener("change", (event) => {
    hideCoveredLeftoverRows = event.target.checked;
    persistWorkspaceDisplaySettings();
    try {
      applyLeftoverCoverageDisplayFilter();
      setStatus(hideCoveredLeftoverRows
        ? "Hiding leftover coverage rows that are fully covered. Display only. Saved leftover matching stays unchanged. Merchant views still show counts only. The last hide choice is kept in this browser."
        : "Showing covered leftover rows again. Saved leftover matching stays unchanged. The last hide choice is kept in this browser.", true);
    } catch (error) {
      setStatus(messageOf(error));
    }
  });
  document.querySelector("#hide-tertiary-leftover-row").addEventListener("change", (event) => {
    hideTertiaryLeftoverRow = event.target.checked;
    persistWorkspaceDisplaySettings();
    try {
      applyLeftoverCoverageDisplayFilter();
      setStatus(hideTertiaryLeftoverRow
        ? "Hiding the tertiary leftover coverage row. Display only. Saved leftover matching stays unchanged. Merchant views still show counts only. The last hide choice is kept in this browser."
        : "Showing the tertiary leftover coverage row again. Saved leftover matching stays unchanged. The last hide choice is kept in this browser.", true);
    } catch (error) {
      setStatus(messageOf(error));
    }
  });
  document.querySelector("#hide-leftover-fill-row").addEventListener("change", (event) => {
    hideLeftoverFillRow = event.target.checked;
    persistWorkspaceDisplaySettings();
    try {
      applyLeftoverCoverageDisplayFilter();
      setStatus(hideLeftoverFillRow
        ? "Hiding the leftover fill coverage row. Display only. Saved leftover matching stays unchanged. Merchant views still show counts only. The last hide choice is kept in this browser."
        : "Showing the leftover fill coverage row again. Saved leftover matching stays unchanged. The last hide choice is kept in this browser.", true);
    } catch (error) {
      setStatus(messageOf(error));
    }
  });
  document.querySelector("#export-button").addEventListener("click", exportScenario);
  document.querySelector("#screenshot-mode").addEventListener("click", () => {
    screenshotMode = !screenshotMode;
    document.querySelector("#screenshot-mode").setAttribute("aria-pressed", String(screenshotMode));
    document.querySelector("#screenshot-mode").textContent = screenshotMode ? "Screenshot mode on" : "Screenshot mode";
    renderEditor();
    refresh();
    setStatus(screenshotMode
      ? "Screenshot mode replaces buyer labels in this view with Buyer 1, Buyer 2, and so on. The saved room is unchanged until you export redacted JSON."
      : "Screenshot mode off. Private labels are visible in the organizer view again.", true);
  });
  document.querySelector("#export-redacted").addEventListener("click", () => {
    try {
      const clean = redactBuyerLabels(scenario);
      downloadFile(`${JSON.stringify(clean, null, 2)}\n`, "common-cart-redacted.json", "application/json");
      setStatus("Redacted JSON exported. Buyer labels are Buyer 1 through N. IDs and constraints are unchanged.", true);
    } catch (error) {
      setStatus(`Redacted export failed: ${messageOf(error)}`);
    }
  });
  const shareButton = document.querySelector("#share-button");
  const shareRedactedButton = document.querySelector("#share-redacted-button");
  if (window.location.protocol === "file:") {
    shareButton.textContent = "Share via export";
    shareButton.addEventListener("click", () => setStatus("Use Export JSON to share a standalone scenario."));
    if (shareRedactedButton) {
      shareRedactedButton.textContent = "Share redacted via export";
      shareRedactedButton.addEventListener("click", () => setStatus("Use Export redacted JSON to share a standalone scenario with Buyer 1 through N labels."));
    }
  } else {
    shareButton.addEventListener("click", () => shareScenario(false));
    shareRedactedButton?.addEventListener("click", () => shareScenario(true));
  }
  document.querySelector("#reset-button").addEventListener("click", () => {
    if (!allowReplaceDraft()) return;
    if (scenarioReadFailed && !window.confirm("Replace the unreadable autosave with the example room? This removes its recovery data. Export any browser-storage recovery copy first.")) return;
    scenarioReadFailed = false;
    scenario = clonePreset();
    inspectedOfferId = scenario.offers[0]?.id ?? "";
    window.history.replaceState(null, "", window.location.pathname + window.location.search);
    document.querySelectorAll("[data-preset]").forEach((entry) => entry.classList.toggle("active", entry.dataset.preset === "neighbourhood"));
    renderReplacedRoom();
    setStatus("The local room was reset.", true);
  });

  const tabs = [...document.querySelectorAll('[role="tab"]')];
  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => activateTab(tab));
    tab.addEventListener("keydown", (event) => {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      const targetIndex = event.key === "Home" ? 0
        : event.key === "End" ? tabs.length - 1
          : (index + (event.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
      activateTab(tabs[targetIndex]);
      tabs[targetIndex].focus();
    });
  });

  window.addEventListener("resize", () => {
    try { drawChart(evaluateMarket(scenario)); } catch { /* Invalid edits already have a visible message. */ }
  });
  // A phone can close a hidden page without warning, before the save timer runs.
  const saveBeforeLeaving = () => { if (savedState === "pending" && !invalidDraft) saveNow(scenario); };
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") saveBeforeLeaving(); });
  window.addEventListener("pagehide", saveBeforeLeaving);
  window.addEventListener("beforeunload", event => {
    saveBeforeLeaving();
    if (invalidDraft || savedState === "failed" || savedState === "pending") {
      event.preventDefault(); event.returnValue = "";
    }
  });
  document.querySelector("#shortcut-help-close").addEventListener("click", () => document.querySelector("#shortcut-help").close());
  wireDisclosures();
  window.addEventListener("keydown", handleShortcut);
}

function isTypingTarget(target) {
  if (!(target instanceof Element)) return false;
  if (target.isContentEditable) return true;
  return Boolean(target.closest("input, textarea, select, [contenteditable='true']"));
}

function openShortcutHelp() {
  const dialog = document.querySelector("#shortcut-help");
  if (dialog.open) {
    dialog.close();
    return;
  }
  showDialog(dialog);
  document.querySelector("#shortcut-help-close")?.focus();
}

function handleShortcut(event) {
  if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
  const helpOpen = document.querySelector("#shortcut-help")?.open;
  const coachOpen = document.querySelector("#coach-dialog")?.open;
  if (event.key === "Escape") {
    document.querySelector("#shortcut-help")?.close();
    return;
  }
  if (isTypingTarget(event.target) && event.key !== "Escape") return;
  if (event.key === "?" || (event.shiftKey && event.key === "/")) {
    event.preventDefault();
    if (coachOpen) return;
    openShortcutHelp();
    return;
  }
  if (helpOpen || coachOpen) return;
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  if (key === "u") {
    event.preventDefault();
    if (!document.querySelector("#undo-button").disabled) restoreHistory(false);
    return;
  }
  if (key === "r") {
    event.preventDefault();
    if (!document.querySelector("#redo-button").disabled) restoreHistory(true);
    return;
  }
  if (key === "e") {
    event.preventDefault();
    exportScenario();
    return;
  }
  if (key === "n") {
    event.preventDefault();
    document.querySelector("#add-buyer").click();
    return;
  }
  if (key === "a") {
    event.preventDefault();
    const merchantTab = document.querySelector("#merchant-tab");
    if (merchantTab) activateTab(merchantTab);
    document.querySelector("#add-offer").click();
    return;
  }
  if (key === "m") {
    event.preventDefault();
    focusMerchantInspector();
    return;
  }
  if (key === "o") {
    event.preventDefault();
    focusOffersList();
    return;
  }
  if (key === "b") {
    event.preventDefault();
    focusBuyersList();
    return;
  }
  if (key === "w") {
    event.preventDefault();
    focusWinnerSummary();
    return;
  }
  if (key === "l") {
    event.preventDefault();
    focusResidualCoverage();
    return;
  }
  if (key === "p") {
    event.preventDefault();
    printLeftoverOnePager();
    return;
  }
  if (key === "v") {
    event.preventDefault();
    focusVariantOverlap();
    return;
  }
  if (key === "j") {
    event.preventDefault();
    focusUncoveredLeftover();
    return;
  }
  if (key === "d") {
    event.preventDefault();
    focusUncoveredLeftoverCoverageRow();
    return;
  }
  if (key === "s") {
    event.preventDefault();
    focusBuyerPaste();
    return;
  }
  if (key === "c") {
    event.preventDefault();
    copyLeftoverCoverage();
    return;
  }
  if (key === "t") {
    event.preventDefault();
    focusTertiaryLeftoverFill();
    return;
  }
  if (key === "f") {
    event.preventDefault();
    focusOfferFulfillmentFilter();
    return;
  }
  if (key === "h") {
    event.preventDefault();
    focusLeftoverHeadroom();
    return;
  }
  if (key === "k") {
    event.preventDefault();
    focusCartReview();
    return;
  }
  if (key === "g") {
    event.preventDefault();
    focusGroupHeadroom();
    return;
  }
  if (key === "i") {
    event.preventDefault();
    copyLeftoverHeadroom();
    return;
  }
  if (key === "q") {
    event.preventDefault();
    focusRequestedUnits();
    return;
  }
  if (key === "x") {
    event.preventDefault();
    focusPrivateBuyerReport();
    return;
  }
  if (key === "y") {
    event.preventDefault();
    copyLeftoverFillEvidence();
    return;
  }
  if (key === "z") {
    event.preventDefault();
    focusLeftoverFill();
    return;
  }
}

function focusBuyersList() {
  const buyerTab = document.querySelector("#buyer-tab");
  if (buyerTab) activateTab(buyerTab);
  focusTarget("#buyers-list");
}

function focusWinnerSummary() {
  const buyerTab = document.querySelector("#buyer-tab");
  if (buyerTab) activateTab(buyerTab);
  const summary = document.querySelector("#winner-summary");
  if (summary) {
    summary.focus();
    return;
  }
  focusTarget("#inspector-summary");
}

function focusResidualCoverage() {
  const buyerTab = document.querySelector("#buyer-tab");
  if (buyerTab) activateTab(buyerTab);
  focusTarget("#residual-title");
}

function focusLeftoverHeadroom() {
  const buyerTab = document.querySelector("#buyer-tab");
  if (buyerTab) activateTab(buyerTab);
  focusTarget("#leftover-headroom");
}

function focusGroupHeadroom() {
  focusTarget("#metric-savings");
}

function focusRequestedUnits() {
  focusTarget("#metric-units");
}

function focusPrivateBuyerReport() {
  const buyerTab = document.querySelector("#buyer-tab");
  if (buyerTab) activateTab(buyerTab);
  focusTarget("#buyer-report");
}

function focusCartReview() {
  const buyerTab = document.querySelector("#buyer-tab");
  if (buyerTab) activateTab(buyerTab);
  const panel = document.querySelector("#cart-review");
  if (panel && !panel.open) panel.open = true;
  panel?.querySelector("summary")?.focus();
}

function printLeftoverOnePager() {
  const buyerTab = document.querySelector("#buyer-tab");
  if (buyerTab) activateTab(buyerTab);
  document.body.classList.add("print-leftover");
  const cleanup = () => document.body.classList.remove("print-leftover");
  window.addEventListener("afterprint", cleanup, { once: true });
  window.print();
}

function focusVariantOverlap() {
  const merchantTab = document.querySelector("#merchant-tab");
  if (merchantTab) activateTab(merchantTab);
  focusTarget("#variant-overlap-region");
}

function focusUncoveredLeftover() {
  const buyerTab = document.querySelector("#buyer-tab");
  if (buyerTab) activateTab(buyerTab);
  const uncoveredBuyer = document.querySelector("#leftover-buyer-rows .leftover-uncovered");
  if (uncoveredBuyer) {
    uncoveredBuyer.focus();
    return;
  }
  const leftoverExists = document.querySelector("#leftover-buyer-rows tr") || document.querySelector("#uncovered-leftover.leftover-uncovered");
  if (leftoverExists) {
    focusTarget("#uncovered-leftover");
    return;
  }
  focusTarget("#residual-title");
}

function focusUncoveredLeftoverCoverageRow() {
  const buyerTab = document.querySelector("#buyer-tab");
  if (buyerTab) activateTab(buyerTab);
  const uncovered = [...document.querySelectorAll("#leftover-coverage-rows .leftover-uncovered")].find((row) => !row.hidden);
  if (uncovered) {
    uncovered.focus();
    return;
  }
  focusTarget("#residual-title");
}

function focusTertiaryLeftoverFill() {
  const buyerTab = document.querySelector("#buyer-tab");
  if (buyerTab) activateTab(buyerTab);
  let tertiary = false;
  try {
    tertiary = Boolean(computeResidualCoverage(scenario).tertiary);
  } catch {
    tertiary = false;
  }
  if (tertiary) {
    focusTarget("#tertiary-fill");
    return;
  }
  focusTarget("#residual-title");
}

function focusLeftoverFill() {
  const buyerTab = document.querySelector("#buyer-tab");
  if (buyerTab) activateTab(buyerTab);
  let leftoverFill = false;
  try {
    leftoverFill = Boolean(computeResidualCoverage(scenario).secondary);
  } catch {
    leftoverFill = false;
  }
  const row = document.querySelector("#leftover-fill");
  if (leftoverFill && row && !row.hidden) {
    row.focus();
    return;
  }
  focusTarget("#residual-title");
}

function focusBuyerPaste() {
  const buyerTab = document.querySelector("#buyer-tab");
  if (buyerTab) activateTab(buyerTab);
  focusTarget("#paste-buyers");
}

function focusOffersList() {
  const merchantTab = document.querySelector("#merchant-tab");
  if (merchantTab) activateTab(merchantTab);
  focusTarget("#offers-list");
}

function focusOfferFulfillmentFilter() {
  const merchantTab = document.querySelector("#merchant-tab");
  if (merchantTab) activateTab(merchantTab);
  focusTarget("#offer-fulfillment-filter");
}

function focusMerchantInspector() {
  const merchantTab = document.querySelector("#merchant-tab");
  const buyerTab = document.querySelector("#buyer-tab");
  if (merchantTab?.getAttribute("aria-selected") === "true") {
    focusTarget("#merchant-panel");
    return;
  }
  if (buyerTab) activateTab(buyerTab);
  focusTarget("#merchant-inspector-region");
}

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
  node?.focus();
}

function focusTarget(selector) {
  focusNode(document.querySelector(selector));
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

function wireDisclosures() {
  document.addEventListener("click", (event) => {
    const menu = event.target.closest?.("details.menu");
    closeMenus(menu);
    if (menu && event.target.closest(".menu-body button")) {
      menu.open = false;
      if (menu.contains(document.activeElement)) menu.querySelector("summary").focus();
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

// A closing dialog returns focus to the control that opened it. A command in a
// menu is hidden once the menu closes, so move to the menu itself first.
function showDialog(dialog) {
  const menu = document.activeElement?.closest?.("details.menu");
  if (menu) {
    menu.open = false;
    menu.querySelector("summary").focus();
  }
  if (typeof dialog.showModal === "function") dialog.showModal();
  else dialog.setAttribute("open", "");
}

function openCoach() {
  const dialog = document.querySelector("#coach-dialog");
  showDialog(dialog);
  document.querySelector("#coach-dismiss")?.focus();
}

function allowReplaceDraft() {
  return !invalidDraft || window.confirm("Discard the current invalid draft? Undo restores only the last valid room.");
}

function activateTab(active) {
  document.querySelectorAll('[role="tab"]').forEach((tab) => {
    const selected = tab === active;
    tab.setAttribute("aria-selected", String(selected));
    tab.tabIndex = selected ? 0 : -1;
    document.querySelector(`#${tab.getAttribute("aria-controls")}`).hidden = !selected;
  });
  if (active.id === "buyer-tab") requestAnimationFrame(() => {
    try { drawChart(evaluateMarket(scenario)); } catch { /* Invalid edits already have a visible message. */ }
  });
}

function renderEditor() {
  elements.title.value = scenario.title;
  elements.currency.value = scenario.currency;
  renderPurchaseLimits(scenario);
  if (buyerSortPreviewIds) {
    const current = new Set(scenario.buyers.map((buyer) => buyer.id));
    if (buyerSortPreviewIds.length !== scenario.buyers.length || buyerSortPreviewIds.some((id) => !current.has(id))) {
      buyerSortPreviewIds = null;
    }
  }
  const buyersForDisplay = buyerSortPreviewIds
    ? buyerSortPreviewIds.map((id) => scenario.buyers.find((buyer) => buyer.id === id)).filter(Boolean)
    : scenario.buyers;
  elements.buyerRows.replaceChildren(...buyersForDisplay.map(renderBuyerRow));
  if (scenario.buyers.length === 0) {
    setEmptyState(elements.buyerRows, 8, "No buyers are in this room.");
  }
  if (offerSortPreviewIds) {
    const current = new Set(scenario.offers.map((offer) => offer.id));
    if (offerSortPreviewIds.length !== scenario.offers.length || offerSortPreviewIds.some((id) => !current.has(id))) {
      offerSortPreviewIds = null;
    }
  }
  const offersForDisplay = offerSortPreviewIds
    ? offerSortPreviewIds.map((id) => scenario.offers.find((offer) => offer.id === id)).filter(Boolean)
    : scenario.offers;
  elements.offerRows.replaceChildren(...offersForDisplay.map(renderOfferRow));
  if (scenario.offers.length === 0) {
    setEmptyState(elements.offerRows, 10, "No offers are in this room.");
  }
  const recovery = document.querySelector("#empty-buyer-recovery");
  if (recovery) recovery.hidden = scenario.buyers.length > 0;
  const offerRecovery = document.querySelector("#empty-offer-recovery");
  if (offerRecovery) offerRecovery.hidden = scenario.offers.length > 0;
  const addBuyer = document.querySelector("#add-buyer");
  const addOffer = document.querySelector("#add-offer");
  addBuyer.disabled = scenario.buyers.length >= 40;
  addOffer.disabled = scenario.offers.length >= 40;
  addBuyer.title = addBuyer.disabled ? "Local matching cap: at most 40 buyers. Not a server quota." : "";
  addOffer.title = addOffer.disabled ? "Local matching cap: at most 40 offers. Not a server quota." : "";
  renderEntryCapWarning();
  const filterSelect = document.querySelector("#offer-fulfillment-filter");
  if (filterSelect) filterSelect.value = offerFulfillmentFilter;
  renderTierEditors();
  applyOfferFulfillmentFilter();
  populateBuyerVariantFilter();
  applyBuyerDisplayFilters();
  const hideExcluded = document.querySelector("#hide-excluded-buyers");
  if (hideExcluded) hideExcluded.checked = hideExcludedBuyers;
  const hideFullyFilled = document.querySelector("#hide-fully-filled-buyers");
  if (hideFullyFilled) hideFullyFilled.checked = hideFullyFilledBuyers;
  const hideLeftoverBuyers = document.querySelector("#hide-buyers-with-leftover");
  if (hideLeftoverBuyers) hideLeftoverBuyers.checked = hideBuyersWithLeftover;
  const hideUnserved = document.querySelector("#hide-unserved-buyers");
  if (hideUnserved) hideUnserved.checked = hideUnservedBuyers;
  const hideLeftoverOnly = document.querySelector("#hide-leftover-only-buyers");
  if (hideLeftoverOnly) hideLeftoverOnly.checked = hideLeftoverOnlyBuyers;
  const hideWinnerAllocated = document.querySelector("#hide-winner-allocated-buyers");
  if (hideWinnerAllocated) hideWinnerAllocated.checked = hideWinnerAllocatedBuyers;
  const hideLeftoverFillBuyers = document.querySelector("#hide-buyers-filled-by-leftover-fill");
  if (hideLeftoverFillBuyers) hideLeftoverFillBuyers.checked = hideBuyersFilledByLeftoverFill;
  for (const [id, value] of [["#edge-leftover-fill", edgeLeftoverFill], ["#edge-tertiary-fill", edgeTertiaryFill], ["#edge-unserved", edgeUnserved], ["#edge-leftover-only", edgeLeftoverOnly], ["#edge-winner-allocated", edgeWinnerAllocated], ["#edge-uncovered-leftover", edgeUncoveredLeftover]]) {
    const select = document.querySelector(id);
    if (select && EDGE_ROW_OPTIONS.includes(value)) select.value = value;
  }
  const restoreRemoved = document.querySelector("#restore-removed-buyer");
  if (restoreRemoved) {
    restoreRemoved.disabled = !lastRemovedBuyer || scenario.buyers.some((buyer) => buyer.id === lastRemovedBuyer.id);
    restoreRemoved.title = restoreRemoved.disabled
      ? lastRemovedBuyer
        ? "That buyer is already in the room."
        : "Remove a buyer this session to restore it here."
      : "Restore the buyer removed most recently in this session.";
  }
}

function renderEntryCapWarning() {
  const note = document.querySelector("#entry-cap-warning");
  if (!note) return;
  const buyersFull = scenario.buyers.length >= 40;
  const offersFull = scenario.offers.length >= 40;
  if (!buyersFull && !offersFull) {
    note.hidden = true;
    note.textContent = "";
    return;
  }
  note.hidden = false;
  if (buyersFull && offersFull) {
    note.textContent = "This room is at the local matching cap of 40 buyers and 40 offers. That bound keeps the exact allocator responsive. It is not a server quota.";
    return;
  }
  note.textContent = buyersFull
    ? "This room is at the local matching cap of 40 buyers. That bound keeps the exact allocator responsive. It is not a server quota."
    : "This room is at the local matching cap of 40 offers. That bound keeps the exact allocator responsive. It is not a server quota.";
}

// Keep a filtered editor available until focus leaves the entire row or tier.
function keepEditorUntilExit(editor, applyFilters) {
  if (editor.dataset.keepVisible) return;
  editor.dataset.keepVisible = "true";
  editor.addEventListener("focusout", function finish(event) {
    if (editor.contains(event.relatedTarget)) return;
    editor.removeEventListener("focusout", finish);
    delete editor.dataset.keepVisible;
    if (!invalidDraft) applyFilters();
  });
}

function keepNewEditorVisible(editor, applyFilters) {
  if (!editor.hidden) return false;
  keepEditorUntilExit(editor, applyFilters);
  applyFilters();
  return true;
}

function focusNewEntry(body, message = "") {
  const row = body.lastElementChild;
  const applyFilters = body === elements.buyerRows ? applyBuyerDisplayFilters : applyOfferFulfillmentFilter;
  if (keepNewEditorVisible(row, applyFilters)) {
    message = [message, "This row is outside your filters. It stays visible until you leave it."].filter(Boolean).join(" ");
  }
  row.querySelector("input").focus();
  if (message && !invalidDraft) setStatus(message, true);
}

function filterEditorRows(body, visibleIds, activeEditor = null) {
  let shown = 0;
  body.querySelectorAll("tr[data-id]").forEach((row) => {
    row.hidden = !visibleIds.has(row.dataset.id) && !row.dataset.keepVisible && !row.contains(activeEditor);
    if (!row.hidden) shown++;
  });
  return shown;
}

function applyOfferFulfillmentFilter(activeEditor = null) {
  let visibleIds;
  let error;
  try {
    visibleIds = new Set(filterOfferIdsByFulfillment(scenario, offerFulfillmentFilter));
  } catch (cause) {
    error = cause;
    visibleIds = new Set(scenario.offers.map((offer) => offer.id));
  }
  if (hideUnwinnableOffers) {
    try {
      const unlocked = new Set(filterOfferIdsHidingUnwinnable(scenario, true));
      visibleIds = new Set([...visibleIds].filter((id) => unlocked.has(id)));
    } catch {
      visibleIds = new Set();
    }
  }
  if (hideZeroRemainingCapacityOffers) {
    try {
      const remaining = new Set(filterOfferIdsHidingZeroRemainingCapacity(scenario, true));
      visibleIds = new Set([...visibleIds].filter((id) => remaining.has(id)));
    } catch {
      visibleIds = new Set();
    }
  }
  if (hideOffersWithRemainingCapacity) {
    try {
      const zeroRoom = new Set(filterOfferIdsHidingOffersWithRemainingCapacity(scenario, true));
      visibleIds = new Set([...visibleIds].filter((id) => zeroRoom.has(id)));
    } catch {
      visibleIds = new Set();
    }
  }
  const shown = filterEditorRows(elements.offerRows, visibleIds, activeEditor);
  const editors = [...elements.tierEditors.querySelectorAll("fieldset")];
  scenario.offers.forEach((offer, index) => {
    const editor = editors[index];
    if (editor) editor.hidden = !visibleIds.has(offer.id) && !editor.dataset.keepVisible && !editor.contains(activeEditor);
  });
  elements.merchantResults?.querySelectorAll("tr[data-id]").forEach((row) => {
    row.hidden = !visibleIds.has(row.dataset.id);
  });
  elements.resultRows?.querySelectorAll("tr[data-id]").forEach((row) => {
    row.hidden = !visibleIds.has(row.dataset.id);
  });
  const hideControl = document.querySelector("#hide-unwinnable-offers");
  if (hideControl) hideControl.checked = hideUnwinnableOffers;
  const restore = document.querySelector("#restore-unwinnable-offers");
  if (restore) restore.disabled = !hideUnwinnableOffers;
  const hideRemainingControl = document.querySelector("#hide-zero-remaining-capacity-offers");
  if (hideRemainingControl) hideRemainingControl.checked = hideZeroRemainingCapacityOffers;
  const restoreRemaining = document.querySelector("#restore-zero-remaining-capacity-offers");
  if (restoreRemaining) restoreRemaining.disabled = !hideZeroRemainingCapacityOffers;
  const hidePositiveRemainingControl = document.querySelector("#hide-offers-with-remaining-capacity");
  if (hidePositiveRemainingControl) hidePositiveRemainingControl.checked = hideOffersWithRemainingCapacity;
  const restorePositiveRemaining = document.querySelector("#restore-offers-with-remaining-capacity");
  if (restorePositiveRemaining) restorePositiveRemaining.disabled = !hideOffersWithRemainingCapacity;
  updateActiveCounts();
  const note = document.querySelector("#offer-filter-note");
  if (!note) return { shown, error };
  const hiddenCount = scenario.offers.length - shown;
  note.textContent = hiddenCount === 0
    ? "The filter hides rows on screen. Saved offers and matching stay unchanged. Merchant views still show counts only."
    : `Showing ${shown} of ${scenario.offers.length} offers. Hidden rows stay in the room and still match. Merchant views still show counts only.`;
  return { shown, error };
}

function populateBuyerVariantFilter() {
  const select = document.querySelector("#buyer-variant-filter");
  if (!select) return;
  let variants = [];
  try {
    variants = acceptedVariantFilterOptions(scenario);
  } catch {
    variants = [];
  }
  const key = buyerVariantFilter.toLowerCase().normalize("NFC");
  buyerVariantFilter = variants.find((name) => name.toLowerCase().normalize("NFC") === key) ?? "";
  select.replaceChildren();
  const all = document.createElement("option");
  all.value = "";
  all.textContent = "All buyers";
  select.append(all);
  for (const variant of variants) {
    const option = document.createElement("option");
    option.value = variant;
    option.textContent = JSON.stringify(variant);
    select.append(option);
  }
  select.value = buyerVariantFilter;
}

function applyBuyerVariantFilter() {
  applyBuyerDisplayFilters();
}

function applyBuyerDisplayFilters() {
  updateActiveCounts();
  let visibleIds;
  try {
    visibleIds = new Set(buyerVariantFilter
      ? filterBuyerIdsByAcceptedVariant(scenario, buyerVariantFilter, { literal: true })
      : scenario.buyers.map((buyer) => buyer.id));
  } catch {
    visibleIds = new Set(scenario.buyers.map((buyer) => buyer.id));
  }
  if (hideExcludedBuyers) {
    try {
      const included = new Set(filterBuyerIdsHidingExcluded(scenario, inspectedOfferId, true));
      visibleIds = new Set([...visibleIds].filter((id) => included.has(id)));
    } catch {
      visibleIds = new Set();
    }
  }
  if (hideFullyFilledBuyers) {
    try {
      const leftover = new Set(filterBuyerIdsHidingFullyFilled(scenario, true));
      visibleIds = new Set([...visibleIds].filter((id) => leftover.has(id)));
    } catch {
      visibleIds = new Set();
    }
  }
  if (hideBuyersWithLeftover) {
    try {
      const filled = new Set(filterBuyerIdsHidingBuyersWithLeftover(scenario, true));
      visibleIds = new Set([...visibleIds].filter((id) => filled.has(id)));
    } catch {
      visibleIds = new Set();
    }
  }
  if (hideUnservedBuyers) {
    try {
      const served = new Set(filterBuyerIdsHidingUnservedBuyers(scenario, true));
      visibleIds = new Set([...visibleIds].filter((id) => served.has(id)));
    } catch {
      visibleIds = new Set();
    }
  }
  if (hideLeftoverOnlyBuyers) {
    try {
      const leftoverOnlyHidden = new Set(filterBuyerIdsHidingLeftoverOnlyBuyers(scenario, true));
      visibleIds = new Set([...visibleIds].filter((id) => leftoverOnlyHidden.has(id)));
    } catch {
      visibleIds = new Set();
    }
  }
  if (hideWinnerAllocatedBuyers) {
    try {
      const winnerAllocatedHidden = new Set(filterBuyerIdsHidingWinnerAllocatedBuyers(scenario, true));
      visibleIds = new Set([...visibleIds].filter((id) => winnerAllocatedHidden.has(id)));
    } catch {
      visibleIds = new Set();
    }
  }
  if (hideBuyersFilledByLeftoverFill) {
    try {
      const leftoverFillHidden = new Set(filterBuyerIdsHidingBuyersFilledByLeftoverFill(scenario, true));
      visibleIds = new Set([...visibleIds].filter((id) => leftoverFillHidden.has(id)));
    } catch {
      visibleIds = new Set();
    }
  }
  if (edgeLeftoverFill === "hide-last" || edgeLeftoverFill === "hide-first-last") {
    try {
      const lastLeftoverFillHidden = new Set(filterBuyerIdsHidingLastBuyerFilledByLeftoverFill(scenario, true));
      visibleIds = new Set([...visibleIds].filter((id) => lastLeftoverFillHidden.has(id)));
    } catch {
      visibleIds = new Set();
    }
  }
  if (edgeLeftoverFill === "hide-first" || edgeLeftoverFill === "hide-first-last") {
    try {
      const firstLeftoverFillHidden = new Set(filterBuyerIdsHidingFirstBuyerFilledByLeftoverFill(scenario, true));
      visibleIds = new Set([...visibleIds].filter((id) => firstLeftoverFillHidden.has(id)));
    } catch {
      visibleIds = new Set();
    }
  }
  if (edgeTertiaryFill === "hide-first" || edgeTertiaryFill === "hide-first-last") {
    try {
      const firstTertiaryFillHidden = new Set(filterBuyerIdsHidingFirstBuyerFilledByTertiaryFill(scenario, true));
      visibleIds = new Set([...visibleIds].filter((id) => firstTertiaryFillHidden.has(id)));
    } catch {
      visibleIds = new Set();
    }
  }
  if (edgeTertiaryFill === "hide-last" || edgeTertiaryFill === "hide-first-last") {
    try {
      const lastTertiaryFillHidden = new Set(filterBuyerIdsHidingLastBuyerFilledByTertiaryFill(scenario, true));
      visibleIds = new Set([...visibleIds].filter((id) => lastTertiaryFillHidden.has(id)));
    } catch {
      visibleIds = new Set();
    }
  }
  if (edgeUnserved === "hide-last" || edgeUnserved === "hide-first-last") {
    try {
      const lastUnservedHidden = new Set(filterBuyerIdsHidingLastUnservedBuyer(scenario, true));
      visibleIds = new Set([...visibleIds].filter((id) => lastUnservedHidden.has(id)));
    } catch {
      visibleIds = new Set();
    }
  }
  if (edgeUnserved === "hide-first" || edgeUnserved === "hide-first-last") {
    try {
      const firstUnservedHidden = new Set(filterBuyerIdsHidingFirstUnservedBuyer(scenario, true));
      visibleIds = new Set([...visibleIds].filter((id) => firstUnservedHidden.has(id)));
    } catch {
      visibleIds = new Set();
    }
  }
  if (edgeLeftoverOnly === "hide-last" || edgeLeftoverOnly === "hide-first-last") {
    try {
      const lastLeftoverOnlyHidden = new Set(filterBuyerIdsHidingLastLeftoverOnlyBuyer(scenario, true));
      visibleIds = new Set([...visibleIds].filter((id) => lastLeftoverOnlyHidden.has(id)));
    } catch {
      visibleIds = new Set();
    }
  }
  if (edgeLeftoverOnly === "hide-first" || edgeLeftoverOnly === "hide-first-last") {
    try {
      const firstLeftoverOnlyHidden = new Set(filterBuyerIdsHidingFirstLeftoverOnlyBuyer(scenario, true));
      visibleIds = new Set([...visibleIds].filter((id) => firstLeftoverOnlyHidden.has(id)));
    } catch {
      visibleIds = new Set();
    }
  }
  if (edgeWinnerAllocated === "hide-last" || edgeWinnerAllocated === "hide-first-last") {
    try {
      const lastWinnerAllocatedHidden = new Set(filterBuyerIdsHidingLastWinnerAllocatedBuyer(scenario, true));
      visibleIds = new Set([...visibleIds].filter((id) => lastWinnerAllocatedHidden.has(id)));
    } catch {
      visibleIds = new Set();
    }
  }
  if (edgeWinnerAllocated === "hide-first" || edgeWinnerAllocated === "hide-first-last") {
    try {
      const firstWinnerAllocatedHidden = new Set(filterBuyerIdsHidingFirstWinnerAllocatedBuyer(scenario, true));
      visibleIds = new Set([...visibleIds].filter((id) => firstWinnerAllocatedHidden.has(id)));
    } catch {
      visibleIds = new Set();
    }
  }
  if (edgeUncoveredLeftover === "hide-first" || edgeUncoveredLeftover === "hide-first-last") {
    try {
      const firstUncoveredLeftoverHidden = new Set(filterBuyerIdsHidingFirstUncoveredLeftoverBuyer(scenario, true));
      visibleIds = new Set([...visibleIds].filter((id) => firstUncoveredLeftoverHidden.has(id)));
    } catch {
      visibleIds = new Set();
    }
  }
  if (edgeUncoveredLeftover === "hide-last" || edgeUncoveredLeftover === "hide-first-last") {
    try {
      const lastUncoveredLeftoverHidden = new Set(filterBuyerIdsHidingLastUncoveredLeftoverBuyer(scenario, true));
      visibleIds = new Set([...visibleIds].filter((id) => lastUncoveredLeftoverHidden.has(id)));
    } catch {
      visibleIds = new Set();
    }
  }
  const shown = filterEditorRows(elements.buyerRows, visibleIds);
  const note = document.querySelector("#buyer-variant-filter-note");
  if (!note) return shown;
  const hiddenCount = scenario.buyers.length - shown;
  note.textContent = hiddenCount === 0
    ? "The filter hides rows on screen. Saved buyers and matching stay unchanged. Merchant views still show counts only."
    : `Showing ${shown} of ${scenario.buyers.length} buyers. Hidden rows stay in the room and still match. Merchant views still show counts only.`;
  return shown;
}

function buyerDisplayLabel(buyer) {
  if (!screenshotMode) return buyer.label;
  const index = scenario.buyers.findIndex((entry) => entry.id === buyer.id);
  return `Buyer ${index + 1}`;
}

// Keep compound names editable without changing the scenario or CSV formats.
function formatVariantList(names) {
  return names.map(name => name.replaceAll("\\", "\\\\").replaceAll(",", "\\,")
    .replaceAll("\n", "\\n").replaceAll("\r", "\\r")).join(", ");
}

function parseVariantList(text) {
  const names = [""];
  const escapes = new Map([["\\", "\\"], [",", ","], ["n", "\n"], ["r", "\r"]]);
  for (let i = 0; i < text.length; i++) {
    if (text[i] === ",") names.push("");
    else if (text[i] === "\\" && escapes.has(text[i + 1])) names[names.length - 1] += escapes.get(text[++i]);
    else names[names.length - 1] += text[i];
  }
  return names.map(name => name.trim()).filter(Boolean);
}

// Capture the displayed neighbors before a removal clears the sort preview.
function removalFocusOrder(row) {
  const visible = [...row.parentElement.querySelectorAll("tr[data-id]:not([hidden])")];
  const index = visible.indexOf(row);
  return [...visible.slice(index + 1), ...visible.slice(0, index).reverse()].map(item => item.dataset.id);
}

function focusVisibleRow(body, filter, order = []) {
  // Prefer displayed neighbors after removal, or the first visible row after restore.
  const visible = [...body.querySelectorAll("tr[data-id]:not([hidden])")];
  const byId = new Map(visible.map(item => [item.dataset.id, item]));
  const target = byId.get(order.find(id => byId.has(id))) ?? visible[0];
  focusNode(target?.querySelector("input") ?? document.querySelector(filter));
}

// Keep the existing inputs and filters when a committed edit changes the preview order.
function reorderPreview(body, preview) {
  const rows = new Map([...body.querySelectorAll("tr[data-id]")].map((row) => [row.dataset.id, row]));
  const ids = preview.map((entry) => entry.id);
  ids.forEach((id, index) => {
    const row = rows.get(id);
    const current = body.children[index];
    if (row === current) return;
    if (body.moveBefore) body.moveBefore(row, current);
    else body.insertBefore(row, current);
  });
  return ids;
}

function refreshBuyerPreview() {
  if (!buyerSortPreviewIds) return;
  const mode = document.querySelector("#buyer-sort-mode").value;
  buyerSortPreviewIds = reorderPreview(elements.buyerRows, previewBuyerSort(scenario, mode));
}

function refreshOfferPreview() {
  if (!offerSortPreviewIds) return;
  const mode = document.querySelector("#offer-sort-mode").value;
  offerSortPreviewIds = reorderPreview(elements.offerRows, previewOfferSort(scenario, mode));
}

function renderBuyerRow(entry) {
  const row = elements.buyerTemplate.content.firstElementChild.cloneNode(true);
  row.dataset.id = entry.id;
  const updateLabels = addDuplicateAction(row, "buyers", entry);
  row.querySelectorAll("[data-field]").forEach((input) => {
    const field = input.dataset.field;
    input.value = field === "allowedVariants"
      ? formatVariantList(entry[field])
      : field === "label" && screenshotMode
        ? buyerDisplayLabel(entry)
        : entry[field] ?? "";
    if (field === "label" && screenshotMode) {
      input.readOnly = true;
      input.title = "Screenshot mode hides the private label. Turn it off to edit.";
    }
    input.addEventListener("input", () => {
      if (field === "label" && screenshotMode) return;
      const target = scenario.buyers.find((buyer) => buyer.id === row.dataset.id);
      if (field === "maxOrderTotal" && input.value === "") {
        delete target.maxOrderTotal;
        refresh();
        return;
      }
      target[field] = field === "allowedVariants"
        ? parseVariantList(input.value)
        : input.value;
      if (field === "label") updateLabels(buyerDisplayLabel(target));
      refresh();
    });
    input.addEventListener("change", () => {
      if (invalidDraft) return;
      if (field === "allowedVariants") populateBuyerVariantFilter();
      refreshBuyerPreview();
      applyBuyerDisplayFilters();
    });
  });
  row.querySelector(".remove-row").addEventListener("click", () => {
    const order = removalFocusOrder(row);
    const removed = scenario.buyers.find(({ id }) => id === row.dataset.id);
    if (removed) lastRemovedBuyer = JSON.parse(JSON.stringify(removed));
    scenario.buyers = scenario.buyers.filter(({ id }) => id !== row.dataset.id);
    if (scenario.planning) scenario.planning = planningForBuyers(scenario.planning, scenario.buyers);
    buyerSortPreviewIds = null;
    renderEditor();
    refresh();
    if (scenario.buyers.length === 0) {
      document.querySelector("#restore-neighbourhood")?.focus();
      return;
    }
    focusVisibleRow(elements.buyerRows, "#buyer-variant-filter", order);
  });
  return row;
}

function commitOfferFilters(event) {
  if (invalidDraft) return;
  // A select commits on each arrow key. Let the merchant reverse the choice in place.
  if (event.target.dataset.field === "fulfillment" && document.activeElement === event.target) {
    keepEditorUntilExit(event.target.closest("tr"), applyOfferFulfillmentFilter);
  }
  refreshOfferPreview();
  applyOfferFulfillmentFilter();
}

function renderOfferRow(entry) {
  const row = elements.offerTemplate.content.firstElementChild.cloneNode(true);
  row.dataset.id = entry.id;
  const updateLabels = addDuplicateAction(row, "offers", entry);
  row.querySelectorAll("[data-field]").forEach((input) => {
    const field = input.dataset.field;
    input.value = entry[field] ?? (field === "fulfillment" ? "shipping" : "");
    input.addEventListener("change", commitOfferFilters);
    input.addEventListener("input", () => {
      const target = scenario.offers.find((offer) => offer.id === row.dataset.id);
      target[field] = input.value;
      if (field === "merchant") {
        updateLabels(target.merchant);
        const card = elements.tierEditors.querySelectorAll("fieldset")[scenario.offers.indexOf(target)];
        updateTierLabels(card, target);
      }
      refresh();
    });
  });
  row.querySelector(".remove-row").addEventListener("click", () => {
    const order = removalFocusOrder(row);
    scenario.offers = scenario.offers.filter(({ id }) => id !== row.dataset.id);
    offerSortPreviewIds = null;
    renderEditor();
    refresh();
    if (scenario.offers.length === 0) {
      document.querySelector("#restore-example-offers")?.focus();
      return;
    }
    focusVisibleRow(elements.offerRows, "#offer-fulfillment-filter", order);
  });
  return row;
}

function focusAfterTierRemoval(offerIndex, tierIndex) {
  const cards = [...elements.tierEditors.querySelectorAll("fieldset")];
  const card = cards[offerIndex];
  if (!card.hidden) {
    const tiers = card.querySelectorAll(".tier-input-row");
    const target = tiers[tierIndex] ?? tiers[tierIndex - 1];
    (target?.querySelector("input") ?? card.lastElementChild).focus();
    return;
  }
  // Removing a discount can make the entire offer disappear under a filter.
  const neighbor = cards.slice(offerIndex + 1).find(item => !item.hidden)
    ?? cards.slice(0, offerIndex).reverse().find(item => !item.hidden);
  focusNode(neighbor?.querySelector("input, button:enabled") ?? document.querySelector("#offer-fulfillment-filter"));
}

function updateTierLabels(card, offer) {
  card.querySelector("legend").textContent = `${offer.merchant} (${offer.id})`;
  card.querySelectorAll(".tier-input-row button").forEach((button, index) => {
    button.setAttribute("aria-label", `Remove tier ${index + 1} for ${offer.merchant}`);
  });
  card.lastElementChild.setAttribute("aria-label", `Add price tier for ${offer.merchant}`);
}

function renderTierEditors() {
  elements.tierEditors.replaceChildren(...scenario.offers.map((entry, offerIndex) => {
    const card = document.createElement("fieldset");
    card.className = "tier-editor";
    card.append(document.createElement("legend"));
    for (const [index, tier] of (entry.tiers ?? []).entries()) {
      const row = document.createElement("div");
      row.className = "tier-input-row";
      for (const [field, labelText] of [["minimumUnits", "Minimum units"], ["unitPrice", "Price per unit"]]) {
        const label = document.createElement("label");
        label.textContent = `Tier ${index + 1}: ${labelText}`;
        const input = document.createElement("input");
        input.type = "number";
        input.min = field === "minimumUnits" ? "1" : "0";
        input.max = field === "minimumUnits" ? "5000" : "1000000";
        input.step = field === "minimumUnits" ? "1" : "0.01";
        input.value = tier[field];
        input.addEventListener("change", commitOfferFilters);
        input.addEventListener("input", () => {
          scenario.offers.find(({ id }) => id === entry.id).tiers[index][field] = input.value;
          refresh();
        });
        label.append(input);
        row.append(label);
      }
      const remove = document.createElement("button");
      remove.type = "button";
      remove.textContent = "Remove tier";
      remove.addEventListener("click", () => {
        scenario.offers.find(({ id }) => id === entry.id).tiers.splice(index, 1);
        renderTierEditors();
        refresh();
        focusAfterTierRemoval(offerIndex, index);
      });
      row.append(remove);
      card.append(row);
    }
    const add = document.createElement("button");
    add.type = "button";
    add.textContent = "Add price tier";
    add.disabled = (entry.tiers?.length ?? 0) >= 8;
    add.addEventListener("click", () => {
      const target = scenario.offers.find(({ id }) => id === entry.id);
      const previous = target.tiers?.at(-1) ?? target;
      if (Number(previous.minimumUnits) >= Number(target.capacity) || Number(previous.unitPrice) <= 0) {
        return setStatus("Increase capacity or the previous price before adding a lower-price tier.");
      }
      target.tiers ??= [];
      target.tiers.push({ minimumUnits: Number(previous.minimumUnits) + 1, unitPrice: Math.floor(Number(previous.unitPrice) * 50) / 100 });
      renderTierEditors();
      refresh();
      const editor = elements.tierEditors.querySelectorAll("fieldset")[offerIndex];
      if (keepNewEditorVisible(editor, applyOfferFulfillmentFilter)) {
        setStatus("This offer is outside your filters. Its tiers stay visible until you leave the editor.", true);
      }
      editor.querySelector(".tier-input-row:last-of-type input").focus();
    });
    card.append(add);
    updateTierLabels(card, entry);
    return card;
  }));
}

function updateRoot(field, value) {
  scenario[field] = value;
  refresh();
}

function refresh() {
  scenarioRevision += 1;
  clearCartReview();
  try {
    const market = evaluateMarket(scenario);
    scenario = market.scenario;
    if (window.location.hash.startsWith("#scenario=")) window.history.replaceState(null, "", window.location.pathname + window.location.search);
    // An unfinished name or number can temporarily disqualify the focused buyer.
    const deferBuyerFilters = document.activeElement?.matches?.("#buyer-rows [data-field]");
    if (invalidDraft) {
      if (document.activeElement?.dataset?.field !== "allowedVariants") populateBuyerVariantFilter();
      // The other table may have missed a committed edit. Keep the focused row still until change.
      if (!deferBuyerFilters) refreshBuyerPreview();
      if (!document.activeElement?.matches?.("#offer-rows [data-field]")) refreshOfferPreview();
    }
    invalidDraft = false;
    history.record(scenario);
    updateHistoryButtons();
    renderComparison();
    renderSummary(market);
    renderResults(market);
    renderInspector(market);
    if (!deferBuyerFilters) applyBuyerDisplayFilters();
    renderResidualCoverage(market.scenario);
    renderPurchaseLimits(market.scenario, true);
    renderMultiMerchantPlan(market.scenario);
    scheduleComparison();
    contingencyRuns = [];
    renderContingencyOffers();
    renderContingencyResults();
    renderDemand(market.scenario);
    renderOrganizerBuyerVariantCounts(market.scenario);
    renderDeliveryHeatmap(market.scenario);
    renderVariantOverlap(market.scenario);
    drawChart(market);
    scheduleSave(market.scenario);
    setStatus("");
  } catch (error) {
    invalidDraft = true;
    document.querySelector("#save-state").textContent = "Invalid draft, not autosaved. Undo restores the last valid room.";
    markScrollRegion(document.querySelector("#comparison-summary"));
    document.querySelector("#comparison-summary").textContent = "Correct invalid inputs to compare this room.";
    updateHistoryButtons();
    clearTimeout(saveTimer);
    elements.winner.textContent = "Check inputs";
    elements.winnerNote.textContent = "Results are unavailable until the scenario is valid.";
    for (const element of [elements.units, elements.buyers, elements.fulfilled, elements.delivered, elements.savings]) element.textContent = "Not available";
    setEmptyState(elements.resultRows, 8, "Ranked offers will appear once every field is valid.");
    setEmptyState(elements.inspectorRows, 9, "Buyer outcomes will appear once every field is valid.");
    setEmptyState(document.querySelector("#exclusion-groups"), 3, "Exclusion groups will appear once every field is valid.");
    setEmptyState(elements.tierRows, 6, "Price-band feasibility will appear once every field is valid.");
    setEmptyState(elements.merchantResults, 7, "Aggregate offer outcomes will appear once every field is valid.");
    const residualSummary = document.querySelector("#residual-summary");
    if (residualSummary) {
      residualSummary.replaceChildren();
      const residualEmpty = document.createElement("p");
      residualEmpty.className = "canvas-note";
      residualEmpty.textContent = "Residual coverage will appear once every field is valid.";
      residualSummary.append(residualEmpty);
    }
    markInvalidLimits();
    clearMultiMerchantPlan();
    scheduleComparison();
    clearContingencyResults();
    const leftoverRows = document.querySelector("#leftover-coverage-rows");
    if (leftoverRows) leftoverRows.replaceChildren();
    const leftoverBuyers = document.querySelector("#leftover-buyer-rows");
    if (leftoverBuyers) leftoverBuyers.replaceChildren();
    const leftoverHeadroom = document.querySelector("#leftover-headroom");
    if (leftoverHeadroom) leftoverHeadroom.textContent = "Unspent item headroom after winner will appear once every field is valid.";
    const leftoverOverlap = document.querySelector("#leftover-print-overlap-rows");
    if (leftoverOverlap) leftoverOverlap.replaceChildren();
    const leftoverPrintFillEvidence = document.querySelector("#leftover-print-fill-evidence");
    if (leftoverPrintFillEvidence) leftoverPrintFillEvidence.textContent = "Leftover fill evidence: none";
    const leftoverPrintTertiaryEvidence = document.querySelector("#leftover-print-tertiary-evidence");
    if (leftoverPrintTertiaryEvidence) leftoverPrintTertiaryEvidence.textContent = "Tertiary fill evidence: none";
    const leftoverPrintUncoveredEvidence = document.querySelector("#leftover-print-uncovered-evidence");
    if (leftoverPrintUncoveredEvidence) leftoverPrintUncoveredEvidence.textContent = "Uncovered leftover evidence: none";
    const leftoverFallback = document.querySelector("#clipboard-fallback");
    if (leftoverFallback) leftoverFallback.hidden = true;
    elements.demandGroups.replaceChildren();
    const demandNote = document.createElement("p");
    demandNote.className = "canvas-note";
    demandNote.textContent = "Aggregate demand will appear once every field is valid.";
    elements.demandGroups.append(demandNote);
    const heatmapText = document.querySelector("#delivery-heatmap-text");
    if (heatmapText) heatmapText.textContent = "Delivery heatmap will appear once every field is valid.";
    document.querySelector("#delivery-heatmap")?.replaceChildren();
    const overlapNote = document.querySelector("#variant-overlap-note");
    if (overlapNote) overlapNote.textContent = "Variant overlap will appear once every field is valid.";
    document.querySelector("#variant-overlap-head")?.replaceChildren();
    const overlapRows = document.querySelector("#variant-overlap-rows");
    if (overlapRows) setEmptyState(overlapRows, 2, "Variant overlap will appear once every field is valid.");
    const variantCounts = document.querySelector("#buyer-variant-counts");
    if (variantCounts) setEmptyState(variantCounts, 3, "Buyer variant counts will appear once every field is valid.");
    elements.inspectorSummary.textContent = "Correct the named input error to inspect allocations.";
    elements.chart.getContext("2d").clearRect(0, 0, elements.chart.width, elements.chart.height);
    setStatus(messageOf(error));
  }
}

// A wide table scrolls sideways on its own, so the keyboard must reach it.
function markScrollRegion(node, label = "") {
  if (!label) {
    for (const name of ["tabindex", "role", "aria-label"]) node.removeAttribute(name);
    return;
  }
  node.tabIndex = 0;
  node.setAttribute("role", "region");
  node.setAttribute("aria-label", label);
}

function renderComparison() {
  const summary = document.querySelector("#comparison-summary");
  document.querySelector("#clear-baseline").disabled = !baseline;
  if (!baseline) { markScrollRegion(summary); summary.textContent = "Pin this room, then change constraints or load another snapshot to compare winners, participation, and cost. Baselines last until this page closes."; return; }
  const comparison = compareScenarios(baseline, scenario);
  const { baseline: before, current: after } = comparison;
  const rows = [
    ["Winner", before.winner, after.winner],
    ["Requested units", before.requested, after.requested],
    ["Fulfilled units", before.fulfilled, after.fulfilled],
    ["Included buyers", before.buyers, after.buyers],
    ["Leftover buyers after winner", before.leftoverBuyers, after.leftoverBuyers],
    ["Leftover units after winner", before.leftoverUnits, after.leftoverUnits],
    ["Unfilled buyers after residual", before.unfilledBuyers, after.unfilledBuyers],
    ["Unfilled units after residual", before.unfilledUnits, after.unfilledUnits]
  ];
  if (comparison.sameCurrency) rows.push(["Landed total", before.cost === null ? "No allocation" : money(scenario.currency).format(before.cost), after.cost === null ? "No allocation" : money(scenario.currency).format(after.cost)]);
  const table = document.createElement("table");
  const caption = document.createElement("caption"); caption.textContent = `Pinned: ${baseline.title}. Current: ${scenario.title}.`;
  const head = document.createElement("thead"); const header = document.createElement("tr");
  for (const text of ["Metric", "Baseline", "Current"]) { const th = document.createElement("th"); th.scope = "col"; th.textContent = text; header.append(th); }
  head.append(header); table.append(caption, head);
  const body = document.createElement("tbody");
  for (const values of rows) { const tr = document.createElement("tr"); for (const value of values) addCell(tr, String(value)); body.append(tr); }
  table.append(body);
  const note = document.createElement("p");
  note.textContent = `${comparison.sameDemand ? "Buyer demand is unchanged." : "Buyer demand changed; cost differences are not like-for-like savings."} ${comparison.currencyWarning ?? "Totals may cover different allocated orders."}`;
  if (comparison.currencyWarning) note.className = "status-short";
  summary.replaceChildren(table, note);
  markScrollRegion(summary, "Pinned room comparison");
}

function renderThreeRoomComparison(comparison) {
  const host = document.querySelector("#three-room-summary");
  if (!host) return;
  const table = document.createElement("table");
  const caption = document.createElement("caption");
  caption.textContent = comparison.currencyWarning
    ?? (comparison.sameCurrency
      ? "Current room and two snapshots. Landed totals may cover different allocated orders."
      : "Current room and two snapshots. Currencies differ, so monetary totals are omitted.");
  const head = document.createElement("thead");
  const header = document.createElement("tr");
  for (const text of ["Metric", "Current", "Snapshot A", "Snapshot B"]) {
    const th = document.createElement("th");
    th.scope = "col";
    th.textContent = text;
    header.append(th);
  }
  head.append(header);
  table.append(caption, head);
  const body = document.createElement("tbody");
  const rows = [
    ["Room", ...comparison.rooms.map((room) => room.title)],
    ["Winner", ...comparison.rooms.map((room) => room.winner)],
    ["Requested units", ...comparison.rooms.map((room) => room.requested)],
    ["Fulfilled units", ...comparison.rooms.map((room) => room.fulfilled)],
    ["Included buyers", ...comparison.rooms.map((room) => room.buyers)],
    ["Leftover buyers after winner", ...comparison.rooms.map((room) => room.leftoverBuyers)],
    ["Leftover units after winner", ...comparison.rooms.map((room) => room.leftoverUnits)],
    ["Unfilled buyers after residual", ...comparison.rooms.map((room) => room.unfilledBuyers)],
    ["Unfilled units after residual", ...comparison.rooms.map((room) => room.unfilledUnits)]
  ];
  if (comparison.sameCurrency) {
    rows.push(["Landed total", ...comparison.rooms.map((room) => room.cost === null ? "No allocation" : money(room.currency).format(room.cost))]);
  }
  for (const values of rows) {
    const tr = document.createElement("tr");
    for (const value of values) addCell(tr, String(value));
    body.append(tr);
  }
  table.append(body);
  host.replaceChildren(table);
  markScrollRegion(host, "Three room comparison");
}

function addDuplicateAction(row, kind, entry) {
  row.querySelectorAll("input").forEach(input => input.setAttribute("aria-label", `${input.getAttribute("aria-label")} (${entry.id})`));
  const button = document.createElement("button");
  button.type = "button";
  button.className = "row-action";
  button.textContent = "Duplicate";
  button.disabled = scenario[kind].length >= 40;
  button.addEventListener("click", () => {
    try {
      scenario = duplicateEntry(scenario, kind, entry.id);
      renderEditor(); refresh();
      const body = kind === "buyers" ? elements.buyerRows : elements.offerRows;
      focusNewEntry(body, "Independent copy added. Edit its constraints to test an alternative.");
    } catch (error) { setStatus(messageOf(error)); }
  });
  row.lastElementChild.append(button);
  const updateLabels = (name) => {
    row.querySelector(".remove-row").setAttribute("aria-label", `Remove ${name} (${entry.id})`);
    button.setAttribute("aria-label", `Duplicate ${name}`);
  };
  if (kind === "buyers") {
    updateLabels(buyerDisplayLabel(entry));
    return updateLabels;
  }
  const tierSet = document.createElement("button");
  tierSet.type = "button";
  tierSet.className = "row-action";
  tierSet.textContent = "As tier set";
  tierSet.disabled = scenario.offers.length >= 40;
  tierSet.addEventListener("click", () => {
    try {
      scenario = copyOfferAsNewTierSet(scenario, entry.id);
      inspectedOfferId = scenario.offers.at(-1).id;
      renderEditor();
      refresh();
      focusNewEntry(elements.offerRows, "Copied this offer as a new tier set. The extra band is a planning draft, not a merchant quote.");
    } catch (error) { setStatus(messageOf(error)); }
  });
  row.lastElementChild.append(tierSet);
  const pickup = document.createElement("button");
  pickup.type = "button";
  pickup.className = "row-action";
  pickup.textContent = "As pickup";
  pickup.disabled = scenario.offers.length >= 40;
  pickup.addEventListener("click", () => {
    try {
      scenario = copyOfferAsPickup(scenario, entry.id);
      inspectedOfferId = scenario.offers.at(-1).id;
      renderEditor();
      refresh();
      focusNewEntry(elements.offerRows, "Copied this offer as a pickup clone. Shipping is 0. This is a planning draft, not a merchant quote.");
    } catch (error) { setStatus(messageOf(error)); }
  });
  row.lastElementChild.append(pickup);
  const updateOfferLabels = (name) => {
    updateLabels(name);
    tierSet.setAttribute("aria-label", `Copy ${name} as a new price-tier set`);
    pickup.setAttribute("aria-label", `Copy ${name} as a pickup offer`);
  };
  updateOfferLabels(entry.merchant);
  return updateOfferLabels;
}

function updateHistoryButtons() {
  document.querySelector("#undo-button").disabled = !invalidDraft && !history.canUndo;
  document.querySelector("#redo-button").disabled = invalidDraft || !history.canRedo;
}

function restoreHistory(forward) {
  scenario = invalidDraft ? history.current() : forward ? history.redo() : history.undo();
  renderReplacedRoom();
  setStatus(forward ? "Change restored." : "Previous valid room restored.", true);
}

function renderSummary(market) {
  const winner = market.winner;
  const formatter = money(market.scenario.currency);
  elements.units.textContent = String(market.totalRequestedUnits);
  elements.buyers.textContent = `${market.buyerCount} ${market.buyerCount === 1 ? "buyer" : "buyers"}`;
  elements.winner.textContent = winner ? `${winner.offer.merchant} / ${winner.offer.variant}` : "Not unlocked";
  elements.winnerNote.textContent = winner
    ? `${plural(winner.fulfilledUnits, "unit")} at ${formatter.format(winner.averageLandedUnitCost)} landed per unit. ${plural(computeResidualCoverage(market.scenario).leftoverUnits, "unit")} leftover after the winner.`
    : "No bid reaches its minimum with compatible whole orders.";
  elements.fulfilled.textContent = winner ? percent(winner.fulfillmentRate) : "0%";
  elements.delivered.textContent = winner ? `${plural(winner.deliveredBuyers, "buyer")} included` : "0 buyers included";
  elements.savings.textContent = formatter.format(winner?.savings ?? 0);
}

function renderResults(market) {
  const formatter = money(market.scenario.currency);
  const labels = new Map(market.scenario.buyers.map((buyer) => [buyer.id, buyerDisplayLabel(buyer)]));
  const rows = market.ranked.map((result) => {
    const row = document.createElement("tr");
    row.dataset.id = result.offer.id;
    addCell(row, `${result.offer.merchant} / ${result.offer.variant}`);
    addCell(row, result.qualifies ? "Unlocked" : result.offer.tiers?.length ? "No feasible tier" : `${result.unitsShort} short`, result.qualifies ? "status-pass" : "status-short");
    addCell(row, String(result.fulfilledUnits));
    addCell(row, result.effectiveUnitPrice === null ? "Not available" : formatter.format(result.effectiveUnitPrice));
    addCell(row, result.averageLandedUnitCost === null ? "Not available" : formatter.format(result.averageLandedUnitCost));
    addCell(row, formatter.format(result.basePriceDiscount));
    addCell(row, formatter.format(result.savings));
    addCell(row, result.qualifies
      ? result.selectedBuyerIds.map((id) => labels.get(id) ?? id).join(", ")
      : "No complete buyer set");
    return row;
  });
  elements.resultRows.replaceChildren(...rows);
  elements.merchantResults.replaceChildren(...market.ranked.map((result) => {
    const row = document.createElement("tr");
    row.dataset.id = result.offer.id;
    const gap = unitsToNextTier(market.scenario, result.offer.id);
    addCell(row, result.offer.merchant);
    addCell(row, result.qualifies ? "Unlocked" : "Locked");
    addCell(row, String(result.fulfilledUnits));
    addCell(row, String(result.deliveredBuyers));
    addCell(row, result.effectiveUnitPrice === null ? "Not available" : formatter.format(result.effectiveUnitPrice));
    addCell(row, formatter.format(result.totalCost));
    addCell(row, gap.unitsNeeded === null ? gap.reason : `${plural(gap.unitsNeeded, "unit")} (${plural(gap.supplierBuyerCount, "excluded buyer")}, ${plural(gap.supplierUnits, "unit")} they hold)`);
    return row;
  }));
  // A partial variant or tier can lock the offer. Filter results immediately,
  // but let the merchant finish the active field before hiding its editor.
  applyOfferFulfillmentFilter(document.activeElement);
}

function renderResidualCoverage(rawScenario) {
  const summary = document.querySelector("#residual-summary");
  const note = document.querySelector("#residual-note");
  if (!summary || !note) return;
  const coverage = computeResidualCoverage(rawScenario);
  note.textContent = coverage.note;
  const formatter = money(rawScenario.currency);
  const list = document.createElement("dl");
  const leftover = winnerBudgetLeftover(rawScenario);
  const headroom = document.querySelector("#leftover-headroom");
  if (headroom) {
    headroom.textContent = coverage.primary
      ? `Unspent item headroom after winner: ${formatter.format(leftover.unspentHeadroom)}`
      : leftover.note;
  }
  if (!coverage.primary) {
    appendDetail(list, "Winning offer", "None unlocked");
    appendDetail(list, "Unfilled buyers", coverage.unfilledBuyerCount);
    appendDetail(list, "Unfilled units", coverage.unfilledUnits);
    summary.replaceChildren(list);
    renderLeftoverCoverageTable(rawScenario);
    return;
  }
  appendDetail(list, "Winning offer", `${coverage.primary.merchant} / ${coverage.primary.variant}`);
  appendDetail(list, "Winner units", coverage.primary.fulfilledUnits);
  appendDetail(list, "Winner included buyers", coverage.primary.deliveredBuyers);
  appendDetail(list, "Winner landed total", formatter.format(coverage.primary.totalCost));
  appendDetail(list, "Leftover after winner", `${plural(coverage.leftoverBuyerCount, "buyer")}, ${plural(coverage.leftoverUnits, "unit")}`);
  if (coverage.secondary) {
    appendDetail(list, "Next-best leftover offer", `${coverage.secondary.merchant} / ${coverage.secondary.variant}`);
    appendDetail(list, "Leftover units that fit", coverage.secondary.fulfilledUnits);
    appendDetail(list, "Leftover buyers that fit", coverage.secondary.deliveredBuyers);
  } else {
    appendDetail(list, "Next-best leftover offer", "No other qualifying offer on leftover whole orders");
  }
  if (coverage.tertiary) {
    appendDetail(list, "Third leftover offer", `${coverage.tertiary.merchant} / ${coverage.tertiary.variant}`);
    appendDetail(list, "Tertiary units that fit", coverage.tertiary.fulfilledUnits);
    appendDetail(list, "Tertiary buyers that fit", coverage.tertiary.deliveredBuyers);
  } else {
    appendDetail(list, "Third leftover offer", "No third distinct offer on remaining whole orders");
  }
  appendDetail(list, "Still unfilled", `${plural(coverage.unfilledBuyerCount, "buyer")}, ${plural(coverage.unfilledUnits, "unit")}`);
  const leftoverNote = document.createElement("p");
  leftoverNote.className = "canvas-note";
  leftoverNote.textContent = leftover.note;
  summary.replaceChildren(list, leftoverNote);
  renderLeftoverCoverageTable(rawScenario);
}


function leftoverRowCells(row) {
  const element = document.createElement("tr");
  element.id = row.id;
  element.dataset.stage = row.id;
  if (row.uncovered) element.classList.add("leftover-uncovered");
  element.tabIndex = -1;
  if (hideCoveredLeftoverRows && row.covered) element.hidden = true;
  if (hideTertiaryLeftoverRow && row.id === "tertiary-fill") element.hidden = true;
  if (hideLeftoverFillRow && row.id === "leftover-fill") element.hidden = true;
  addCell(element, row.stage);
  addCell(element, row.merchant);
  addCell(element, String(row.buyerCount));
  addCell(element, String(row.units));
  return element;
}

function applyLeftoverCoverageDisplayFilter() {
  const hideControl = document.querySelector("#hide-covered-leftover-rows");
  if (hideControl) hideControl.checked = hideCoveredLeftoverRows;
  const hideTertiaryControl = document.querySelector("#hide-tertiary-leftover-row");
  if (hideTertiaryControl) hideTertiaryControl.checked = hideTertiaryLeftoverRow;
  const hideLeftoverFillControl = document.querySelector("#hide-leftover-fill-row");
  if (hideLeftoverFillControl) hideLeftoverFillControl.checked = hideLeftoverFillRow;
  const body = document.querySelector("#leftover-coverage-rows");
  if (!body) return;
  try {
    const coveredVisible = new Set(filterLeftoverCoverageRowsHidingCovered(scenario, hideCoveredLeftoverRows).map((row) => row.id));
    const tertiaryVisible = new Set(filterLeftoverCoverageRowsHidingTertiary(scenario, hideTertiaryLeftoverRow).map((row) => row.id));
    const leftoverFillVisible = new Set(filterLeftoverCoverageRowsHidingLeftoverFill(scenario, hideLeftoverFillRow).map((row) => row.id));
    body.querySelectorAll("tr[data-stage]").forEach((row) => {
      row.hidden = !coveredVisible.has(row.dataset.stage) || !tertiaryVisible.has(row.dataset.stage) || !leftoverFillVisible.has(row.dataset.stage);
    });
  } catch {
    body.querySelectorAll("tr[data-stage]").forEach((row) => {
      row.hidden = false;
    });
  }
}

function renderLeftoverCoverageTable(rawScenario) {
  const body = document.querySelector("#leftover-coverage-rows");
  if (!body) return;
  const rows = leftoverCoverageRows(rawScenario);
  body.replaceChildren(...rows.map(leftoverRowCells));
  applyLeftoverCoverageDisplayFilter();
  const winner = document.querySelector("#leftover-print-winner");
  if (winner) {
    const coverage = computeResidualCoverage(rawScenario);
    winner.textContent = coverage.primary
      ? `Winner merchant: ${coverage.primary.merchant}`
      : "Winner merchant: None unlocked";
  }
  const leftoverFillEvidencePrint = document.querySelector("#leftover-print-fill-evidence");
  if (leftoverFillEvidencePrint) {
    leftoverFillEvidencePrint.textContent = leftoverFillEvidenceToMarkdown(rawScenario);
  }
  const tertiaryFillEvidencePrint = document.querySelector("#leftover-print-tertiary-evidence");
  if (tertiaryFillEvidencePrint) {
    tertiaryFillEvidencePrint.textContent = tertiaryFillEvidenceToMarkdown(rawScenario);
  }
  const uncoveredEvidencePrint = document.querySelector("#leftover-print-uncovered-evidence");
  if (uncoveredEvidencePrint) {
    uncoveredEvidencePrint.textContent = uncoveredLeftoverEvidenceToMarkdown(rawScenario);
  }
  const requestedPrint = document.querySelector("#leftover-print-requested");
  if (requestedPrint) {
    const market = evaluateMarket(rawScenario);
    requestedPrint.textContent = `Requested units: ${market.totalRequestedUnits}`;
  }
  renderLeftoverPrintOverlap(rawScenario);
  renderOrganizerLeftoverRows(rawScenario);
}

function renderLeftoverPrintOverlap(rawScenario) {
  const body = document.querySelector("#leftover-print-overlap-rows");
  if (!body) return;
  const matrix = variantOverlapMatrix(rawScenario);
  if (matrix.variants.length === 0) {
    setEmptyState(body, 4, "No offered variants.");
    return;
  }
  body.replaceChildren(...matrix.variants.map((entry) => {
    const row = document.createElement("tr");
    addCell(row, entry.variant);
    addCell(row, String(entry.offerCount));
    addCell(row, String(entry.buyerCount));
    addCell(row, String(entry.units));
    return row;
  }));
}

function renderOrganizerLeftoverRows(rawScenario) {
  const body = document.querySelector("#leftover-buyer-rows");
  if (!body) return;
  const coverage = computeResidualCoverage(rawScenario);
  const rows = organizerLeftoverRows(rawScenario);
  body.replaceChildren(...rows.map((entry, index) => {
    const row = document.createElement("tr");
    row.tabIndex = -1;
    row.dataset.index = String(index);
    if (entry.uncovered) row.classList.add("leftover-uncovered");
    const buyer = scenario.buyers.find((item) => item.id === coverage.leftoverBuyerIds[index]);
    addCell(row, buyer ? buyerDisplayLabel(buyer) : entry.label);
    addCell(row, String(entry.quantity));
    addCell(row, entry.status);
    return row;
  }));
}

function renderInspector(market) {
  if (!market.results.some(({ offer }) => offer.id === inspectedOfferId)) {
    inspectedOfferId = market.winner?.offer.id ?? market.ranked[0]?.offer.id ?? "";
  }
  const options = market.results.map((result) => {
    const option = document.createElement("option");
    option.value = result.offer.id;
    option.textContent = `${result.offer.merchant} / ${result.offer.variant}`;
    option.selected = result.offer.id === inspectedOfferId;
    return option;
  });
  elements.inspector.replaceChildren(...options);

  const result = market.results.find(({ offer }) => offer.id === inspectedOfferId);
  if (!result) {
    elements.inspectorSummary.textContent = "No offer is available to inspect.";
    elements.inspectorRows.replaceChildren();
    return;
  }
  elements.inspectorSummary.textContent = result.qualifies
    ? `${plural(result.deliveredBuyers, "buyer")} and ${plural(result.fulfilledUnits, "unit")} are included at ${money(market.scenario.currency).format(result.effectiveUnitPrice)} per item. ${result.activeTierIndex === 0 ? "Base price" : `Tier ${result.activeTierIndex}`} applies to every included unit. Fulfillment is ${result.offer.fulfillment === "pickup" ? "pickup, so shipping is not charged" : "shipping"}.`
    : "No whole-buyer cohort reaches a valid price band. The table below shows each band's allocation shortfall.";
  const formatter = money(market.scenario.currency);
  elements.tierRows.replaceChildren(...result.tierProgress.map((tier) => {
    const row = document.createElement("tr");
    addCell(row, tier.index === 0 ? "Base" : `Tier ${tier.index}`);
    addCell(row, tier.maximumUnits < tier.minimumUnits ? `Minimum ${tier.minimumUnits} exceeds capacity ${tier.maximumUnits}` : `${tier.minimumUnits} to ${tier.maximumUnits}`);
    addCell(row, formatter.format(tier.unitPrice));
    addCell(row, String(tier.compatibleUnits));
    addCell(row, String(tier.allocatedUnits));
    addCell(row, tier.selected ? "Selected" : tier.qualifies ? "Feasible" : `${tier.unitsShort} short`, tier.selected ? "status-pass" : "");
    return row;
  }));
  const buyers = new Map(market.scenario.buyers.map((buyer) => [buyer.id, buyer]));
  const allocations = new Map(result.allocations.map((allocation) => [allocation.buyerId, allocation]));
  const rows = result.buyerOutcomes.map((outcome) => {
    const buyer = buyers.get(outcome.buyerId);
    const row = document.createElement("tr");
    addCell(row, buyer ? buyerDisplayLabel(buyer) : outcome.buyerId);
    addCell(row, String(buyer?.quantity ?? 0));
    const presentation = outcomePresentation(outcome);
    addCell(row, presentation.status, presentation.className);
    addCell(row, presentation.explanation);
    const allocation = allocations.get(outcome.buyerId);
    for (const field of ["itemsCost", "shippingCost", "totalCost", "landedUnitCost"]) {
      addCell(row, allocation ? formatter.format(allocation[field]) : "Not allocated");
    }
    addCell(row, allocation ? allocation.exceedsCeilingAfterShipping
      ? `${formatter.format(-allocation.headroom)} over item ceiling after shipping`
      : `${formatter.format(allocation.headroom)} remaining` : "Not allocated", allocation?.exceedsCeilingAfterShipping ? "status-short" : "");
    return row;
  });
  elements.inspectorRows.replaceChildren(...rows);
  renderExclusionGroups(market.scenario, result.offer.id, buyers);
  renderNextTierGap(market.scenario, result.offer.id, buyers, formatter);
  renderCapacityBar(market.scenario, result.offer.id);
}

function renderCapacityBar(rawScenario, offerId) {
  const text = document.querySelector("#capacity-bar-text");
  const svg = document.querySelector("#capacity-bar");
  if (!text || !svg) return;
  const bar = capacityBar(rawScenario, offerId);
  const next = bar.nextTierThreshold === null ? "No cheaper tier threshold." : `Next cheaper tier starts at ${plural(bar.nextTierThreshold, "unit")}.`;
  text.textContent = bar.qualifies
    ? `${bar.filledUnits} of ${bar.capacity} capacity units are filled. ${plural(bar.leftoverUnits, "unit")} remain unused. Offer minimum is ${bar.minimumUnits}. ${next}`
    : `No units are filled. Capacity is ${bar.capacity} and the offer minimum is ${bar.minimumUnits}. ${next}`;
  const width = 400;
  const height = 48;
  const pad = 8;
  const trackWidth = width - pad * 2;
  const scale = (units) => pad + (units / Math.max(bar.capacity, 1)) * trackWidth;
  const filledWidth = Math.max(0, scale(bar.filledUnits) - pad);
  const minX = scale(Math.min(bar.minimumUnits, bar.capacity));
  const nextX = bar.nextTierThreshold === null ? null : scale(Math.min(bar.nextTierThreshold, bar.capacity));
  svg.replaceChildren();
  const ns = "http://www.w3.org/2000/svg";
  const append = (name, attrs) => {
    const node = document.createElementNS(ns, name);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
    svg.append(node);
    return node;
  };
  append("rect", { x: pad, y: 16, width: trackWidth, height: 16, fill: "#d8d0c3" });
  append("rect", { x: pad, y: 16, width: filledWidth, height: 16, fill: bar.qualifies ? "#f36f3d" : "#a9a090" });
  append("line", { x1: minX, y1: 10, x2: minX, y2: 38, stroke: "#211f55", "stroke-width": 2 });
  if (nextX !== null) append("line", { x1: nextX, y1: 10, x2: nextX, y2: 38, stroke: "#16745a", "stroke-width": 2, "stroke-dasharray": "4 3" });
  append("text", { x: pad, y: 12, fill: "#636174", "font-size": "10" }).textContent = "0";
  append("text", { x: width - pad, y: 12, fill: "#636174", "font-size": "10", "text-anchor": "end" }).textContent = String(bar.capacity);
}

function renderNextTierGap(rawScenario, offerId, buyers, formatter) {
  const summary = document.querySelector("#next-tier-summary");
  const names = document.querySelector("#next-tier-buyers");
  if (!summary) return;
  const gap = unitsToNextTier(rawScenario, offerId);
  const list = document.createElement("dl");
  appendDetail(list, "Current fulfilled units", gap.currentUnits);
  if (gap.nextMinimum === null) {
    appendDetail(list, "Next cheaper tier", "None");
  } else {
    appendDetail(list, "Next cheaper tier", `${plural(gap.nextMinimum, "unit")} at ${formatter.format(gap.nextPrice)}`);
    appendDetail(list, "Whole units still needed", gap.unitsNeeded === null ? "Not available" : gap.unitsNeeded);
    appendDetail(list, "Compatible units at next price", gap.compatibleUnitsAtNext);
    appendDetail(list, "Whole units that already fit next band", gap.allocatedUnitsAtNext);
    appendDetail(list, "Excluded buyers who could add units", `${plural(gap.supplierBuyerCount, "buyer")}, ${plural(gap.supplierUnits, "unit")}`);
  }
  appendDetail(list, "Reachable with current buyers", gap.reachable ? "Yes" : "No");
  const reason = document.createElement("p");
  reason.className = "canvas-note";
  reason.textContent = gap.reason;
  summary.replaceChildren(list, reason);
  if (!names) return;
  if (gap.supplierBuyerIds.length === 0) {
    names.textContent = "No currently excluded buyer can add whole units at the next cheaper price.";
    return;
  }
  names.textContent = `Organizer view: ${gap.supplierBuyerIds.map((id) => buyerDisplayLabel(buyers.get(id) ?? { id, label: id })).join(", ")}. Merchant-facing views show counts only.`;
}

function renderExclusionGroups(rawScenario, offerId, buyers) {
  const body = document.querySelector("#exclusion-groups");
  if (!body) return;
  const groups = groupExclusionReasons(rawScenario, offerId);
  if (groups.length === 0) {
    setEmptyState(body, 3, "No buyers are excluded from this offer.");
    return;
  }
  const copy = {
    price: "Unit price is above the item ceiling.",
    delivery: "Delivery is later than the buyer's limit.",
    variant: "The offered variant is not accepted.",
    category: "The product category does not match.",
    budget: "Items plus shipping exceed the order budget.",
    capacity_leftover: "The whole order fits merchant capacity but was omitted from the maximizing cohort.",
    quantity_vs_capacity: "The whole order is larger than merchant capacity.",
    minimum: "Constraints pass, but the offer misses its minimum."
  };
  const titles = {
    price: "Price",
    delivery: "Delivery",
    variant: "Variant",
    category: "Category",
    budget: "Budget",
    capacity_leftover: "Capacity leftover",
    quantity_vs_capacity: "Quantity vs remaining capacity",
    minimum: "Below minimum"
  };
  body.replaceChildren(...groups.map((group) => {
    const row = document.createElement("tr");
    addCell(row, titles[group.code] ?? group.code);
    addCell(row, String(group.count));
    const names = group.buyerIds.map((id) => buyerDisplayLabel(buyers.get(id) ?? { id, label: id })).join(", ");
    addCell(row, `${copy[group.code] ?? group.code} Organizer detail: ${names}.`);
    return row;
  }));
}

function outcomePresentation(outcome) {
  if (outcome.status === "included") {
    return { status: "Included", className: "status-pass", explanation: "All constraints pass and the whole order fits capacity." };
  }
  if (outcome.status === "minimum") {
    return { status: "Offer locked", className: "status-short", explanation: "All constraints pass and the order fits capacity, but the offer misses its minimum." };
  }
  if (outcome.status === "capacity") {
    return { status: "Capacity", className: "status-short", explanation: "All constraints pass, but this whole order is outside the capacity-maximizing cohort." };
  }
  const explanations = {
    category: "category differs",
    variant: "variant is not accepted",
    price: "unit price exceeds the ceiling",
    budget: "items plus shipping exceed the order budget",
    delivery: "delivery exceeds the limit"
  };
  return {
    status: "Incompatible",
    className: "status-short",
    explanation: outcome.reasons.map((reason) => explanations[reason]).join("; ")
  };
}

function renderDemand(rawScenario) {
  const groups = aggregateDemand(rawScenario);
  if (groups.length === 0) {
    const demandNote = document.createElement("p");
    demandNote.className = "canvas-note";
    demandNote.textContent = "No buyers are in this room, so there is no aggregate demand.";
    elements.demandGroups.replaceChildren(demandNote);
    return;
  }
  const formatter = money(rawScenario.currency);
  const cards = groups.map((group) => {
    const card = document.createElement("article");
    card.className = "demand-card";
    const title = document.createElement("strong");
    title.textContent = group.category;
    const heading = document.createElement("p");
    heading.textContent = `Accepted variants (${group.variants.length})`;
    const variants = document.createElement("ul");
    for (const name of group.variants) {
      const item = document.createElement("li");
      item.textContent = name;
      variants.append(item);
    }
    const list = document.createElement("dl");
    appendDetail(list, "Buyers", group.buyerCount);
    appendDetail(list, "Units", group.units);
    appendDetail(list, "Ceiling range", `${formatter.format(group.priceFloor)} to ${formatter.format(group.priceCeiling)}`);
    appendDetail(list, "Delivery range", `${group.earliestDelivery} to ${group.latestDelivery} days`);
    card.append(title, heading, variants, list);
    return card;
  });
  elements.demandGroups.replaceChildren(...cards);
}

function renderOrganizerBuyerVariantCounts(rawScenario) {
  const body = document.querySelector("#buyer-variant-counts");
  if (!body) return;
  const groups = organizerBuyerVariantCounts(rawScenario);
  if (groups.length === 0) {
    setEmptyState(body, 3, "No buyers are in this room, so there are no accepted-variant counts.");
    return;
  }
  body.replaceChildren(...groups.map((group) => {
    const row = document.createElement("tr");
    addCell(row, group.variant);
    addCell(row, String(group.buyerCount));
    addCell(row, String(group.units));
    return row;
  }));
}

function renderDeliveryHeatmap(rawScenario) {
  const text = document.querySelector("#delivery-heatmap-text");
  const svg = document.querySelector("#delivery-heatmap");
  if (!text || !svg) return;
  const map = deliveryHeatmap(rawScenario);
  text.textContent = map.buckets.map((bucket) => `${bucket.label}: ${plural(bucket.buyerCount, "buyer")}, ${plural(bucket.units, "unit")}`).join(". ") + ".";
  svg.replaceChildren();
  const ns = "http://www.w3.org/2000/svg";
  const maxUnits = Math.max(1, ...map.buckets.map((bucket) => bucket.units));
  const append = (name, attrs) => {
    const node = document.createElementNS(ns, name);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
    svg.append(node);
    return node;
  };
  map.buckets.forEach((bucket, index) => {
    const x = 8 + index * 78;
    const barHeight = (bucket.units / maxUnits) * 48;
    append("rect", { x, y: 64 - barHeight, width: 64, height: barHeight, fill: bucket.units ? "#f36f3d" : "#d8d0c3" });
    append("text", { x: x + 32, y: 80, fill: "#636174", "font-size": "9", "text-anchor": "middle" }).textContent = bucket.key;
  });
}

function renderVariantOverlap(rawScenario) {
  const note = document.querySelector("#variant-overlap-note");
  const head = document.querySelector("#variant-overlap-head");
  const body = document.querySelector("#variant-overlap-rows");
  if (!note || !head || !body) return;
  const matrix = variantOverlapMatrix(rawScenario);
  note.textContent = matrix.variants.map((entry) => `${entry.variant}: ${plural(entry.buyerCount, "buyer")}, ${plural(entry.units, "unit")} (${plural(entry.offerCount, "offer")})`).join(". ") + ".";
  const headerRow = document.createElement("tr");
  const corner = document.createElement("th");
  corner.scope = "col";
  corner.textContent = "Accepted variant";
  headerRow.append(corner);
  for (const entry of matrix.variants) {
    const th = document.createElement("th");
    th.scope = "col";
    th.textContent = entry.variant;
    headerRow.append(th);
  }
  head.replaceChildren(headerRow);
  body.replaceChildren(...matrix.cells.map((row, index) => {
    const tr = document.createElement("tr");
    const th = document.createElement("th");
    th.scope = "row";
    th.textContent = matrix.variants[index].variant;
    tr.append(th);
    for (const cell of row) addCell(tr, String(cell.buyerCount));
    return tr;
  }));
}

function addCell(row, text, className = "") {
  const cell = document.createElement("td");
  cell.textContent = text;
  if (className) cell.className = className;
  row.append(cell);
}

function setEmptyState(body, columns, message) {
  const row = document.createElement("tr");
  const cell = document.createElement("td");
  cell.colSpan = columns;
  cell.className = "empty-state";
  cell.textContent = message;
  row.append(cell);
  body.replaceChildren(row);
}

function appendDetail(list, term, value) {
  const wrapper = document.createElement("div");
  const dt = document.createElement("dt");
  const dd = document.createElement("dd");
  dt.textContent = term;
  dd.textContent = String(value);
  wrapper.append(dt, dd);
  list.append(wrapper);
}

function drawChart(market) {
  const canvas = elements.chart;
  const bounds = canvas.getBoundingClientRect();
  if (bounds.width === 0) return;
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  const height = Math.max(200, market.results.length * 64 + 12);
  canvas.style.height = `${height}px`;
  canvas.width = Math.floor(bounds.width * ratio);
  canvas.height = Math.floor(height * ratio);
  const context = canvas.getContext("2d");
  context.scale(ratio, ratio);
  const width = bounds.width;
  context.clearRect(0, 0, width, height);
  context.textBaseline = "middle";
  const top = 4;
  const rowHeight = 64;
  const threshold = result => result.tierProgress.find(tier => tier.selected)?.minimumUnits ?? result.offer.minimumUnits;
  const max = Math.max(1, ...market.results.map((result) => Math.max(result.fulfilledUnits, threshold(result))));
  const bar = (y, length, color) => {
    context.fillStyle = color;
    context.beginPath();
    context.roundRect(0, y + 25, length, 20, 4);
    context.fill();
  };

  market.results.forEach((result, index) => {
    const y = top + index * rowHeight;
    bar(y, width, "#ece6da");
    if (result.fulfilledUnits > 0) bar(y, (result.fulfilledUnits / max) * width, result.qualifies ? "#f36f3d" : "#a9a090");
    const minimumX = Math.min((threshold(result) / max) * width, width - 1);
    context.fillStyle = "#211f55";
    context.fillRect(minimumX - 1, y + 20, 2, 30);
    context.font = "13px system-ui";
    context.fillStyle = "#636174";
    context.textAlign = "right";
    const count = `${result.fulfilledUnits} fulfilled / ${threshold(result)} minimum`;
    context.fillText(count, width, y + 10);
    context.textAlign = "left";
    context.font = "600 13px system-ui";
    context.fillStyle = "#17162b";
    const room = width - context.measureText(count).width - 24;
    let name = `${result.offer.merchant} / ${result.offer.variant}`;
    while (name.length > 4 && context.measureText(name).width > room) name = trimLabel(name, name.length - 1);
    context.fillText(name, 0, y + 10);
  });
}

function plural(count, noun) {
  return `${count} ${noun}${count === 1 ? "" : "s"}`;
}

function trimLabel(value, limit) {
  return value.length <= limit ? value : `${value.slice(0, limit - 1)}…`;
}

function scheduleSave(cleanScenario) {
  clearTimeout(saveTimer);
  if (scenarioReadFailed) {
    savedState = "failed";
    document.querySelector("#save-state").textContent = "Previous autosave could not be read and is preserved. Export current edits as JSON. Reset this room explicitly to replace the unreadable save.";
    return;
  }
  savedState = "pending";
  document.querySelector("#save-state").textContent = "Saving locally…";
  saveTimer = setTimeout(() => saveNow(cleanScenario), 180);
}

function saveNow(cleanScenario) {
  clearTimeout(saveTimer);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cleanScenario));
    savedState = "saved";
    document.querySelector("#save-state").textContent = "Current valid room saved in this browser.";
  } catch {
    savedState = "failed";
    document.querySelector("#save-state").textContent = "Autosave unavailable. Export JSON before closing this page.";
    setStatus("This browser could not autosave the room.");
  }
}

async function importScenario(event) {
  const file = event.target.files?.[0];
  event.target.value = "";
  if (!file) return;
  const sequence = ++importSequence;
  if (file.size === 0) return setStatus("Import failed: the file is empty.");
  if (file.size > 250_000) return setStatus("Import files must be smaller than 250 KB.");
  try {
    const beforeRead = JSON.stringify(scenario);
    const text = await file.text();
    if (sequence !== importSequence) return;
    if (!text.trim()) return setStatus("Import failed: the file is empty.");
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch (error) {
      return setStatus(`Import failed: the file is not valid JSON${appJsonSyntaxHint(error)}.`);
    }
    const imported = scenarioFromFile(parsed);
    if (beforeRead !== JSON.stringify(scenario) && !window.confirm("The room changed while the file was read. Replace it with the imported room? Undo keeps the previous valid room.")) return;
    if (!allowReplaceDraft()) return;
    scenario = imported;
    inspectedOfferId = scenario.offers[0]?.id ?? "";
    renderReplacedRoom();
    setStatus("Scenario imported.", true);
  } catch (error) {
    if (sequence !== importSequence) return;
    setStatus(`Import failed: ${messageOf(error)}`);
  }
}

function renderReplacedRoom() {
  // A different room can reuse every ID without sharing either preview.
  buyerSortPreviewIds = null;
  offerSortPreviewIds = null;
  renderEditor();
  refresh();
}

async function readRoomJsonFile(file, label) {
  if (file.size === 0) throw new ScenarioError(`${label} is empty.`);
  if (file.size > 250_000) throw new ScenarioError(`${label} must be smaller than 250 KB.`);
  const text = await file.text();
  if (!text.trim()) throw new ScenarioError(`${label} is empty.`);
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch (error) {
    throw new ScenarioError(`${label} is not valid JSON${appJsonSyntaxHint(error)}.`);
  }
  return scenarioFromFile(parsed);
}

function clearOfferComparison() {
  offerComparisonSequence++;
  const output = document.querySelector("#offer-identity-compare");
  output.hidden = true;
  output.textContent = "";
  setStatus("Choose both room files, then compare by offer id.", true);
}

async function compareOfferIdentityFiles() {
  const sequence = ++offerComparisonSequence;
  const leftFile = document.querySelector("#compare-offer-json-left")?.files?.[0];
  const rightFile = document.querySelector("#compare-offer-json-right")?.files?.[0];
  const output = document.querySelector("#offer-identity-compare");
  if (!leftFile || !rightFile) {
    if (output) {
      output.hidden = true;
      output.textContent = "";
    }
    return setStatus("Choose two room JSON files to compare by offer id.");
  }
  try {
    const left = await readRoomJsonFile(leftFile, "Left room JSON");
    if (sequence !== offerComparisonSequence) return;
    const right = await readRoomJsonFile(rightFile, "Right room JSON");
    if (sequence !== offerComparisonSequence) return;
    const markdown = createOfferIdentityCompareMarkdown(left, right);
    if (output) {
      output.hidden = false;
      output.textContent = markdown;
    }
    setStatus("Compared rooms by offer id. Aggregates and counts only. Missing ids are listed, not zero-filled. The open room was not replaced.", true);
  } catch (error) {
    if (sequence !== offerComparisonSequence) return;
    if (output) {
      output.hidden = true;
      output.textContent = "";
    }
    setStatus(`Offer identity compare failed: ${messageOf(error)}`);
  }
}

async function importOffersCsv(event) {
  const file = event.target.files?.[0];
  event.target.value = "";
  if (!file) return;
  const sequence = ++importSequence;
  const revision = scenarioRevision;
  if (file.size === 0) return setStatus("Offer CSV import failed: the file is empty.");
  if (file.size > 250_000) return setStatus("Offer CSV files must be smaller than 250 KB.");
  try {
    const text = await file.text();
    if (sequence !== importSequence || revision !== scenarioRevision) return;
    if (!text.trim()) return setStatus("Offer CSV import failed: the file is empty.");
    const imported = importOffersFromCsv(scenario, text);
    if (!allowReplaceDraft()) return;
    scenario = imported;
    inspectedOfferId = scenario.offers[0]?.id ?? "";
    offerSortPreviewIds = null;
    renderEditor();
    refresh();
    setStatus(`Imported ${imported.offers.length} offers from CSV. Buyers were left unchanged.`, true);
  } catch (error) {
    if (sequence !== importSequence || revision !== scenarioRevision) return;
    setStatus(`Offer CSV import failed: ${messageOf(error)}`);
  }
}

async function importBuyersCsv(event) {
  const file = event.target.files?.[0];
  event.target.value = "";
  if (!file) return;
  const sequence = ++importSequence;
  const revision = scenarioRevision;
  if (file.size === 0) return setStatus("Buyer CSV import failed: the file is empty.");
  if (file.size > 250_000) return setStatus("Buyer CSV files must be smaller than 250 KB.");
  try {
    const text = await file.text();
    if (sequence !== importSequence || revision !== scenarioRevision) return;
    if (!text.trim()) return setStatus("Buyer CSV import failed: the file is empty.");
    const imported = importBuyersFromCsv(scenario, text);
    if (!allowReplaceDraft()) return;
    scenario = imported;
    buyerSortPreviewIds = null;
    renderEditor();
    refresh();
    setStatus(`Imported ${imported.buyers.length} buyers from CSV. Offers were left unchanged.`, true);
  } catch (error) {
    if (sequence !== importSequence || revision !== scenarioRevision) return;
    setStatus(`Buyer CSV import failed: ${messageOf(error)}`);
  }
}

function pasteBuyersTable() {
  const field = document.querySelector("#paste-buyers");
  const text = field?.value ?? "";
  try {
    const imported = importBuyersFromTable(scenario, text);
    if (!allowReplaceDraft()) return;
    scenario = imported;
    buyerSortPreviewIds = null;
    renderEditor();
    refresh();
    setStatus(`Replaced buyers from paste (${imported.buyers.length}). Offers were left unchanged. Undo restores the previous buyers.`, true);
  } catch (error) {
    setStatus(`Buyer paste failed: ${messageOf(error)}`);
  }
}

function exportScenario() {
  try {
    const clean = validateScenario(scenario);
    downloadFile(`${JSON.stringify(clean, null, 2)}\n`, "common-cart-scenario.json", "application/json");
    setStatus("Scenario exported.", true);
  } catch (error) {
    setStatus(`Export failed: ${messageOf(error)}`);
  }
}

function copyLeftoverFillEvidence() {
  try {
    copyTextWithFallback(
      leftoverFillEvidenceToMarkdown(scenario),
      "Leftover fill evidence copied as organizer-private Markdown. Summary, units, merchant, offer, capacity, fulfillment, delivery, pickup, minimum, and maximum. This is not a merchant export.",
      "Clipboard was blocked. Organizer-private leftover fill evidence Markdown is in the textarea. This is not a merchant export."
    );
  } catch (error) { setStatus(`Leftover fill evidence copy failed: ${messageOf(error)}`); }
}
function copyUncoveredLeftoverEvidence() {
  try {
    copyTextWithFallback(
      uncoveredLeftoverEvidenceToMarkdown(scenario),
      "Uncovered leftover evidence copied as organizer-private Markdown. Counts, units, remaining, and leftover-fill capacity facts. This is not a merchant export.",
      "Clipboard was blocked. Organizer-private uncovered leftover evidence Markdown is in the textarea. This is not a merchant export."
    );
  } catch (error) { setStatus(`Uncovered leftover evidence copy failed: ${messageOf(error)}`); }
}
function copyLeftoverOnlyEvidence() {
  try {
    copyTextWithFallback(
      leftoverOnlyEvidenceToMarkdown(scenario),
      "Leftover-only evidence copied as organizer-private Markdown. Count, units, quantities, headroom, capacity, and unit price. This is not a merchant export.",
      "Clipboard was blocked. Organizer-private leftover-only evidence Markdown is in the textarea. This is not a merchant export."
    );
  } catch (error) { setStatus(`Leftover-only evidence copy failed: ${messageOf(error)}`); }
}
function copyTertiaryFillEvidence() {
  try {
    copyTextWithFallback(
      tertiaryFillEvidenceToMarkdown(scenario),
      "Tertiary fill evidence copied as organizer-private Markdown. Remaining and offer capacity. This is not a merchant export.",
      "Clipboard was blocked. Organizer-private tertiary fill evidence Markdown is in the textarea. This is not a merchant export."
    );
  } catch (error) { setStatus(`Tertiary fill evidence copy failed: ${messageOf(error)}`); }
}
function copyWinningOfferEvidence() {
  try {
    copyTextWithFallback(
      winningOfferEvidenceToMarkdown(scenario),
      "Winning offer evidence copied. Merchant label, fulfillment, and remaining capacity. Buyer identities omitted.",
      "Clipboard was blocked. Winning offer evidence Markdown is in the textarea. Buyer identities omitted."
    );
  } catch (error) { setStatus(`Winning offer evidence copy failed: ${messageOf(error)}`); }
}

function copyLeftoverCoverage() {
  try {
    copyTextWithFallback(
      createLeftoverCoverageMarkdown(scenario),
      "Leftover coverage copied as organizer-private Markdown. Buyer counts and units only. This is not a merchant export.",
      "Clipboard was blocked. Organizer-private leftover Markdown is in the textarea. Buyer counts and units only. This is not a merchant export."
    );
  } catch (error) { setStatus(`Leftover copy failed: ${messageOf(error)}`); }
}

function copyLeftoverHeadroom() {
  try {
    copyTextWithFallback(
      createLeftoverHeadroomMarkdown(scenario),
      "Leftover unspent item headroom copied as organizer-private Markdown. Currency and counts only. Not a rebate. This is not a merchant export.",
      "Clipboard was blocked. Organizer-private leftover headroom Markdown is in the textarea. Currency and counts only. Not a rebate. This is not a merchant export."
    );
  } catch (error) { setStatus(`Leftover headroom copy failed: ${messageOf(error)}`); }
}

function copyRequestedUnits() {
  try {
    copyTextWithFallback(
      createRequestedUnitsMarkdown(scenario),
      "Requested units copied as organizer-private Markdown. Count only. This is not a merchant export.",
      "Clipboard was blocked. Organizer-private requested units Markdown is in the textarea. Count only. This is not a merchant export."
    );
  } catch (error) { setStatus(`Requested units copy failed: ${messageOf(error)}`); }
}

function copyTextWithFallback(text, successMessage, fallbackMessage) {
  const wrap = document.querySelector("#clipboard-fallback");
  const area = document.querySelector("#clipboard-fallback-text");
  const hideFallback = () => {
    if (wrap) wrap.hidden = true;
  };
  const showFallback = () => {
    if (!wrap || !area) {
      setStatus("Clipboard was blocked. The text could not be copied automatically.");
      return;
    }
    area.value = text;
    wrap.hidden = false;
    area.focus();
    area.select();
    setStatus(fallbackMessage);
  };
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(text).then(
      () => {
        hideFallback();
        setStatus(successMessage, true);
      },
      showFallback
    );
    return;
  }
  showFallback();
}

function downloadFile(content, filename, type) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([content], { type }));
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

async function shareScenario(redacted = false) {
  try {
    const encoded = redacted ? encodeRedactedScenario(scenario) : encodeScenario(scenario);
    const url = new URL(window.location.href);
    url.hash = `scenario=${encoded}`;
    window.history.replaceState(null, "", url);
    await navigator.clipboard.writeText(url.href);
    setStatus(redacted
      ? "Redacted share link copied. Buyer labels are Buyer 1 through N. IDs and constraints are unchanged."
      : "Share link copied. It contains this scenario's data.", true);
  } catch (error) {
    setStatus(error?.name === "NotAllowedError" ? "The share link is in the address bar, but clipboard access was denied." : `Share failed: ${messageOf(error)}`);
  }
}

function nextId(entries, prefix) {
  let number = entries.length + 1;
  while (entries.some(({ id }) => id === `${prefix}${String(number).padStart(2, "0")}`)) number += 1;
  return `${prefix}${String(number).padStart(2, "0")}`;
}

function money(currency) {
  try {
    return new Intl.NumberFormat(undefined, { style: "currency", currency, maximumFractionDigits: 2 });
  } catch {
    return new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 });
  }
}

function percent(value) {
  return new Intl.NumberFormat(undefined, { style: "percent", maximumFractionDigits: 0 }).format(value);
}

function setStatus(message, success = false) {
  elements.status.textContent = message;
  elements.status.classList.toggle("success", success);
}

function messageOf(error) {
  return error instanceof ScenarioError || error instanceof Error ? error.message : "The scenario is invalid.";
}

function appJsonSyntaxHint(error) {
  const message = String(error?.message ?? "").replace(/\s+/g, " ").trim();
  if (!message) return "";
  const lineColumn = message.match(/line (\d+)(?: column (\d+))?/i);
  if (lineColumn?.[2]) return ` (line ${lineColumn[1]}, column ${lineColumn[2]})`;
  if (lineColumn) return ` (line ${lineColumn[1]})`;
  const position = message.match(/position (\d+)/i);
  if (position) return ` (at position ${position[1]})`;
  return ` (${message})`;
}


function currentLimits() {
  return scenario.planning ?? {};
}

function setPurchaseLimits(planning) {
  if (Object.keys(planning).length) scenario.planning = planning;
  else delete scenario.planning;
  refresh();
}

function setPurchaseLimit(field, value) {
  const planning = { ...currentLimits() };
  if (value === "") delete planning[field];
  else planning[field] = value;
  setPurchaseLimits(planning);
}

function renderPurchaseLimits(room, keepTyping = false) {
  const form = document.querySelector("#purchase-limits");
  if (!form) return;
  const planning = room.planning ?? {};
  for (const input of form.querySelectorAll("[data-limit]")) {
    if (!keepTyping || input !== document.activeElement) input.value = planning[input.dataset.limit] ?? "";
    input.removeAttribute("aria-invalid");
  }
  const required = new Set(planning.requiredBuyerIds ?? []);
  const list = document.querySelector("#must-include-buyers");
  const labels = JSON.stringify(room.buyers.map((buyer) => [buyer.id, buyerDisplayLabel(buyer)]));
  if (list.dataset.labels !== labels) {
    list.dataset.labels = labels;
    list.replaceChildren(...room.buyers.map((buyer) => {
      const label = document.createElement("label");
      const box = document.createElement("input");
      box.type = "checkbox";
      box.value = buyer.id;
      label.append(box, buyerDisplayLabel(buyer));
      return label;
    }));
  }
  for (const box of list.querySelectorAll("input")) box.checked = required.has(box.value);
  document.querySelector("#must-include-count").textContent = required.size ? `${required.size} of ${room.buyers.length}` : "None";
  document.querySelector("#clear-limits").disabled = Object.keys(planning).length === 0;
}

function markInvalidLimits() {
  for (const input of document.querySelectorAll("#purchase-limits [data-limit]")) {
    if (!input.checkValidity()) input.setAttribute("aria-invalid", "true");
  }
}

/** Each suggestion changes one limit and leaves the others as they are. */
function planSuggestions(plan, room) {
  const { advice } = plan;
  if (!advice) return [];
  const formatter = money(room.currency);
  const names = new Map(room.buyers.map((buyer) => [buyer.id, buyerDisplayLabel(buyer)]));
  const release = (ids) => ({
    text: `Make ${ids.map((id) => names.get(id)).join(" and ")} optional`,
    field: "requiredBuyerIds",
    value: plan.limits.requiredBuyerIds.filter((id) => !ids.includes(id))
  });
  // Round a budget up to the cent, or the suggested value could fall just short.
  const cents = (value) => Math.ceil(value * 100 - 1e-6) / 100;
  const found = [];
  if (advice.nextBudget) {
    const total = cents(advice.nextBudget.totalCost);
    found.push({ text: `Raise the budget to ${formatter.format(total)} to buy ${advice.nextBudget.fulfilledUnits} units`, field: "maxTotalCost", value: total });
  }
  if (advice.budget !== null) found.push({ text: `Raise the budget to ${formatter.format(cents(advice.budget))}`, field: "maxTotalCost", value: cents(advice.budget) });
  if (advice.offers !== null) found.push({ text: `Allow ${advice.offers} offers`, field: "maxOffers", value: advice.offers });
  // Zero units or buyers would only allow a plan that buys nothing.
  if (advice.units) found.push({ text: `Lower minimum units to ${advice.units}`, field: "minimumUnits", value: advice.units });
  if (advice.buyers) found.push({ text: `Lower minimum buyers to ${advice.buyers}`, field: "minimumBuyers", value: advice.buyers });
  if (advice.releaseAnyOne.length) found.push(...advice.releaseAnyOne.map((id) => release([id])));
  else if (advice.releaseTogether.length) found.push(release(advice.releaseTogether));
  return found;
}

function renderPlanAdvice(plan, room) {
  const panel = document.querySelector("#plan-advice");
  if (!panel) return;
  const suggestions = planSuggestions(plan, room);
  const unsettled = plan.advice?.unchecked.length ?? 0;
  const blocked = plan.status === "infeasible";
  panel.hidden = !blocked && !suggestions.length;
  panel.classList.toggle("blocked", blocked);
  document.querySelector("#plan-advice-title").textContent = blocked ? "Change one limit to get a plan" : "Buy more";
  document.querySelector("#plan-advice-note").textContent = [
    blocked && !suggestions.length && !unsettled ? "No single limit is enough. Relax two or more of them." : "",
    blocked && suggestions.length ? `${suggestions.length === 1 ? "This change" : "Each change"} is enough alone and keeps your other limits.` : "",
    unsettled ? "Some limits could not be checked in a room this large, so they may help too." : ""
  ].filter(Boolean).join(" ");
  document.querySelector("#plan-advice-choices").replaceChildren(...suggestions.map(({ text, field, value }) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = text;
    button.addEventListener("click", () => {
      const planning = { ...currentLimits(), [field]: value };
      if (field === "requiredBuyerIds" && !value.length) delete planning[field];
      setPurchaseLimits(planning);
      document.querySelector("#multi-merchant-title").focus();
      setStatus(`Limit changed: ${text}. Undo restores the previous limit.`, true);
    });
    return button;
  }));
}

function placementText(place, formatter) {
  if (!place) return "Not in room";
  return place.offerId === null ? "Not served" : `${place.merchant}, ${place.quantity} for ${formatter.format(place.totalCost)}`;
}

// Comparing replans both rooms, so typing does not wait for it.
function scheduleComparison() {
  clearTimeout(comparisonTimer);
  if (comparedRoom) comparisonTimer = setTimeout(renderPlanComparison, 200);
}

function startComparison(room, name) {
  comparedRoom = { room, name };
  clearTimeout(comparisonTimer);
  renderPlanComparison();
}

function renderPlanComparison() {
  const panel = document.querySelector("#plan-comparison");
  panel.hidden = !comparedRoom;
  document.querySelector("#stop-plan-comparison").hidden = !comparedRoom;
  if (!comparedRoom) return;
  const summary = document.querySelector("#plan-comparison-summary");
  const rows = document.querySelector("#plan-comparison-rows");
  if (invalidDraft) {
    summary.textContent = "The comparison returns once every field is valid.";
    rows.replaceChildren();
    return;
  }
  try {
    const { saved, current, changes, currency } = comparePlans(comparedRoom.room, scenario);
    const formatter = money(currency);
    const describe = (plan) => plan.status === "infeasible" ? "no plan within its limits"
      : `${plan.fulfilledUnits} units for ${formatter.format(plan.totalCost)}${plan.status === "too_large" ? " (not proven best)" : ""}`;
    summary.textContent = `${comparedRoom.name}: ${describe(saved)}. Now: ${describe(current)}. ${changes.length === 0 ? "No buyer's result changed." : `${changes.length} ${changes.length === 1 ? "buyer" : "buyers"} changed.`}`;
    rows.replaceChildren(...changes.map(({ buyerId, label, before, after }) => {
      const row = document.createElement("tr");
      const shown = after ? buyerDisplayLabel({ id: buyerId, label }) : screenshotMode ? "Removed buyer" : label;
      for (const text of [shown, placementText(before, formatter), placementText(after, formatter)]) addCell(row, text);
      return row;
    }));
    if (!changes.length) setEmptyState(rows, 3, "Every buyer has the same offer, quantity and total.");
  } catch (error) {
    summary.textContent = `This room cannot be compared: ${messageOf(error)}`;
    rows.replaceChildren();
  }
}

async function comparePlanFile(event) {
  const file = event.target.files?.[0];
  event.target.value = "";
  if (!file) return;
  const sequence = ++planFileSequence;
  try {
    const room = await readRoomJsonFile(file, "The saved room file");
    if (sequence !== planFileSequence) return;
    if (room.currency !== scenario.currency) throw new ScenarioError(`it uses ${room.currency} and this room uses ${scenario.currency}.`);
    startComparison(room, room.title);
    setStatus("Compared with the saved room. The open room was not replaced.", true);
  } catch (error) {
    if (sequence === planFileSequence) setStatus(`Comparison failed: ${messageOf(error)}`);
  }
}

function bindPurchaseLimits() {
  for (const input of document.querySelectorAll("#purchase-limits [data-limit]")) {
    // A number field reports unreadable text as empty, which would drop the limit.
    input.addEventListener("input", () => setPurchaseLimit(input.dataset.limit, input.validity.badInput ? "unreadable" : input.value));
  }
  document.querySelector("#must-include-buyers").addEventListener("change", (event) => {
    const list = event.currentTarget;
    const ids = [...list.querySelectorAll("input:checked")].map((box) => box.value);
    setPurchaseLimit("requiredBuyerIds", ids.length ? ids : "");
  });
  document.querySelector("#clear-limits").addEventListener("click", () => {
    setPurchaseLimits({});
    document.querySelector("#multi-merchant-title").focus();
    setStatus("Purchase limits cleared. Undo restores them.", true);
  });
  document.querySelector("#keep-plan").addEventListener("click", () => {
    if (invalidDraft) return setStatus("Correct invalid inputs before you keep this plan.");
    startComparison(validateScenario(scenario), "Kept plan");
    setStatus("Plan kept until this page closes. Change the room or its limits to see who is affected.", true);
  });
  document.querySelector("#compare-plan").addEventListener("click", () => document.querySelector("#compare-plan-file").click());
  document.querySelector("#compare-plan-file").addEventListener("change", comparePlanFile);
  document.querySelector("#stop-plan-comparison").addEventListener("click", () => {
    planFileSequence++;
    comparedRoom = null;
    clearTimeout(comparisonTimer);
    renderPlanComparison();
    document.querySelector("#keep-plan").focus();
    setStatus("Comparison closed.", true);
  });
}

function renderMultiMerchantPlan(rawScenario) {
  const note = document.querySelector("#multi-merchant-note");
  const status = document.querySelector("#multi-merchant-status");
  const compareRows = document.querySelector("#multi-merchant-compare-rows");
  const assignmentRows = document.querySelector("#multi-merchant-assignment-rows");
  const unservedRows = document.querySelector("#multi-merchant-unserved-rows");
  if (!note || !status || !compareRows || !assignmentRows || !unservedRows) return;
  const market = evaluateMarket(rawScenario);
  const plan = planPurchases(rawScenario);
  const formatter = money(rawScenario.currency);
  const infeasible = plan.status === "infeasible";
  const limited = plan.limits ? " within your limits" : "";
  note.textContent = "Bounded exact plan on identical demand: maximum fulfilled units, then minimum landed cost, then fewest merchants, then deterministic order. This is a planning projection, not an order and not a fairness optimum.";
  status.textContent = infeasible
    ? "No plan meets every purchase limit. Nothing is assigned until a limit changes."
    : plan.optimal && plan.limits && !plan.fulfilledUnits
      ? "These limits leave no room for any whole order, so the plan buys nothing."
    : plan.optimal
      ? `Optimal plan${limited}, proven over ${plan.evaluatedNodes} partial plans. Every used merchant meets its minimum order and capacity with tiers repriced from actual units.`
      : `Best plan found${limited} after ${plan.evaluatedNodes} partial plans, not a proven optimum. Remove buyers or offers to finish the exact search.`;
  // A printed one-pager can reach a merchant, so it leaves out any line about limits.
  status.classList.toggle("print-private", Boolean(plan.limits));
  renderPlanAdvice(plan, rawScenario);
  compareRows.replaceChildren();
  const winnerRow = document.createElement("tr");
  for (const value of ["Single-offer winner", market.winner ? String(market.winner.fulfilledUnits) : "None",
    market.winner ? formatter.format(market.winner.totalCost) : "None", market.winner ? "1" : "0"]) {
    const cell = document.createElement("td");
    cell.textContent = value;
    winnerRow.append(cell);
  }
  const planRow = document.createElement("tr");
  for (const value of ["Multi-merchant plan", infeasible ? "None" : String(plan.fulfilledUnits),
    infeasible ? "None" : formatter.format(plan.totalCost), String(plan.merchantCount)]) {
    const cell = document.createElement("td");
    cell.textContent = value;
    planRow.append(cell);
  }
  compareRows.append(winnerRow, planRow);
  assignmentRows.replaceChildren();
  const buyerById = new Map(rawScenario.buyers.map((buyer) => [buyer.id, buyer]));
  for (const entry of plan.assignments) {
    const row = document.createElement("tr");
    const buyers = entry.buyerIds.map((id) => buyerDisplayLabel(buyerById.get(id))).join(", ");
    for (const value of [entry.merchant, entry.offerId, buyers, String(entry.units),
      formatter.format(entry.unitPrice), formatter.format(entry.shippingCost), formatter.format(entry.totalCost)]) {
      const cell = document.createElement("td");
      cell.textContent = value;
      row.append(cell);
    }
    assignmentRows.append(row);
  }
  if (!plan.assignments.length) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.colSpan = 7;
    cell.textContent = infeasible ? "No plan meets every purchase limit." : "No merchant meets its minimum order on these whole orders.";
    row.append(cell);
    assignmentRows.append(row);
  }
  unservedRows.replaceChildren();
  for (const entry of plan.unserved) {
    const row = document.createElement("tr");
    const buyer = buyerById.get(entry.buyerId);
    for (const value of [buyerDisplayLabel(buyer), String(entry.quantity), entry.note]) {
      const cell = document.createElement("td");
      cell.textContent = value;
      row.append(cell);
    }
    unservedRows.append(row);
  }
  if (!plan.unserved.length) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.colSpan = 3;
    cell.textContent = "Every order is assigned.";
    row.append(cell);
    unservedRows.append(row);
  }
}

function clearMultiMerchantPlan() {
  for (const id of ["#multi-merchant-note", "#multi-merchant-status"]) {
    const node = document.querySelector(id);
    if (node) node.textContent = id === "#multi-merchant-note" ? "Multi-merchant plan will appear once every field is valid." : "";
  }
  for (const id of ["#multi-merchant-compare-rows", "#multi-merchant-assignment-rows", "#multi-merchant-unserved-rows"]) {
    const body = document.querySelector(id);
    if (body) body.replaceChildren();
  }
  const advice = document.querySelector("#plan-advice");
  if (advice) advice.hidden = true;
}

function contingencyExperimentFromBuilder() {
  const type = document.querySelector("#contingency-type")?.value;
  const offerId = document.querySelector("#contingency-offer")?.value;
  const rawValue = document.querySelector("#contingency-value")?.value;
  if (type === "withdraw") return { type, offerId };
  if (type === "capacity") return { type, offerId, capacity: Math.trunc(Number(rawValue)) };
  if (type === "price") return { type, offerId, priceMultiplier: Number(rawValue) };
  return { type, offerId, deliveryDays: Math.trunc(Number(rawValue)) };
}

function renderContingencyOffers() {
  const select = document.querySelector("#contingency-offer");
  if (!select) return;
  const current = select.value;
  select.replaceChildren();
  for (const offer of scenario.offers) {
    const option = document.createElement("option");
    option.value = offer.id;
    option.textContent = `${offer.merchant} / ${offer.id}`;
    select.append(option);
  }
  if ([...select.options].some((option) => option.value === current)) select.value = current;
  const hint = document.querySelector("#contingency-value-hint");
  if (hint) {
    const type = document.querySelector("#contingency-type")?.value;
    hint.textContent = type === "capacity"
      ? "New capacity in whole units from 0 through 5,000."
      : type === "price"
        ? "Price multiplier above zero through 10; every band price scales together."
        : type === "delay"
          ? "New delivery promise in whole days from 0 through 365."
          : "Withdrawal ignores the value field.";
  }
}

function renderContingencyResults() {
  const status = document.querySelector("#contingency-status");
  const resultRows = document.querySelector("#contingency-result-rows");
  const orderRows = document.querySelector("#contingency-order-rows");
  if (!status || !resultRows || !orderRows) return;
  const formatter = money(scenario.currency);
  const buyerById = new Map(scenario.buyers.map((buyer) => [buyer.id, buyer]));
  resultRows.replaceChildren();
  orderRows.replaceChildren();
  for (const id of ["#contingency-results", "#contingency-orders"]) document.querySelector(id).hidden = contingencyRuns.length === 0;
  if (!contingencyRuns.length) {
    status.textContent = "No contingency experiment has run on this room yet.";
    return;
  }
  status.textContent = `${contingencyRuns.length} experiment${contingencyRuns.length === 1 ? "" : "s"} against identical demand.`;
  for (const result of contingencyRuns) {
    const row = document.createElement("tr");
    const delta = result.totalCostDelta === 0 ? formatter.format(0)
      : `${result.totalCostDelta > 0 ? "+" : "−"}${formatter.format(Math.abs(result.totalCostDelta)).replace(/^[^0-9]*/, "")}`;
    for (const value of [result.description, String(result.baseline.fulfilledUnits), String(result.contingency.fulfilledUnits),
      String(result.lostUnits), String(result.newlyFeasibleUnits), delta]) {
      const cell = document.createElement("td");
      cell.textContent = value;
      row.append(cell);
    }
    resultRows.append(row);
    const orders = document.createElement("tr");
    const lost = result.lostOrders.map((entry) => buyerDisplayLabel(buyerById.get(entry.buyerId))).join(", ") || "None";
    const gained = result.newlyFeasible.map((entry) => buyerDisplayLabel(buyerById.get(entry.buyerId))).join(", ") || "None";
    for (const value of [result.description, lost, gained]) {
      const cell = document.createElement("td");
      cell.textContent = value;
      orders.append(cell);
    }
    orderRows.append(orders);
  }
}

function clearContingencyResults() {
  contingencyRuns = [];
  const status = document.querySelector("#contingency-status");
  if (status) status.textContent = "Contingency experiments will appear once every field is valid.";
  for (const id of ["#contingency-result-rows", "#contingency-order-rows"]) {
    const body = document.querySelector(id);
    if (body) body.replaceChildren();
  }
  for (const id of ["#contingency-results", "#contingency-orders"]) document.querySelector(id).hidden = true;
}

function clearCartReview() {
  cartReviewSequence++;
  cartReviewPacket = null;
  const exportButton = document.querySelector('#cart-review-export');
  if (exportButton) exportButton.disabled = true;
  const origin = document.querySelector('#cart-review-origin');
  if (origin) origin.textContent = '';
  const output = document.querySelector('#cart-review-output');
  if (output) output.textContent = 'Run a review for the current valid room. Results clear when inputs change.';
}

function showCartReview(review) {
  const output = document.querySelector('#cart-review-output');
  output.replaceChildren();
  const heading = document.createElement('h3'); heading.textContent = review.title;
  const note = document.createElement('p'); note.textContent = review.note;
  const scroll = document.createElement('div'); scroll.className = 'cart-review-table'; scroll.tabIndex = 0;
  scroll.setAttribute('role', 'region'); scroll.setAttribute('aria-label', review.title + ' results');
  const table = document.createElement('table');
  const caption = document.createElement('caption'); caption.textContent = 'Private organizer review. Monetary values use ' + review.currency + '.';
  table.append(caption);
  const head = document.createElement('thead'), header = document.createElement('tr');
  for (const label of review.columns) { const cell = document.createElement('th'); cell.scope = 'col'; cell.textContent = label; header.append(cell); }
  head.append(header); table.append(head);
  const body = document.createElement('tbody');
  for (const values of review.rows) {
    const row = document.createElement('tr');
    values.forEach((value, index) => { const cell = document.createElement('td'); cell.dataset.label = review.columns[index]; cell.textContent = value === null ? 'Not available' : typeof value === 'number' ? new Intl.NumberFormat('en', { maximumFractionDigits: 8 }).format(value) : value; row.append(cell); });
    body.append(row);
  }
  if (!review.rows.length) { const row = document.createElement('tr'), cell = document.createElement('td'); cell.colSpan = review.columns.length; cell.textContent = 'No matching rows in this room.'; row.append(cell); body.append(row); }
  table.append(body); scroll.append(table); output.append(heading, note, scroll);
}

function initializeCartReview() {
  const select = document.querySelector('#cart-review-tool');
  for (const tool of CART_REVIEW_TOOLS) { const option = document.createElement('option'); option.value = tool.id; option.textContent = tool.title; select.append(option); }
  select.value = 'coverage';
  select.addEventListener('change', clearCartReview);
  document.querySelector('#cart-review-run').addEventListener('click', () => {
    clearCartReview();
    try {
      if (invalidDraft) throw new ScenarioError('Correct invalid room inputs before reviewing.');
      cartReviewPacket = createCartReviewPacket(screenshotMode ? redactBuyerLabels(scenario) : scenario, select.value);
      showCartReview(cartReviewPacket.review);
      document.querySelector('#cart-review-origin').textContent = 'Current room: ' + cartReviewPacket.scenario.title;
      document.querySelector('#cart-review-export').disabled = false;
    } catch (error) { clearCartReview(); setStatus(messageOf(error)); }
  });
}
initializeCartReview();
document.querySelector('#cart-review-export').addEventListener('click', () => {
  try {
    if (!cartReviewPacket) throw new ScenarioError('Run or inspect a review first.');
    downloadFile(JSON.stringify(cartReviewPacket), 'common-cart-private-review.json', 'application/json');
    setStatus('Private review packet exported. It contains buyer constraints and labels as displayed; review before sharing.', true);
  } catch (error) { setStatus(messageOf(error)); }
});
document.querySelector('#cart-review-import').addEventListener('click', () => document.querySelector('#cart-review-file').click());
document.querySelector('#cart-review-file').addEventListener('change', async (event) => {
  const file = event.target.files[0]; event.target.value = '';
  if (!file) return;
  clearCartReview();
  const sequence = cartReviewSequence;
  try {
    if (file.size > 1048576) throw new ScenarioError('Review packet exceeds 1 MiB.');
    const text = await file.text();
    if (sequence !== cartReviewSequence) return;
    const packet = replayCartReviewPacket(JSON.parse(text));
    cartReviewPacket = screenshotMode ? createCartReviewPacket(redactBuyerLabels(packet.scenario), packet.tool) : packet;
    document.querySelector('#cart-review-tool').value = packet.tool;
    showCartReview(cartReviewPacket.review);
    document.querySelector('#cart-review-origin').textContent = 'Inspected saved room: ' + packet.scenario.title + '. Current room unchanged.';
    document.querySelector('#cart-review-export').disabled = false;
    setStatus('Saved review recomputed and matched. Current room and autosave are unchanged.', true);
  } catch (error) { if (sequence !== cartReviewSequence) return; clearCartReview(); setStatus('Review could not be inspected: ' + messageOf(error)); }
});
