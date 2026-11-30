import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { forecastRecord, selectForecasts, recordObservation, assessReading, forecastNumber } from '../scripts/outcome-review.mjs';
import { createPartnershipReviewPacket, clonePreset as deal } from '../apps/partnership-breakpoint/src/model.js';
import { createCartReviewPacket, clonePreset as cart } from '../apps/common-cart/src/model.js';
import { createAgreementReviewPacket } from '../apps/smallest-agreement/src/model.js';
import { fixture } from '../apps/smallest-agreement/tests/review-fixture.mjs';
import { createWeekendReviewPacket, DEFAULT_SCENARIO } from '../apps/weekend-gap/src/model.js';

const root=fileURLToPath(new URL('../',import.meta.url));
function quote(cost,capacity=130000,currency) {
  const scenario=deal('balanced');
  const actor=scenario.participants[0];
  actor.fixedMonthlyCost=cost;
  if (capacity === null) delete actor.capacity;
  else actor.capacity=capacity;
  if(currency) scenario.deal.currency=currency;
  return createPartnershipReviewPacket(scenario,'slack');
}
function call(name,args,ok=true) {
  const r=spawnSync(process.execPath,['scripts/'+name+'.mjs',...args],{cwd:root,encoding:'utf8',timeout:30000});
  assert.ifError(r.error);
  assert.equal(r.status,ok?0:1,r.stderr||r.stdout);
  return ok?r.stdout:r.stderr;
}
function workshop(t) {
  const temp=mkdtempSync(join(tmpdir(),'outcome review '));
  t.after(()=>rmSync(temp,{recursive:true,force:true}));
  const path=name=>join(temp,name),dir=path('journal');
  const save=(name,value)=>{writeFileSync(path(name),JSON.stringify(value));return path(name);};
  const ws=(op,...args)=>call('workshop',[op,dir,...args]);
  const fail=(op,...args)=>call('workshop',[op,dir,...args],false);
  const json=(op,...args)=>JSON.parse(ws(op,...args));
  const commit=(id,option,metric,expect,tol)=>ws('forecast',id,option,'quote','platform',metric,expect,tol,'2027-01-31');
  ws('init','Which quote?', 'Analyst');
  ws('import',save('book.json',{format:'decision-labs-casebook/v1',entries:[{id:'quote',packet:quote(2000)}]}));
  ws('option','low','Lower quote');ws('option','high','Higher quote');ws('criterion','buffer','1','Slack');
  ws('rate','low','buffer','4','Preserves headroom','quote');ws('rate','high','buffer','1','Less headroom','quote');
  return {temp,path,dir,save,ws,fail,json,commit};
}

test('inclusive absolute tolerance uses displayed decimal units, including zero, fractional edges and overflow',()=>{
  assert.deepEqual(assessReading(450,500,50),{status:'within-tolerance',delta:-50});
  assert.deepEqual(assessReading(200,500,50),{status:'outside-tolerance',delta:-300});
  assert.deepEqual(assessReading(0,0,0),{status:'within-tolerance',delta:0});
  assert.deepEqual(assessReading(2,1.9,0.1),{status:'within-tolerance',delta:0.1});
  assert.deepEqual(assessReading(2,1.9,0.09999999),{status:'outside-tolerance',delta:0.1});
  assert.equal(assessReading(Number.MAX_VALUE,-Number.MAX_VALUE,0).delta,null);
  assert.equal(assessReading(Number.MAX_VALUE,-Number.MAX_VALUE,0).status,'outside-tolerance');
});

test('authored decimals must round-trip as stated, including significant digits and subnormal boundaries',()=>{
  for(const [str,num] of [['1.00',1],['1e0',1],['1.2300E-2',0.0123],['0.1',0.1],['0e-900',0],
    ['9007199254740992',9007199254740992],['5e-324',Number.MIN_VALUE],['-1.0000000000000002',-1.0000000000000002]]) {
    assert.equal(forecastNumber(str),num);
  }
  for(const str of ['1.0000000000000001','0.10000000000000001','9007199254740993','1e-900','4e-324','1e900']) {
    assert.throws(()=>forecastNumber(str),/without rounding|representable range/);
  }
});

test('all four native contracts compare stable rows and keep percentage-point variance units',()=>{
  const c=cart(), a=fixture();
  const samples=[
    [quote(2000),'platform','profit-slack',500,'units/month'],
    [createCartReviewPacket(c,'coverage'),c.buyers[0].id,'requested-units',c.buyers[0].quantity,'units'],
    [createAgreementReviewPacket(a,'margin'),'package','threshold',a.threshold,'percentage points'],
    [createWeekendReviewPacket({...DEFAULT_SCENARIO,redemptionDemandAud:0},'days'),'friday','demand',0,'AUD'],
  ];
  for(const [packet,row,metric,expected,deltaUnit] of samples) {
    const f=forecastRecord({id:'target',option:'chosen',referenceId:'source',row,metric,expected,tolerance:0,due:'2027-02-28'},packet,1,5);
    selectForecasts([f],{round:1,revision:8,option:'chosen'});
    recordObservation(f,{type:'observe',packet,date:'2027-02-28',source:'Synthetic follow-up'},9);
    assert.equal(f.status,'within-tolerance');assert.equal(f.history[0].reading,expected);
    assert.equal(f.history[0].sameInputs,true);assert.equal(f.reference.deltaUnit,deltaUnit);
    assert.match(f.history[0].resultSha256,/^[a-f0-9]{64}$/);
  }
});

test('precommit and chosen-option gates, explicit missing, later native observations, disconfirmation and historical restore',t=>{
  const {path,dir,save,ws,fail,json,commit}=workshop(t);
  commit('edge','low','profit-slack','500','50');commit('miss','low','profit-slack','500','50');
  commit('zero','low','capacity-slack','0','0');commit('rejected','high','profit-slack','100','5');
  assert.equal(json('reviews','edge').status,'proposed');
  const cutoff=json('status').revision;
  assert.match(fail('missing','edge','2027-01-31','No packet'),/selected option/);
  assert.equal(json('status').revision,cutoff);
  const decision=json('decide','low','Owner','Use the lower quote.');
  const historical=ws('report');assert.match(historical,/expected 500/);
  assert.equal(json('reviews','rejected').status,'not-selected');
  assert.match(fail('forecast','late','low','quote','platform','profit-slack','500','50','2027-01-31'),/decided/);
  assert.match(fail('missing','rejected','2027-01-31','No packet'),/selected option/);
  assert.match(fail('missing','edge','2027-01-30','No packet'),/due date/);
  ws('missing','edge','2027-01-31','Updated operating quote delayed.');
  assert.equal(json('reviews','edge').status,'missing');
  assert.match(fail('missing','edge','2027-01-31','Updated operating quote delayed.'),/already recorded/);
  assert.match(fail('reopen','No evidence yet'),/decision and outcome/);
  const edge=quote(2050);
  const observed=json('observe','edge','2027-02-01',save('edge.json',edge),'Synthetic updated quote #7');
  const evidence=json('reviews','edge');
  assert.equal(evidence.reference.reading,500);
  assert.deepEqual(evidence.history.map(h=>h.status),['missing','within-tolerance']);
  assert.equal(evidence.history[1].delta,-50);assert.equal(evidence.history[1].sameInputs,false);
  assert.deepEqual(json('review-packet','edge',String(observed.revision)),edge);
  assert.match(fail('review-packet','miss',String(observed.revision)),/No native observation/);
  assert.match(fail('missing','edge','2027-02-02','Repeat'),/already closed/);
  assert.match(fail('observe','miss','2027-02-01',save('wrong-currency.json',quote(2300,130000,'AUD')),'wrong units'),/currency/);
  assert.match(fail('observe','miss','2027-02-01',save('wrong-app.json',createCartReviewPacket(cart(),'coverage')),'wrong app'),/native review/);
  ws('observe','miss','2027-02-01',save('bad.json',quote(2300)),'Synthetic revised quote #8');
  assert.equal(json('reviews','miss').status,'outside-tolerance');assert.equal(json('reviews','miss').history[0].delta,-300);
  assert.equal(ws('report',String(decision.revision)),historical);
  ws('reopen','The operating quote missed its target.');
  ws('observe','zero','2027-02-01',save('absent.json',quote(2000,null)),'Capacity omitted');
  assert.equal(json('reviews','zero').status,'unavailable');
  const zeroPacket=quote(2000,100000);
  assert.match(fail('observe','zero','2027-01-31',save('zero.json',zeroPacket),'Backdated'),/follow recorded/);
  ws('observe','zero','2027-02-02',path('zero.json'),'Declared capacity equals volume');
  const z=json('reviews','zero');
  assert.deepEqual(z.history.map(h=>h.reading),[null,0]);assert.equal(z.status,'within-tolerance');
  assert.equal(z.round,1);assert.equal(z.decisionRevision,decision.revision);
  const report=ws('report');assert.match(report,/outside-tolerance.*native reading 200.*-300/);
  assert.match(report,/within-tolerance.*native reading 0.*expected 0/);
  const backup=save('backup.json',json('backup'));
  call('workshop',['restore',path('new'),backup]);
  assert.equal(call('workshop',['report',path('new')]),report);
  assert.equal(call('workshop',['report',path('new'),String(decision.revision)]),historical);
  assert.equal(JSON.parse(call('workshop',['review-packet',path('new'),'edge',String(observed.revision)])).inputJSON,edge.inputJSON);
  assert.equal(JSON.parse(call('workshop',['status',dir])).forecasts.length,4);
});

test('invalid promises and tampered follow-up packets leave the last committed revision intact',t=>{
  const {save,ws,fail,json,commit}=workshop(t);
  const original=json('status').revision;
  for(const args of [
    ['f','bad','quote','platform','profit-slack','0','1','2027-01-01'],
    ['f','low','unknown','platform','profit-slack','0','1','2027-01-01'],
    ['f','low','quote','absent','profit-slack','0','1','2027-01-01'],
    ['f','low','quote','platform','absent','0','1','2027-01-01'],
    ['f','low','quote','platform','profit-slack','0','-1','2027-01-01'],
    ['f','low','quote','platform','profit-slack','1e900','0','2027-01-01'],
    ['f','low','quote','platform','profit-slack','1e-900','0','2027-01-01'],
    ['f','low','quote','platform','profit-slack','1.0000000000000001','0','2027-01-01'],
    ['f','low','quote','platform','profit-slack','1','0.10000000000000001','2027-01-01'],
    ['f','low','quote','platform','profit-slack','0','0','2027-02-29'],
  ]) fail('forecast',...args);
  assert.equal(json('status').revision,original);
  commit('original','low','profit-slack','500','50');
  assert.match(fail('forecast','original','low','quote','platform','profit-slack','499','50','2027-01-31'),/Duplicate/);
  const signed=json('decide','low','Owner','Proceed.');
  const bad=quote(2300);bad.review.rows[0][1]++;
  assert.match(fail('observe','original','2027-02-01',save('edited.json',bad),'Altered packet'),/canonical input or result/);
  assert.equal(json('status').revision,signed.revision);
  const b=json('backup');
  b.events.push({type:'observe',id:'original',date:'2027-02-01',packet:bad,source:'Altered'});
  const legacy={format:'decision-labs-workshop/v2',events:b.events};
  const p=save('malformed.json',legacy);
  assert.match(call('workshop',['restore',p+'.dir',p],false),/canonical input or result/);
});
