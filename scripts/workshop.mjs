import { taskRecheckReport } from './task-rechecks.mjs';
import { taskBoard, taskInbox, taskLoad, taskPreview, taskCapacity, taskDiff } from './task-board.mjs';
import { exceptionReport } from './forecast-exceptions.mjs';
import { createHash } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import { fileURLToPath } from 'node:url';
import { reconcileForecasts } from './forecast-reconciliation.mjs';
import { bindReviewFiles, inspectReviewResponses, intakeReceipt, journalFingerprint, makeReviewHandoff, planReviewHandoffs, responseFingerprint } from './review-intake.mjs';
import { forecastScorecard } from './forecast-scorecard.mjs';
import { forecastNumber } from './outcome-review.mjs';
import { packetFromSnapshot } from './experiment-model.mjs';
import { readReviewFile } from './review-input.mjs';
import { replayWorkshop, replayRankings, forecastReferencePacket, validateEvent } from './workshop-model.mjs';
import { compareOptions, sensitivity, renderReport, weightRanges, scoreBounds, scoreRanges } from './workshop-report.mjs';
import { prepareWorkshopBase, createWorkshop, readWorkshop, appendWorkshop, checkWorkshopAppend, WORKSHOP_MAX_BYTES } from './workshop-store.mjs';

const LEGACY_BACKUP = 'decision-labs-workshop/v2';
const BACKUP = 'decision-labs-workshop-backup/v2.1';
const digest = events => createHash('sha256').update(JSON.stringify(events)).digest('hex');
const HELP = [
  'node scripts/workshop.mjs [--expect REVISION] COMMAND DIRECTORY [ARGUMENTS]',
  'init DIR QUESTION OWNER | import DIR V1_CASEBOOK | experiment DIR PLAN | sweep DIR SWEEP_PLAN',
  'option DIR ID LABEL | criterion DIR ID WEIGHT LABEL | reweight DIR CRITERION WEIGHT',
  'rate DIR OPTION CRITERION SCORE REASON EVIDENCE_ID...',
  'compare DIR [REVISION] | ranking-diff DIR FROM_REVISION [TO_REVISION] | sensitivity DIR [REVISION] | status DIR',
  'weight-ranges DIR [REVISION] | score-bounds DIR [REVISION] | score-ranges DIR [REVISION]',
  'challenge DIR ID OPTION REASON | resolve DIR ID RESOLUTION',
  'decide DIR OPTION OWNER REASON [OVERRIDE_REASON]',
  'task DIR ID OWNER YYYY-MM-DD DESCRIPTION | complete DIR ID NOTE',
  'task-load DIR YYYY-MM-DD [REVISION]',
  'task-capacity DIR YYYY-MM-DD LIMIT OFFER_REV [OFFER_REV...]',
  'task-diff DIR YYYY-MM-DD FROM_REVISION [TO_REVISION]',
  'task-preview DIR YYYY-MM-DD OFFER_REV [OFFER_REV...]',
  'task-board DIR YYYY-MM-DD [REVISION] | task-inbox DIR YYYY-MM-DD OWNER [REVISION]',
  'offer-task DIR TASK_ID TASK_REV DATE FROM TO NEW_DUE REASON',
  'answer-task DIR TASK_ID OFFER_REV DATE TO accept|decline REASON',
  'cancel-offer DIR TASK_ID OFFER_REV DATE FROM REASON',
  'rechecks DIR [REVISION] | plan-recheck DIR TASK_ID COMPLETION_REV PLAN_DATE DUE REVIEWER PURPOSE',
  'recheck DIR TASK_ID PRIOR_REV DATE NATIVE_PACKET SOURCE | recheck-missing DIR TASK_ID PRIOR_REV DATE REASON',
  'correct-recheck DIR TASK_ID CURRENT_REV FILING_DATE REVIEWER NATIVE_PACKET SOURCE REASON',
  'withdraw-recheck DIR TASK_ID CURRENT_REV FILING_DATE REVIEWER REASON',
  'recheck-packet DIR TASK_ID FILING_REV',
  'forecast DIR ID OPTION EVIDENCE_ID ROW METRIC EXPECTED TOLERANCE YYYY-MM-DD',
  'observe DIR ID YYYY-MM-DD NATIVE_PACKET SOURCE | missing DIR ID YYYY-MM-DD REASON',
  'correct DIR ID PRIOR_REVISION CORRECTION_DATE NATIVE_PACKET SOURCE REASON',
  'withdraw DIR ID PRIOR_REVISION CORRECTION_DATE REASON',
  'reviews DIR [ID [CUTOFF_REVISION]] | review-packet DIR FORECAST_ID OBSERVATION_REVISION',
  'reconcile DIR YYYY-MM-DD [REVISION] | reference-packet DIR FORECAST_ID [REVISION]',
  'handoff-plan DIR YYYY-MM-DD',
  'handoff DIR YYYY-MM-DD FORECAST_ID... | intake-check DIR HANDOFF RESPONSES',
  'intake-apply DIR HANDOFF RESPONSES | intake-receipt DIR REVISION',
  'exceptions DIR [REVISION] | accept-miss DIR FORECAST_ID OBS_REV DATE REVIEWER REASON',
  'assign-miss DIR FORECAST_ID OBS_REV DATE REVIEWER TASK_ID OWNER DUE DESCRIPTION REASON',
  'outcome DIR NOTE | reopen DIR REASON',
  'scorecard DIR [REVISION] | report DIR [REVISION]',
  'backup DIR [REVISION] | compare-backup DIR BACKUP_JSON | restore NEW_DIR BACKUP_JSON',
  'Scores run from 0 to 4, weights from 1 to 100. Backup JSON includes all private evidence.',
].join('\n');
function check(ok, reason = HELP) {
  if (!ok) throw new Error(reason);
}
function integer(str) {
  check(typeof str === 'string' && /^(0|[1-9]\d*)$/.test(str) && Number.isSafeInteger(Number(str)), 'Expected a whole number.');
  return Number(str);
}
const commands = {
  init: ['question','owner'], option:['id','label'], criterion:['id','weight','label'],
  reweight:['criterion','weight'], challenge:['id','option','reason'], resolve:['id','resolution'],
  'plan-recheck':['id','priorRevision','date','due','reviewer','reason'],
  'withdraw-recheck':['id','priorRevision','date','reviewer','reason'],
  'recheck-missing':['id','priorRevision','date','reason'],
  'offer-task':['id','priorRevision','date','from','to','due','reason'],
  'cancel-offer':['id','priorRevision','date','from','reason'],
  'answer-task':['id','priorRevision','date','to','answer','reason'],
  'accept-miss':['id','priorRevision','date','reviewer','reason'],
  'assign-miss':['id','priorRevision','date','reviewer','taskId','owner','due','text','reason'],
  missing:['id','date','reason'], task:['id','owner','due','text'], complete:['id','note'], outcome:['note'], reopen:['reason'],
};
async function makeEvent(type, args) {
  if (type === 'forecast') {
    check(args.length === 8);
    const [id,option,referenceId,row,metric,value,margin,due] = args;
    return {type,id,option,referenceId,row,metric,expected:forecastNumber(value),tolerance:forecastNumber(margin),due};
  }
  if (type === 'correct' || type === 'withdraw') {
    const [id,prior,date,...details] = args;
    check(args.length === (type === 'correct' ? 6 : 4));
    const priorRevision = integer(prior);
    if (type === 'withdraw') return {type,id,priorRevision,date,reason:details[0]};
    const [path,source,reason] = details;
    return {type,id,priorRevision,date,packet:await readReviewFile(path,1048576),source,reason};
  }
  if (type === 'correct-recheck') {
    check(args.length === 7);
    const [id,prior,date,reviewer,path,source,reason] = args;
    return {type,id,priorRevision:integer(prior),date,reviewer,packet:await readReviewFile(path,1048576),source,reason};
  }
  if (type === 'recheck') {
    check(args.length === 5);
    const [id,prior,date,path,source] = args;
    return {type,id,priorRevision:integer(prior),date,packet:await readReviewFile(path,1048576),source};
  }
  if (type === 'observe') {
    check(args.length === 4);
    const [id,date,path,source] = args;
    return {type,id,date,packet:await readReviewFile(path,1048576),source};
  }
  if (type === 'experiment' || type === 'sweep') {
    check(args.length === 1);
    return {type, plan: await readReviewFile(args[0], 2*1024*1024)};
  }
  if (type === 'import') {
    check(args.length === 1);
    return {type, book: await readReviewFile(args[0], 17 * 1024 * 1024)};
  }
  if (type === 'decide') {
    const [option, owner, reason, override = null] = args;
    check(args.length === 3 || args.length === 4);
    return {type, option, owner, reason, override};
  }
  if (type === 'rate') {
    const [option, criterion, score, reason, ...evidence] = args;
    check(args.length >= 5);
    return {type, option, criterion, score:integer(score), reason, evidence};
  }
  check(Object.hasOwn(commands, type) && args.length === commands[type].length);
  return {type, ...Object.fromEntries(commands[type].map((name, i) =>
    [name, ['weight','priorRevision'].includes(name) ? integer(args[i]) : args[i]]))};
}
function receipt(workshop) {
  return {revision:workshop.revision, round:workshop.state.round};
}

async function readBackup(path) {
  const backup = await readReviewFile(path, WORKSHOP_MAX_BYTES);
  check(backup && Array.isArray(backup.events), 'Expected a workshop backup.');
  if (backup.format === LEGACY_BACKUP) {
    check(Object.keys(backup).length === 2, 'Unexpected legacy backup fields.');
  } else {
    check(backup.format === BACKUP && Object.keys(backup).length === 4 &&
      backup.revision === backup.events.length && backup.sha256 === digest(backup.events),
      'Backup integrity check failed.');
  }
  return backup.events;
}

function compareBackup(current, saved) {
  const limit = Math.min(current.length,saved.length);
  let shared = 0;
  while (shared < limit && isDeepStrictEqual(current[shared],saved[shared])) shared++;
  const relation = shared < limit ? 'diverged'
    : current.length === saved.length ? 'identical'
    : current.length > saved.length ? 'workshop-ahead' : 'backup-ahead';
  const side = events => ({
    revision:events.length, remaining:events.length - shared, nextType:events[shared]?.type ?? null,
  });
  return {
    format:'decision-labs-backup-comparison/v1', relation, sharedRevisions:shared,
    firstDifference:relation === 'identical' ? null : shared + 1,
    workshop:side(current), backup:side(saved),
  };
}

export async function run(argv) {
  let expected;
  if (argv[0] === '--expect') {
    expected = integer(argv[1]);
    argv = argv.slice(2);
  }
  const [command, dir, ...args] = argv;
  if (argv.length === 1 && ['--help','-h'].includes(command)) return HELP;
  check(command && dir);
  if (command === 'init' || command === 'restore') {
    check(expected === undefined);
    let events;
    if (command === 'init') events = [await makeEvent(command, args)];
    else {
      check(args.length === 1);
      events = await readBackup(args[0]);
    }
    return receipt(await createWorkshop(dir, events, replayWorkshop));
  }
  const {state, revision, events} = await readWorkshop(dir, replayWorkshop);
  check(expected === undefined || expected === revision, 'Workshop revision conflict. Review the latest state.');
  if (command === 'compare-backup') {
    check(args.length === 1);
    const {workshop} = prepareWorkshopBase(await readBackup(args[0]), replayWorkshop);
    return compareBackup(events, workshop.events);
  }
  if (command === 'recheck-packet') {
    check(args.length === 2);
    const event = events[integer(args[1])-1];
    check(['recheck','correct-recheck'].includes(event?.type) && event.id === args[0], 'No native recheck packet at that task and revision.');
    return packetFromSnapshot(event.packet);
  }
  if (command === 'review-packet') {
    check(args.length === 2);
    const event = events[integer(args[1])-1];
    const submitted = event?.type === 'intake'
      ? event.responses.find(row => row.id === args[0] && ['observe','correct'].includes(row.kind))
      : event?.id === args[0] && ['observe','correct'].includes(event.type) ? event : null;
    check(submitted,'No native observation at that forecast and revision.');
    return packetFromSnapshot(submitted.packet);
  }
  function cutoff(value) {
    const at = value === undefined ? revision : integer(value);
    check(at > 0 && at <= revision, 'Report revision outside journal.');
    return at;
  }
  function stateAt(at) {
    return at === revision ? state : replayWorkshop(events.slice(0,at));
  }
  if (command === 'ranking-diff') {
    check(args.length === 1 || args.length === 2);
    const from = cutoff(args[0]), to = cutoff(args[1]);
    check(from <= to, 'Ranking revisions must be in chronological order.');
    const {before,after,scoringEdits,leaderTransitions} = replayRankings(events.slice(0,to),from);
    const earlier = new Map(before.rows.map(row => [row.option,row]));
    const later = new Map(after.rows.map(row => [row.option,row]));
    const ids = [...new Set([...earlier.keys(),...later.keys()])].sort();
    return {
      before:{revision:from, complete:before.complete, leaders:before.leaders},
      after:{revision:to, complete:after.complete, leaders:after.leaders},
      leadersChanged:before.complete && after.complete ? JSON.stringify(before.leaders) !== JSON.stringify(after.leaders) : null,
      rows:ids.map(option => ({option,before:earlier.get(option) ?? null,after:later.get(option) ?? null})),
      scoringEdits, leaderTransitions,
    };
  }
  if (command === 'task-capacity') {
    check(args.length >= 3);
    return taskCapacity(state,revision,args[0],integer(args[1]),args.slice(2).map(integer));
  }
  if (command === 'task-diff') {
    check(args.length === 2 || args.length === 3);
    const from = cutoff(args[1]), to = cutoff(args[2]);
    check(from <= to,'Task revisions must be in chronological order.');
    return taskDiff(taskBoard(stateAt(from),from,args[0]),taskBoard(stateAt(to),to,args[0]));
  }
  if (command === 'task-preview') {
    return taskPreview(state,revision,args[0],args.slice(1).map(integer));
  }
  if (command === 'task-inbox') {
    check(args.length === 2 || args.length === 3);
    const at = cutoff(args[2]);
    return taskInbox(stateAt(at),at,args[0],args[1]);
  }
  if (command === 'task-board' || command === 'task-load') {
    check(args.length === 1 || args.length === 2);
    const at = cutoff(args[1]);
    const report = command === 'task-board' ? taskBoard : taskLoad;
    return report(stateAt(at),at,args[0]);
  }
  if (command === 'handoff-plan') {
    check(args.length === 1);
    return planReviewHandoffs(state,revision,args[0]);
  }
  if (command === 'handoff') {
    const [asOf,...ids] = args;
    return makeReviewHandoff(state,revision,journalFingerprint(events)(),asOf,ids);
  }
  if (command === 'intake-receipt') {
    check(args.length === 1);
    const at = cutoff(args[0]);
    return intakeReceipt(events[at-1],stateAt(at),at);
  }
  if (command === 'intake-check' || command === 'intake-apply') {
    check(args.length === 2);
    const handoff = await readReviewFile(args[0],1024*1024);
    const document = await readReviewFile(args[1],17*1024*1024);
    const ids = bindReviewFiles(state,events,handoff,document);
    const review = inspectReviewResponses(state,handoff,document.responses,validateEvent);
    const event = {type:'intake',asOf:handoff.asOf,ids,handoffSha256:handoff.sha256,responses:review.ordered};
    if (command === 'intake-check') {
      if (review.valid) await checkWorkshopAppend(dir,revision,event);
      return {valid:review.valid,baseRevision:revision,prospectiveRevision:revision+1,
        handoffSha256:handoff.sha256,responseSha256:review.valid ? responseFingerprint(review.ordered) : null,
        errors:review.errors,items:review.items};
    }
    check(review.valid,'Intake rejected: ' + JSON.stringify(review.errors));
    const committed = await appendWorkshop(dir,revision,event,replayWorkshop);
    return intakeReceipt(event,committed.state,committed.revision);
  }
  if (command === 'reference-packet' || command === 'reconcile') {
    check(args.length === 1 || args.length === 2);
    const at = cutoff(args[1]);
    if (command === 'reference-packet') return forecastReferencePacket(events.slice(0,at),args[0]);
    return reconcileForecasts(stateAt(at),at,args[0]);
  }
  if (command === 'reviews') {
    check(args.length <= 2);
    if (!args.length) return state.forecasts;
    const snapshot = args.length === 2 ? stateAt(cutoff(args[1])) : state;
    const found = snapshot.forecasts.find(f=>f.id === args[0]);
    check(found,'Unknown forecast ID.');
    return found;
  }
  if (command === 'report' || command === 'scorecard' || command === 'exceptions' || command === 'rechecks' || command === 'weight-ranges' || command === 'score-bounds' || command === 'score-ranges') {
    check(args.length <= 1);
    const at = cutoff(args[0]);
    const snapshot = stateAt(at);
    if (command === 'score-ranges') return scoreRanges(snapshot,at);
    if (command === 'score-bounds') return scoreBounds(snapshot,at);
    if (command === 'weight-ranges') return weightRanges(snapshot,at);
    if (command === 'rechecks') return taskRecheckReport(snapshot,at);
    if (command === 'exceptions') return exceptionReport(snapshot,at);
    return command === 'scorecard' ? forecastScorecard(snapshot,at) : renderReport(snapshot,at);
  }
  if (['compare','sensitivity','backup'].includes(command)) {
    check(args.length <= 1);
    const at = cutoff(args[0]);
    if (command === 'compare') return compareOptions(stateAt(at));
    if (command === 'sensitivity') return sensitivity(stateAt(at));
    const saved = events.slice(0,at);
    return {format:BACKUP, revision:at, sha256:digest(saved), events:saved};
  }
  if (command === 'status') {
    check(!args.length);
    const {taskHistory, rechecks, ...status} = state; // Dedicated reports expose detailed task histories.
    return {revision, ...status};
  }
  const event = await makeEvent(command, args);
  return receipt(await appendWorkshop(dir, revision, event, replayWorkshop));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    const result = await run(process.argv.slice(2));
    const output = typeof result === 'string' ? result : JSON.stringify(result);
    process.stdout.write(output.endsWith('\n') ? output : output + '\n');
  } catch (error) {
    // Filesystem errors can include the caller's path. Use only the error code.
    console.error(error.code ? 'Workshop file operation failed (' + error.code + ').' : error.message);
    process.exitCode = 1;
  }
}
