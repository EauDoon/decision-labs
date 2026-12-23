import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { createAgreementReviewPacket } from '../apps/smallest-agreement/src/model.js';
import { fixture } from '../apps/smallest-agreement/tests/review-fixture.mjs';
import { createWeekendReviewPacket, DEFAULT_SCENARIO } from '../apps/weekend-gap/src/model.js';

const root = fileURLToPath(new URL('../',import.meta.url));
const workshop = fileURLToPath(new URL('../scripts/workshop.mjs',import.meta.url));
function sandbox(t) {
  const base = mkdtempSync(join(tmpdir(), 'decision workshop '));
  t.after(() => rmSync(base, {recursive:true, force:true}));
  return {base, dir:join(base, 'workshop')};
}
function invoke(script, args, ok = true) {
  const result = spawnSync(process.execPath, [script,...args], {cwd:root, encoding:'utf8', timeout:30000});
  assert.ifError(result.error);
  assert.equal(result.status, ok ? 0 : 1, result.stderr || result.stdout);
  return ok ? result.stdout : result.stderr;
}
const json = (...args) => JSON.parse(invoke(workshop,args));
const fail = (...args) => invoke(workshop,args,false);
function save(path, object) { writeFileSync(path, JSON.stringify(object)); return path; }

test('a fresh CLI process at every step carries a four-workbench decision from packets through a retrospective and recovery', t => {
  const {base,dir} = sandbox(t);
  const example = JSON.parse(invoke('scripts/workshop-example.mjs',[]));
  assert.deepEqual(example.entries.map(e=>e.id).sort(), ['coffee','split']);
  example.entries.push({id:'support',packet:createAgreementReviewPacket(fixture(),'margin')},
    {id:'timing',packet:createWeekendReviewPacket(DEFAULT_SCENARIO,'days')});
  const book = save(join(base,'old-book.json'), example);
  assert.deepEqual(json('init',dir,'Which purchasing plan should we test?','Analyst'), {revision:1,round:1});
  json('--expect','1','import',dir,book);
  assert.match(fail('--expect','1','option',dir,'fast','Launch now'), /revision conflict/);
  json('option',dir,'fast','Launch now');
  json('option',dir,'small','Run a pilot');
  json('criterion',dir,'delivery','2','Delivery coverage');
  json('criterion',dir,'timing','1','Settlement flexibility');
  json('rate',dir,'fast','delivery','4','Offers meet forecast','coffee','split');
  json('rate',dir,'small','delivery','1','Pilot volume is low','support');
  json('rate',dir,'fast','timing','0','Thin reserve buffer','timing');
  assert.equal(json('compare',dir).complete,false);
  const partial = json('score-bounds',dir);
  assert.deepEqual(partial.rows, [
    {option:'fast',minimum:8,maximum:8,missing:[],canLead:true,canLeadAlone:true,alwaysLeads:true},
    {option:'small',minimum:2,maximum:6,missing:['timing'],canLead:false,canLeadAlone:false,alwaysLeads:false},
  ]);
  assert.equal(partial.complete,false);
  assert.deepEqual(json('score-bounds',dir,'3').rows,[]);
  assert.match(fail('score-bounds',dir,'0'),/outside journal/);
  assert.match(fail('decide',dir,'fast','A','Full launch'), /Complete every/);
  json('rate',dir,'small','timing','4','Pilot can be deferred','timing');
  assert.deepEqual(json('compare',dir).rows.map(r=>[r.option,r.points,r.rank]),[['fast',8,1],['small',6,2]]);
  assert.deepEqual(json('sensitivity',dir).map(s=>[s.omitted,s.changed]),[['delivery',true],['timing',false]]);
  assert.deepEqual(json('score-bounds',dir,'9'),partial);
  assert.equal(json('score-bounds',dir).complete,true);
  const revisions = json('score-ranges',dir);
  assert.deepEqual(revisions.leaders,['fast']);
  const rating = revisions.ratings.find(r=>r.option==='fast' && r.criterion==='delivery');
  assert.equal(rating.bestRivalPoints,6);
  assert.deepEqual(rating.alternatives.map(a=>[a.score,a.points,a.leaders,a.changed]),[
    [0,0,['small'],true], [1,2,['small'],true], [2,4,['small'],true],
    [3,6,['fast','small'],true], [4,8,['fast'],false],
  ]);
  assert.deepEqual(json('score-ranges',dir,'9'),{
    revision:9,complete:false,leaders:[],ratings:[],missing:[{option:'small',criteria:['timing']}],
  });
  assert.match(fail('--expect','9','score-ranges',dir),/revision conflict/);
  const weights = json('weight-ranges',dir);
  assert.deepEqual(weights.criteria.find(c=>c.criterion === 'timing').ranges, [
    {from:1,to:1,leaders:['fast']}, {from:2,to:100,leaders:['small']},
  ]);
  assert.deepEqual(json('weight-ranges',dir,'9'), {
    revision:9, complete:false, leaders:[], criteria:[],
    missing:[{option:'small',criteria:['timing']}],
  });
  assert.match(fail('--expect','9','weight-ranges',dir),/revision conflict/);
  assert.equal(json('status',dir).revision,10);
  const original = ['compare','sensitivity','backup'].map(cmd=>json(cmd,dir));
  json('challenge',dir,'queue','fast','Test weekend demand sensitivity.');
  assert.match(fail('decide',dir,'fast','A','Full launch'),/Resolve open/);
  json('resolve',dir,'queue','Documented the timing assumption.');
  assert.match(fail('decide',dir,'small','A','Pilot'), /override/);
  const signed = json('decide',dir,'small','Reviewer','Pilot','Limits initial exposure.');
  const baselineReport = invoke(workshop,['report',dir]);
  assert.match(baselineReport,/Limits initial exposure/);
  assert.match(fail('rate',dir,'small','timing','1','Change','timing'),/round is decided/);
  json('task',dir,'inspect','Reviewer','2028-02-29','Review actual fulfillment.');
  json('complete',dir,'inspect','Reviewed two delayed orders.');
  assert.match(fail('reopen',dir,'New timing evidence'),/outcome/);
  json('outcome',dir,'Two orders missed their cutoff.');
  json('reopen',dir,'Give settlement timing more weight.');
  json('reweight',dir,'timing','4');
  json('rate',dir,'small','timing','3','One missed cutoff under the pilot.','timing');
  assert.deepEqual(json('compare',dir).leaders,['small']);
  const revised = json('status',dir).revision;
  const historical = ['compare','sensitivity','backup'].map(cmd=>json(cmd,dir,'10'));
  assert.deepEqual(historical,original);
  assert.notDeepEqual(historical[1],json('sensitivity',dir));
  const earlier = join(base,'earlier');
  json('restore',earlier,save(join(base,'earlier.json'),historical[2]));
  assert.deepEqual(json('backup',earlier),original[2]);
  assert.deepEqual(json('compare',earlier).leaders,['fast']);
  assert.match(fail('backup',dir,'0'),/outside journal/);
  assert.match(fail('sensitivity',dir,String(revised+1)),/outside journal/);
  assert.match(fail('--expect','10','backup',dir,'10'),/revision conflict/);
  assert.equal(json('status',dir).revision,revised);
  const delta = json('ranking-diff',dir,String(signed.revision),String(revised));
  assert.deepEqual(delta.before.leaders,['fast']);
  assert.deepEqual(delta.after.leaders,['small']);
  assert.deepEqual(delta.rows.map(row => [row.option,row.before.points,row.after.points,row.before.possible,row.after.possible]),
    [['fast',8,8,12,24],['small',6,14,12,24]]);
  assert.deepEqual(delta.scoringEdits.map(edit => edit.type),['reweight','rate']);
  assert.equal(delta.leadersChanged,true);
  assert.deepEqual(json('ranking-diff',dir,String(signed.revision)),delta);
  assert.equal(json('ranking-diff',dir,'1','4').leadersChanged,null);
  assert.match(fail('ranking-diff',dir,String(revised),'1'),/chronological/);
  assert.match(fail('ranking-diff',dir,'0'),/outside journal/);
  assert.equal(json('status',dir).revision,revised);
  json('decide',dir,'small','Reviewer','Retain the pilot');
  assert.equal(invoke(workshop,['report',dir,String(signed.revision)]),baselineReport);
  const currentReport = invoke(workshop,['report',dir]);
  assert.match(currentReport, /Two orders missed/);
  const state = json('status',dir);
  assert.equal(state.round,2);
  assert.deepEqual(state.decisions.map(d=>d.ranking[0].points),[8,14]);
  assert.deepEqual(new Set(state.evidence.map(r=>r.app)), new Set(['smallest-agreement','partnership-breakpoint','common-cart','weekend-gap']));
  const backup = save(join(base,'backup.json'), json('backup',dir));
  const recovered = join(base,'new workshop');
  assert.equal(json('restore',recovered,backup).revision,state.revision);
  assert.equal(invoke(workshop,['report',recovered]),currentReport);
  assert.deepEqual(json('status',recovered),state);
  assert.deepEqual(json('score-ranges',recovered,'10'),revisions);
  assert.deepEqual(json('weight-ranges',recovered,'10'),weights);
  assert.match(fail('restore',dir,backup), /EEXIST/);
  assert.equal(readFileSync(book,'utf8'), JSON.stringify(example));
});

test('compare-backup finds the shared history before a restore without disclosing event content', t => {
  const {base,dir} = sandbox(t);
  json('init',dir,'Which trial?','Reviewer');
  const original = json('backup',dir);
  const copy = join(base,'copy');
  const path = save(join(base,'backup.json'),original);
  json('restore',copy,path);
  json('option',dir,'one','Small pilot');
  json('option',copy,'one','Full rollout');
  const left = json('backup',dir);
  const right = json('backup',copy);
  const compare = (source,backup) => json('compare-backup',source,save(path,backup));
  assert.deepEqual(compare(dir,right), {
    format:'decision-labs-backup-comparison/v1', relation:'diverged', sharedRevisions:1, firstDifference:2,
    workshop:{revision:2,remaining:1,nextType:'option'}, backup:{revision:2,remaining:1,nextType:'option'},
  });
  assert.equal(compare(dir,original).relation,'workshop-ahead');
  json('criterion',dir,'time','3','Time required');
  const longer = json('backup',dir);
  assert.equal(compare(copy,longer).relation,'diverged');
  const older = join(base,'older');
  json('restore',older,save(path,left));
  const ahead = compare(older,longer);
  assert.equal(ahead.relation,'backup-ahead');
  assert.deepEqual(ahead.workshop,{revision:2,remaining:0,nextType:null});
  assert.deepEqual(ahead.backup,{revision:3,remaining:1,nextType:'criterion'});
  const legacy = {format:'decision-labs-workshop/v2',events:left.events.map(event =>
    Object.fromEntries(Object.entries(event).reverse()))};
  const same = compare(older,left);
  assert.deepEqual(compare(older,legacy),same);
  assert.equal(same.relation,'identical');
  assert.equal(same.firstDifference,null);
  assert.match(fail('--expect','2','compare-backup',dir,path),/revision conflict/);
  assert.match(fail('compare-backup',dir,save(path,{...right,events:left.events})),/integrity/);
  assert.match(fail('compare-backup',dir,save(path,{...legacy,events:[...legacy.events,left.events[1]]})),/Duplicate ID/);
  assert.match(fail('compare-backup',dir,save(path,{...legacy,events:Array(513).fill(left.events[0])})),/512/);
  assert.deepEqual(json('backup',dir),longer);
  assert.deepEqual(json('backup',copy),right);
});

test('invalid imports, ambiguous JSON, missing links, invalid dates and malformed restores cannot partially advance a workshop', t => {
  const {base,dir} = sandbox(t);
  json('init',dir,'Question','Owner');
  const path = join(base,'book.json');
  const duplicate = '{"format":"A","format":"B","entries":[]}';
  writeFileSync(path,duplicate);
  assert.match(fail('import',dir,path),/Duplicate/);
  const example = JSON.parse(invoke('scripts/workshop-example.mjs',[]));
  const bad = structuredClone(example);
  bad.entries[1].packet.review.rows = [];
  assert.match(fail('import',dir,save(path,bad)), /replay failed/);
  assert.equal(json('status',dir).revision,1);
  assert.match(fail('option',dir,'bad/id','Unsafe'), /Invalid ID/);
  assert.match(fail('criterion',dir,'cost','0','Cost'), /Invalid weight/);
  assert.match(fail('criterion',dir,'cost','1e2','Cost'), /whole number/);
  assert.match(fail('import',dir,'https://invalid.example/casebook'), /local path/);
  assert.match(fail('option',dir,'safe','Forged\nline'), /Invalid label/);
  json('option',dir,'pilot','Pilot');
  json('criterion',dir,'cost','1','Cost');
  assert.match(fail('rate',dir,'pilot','cost','4','Claim','missing'), /Unknown evidence/);
  json('import',dir,save(path,example));
  assert.match(fail('import',dir,path), /Duplicate ID/);
  assert.match(fail('rate',dir,'pilot','cost','4','Claim','coffee','coffee'), /distinct evidence/);
  assert.match(fail('task',dir,'x','Person','2027-02-29','Review'), /calendar date/);
  assert.match(fail('report',dir,'9999'), /outside journal/);
  const backup = json('backup',dir);
  backup.events.push({type:'reopen',reason:'Bypass decision'});
  const target = join(base,'invalid restore');
  assert.match(fail('restore',target,save(path,backup)), /integrity/);
  const legacy = {format:'decision-labs-workshop/v2', events:backup.events};
  assert.match(fail('restore',target,save(path,legacy)), /decision and outcome/);
  assert.equal(existsSync(target),false);
  assert.equal(json('status',dir).revision,4);
});

test('ranking diff locates temporary reversals and ties even with the same final leader',t=>{
  const {base,dir}=sandbox(t);
  json('init',dir,'Which plan?','Lead');
  json('import',dir,save(join(base,'cases.json'),JSON.parse(invoke('scripts/workshop-example.mjs',[]))));
  json('option',dir,'fast','Fast');
  json('option',dir,'small','Small');
  json('criterion',dir,'delivery','2','Delivery');
  json('criterion',dir,'timing','1','Timing');
  json('rate',dir,'fast','delivery','4','Coverage','coffee');
  json('rate',dir,'small','delivery','1','Coverage','coffee');
  json('rate',dir,'fast','timing','0','Delay','split');
  json('rate',dir,'small','timing','4','Flexible','split');
  // Fast stays at 8. Small moves from 6 to 18, 14, 8 and then 5.
  json('reweight',dir,'timing','4');
  json('rate',dir,'small','timing','3','Revised','split');
  json('reweight',dir,'timing','2');
  json('reweight',dir,'timing','1');
  json('criterion',dir,'reach','1','Reach');
  json('rate',dir,'fast','reach','0','Limited','coffee');
  json('rate',dir,'small','reach','4','Wide','coffee');
  const backup = json('backup',dir);
  const result = json('ranking-diff',dir,'10','14');
  assert.equal(result.leadersChanged,false);
  assert.deepEqual(result.leaderTransitions,[
    {revision:11,complete:true,leaders:['small']},
    {revision:13,complete:true,leaders:['fast','small']},
    {revision:14,complete:true,leaders:['fast']},
  ]);
  assert.deepEqual(json('ranking-diff',dir,'14').leaderTransitions,[
    {revision:15,complete:false,leaders:[]},
    {revision:17,complete:true,leaders:['small']},
  ]);
  assert.deepEqual(json('ranking-diff',dir,'1','10').leaderTransitions,[
    {revision:10,complete:true,leaders:['fast']},
  ]);
  assert.deepEqual(json('ranking-diff',dir,'13','13').leaderTransitions,[]);
  assert.deepEqual(json('backup',dir),backup);
});
