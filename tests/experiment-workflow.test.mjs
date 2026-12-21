import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { createPartnershipReviewPacket, clonePreset as deal } from '../apps/partnership-breakpoint/src/model.js';
import { createCartReviewPacket, clonePreset as cart } from '../apps/common-cart/src/model.js';
import { createAgreementReviewPacket } from '../apps/smallest-agreement/src/model.js';
import { fixture } from '../apps/smallest-agreement/tests/review-fixture.mjs';
import { createWeekendReviewPacket, DEFAULT_SCENARIO } from '../apps/weekend-gap/src/model.js';
import { inspectPacket, makePlan, runExperiment } from '../scripts/experiment-model.mjs';

const root = fileURLToPath(new URL('../',import.meta.url));
const base = () => createPartnershipReviewPacket(deal('balanced'),'slack');
const design = (path = '/participants/0/fixedMonthlyCost', from = 1800, to = 2000,
  row = 'platform', metric = 'profit-slack', direction = 'decrease') => ({
  id:'cost-test', question:'How does the modeled outcome move?',
  changes:[{path,from,to,reason:'Test the declared input.'}], prediction:{row,metric,direction},
});
function temp(t) {
  const dir = mkdtempSync(join(tmpdir(),'decision experiment '));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  return dir;
}
function call(script,args,ok=true) {
  const r = spawnSync(process.execPath,['scripts/'+script+'.mjs',...args],{cwd:root,encoding:'utf8',timeout:30000});
  assert.ifError(r.error);
  assert.equal(r.status,ok?0:1,r.stderr||r.stdout);
  return ok ? r.stdout : r.stderr;
}

test('each supported workbench runs a declared numeric intervention with native units', () => {
  const agreement = fixture();
  const cases = [
    [base(),design(),700,500,'units/month','matched'],
    [createCartReviewPacket(cart(),'coverage'),design('/buyers/0/quantity',2,3,'B01','requested-units','decrease'),2,3,'units','contradicted'],
    [createAgreementReviewPacket(agreement,'margin'),design('/threshold',agreement.threshold,100,'package','threshold','increase'),60,100,'percentage points','matched'],
    [createWeekendReviewPacket(DEFAULT_SCENARIO,'days'),design('/redemptionDemandAud',DEFAULT_SCENARIO.redemptionDemandAud,0,'friday','demand','decrease'),null,0,'AUD','matched'],
  ];
  for (const [packet,definition,before,after,deltaUnit,verdict] of cases) {
    const original = JSON.stringify(packet);
    assert.ok(inspectPacket(packet).inputs.some(input=>input.path === definition.changes[0].path));
    const plan = makePlan(packet,definition);
    const {result,book} = runExperiment(plan);
    assert.equal(book.entries[0].packet.inputJSON,packet.inputJSON);
    assert.notEqual(...result.inputs.map(item=>item.sha256));
    assert.equal(result.prediction.verdict,verdict);
    assert.equal(result.prediction.deltaUnit,deltaUnit);
    if (before !== null) assert.equal(result.prediction.before,before);
    assert.equal(result.prediction.after,after);
    assert.equal(result.prediction.delta,after-result.prediction.before);
    assert.deepEqual(runExperiment(JSON.parse(JSON.stringify(plan))).result,result);
    assert.equal(JSON.stringify(packet),original);
  }
});

test('unavailable slack retains a null verdict, and declared constant effect is a match', () => {
  const config = deal('balanced');
  delete config.participants[0].capacity;
  const prediction = design();
  prediction.prediction.metric = 'capacity-slack';
  const absent = runExperiment(makePlan(createPartnershipReviewPacket(config,'slack'),prediction)).result.prediction;
  assert.deepEqual([absent.before,absent.after,absent.delta,absent.observed,absent.verdict],[null,null,null,null,'unavailable']);
  prediction.prediction = {row:'distributor',metric:'profit-slack',direction:'unchanged'};
  assert.equal(runExperiment(makePlan(base(),prediction)).result.prediction.verdict,'matched');
});

test('editing fails closed on stale, unsupported, normalized or dangerous input', () => {
  const packet = base();
  const original = JSON.stringify(packet);
  for (const [path,from,to] of [
    ['/participants/0/fixedMonthlyCost',2,0], ['/participants/00/fixedMonthlyCost',1800,5],
    ['/participants/0/fixedMonthlyCost',1800,-5], ['/participants/__proto__/polluted',1,2],
    ['/constructor/prototype/polluted',1,2], ['/participants/0/name',1,2], ['/missing',0,2],
    ['/participants/0/fixedMonthlyCost',1800,1800], ['/participants/0/fixedMonthlyCost',1800,Infinity],
  ]) assert.throws(()=>makePlan(packet,design(path,from,to)));
  const repeated = design();
  repeated.changes.push({...repeated.changes[0]});
  assert.throws(()=>makePlan(packet,repeated),/Repeated/);
  const unknown = design();
  unknown.prediction.row = 'absent';
  assert.throws(()=>makePlan(packet,unknown),/unknown native/);
  const tamper = structuredClone(packet);
  tamper.review.rows[0][1]++;
  assert.throws(()=>makePlan(tamper,design()));
  assert.equal({}.polluted,undefined);
  assert.equal(JSON.stringify(packet),original);
});

test('real CLI plan, reproducible outcome, evidence book, attachment, choice and recovery', t => {
  const dir=temp(t);
  const file=name=>join(dir,name);
  const write=(name,content)=>{writeFileSync(file(name),content);return file(name);};
  const fixturePath=write('packet.json',JSON.stringify(base()));
  const spec=write('design.json',JSON.stringify(design()));
  const plan=write('plan.json',call('experiment',['plan',fixturePath,spec]));
  const savedResult=call('experiment',['run',plan]);
  assert.equal(call('experiment',['run',plan]),savedResult);
  assert.ok(JSON.parse(call('experiment',['inspect',fixturePath])).rows.some(r=>r.id==='platform'));
  const book=write('book.json',call('experiment',['book',plan]));
  assert.equal(JSON.parse(call('casebook',['verify',book])).verified,2);
  const work=file('journal');
  const ws=(command,...args)=>call('workshop',[command,work,...args]);
  ws('init','Which cost structure?','Owner');
  ws('experiment',plan);
  assert.match(call('workshop',['experiment',work,plan],false),/Duplicate ID/);
  ws('option','base','Current');
  ws('option','variant','Higher costs');
  ws('criterion','margin','4','Profit slack');
  ws('rate','base','margin','4','Greater modeled slack.','cost-test-base');
  ws('rate','variant','margin','2','Less modeled slack.','cost-test-variant');
  ws('decide','base','Facilitator','Retain current fixed cost.');
  const report=ws('report');
  assert.match(report,/Paired native experiments/);
  assert.match(report,/Platform.*700 to 500.*-200.*matched/);
  assert.match(report,/Retain current fixed cost/);
  assert.match(call('workshop',['experiment',work,plan],false),/decided/);
  const backup=JSON.parse(ws('backup'));
  const restore=(target,b,ok)=>call('workshop',['restore',file(target),write('restore.json',JSON.stringify(b))],ok);
  restore('restored',backup,true);
  assert.equal(call('workshop',['report',file('restored')]),report);
  const legacy = {format:'decision-labs-workshop/v2',events:[backup.events[0]]};
  restore('legacy',legacy,true);
  assert.equal(JSON.parse(call('workshop',['status',file('legacy')])).revision,1);
  for (const edit of [b=>b.events.pop(), b=>{b.events[0].owner='Another label';}]) {
    const damaged=structuredClone(backup); edit(damaged);
    assert.match(restore('damaged',damaged,false),/integrity/);
    assert.equal(existsSync(file('damaged')),false);
  }
  assert.match(call('experiment',['plan',fixturePath,write('duplicate.json','{"id":1,"id":2}')],false),/Duplicate/);
  assert.equal(readFileSync(fixturePath,'utf8'),JSON.stringify(base()));
});

test('isolate exposes offsetting assumptions and keeps combined predictions intact', t => {
  const dir=temp(t), path=join(dir,'trial.json');
  const input=design();
  input.changes.push(design('/deal/monthlyVolume',100000,105000).changes[0]);
  const plan=makePlan(base(),input);
  const saved=JSON.stringify(plan);
  writeFileSync(path,saved);
  const report=JSON.parse(call('experiment',['isolate',path]));
  assert.deepEqual(report.combined,runExperiment(plan).result.prediction);
  assert.equal(report.combined.delta,0);
  assert.deepEqual(report.isolated.map(r=>[r.path,r.status,r.after,r.delta]),[
    ['/participants/0/fixedMonthlyCost','measured',500,-200],
    ['/deal/monthlyVolume','measured',900,200],
  ]);
  assert.equal(readFileSync(path,'utf8'),saved);
  plan.design.changes[0].to++;
  writeFileSync(path,JSON.stringify(plan));
  assert.ok(call('experiment',['isolate',path],false));
});

test('isolate keeps coupled changes and missing measurements distinct from zero', t => {
  const dir=temp(t), path=join(dir,'changes.json');
  const input=design('/participants/0/revenueShare',0.4,0.35);
  input.changes.push(design('/participants/1/revenueShare',0.35,0.4).changes[0],
    design('/deal/monthlyVolume',100000,105000).changes[0]);
  const run = packet=>{
    writeFileSync(path,JSON.stringify(makePlan(packet,input)));
    return JSON.parse(call('experiment',['isolate',path])).isolated;
  };
  assert.deepEqual(run(base()).map(x=>[x.status,x.delta]),
    [['incompatible',null],['incompatible',null],['measured',200]]);
  const config=deal('balanced');
  delete config.participants[0].capacity;
  input.prediction.metric='capacity-slack';
  const missing=run(createPartnershipReviewPacket(config,'slack'));
  assert.equal(missing[2].status,'unavailable');
  assert.equal(missing[2].delta,null);
  input.prediction.metric='profit-slack';
  input.changes=[design('/participants/1/fixedMonthlyCost',500,650).changes[0]];
  const flat=run(base());
  assert.equal(flat[0].status,'measured');
  assert.equal(flat[0].delta,0);
});
