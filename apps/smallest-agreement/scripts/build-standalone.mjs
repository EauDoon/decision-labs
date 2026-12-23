import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const outputPath = new URL("../standalone.html", import.meta.url);
const inputs = {
  html: new URL("../index.html", import.meta.url),
  css: new URL("../styles.css", import.meta.url),
  model: new URL("../src/model.js", import.meta.url),
  app: new URL("../src/app.js", import.meta.url),
};
const stylesheetMarker = '<link rel="stylesheet" href="styles.css">';
const scriptMarker = '<script type="module" src="src/app.js"></script>';
const cspMarker = "    <title>The Smallest Agreement</title>";
const appImport = `import {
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

`;

function lf(value) {
  return value.replace(/\r\n?/gu, "\n");
}

function replaceOnce(value, marker, replacement, label) {
  const first = value.indexOf(marker);
  if (first === -1 || first !== value.lastIndexOf(marker)) {
    throw new Error(`${label} marker is missing or ambiguous.`);
  }
  return value.slice(0, first) + replacement + value.slice(first + marker.length);
}

function requireSafeInline(value, label) {
  if (/<\/script/iu.test(value) || /<\/style/iu.test(value) || /@import\b/iu.test(value) || /\burl\s*\(/iu.test(value)) {
    throw new Error(`${label} contains markup or a stylesheet reference that cannot be inlined safely.`);
  }
}

function inlineModel(value) {
  const inlined = value.replace(/^export\s+(?=(?:const|function|class)\b)/gmu, "");
  if (/^export\s/mu.test(inlined)) throw new Error("Model contains an unsupported export.");
  for (const name of ["MAX_COMBINATIONS", "canonicalProposal", "findSmallestAgreement", "formatPercent", "validateProposal"]) {
    if (!new RegExp(`\\b${name}\\b`, "u").test(inlined)) throw new Error(`Model is missing ${name}.`);
  }
  return inlined;
}

const standaloneCsp = "default-src 'none'; base-uri 'none'; object-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'none'; font-src 'none'; connect-src 'none'; media-src 'none'; worker-src 'none'; frame-src 'none'; form-action 'none'";

/**
 * Build the self-contained standalone.html document from index.html, CSS, and source modules.
 * The result is LF-normalized and contains no external resource references.
 * @returns {Promise<string>}
 */
export async function standaloneBytes() {
  const [html, css, model, app] = await Promise.all(Object.values(inputs).map(async (path) => lf(await readFile(path, "utf8"))));
  // The artifact names the release that produced it, so a version bump also
  // makes build-standalone --check fail until the page is rebuilt.
  const { version } = JSON.parse(await readFile(new URL("../package.json", import.meta.url), "utf8"));
  if (!/^\d+\.\d+\.\d+$/u.test(version)) throw new Error("package.json version must be x.y.z.");
  requireSafeInline(css, "Stylesheet");
  requireSafeInline(model, "Model");
  requireSafeInline(app, "Application");
  if (app.indexOf(appImport) === -1 || app.indexOf(appImport) !== app.lastIndexOf(appImport)) {
    throw new Error("Application model import is missing or ambiguous.");
  }

  const combinedScript = `${inlineModel(model)}\n${app.replace(appImport, "")}`;
  const inlineStyle = `\n${css}`;
  const inlineScript = `\n${combinedScript}`;
  let standalone = replaceOnce(html, stylesheetMarker, `<style>${inlineStyle}</style>`, "Stylesheet");
  standalone = replaceOnce(standalone, scriptMarker, `<script type="module">${inlineScript}</script>`, "Application script");
  standalone = replaceOnce(standalone, cspMarker, `    <meta http-equiv="Content-Security-Policy" content="${standaloneCsp}">\n    <meta name="generator" content="The Smallest Agreement ${version}">\n${cspMarker}`, "Content Security Policy");
  standalone = `${lf(standalone).trimEnd()}\n`;

  if (/<link\b/iu.test(standalone) || /<script\b[^>]*\bsrc\s*=/iu.test(standalone) || /\bhttps?:\/\//iu.test(standalone)) {
    throw new Error("Standalone output still contains an external resource reference.");
  }
  return standalone;
}

/**
 * Compare standalone artifacts after normalizing CR LF to LF.
 * @param {unknown} actual File contents to check.
 * @param {string} expected Fresh output of {@link standaloneBytes}.
 * @returns {boolean}
 */
export function isStandaloneCurrent(actual, expected) {
  return typeof actual === "string" && lf(actual) === lf(expected);
}

const usage = `Usage: node scripts/build-standalone.mjs [options]

Build or verify the self-contained standalone.html artifact.

Options:
  -h, --help    Show this help and exit
  --check       Verify standalone.html matches a fresh build without writing
`;

async function main(args) {
  if (args.includes("--help") || args.includes("-h")) {
    console.log(usage.trimEnd());
    return 0;
  }
  if (args.length > 1 || (args.length === 1 && args[0] !== "--check")) {
    throw new Error(usage.trimEnd());
  }
  const expected = await standaloneBytes();
  if (args[0] === "--check") {
    let actual;
    try {
      actual = await readFile(outputPath, "utf8");
    } catch {
      console.error("standalone.html is missing. Run npm run build:standalone.");
      return 1;
    }
    if (!isStandaloneCurrent(actual, expected)) {
      console.error("standalone.html is stale. Run npm run build:standalone.");
      return 1;
    }
    console.log("standalone.html is current and deterministic.");
    return 0;
  }
  await writeFile(outputPath, expected, "utf8");
  console.log(`Built ${fileURLToPath(outputPath).replace(root, "")}`);
  return 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).then((code) => { process.exitCode = code; }).catch((error) => {
    console.error(`Standalone build refused: ${error.message}`);
    process.exitCode = 1;
  });
}
