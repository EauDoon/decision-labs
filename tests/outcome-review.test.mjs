import assert from 'node:assert/strict';
import { execFile, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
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

test('correct and withdraw preserve the forecast, raw native packets and revision-specific reports across recovery',t=>{
  const {save,path,ws,fail,json,commit}=workshop(t);
  commit('buffer','low','profit-slack','500','50');
  const decision=json('decide','low','Reviewer','Use the simulated low quote.');
  const first=quote(2050), replacement=quote(2300);
  const firstFile=save('first.json',first), replacementFile=save('replacement.json',replacement);
  const firstRev=json('observe','buffer','2027-02-01',firstFile,'February quote').revision;
  const firstReport=ws('report');
  ws('reopen','Compare the next pair of quotes.');
  const correctedRev=json('correct','buffer',String(firstRev),'2027-02-03',replacementFile,
    'Corrected quote','The original fixed cost was transcribed incorrectly.').revision;
  const corrected=json('reviews','buffer');
  assert.equal(corrected.round,1);
  assert.equal(corrected.decisionRevision,decision.revision);
  assert.equal(corrected.expected,500);
  assert.equal(corrected.tolerance,50);
  assert.equal(corrected.originalOutcomeRevision,firstRev);
  assert.equal(corrected.currentOutcomeRevision,correctedRev);
  assert.deepEqual(corrected.history.map(h=>[h.reading,h.delta,h.status]),[
    [450,-50,'within-tolerance'],[200,-300,'outside-tolerance']]);
  assert.equal(corrected.history[1].date,'2027-02-01');
  assert.equal(corrected.history[1].correctionDate,'2027-02-03');
  assert.equal(corrected.history[1].supersedesRevision,firstRev);
  assert.equal(corrected.history[1].source,'Corrected quote');
  const withdrawnRev=json('withdraw','buffer',String(correctedRev),'2027-02-04','Quote B belongs to another ledger.').revision;
  const withdrawn=json('reviews','buffer');
  assert.equal(withdrawn.status,'withdrawn');
  assert.equal(withdrawn.history.at(-1).supersedesRevision,correctedRev);
  assert.equal(Object.hasOwn(withdrawn.history.at(-1),'reading'),false);
  assert.match(fail('review-packet','buffer',String(withdrawnRev)),/No native observation/);
  assert.match(fail('withdraw','buffer',String(withdrawnRev),'2027-02-04','Again'),/already been withdrawn/);
  assert.match(fail('observe','buffer','2027-02-05',firstFile,'Bypass'),/already closed/);
  assert.match(fail('missing','buffer','2027-02-05','Bypass'),/already closed/);
  assert.equal(json('status').revision,withdrawnRev);
  const reinstated=json('correct','buffer',String(withdrawnRev),'2027-02-05',firstFile,
    'Checked original quote','Checked the matching cost against the synthetic ledger.').revision;
  assert.equal(json('reviews','buffer').status,'within-tolerance');
  const before=String(firstRev), after=String(correctedRev);
  assert.equal(ws('report',before),firstReport);
  assert.deepEqual(json('reviews','buffer',after),corrected);
  assert.deepEqual(json('reviews','buffer',String(withdrawnRev)),withdrawn);
  assert.match(ws('report'),/correction filed 2027-02-03.*supersedes revision.*transcribed incorrectly.*native reading 200/);
  const backup=save('backup.json',json('backup')), restored=path('restored');
  rmSync(firstFile);rmSync(replacementFile);
  call('workshop',['restore',restored,backup]);
  for(const rev of [decision.revision,firstRev,correctedRev,withdrawnRev,reinstated]) {
    assert.equal(call('workshop',['report',restored,String(rev)]),ws('report',String(rev)));
    assert.equal(call('workshop',['reviews',restored,'buffer',String(rev)]),ws('reviews','buffer',String(rev)));
  }
  for(const [rev,packet] of [[firstRev,first],[correctedRev,replacement],[reinstated,first]]) {
    const recovered=call('workshop',['review-packet',restored,'buffer',String(rev)]);
    assert.equal(recovered.trim(),JSON.stringify(packet));
    const book=call('casebook',['pack','saved='+save('saved.json',JSON.parse(recovered))]);
    call('casebook',['verify',save('proof.json',JSON.parse(book))]);
  }
});

test('corrections distinguish native zero, unavailable evidence and withdrawal before the next round',t=>{
  const {save,ws,fail,json,commit}=workshop(t);
  commit('room','low','capacity-slack','0','0');
  ws('decide','low','Reviewer','Use the low quote.');
  const original=save('two.json',quote(2000,100002)), absent=save('null.json',quote(2000,null)), zero=save('zero.json',quote(2000,100000));
  const missing=json('missing','room','2027-02-01','No packet yet.').revision;
  assert.match(fail('correct','room',String(missing),'2027-02-01',original,'Offer','Before numeric closure'),/current outcome/);
  const first=json('observe','room','2027-02-01',original,'Simulated initial capacity').revision;
  const second=json('correct','room',String(first),'2027-02-02',absent,'Reissued offer','Original capacity was undocumented.').revision;
  const unavailable=json('reviews','room').history.at(-1);
  assert.equal(unavailable.status,'unavailable');assert.equal(unavailable.reading,null);assert.equal(Object.hasOwn(unavailable,'delta'),false);
  assert.match(fail('reopen','Proceed'),/decision and outcome/);
  assert.match(fail('observe','room','2027-02-02',zero,'Direct replacement'),/already closed/);
  const third=json('correct','room',String(second),'2027-02-03',zero,'Reconciled offer','Declared capacity equals volume.').revision;
  const review=json('reviews','room');
  assert.equal(review.history.at(-1).reading,0);assert.equal(review.history.at(-1).delta,0);
  assert.equal(review.status,'within-tolerance');
  assert.equal(json('reopen','The corrected simulated capacity is in tolerance.').round,2);
  assert.equal(json('reviews','room').currentOutcomeRevision,third);
});

test('stale targets, forged corrections, missing provenance and competing writers leave a single valid chain',async t=>{
  const {save,path,dir,ws,fail,json,commit}=workshop(t);
  commit('a','low','profit-slack','500','50');commit('b','low','profit-slack','500','50');
  ws('decide','low','Reviewer','Use the low quote.');
  const source=save('base.json',quote(2050)), replacement=save('replacement.json',quote(2300));
  const a=json('observe','a','2027-02-01',source,'Original A').revision;
  const b=json('observe','b','2027-02-01',source,'Original B').revision;
  const tampered=quote(2300);tampered.review.rows[0][1]++;
  const invalid=[
    [String(b),'2027-02-01',replacement,'Quote','Other forecast'],
    [String(a),'2027-01-31',replacement,'Quote','Backdated'],
    [String(a),'2027-02-29',replacement,'Quote','Invalid day'],
    [String(a),'2027-02-01',source,'Different label','Same packet'],
    [String(a),'2027-02-01',replacement,'','No source'],
    [String(a),'2027-02-01',replacement,'Quote',' '],
    [String(a),'2027-02-01',save('wrong.json',quote(2300,130000,'AUD')),'Quote','Different currency'],
    [String(a),'2027-02-01',save('tampered.json',tampered),'Quote','Forged native result'],
  ];
  for(const args of invalid) fail('correct','a',...args);
  assert.equal(json('status').revision,b);
  const propose=reason=>new Promise(resolve=>execFile(process.execPath,
    ['scripts/workshop.mjs','correct',dir,'a',String(a),'2027-02-02',replacement,'Corrected quote',reason],{cwd:root},
    (error,stdout,stderr)=>resolve({code:error?.code??0,stdout,stderr})));
  const results=await Promise.all([propose('First simulated reviewer.'),propose('Second simulated reviewer.')]);
  assert.deepEqual(results.map(r=>r.code).sort(),[0,1]);
  assert.equal(json('status').revision,b+1);
  assert.match(fail('withdraw','a',String(a),'2027-02-03','Stale receipt'),/current outcome/);
  assert.match(fail('withdraw','a',String(b+1),'2027-02-01','Precedes correction'),/precedes/);
  const events=json('backup').events;
  const bad=save('wrong-target.json',{format:'decision-labs-workshop/v2',events:[...events,
    {type:'withdraw',id:'a',priorRevision:a,date:'2027-02-03',reason:'Refers to superseded event.'}]});
  assert.match(call('workshop',['restore',path('invalid'),bad],false),/current outcome/);
  assert.equal(existsSync(path('invalid')),false);
  assert.equal(json('status').revision,b+1);
});

test('scorecard reconciles selected coverage, review history and outcome revisions across chosen rounds',t=>{
  const {save,path,dir,ws,fail,json,commit}=workshop(t);
  const score=(at)=>at === undefined ? json('scorecard') : json('scorecard',String(at));
  const initial=score();
  assert.deepEqual(initial.sharedInputs,[]);
  assert.deepEqual(initial.verdictChanges,[]);
  assert.equal(initial.summary.total,0);
  assert.deepEqual(initial.summary.coverage,{numerator:0,denominator:0,ratio:null});
  assert.equal(initial.rounds.length,1);
  commit('hit','low','profit-slack','500','50');
  commit('rejected','high','profit-slack','500','50');
  const beforeChoice=score();
  assert.equal(beforeChoice.summary.proposed,2);
  assert.equal(beforeChoice.summary.selected,0);
  const choice=json('decide','low','Buyer','Choose the simulated lower quote.');
  const unmeasured=score();
  assert.equal(unmeasured.summary.awaiting,1);
  assert.equal(unmeasured.summary.notSelected,1);
  assert.deepEqual(unmeasured.summary.withinAmongMeasured,{numerator:0,denominator:0,ratio:null});
  const first=save('first.json',quote(2050)), weaker=save('weak.json',quote(2300));
  const observation=json('observe','hit','2027-02-01',first,'First quote.');
  ws('reopen','Measure outcomes for a second choice.');
  for(const [id,metric] of [['miss','profit-slack'],['gone','profit-slack'],['missing','capacity-slack']]) {
    commit(id,'low',metric,'500','50');
  }
  ws('decide','low','Analyst','Continue the low quote.');
  ws('observe','miss','2027-02-02',weaker,'Second quote.');
  const gone=json('observe','gone','2027-02-02',first,'Withdrawable.');
  const withdrawal=json('withdraw','gone',String(gone.revision),'2027-02-03','The source was misattributed.');
  ws('missing','missing','2027-02-02','Capacity not reported.');
  const cutoff=score();
  const {summary,rounds,metrics,forecasts}=cutoff;
  assert.deepEqual([summary.selected,summary.measured,summary.within,summary.outside,summary.missing,summary.withdrawn],[4,2,1,1,1,1]);
  assert.deepEqual(summary.coverage,{numerator:2,denominator:4,ratio:0.5});
  assert.deepEqual(summary.withinAmongMeasured,{numerator:1,denominator:2,ratio:0.5});
  assert.deepEqual(summary.withinAmongSelected,{numerator:1,denominator:4,ratio:0.25});
  assert.deepEqual(rounds.map(r=>[r.round,r.owner,r.summary.selected]),[[1,'Buyer',1],[2,'Analyst',3]]);
  assert.deepEqual(metrics.map(m=>[m.metric,m.summary.selected]),[['profit-slack',3],['capacity-slack',1]]);
  const w=forecasts.find(f=>f.id==='gone');
  assert.equal(w.reviewRevision,withdrawal.revision);assert.equal(w.packetRevision,null);
  assert.equal(w.originalOutcomeRevision,gone.revision);assert.equal(w.originalVerdict,'within-tolerance');
  const h=forecasts.find(f=>f.id==='hit');
  assert.equal(h.forecastRevision,choice.revision-2);assert.equal(h.decisionRevision,choice.revision);
  assert.equal(h.delta,-50);assert.equal(h.packetRevision,observation.revision);
  assert.deepEqual(json('review-packet','hit',String(h.packetRevision)),quote(2050));
  const raw=ws('scorecard');
  ws('correct','hit',String(observation.revision),'2027-02-05',weaker,'Revised quote','The first source used the wrong quote.');
  const latest=score();
  assert.equal(latest.summary.within,0);assert.equal(latest.summary.reversed,1);assert.equal(latest.summary.amended,2);
  assert.deepEqual(cutoff.sharedInputs,[]);
  assert.deepEqual(latest.sharedInputs,[[{id:'hit',packetRevision:latest.revision},
    {id:'miss',packetRevision:forecasts.find(f=>f.id==='miss').packetRevision}]]);
  assert.deepEqual(latest.verdictChanges,[
    {id:'gone',before:'within-tolerance',after:'withdrawn',priorRevision:gone.revision,revision:withdrawal.revision},
    {id:'hit',before:'within-tolerance',after:'outside-tolerance',priorRevision:observation.revision,revision:latest.revision},
  ]);
  assert.equal(latest.rounds[0].summary.outside,1);
  assert.equal(ws('scorecard',String(cutoff.revision)),raw);
  assert.deepEqual(score(beforeChoice.revision),beforeChoice);
  const restored=path('restored');
  call('workshop',['restore',restored,save('backup.json',json('backup'))]);
  assert.equal(call('workshop',['scorecard',restored,String(cutoff.revision)]),raw);
  assert.equal(call('workshop',['scorecard',restored]),ws('scorecard'));
  for(const bad of ['0','+1','3.5',String(latest.revision+1)]) fail('scorecard',bad);
  fail('scorecard','1','2');
  assert.equal(json('status').revision,latest.revision);
});

test('scorecard splits current misses by direction at the selected revision',t=>{
  const {commit,json,save,ws}=workshop(t);
  for (const id of ['first','second']) commit(id,'low','profit-slack','100','5');
  ws('decide','low','Buyer','Select the lower quote.');
  const packet = reading => save('quote-'+reading+'.json',quote(2500-reading));
  const observe = id => json('observe',id,'2027-02-01',packet(90),'Initial quote');
  const first=observe('first'), second=observe('second');
  const check = (card,below,above) => {
    for (const summary of [card.summary,card.rounds[0].summary,card.metrics[0].summary]) {
      assert.deepEqual([summary.belowTolerance,summary.aboveTolerance,summary.outside],
        [below,above,below+above]);
    }
  };
  check(json('scorecard'),2,0);
  const correct = (id,prior,value) => json('correct',id,String(prior.revision),
    '2027-02-02',packet(value),'Updated quote','Correct source amount.');
  const changed=correct('second',second,110);
  check(json('scorecard'),1,1);
  check(json('scorecard',String(second.revision)),2,0);
  correct('first',first,95);
  const upper=correct('second',changed,105);
  check(json('scorecard'),0,0);
  assert.equal(json('scorecard').summary.within,2);
  ws('withdraw','second',String(upper.revision),'2027-02-03','Quote withdrawn.');
  check(json('scorecard'),0,0);
});

test('scorecard keeps distinct currencies, metrics and native rows separate and distinguishes zero from null',t=>{
  const {save,ws,json}=workshop(t);
  const usd=quote(2000,100000,'USD'), aud=quote(2000,100000,'AUD'), unavailable=quote(2000,null,'AUD');
  ws('import',save('book2.json',{format:'decision-labs-casebook/v1',entries:[{id:'usd',packet:usd},{id:'aud',packet:aud}]}));
  for(const [id,ref,metric] of [['usd-cap','usd','capacity-slack'],['aud-cap','aud','capacity-slack'],['usd-vol','usd','volume-slack']]) {
    ws('forecast',id,'low',ref,'platform',metric,'0','0','2027-02-01');
  }
  const otherActor=usd.scenario.participants[1].id;
  ws('forecast','other-actor','low','usd',otherActor,'capacity-slack','0','0','2027-02-01');
  ws('decide','low','Facilitator','Retain the low quote.');
  const measured=json('observe','usd-cap','2027-02-01',save('zero.json',usd),'Zero native capacity.');
  const absent=json('observe','aud-cap','2027-02-01',save('null.json',unavailable),'Capacity omitted.');
  const {metrics,forecasts,summary}=json('scorecard');
  assert.equal(metrics.length,4);
  assert.deepEqual(metrics.map(m=>[m.currency,m.metric,m.row,m.unit,m.summary.selected]),[
    ['USD','capacity-slack','platform','transactions/month',1],['AUD','capacity-slack','platform','transactions/month',1],
    ['USD','volume-slack','platform','transactions/month',1],['USD','capacity-slack',otherActor,'transactions/month',1]]);
  assert.deepEqual([summary.selected,summary.measured,summary.within,summary.unavailable,summary.awaiting],[4,1,1,1,2]);
  const [zero,empty,waiting]=forecasts;
  assert.deepEqual([zero.reading,zero.delta,zero.packetRevision],[0,0,measured.revision]);
  assert.deepEqual([empty.reading,empty.delta,empty.packetRevision],[null,null,absent.revision]);
  const same=json('observe','usd-vol','2027-02-01',save('same.json',usd),'Second use of the quote.');
  assert.deepEqual(json('scorecard').sharedInputs,[
    [{id:'usd-cap',packetRevision:measured.revision},{id:'usd-vol',packetRevision:same.revision}]]);
  assert.equal(waiting.packetRevision,null);
});

test('reconciliation uses the review day and revision independently, then closes a withdrawn case with replayable evidence',t=>{
  const {save,path,ws,fail,json}=workshop(t);
  const forecast=(id,option,metric,due)=>ws('forecast',id,option,'quote','platform',metric,'500','50',due);
  forecast('pending','low','capacity-slack','2028-03-01');
  const pledge=json('status').revision;
  forecast('late','low','profit-slack','2028-02-28');
  forecast('rejected','high','profit-slack','2028-02-28');
  const preChoice=json('status').revision;
  assert.deepEqual(json('reference-packet','pending',String(pledge)),quote(2000));
  assert.match(fail('reference-packet','pending',String(pledge-1)),/Unknown forecast/);
  const fresh=json('reconcile','2028-02-29',String(preChoice));
  assert.equal(fresh.summary.proposed,3);assert.deepEqual(fresh.queue,[]);
  ws('decide','low','Buyer','Choose low.');
  const old=save('old.json',quote(2300)), replacement=save('new.json',quote(2050));
  const initial=json('observe','late','2028-02-28',old,'First quote.');
  ws('reopen','Plan a second simulation.');
  forecast('alpha','low','profit-slack','2028-03-01');
  forecast('zeta','low','profit-slack','2028-03-01');
  ws('decide','low','Second buyer','Compare the same quote.');
  const withdrawal=json('withdraw','late',String(initial.revision),'2028-03-01','The source is disputed.');
  const missing=json('missing','alpha','2028-03-02','The quote is delayed.');
  const day='2028-03-01';
  const future=json('reconcile','2028-02-29');
  assert.equal(future.summary.measured,1);assert.deepEqual(future.queue,[]);
  assert.deepEqual(future.upcoming.map(x=>[x.id,x.daysUntilDue]),[['pending',1],['alpha',1],['zeta',1]]);
  const due=json('reconcile',day);
  assert.deepEqual(due.queue.map(x=>[x.id,x.timing,x.status,x.daysPastDue]),[
    ['late','overdue','withdrawn',2],['pending','due-today','awaiting',0],
    ['alpha','due-today','awaiting',0],['zeta','due-today','awaiting',0]]);
  const [item]=due.queue;
  assert.equal(item.targetRevision,withdrawal.revision);assert.equal(item.reviewRevision,withdrawal.revision);
  assert.equal(item.previousPacketRevision,initial.revision);assert.equal(item.packetRevision,null);
  assert.equal(item.owner,'Buyer');assert.equal(item.nextCommand,'correct');
  assert.equal(due.queue[2].owner,'Second buyer');
  assert.equal(json('reconcile',day,String(withdrawal.revision-1)).queue.some(x=>x.id==='late'),false);
  assert.equal(json('reconcile','2028-03-02').queue.find(x=>x.id==='alpha').reviewRevision,missing.revision);
  const historical=ws('reconcile',day);
  const original=json('reference-packet',item.id);
  assert.deepEqual(original,quote(2000));
  assert.deepEqual(json('review-packet',item.id,String(item.previousPacketRevision)),quote(2300));
  const fixed=json(item.nextCommand,item.id,String(item.targetRevision),'2028-03-02',replacement,'Updated quote','Verified the synthetic cost.');
  assert.equal(json('reconcile','2028-03-02').queue.some(x=>x.id==='late'),false);
  assert.deepEqual(json('reconcile',day).queue,due.queue);
  const healed=json('reviews','late');assert.equal(healed.currentOutcomeRevision,fixed.revision);
  const recovered=path('recovered');
  call('workshop',['restore',recovered,save('backup.json',json('backup'))]);
  assert.equal(call('workshop',['reconcile',recovered,day,String(missing.revision)]),historical);
  rmSync(old);rmSync(replacement);
  assert.deepEqual(JSON.parse(call('workshop',['reference-packet',recovered,'late'])),original);
  assert.deepEqual(JSON.parse(call('workshop',['review-packet',recovered,'late',String(fixed.revision)])),quote(2050));
  const before=ws('backup');
  for(const bad of ['2027-02-29','2028-02-30','2028-2-29','2028-02-29T00:00:00Z']) fail('reconcile',bad);
  fail('reconcile',day,'0');fail('reconcile',day,'999');fail('reference-packet','late','999');
  assert.equal(ws('backup'),before);
});

test('native null before closure needs observation; null replacing numeric evidence needs correction with its exact receipt',t=>{
  const {save,ws,json,commit}=workshop(t);
  commit('initial','low','capacity-slack','0','0');commit('amended','low','capacity-slack','0','0');
  ws('decide','low','Facilitator','Use the low quote.');
  const absent=save('absent.json',quote(2000,null)), zero=save('zero.json',quote(2000,100000));
  const day='2027-02-01';
  const empty=json('observe','initial',day,absent,'No capacity declared.');
  const numeric=json('observe','amended',day,zero,'Zero capacity remaining.');
  const gone=json('withdraw','amended',String(numeric.revision),day,'Unverified capacity.');
  const updated=json('correct','amended',String(gone.revision),day,absent,'New source','Declared capacity omitted.');
  const rows=json('reconcile',day).queue;
  assert.deepEqual(rows.map(r=>[r.id,r.status,r.nextCommand,r.targetRevision,r.packetRevision,r.previousPacketRevision]),[
    ['amended','unavailable','correct',updated.revision,updated.revision,numeric.revision],
    ['initial','unavailable','observe',null,empty.revision,null]]);
  const atWithdrawal=json('reconcile',day,String(gone.revision)).queue[0];
  assert.equal(atWithdrawal.action,'replace-withdrawn');
  assert.equal(json('reconcile',day,String(numeric.revision)).summary.measured,1);
  const amended=rows[0];ws(amended.nextCommand,amended.id,String(amended.targetRevision),day,zero,'Checked zero','Confirmed declared capacity.');
  const initial=rows[1];ws(initial.nextCommand,initial.id,day,zero,'Checked initial capacity.');
  const final=json('reconcile',day);
  assert.deepEqual(final.queue,[]);assert.equal(final.summary.measured,2);
});

test('sealed intake checks all response errors, commits one revision and recovers two separate native packets',t=>{
  const {save,path,ws,fail,json,commit}=workshop(t);
  commit('capacity','low','capacity-slack','0','0');commit('cost','low','profit-slack','500','50');
  ws('decide','low','Reviewer','Choose low.');
  const prior=json('observe','cost','2027-02-01',save('cost.json',quote(2050)),'Original cost.');
  const withdrawn=json('withdraw','cost',String(prior.revision),'2027-02-02','Wrong quote.');
  const date='2027-02-03', h=json('handoff',date,'capacity','cost'), hf=save('handoff.json',h);
  assert.deepEqual(h.items.map(r=>[r.id,r.nextCommand,r.targetRevision]),[['capacity','observe',null],['cost','correct',withdrawn.revision]]);
  assert.match(h.sha256,/^[0-9a-f]{64}$/);
  assert.equal(json('status').revision,h.baseRevision);
  const response=(responses)=>({format:'decision-labs-review-responses/v1',handoffSha256:h.sha256,responses});
  const zero={id:'capacity',kind:'observe',date,source:'Declared capacity.',packet:quote(2000,100000)};
  const substitute={id:'cost',kind:'correct',date,source:'Reissued cost.',reason:'Correct invoice.',packet:quote(2300)};
  const invalid=save('invalid.json',response([{...zero,date:'2027-02-02'},{...substitute,packet:quote(2300,130000,'AUD')}]));
  const before=ws('backup'), staged=json('intake-check',hf,invalid);
  assert.equal(staged.valid,false);assert.deepEqual(staged.errors.map(e=>e.id),['capacity','cost']);
  assert.match(fail('intake-apply',hf,invalid),/Intake rejected/);
  const lastBad=save('last-bad.json',response([zero,{...substitute,source:''}]));
  assert.deepEqual(json('intake-check',hf,lastBad).errors.map(e=>e.id),['cost']);
  fail('intake-apply',hf,lastBad);
  assert.equal(ws('backup'),before);
  const comparison=path('sequential');
  call('workshop',['restore',comparison,save('before.json',JSON.parse(before))]);
  for(const ev of [zero,substitute]) {
    const extra=ev.kind==='correct'?[String(withdrawn.revision)]:[];
    call('workshop',[ev.kind,comparison,ev.id,...extra,date,save(ev.id+'-raw.json',ev.packet),ev.source,...(ev.reason?[ev.reason]:[])]);
  }
  const good=save('responses.json',response([substitute,zero]));
  const preview=json('intake-check',hf,good);
  assert.equal(preview.valid,true);assert.equal(ws('backup'),before);
  const receipt=json('intake-apply',hf,good);
  assert.equal(receipt.revision,h.baseRevision+1);
  assert.deepEqual(receipt.items,preview.items);
  assert.equal(receipt.responseSha256,preview.responseSha256);assert.equal(staged.responseSha256,null);
  assert.deepEqual(receipt.items.map(x=>[x.id,x.status,x.reading,x.targetRevision]),[
    ['capacity','within-tolerance',0,null],['cost','outside-tolerance',200,withdrawn.revision]]);
  for(const item of receipt.items) {
    assert.equal(item.packetRevision,receipt.revision);
    const control=JSON.parse(call('workshop',['reviews',comparison,item.id]));
    assert.equal(item.reading,control.history.at(-1).reading);
    assert.equal(item.status,control.status);
    assert.equal(ws('review-packet',item.id,String(receipt.revision)),
      call('workshop',['review-packet',comparison,item.id,String(control.currentOutcomeRevision)]));
  }
  assert.match(fail('intake-apply',hf,good),/Stale/);
  assert.deepEqual(json('intake-receipt',String(receipt.revision)),receipt);
  assert.deepEqual(json('reconcile',date,String(h.baseRevision)).queue.map(r=>r.id),['capacity','cost']);
  assert.deepEqual(json('reconcile',date).queue,[]);
  ws('correct','cost',String(receipt.revision),'2027-02-04',path('cost.json'),'Checked original.','Corrected attribution.');
  const restored=path('restored');
  call('workshop',['restore',restored,save('after.json',json('backup'))]);
  assert.deepEqual(JSON.parse(call('workshop',['intake-receipt',restored,String(receipt.revision)])),receipt);
  assert.deepEqual(JSON.parse(call('workshop',['review-packet',restored,'cost',String(receipt.revision)])),substitute.packet);
  assert.deepEqual(JSON.parse(call('workshop',['reference-packet',restored,'cost'])),quote(2000));
  const forged=json('backup').events;
  forged[h.baseRevision].responses[1].kind='withdraw';
  const bad=save('bad-legacy.json',{format:'decision-labs-workshop/v2',events:forged});
  assert.match(call('workshop',['restore',path('invalid-restore'),bad],false),/Invalid committed response/);
  assert.equal(existsSync(path('invalid-restore')),false);
});

test('handoff binds same-revision journals and response sets; simultaneous apply callers commit exactly once',async t=>{
  const {dir,save,path,ws,fail,json,commit}=workshop(t);
  commit('one','low','profit-slack','500','50');commit('two','low','profit-slack','500','50');
  ws('decide','low','Reviewer','Choose low.');
  const fork=path('fork');
  call('workshop',['restore',fork,save('before-fork.json',json('backup'))]);
  ws('outcome','Notes from ledger A.');call('workshop',['outcome',fork,'Notes from ledger B.']);
  const date='2027-02-01', h=json('handoff',date,'one','two'), hf=save('handoff.json',h);
  const make=responses=>({format:'decision-labs-review-responses/v1',handoffSha256:h.sha256,responses});
  const a={id:'one',kind:'observe',date,source:'First quote',packet:quote(2050)};
  const b={id:'two',kind:'missing',date,reason:'Second quote delayed.'};
  const rf=save('responses.json',make([a,b]));
  assert.match(call('workshop',['intake-apply',fork,hf,rf],false),/differs/);
  assert.match(fail('intake-check',save('edited.json',{...h,asOf:'2027-02-02'}),rf),/differs/);
  assert.match(fail('intake-check',hf,save('unbound.json',{...make([a,b]),handoffSha256:'0'.repeat(64)})),/exact handoff/);
  assert.deepEqual(json('intake-check',hf,save('repeated.json',make([a,a]))).errors.map(e=>e.id),['one','two']);
  assert.match(fail('handoff','2027-01-30','one'),/not due/);
  fail('handoff',date,'one','one');fail('handoff',date);
  assert.match(fail('handoff',date,...Array.from({length:17},(_,i)=>'forecast-'+i)),/1 to 16/);
  const fullEvents=json('backup').events;
  while(fullEvents.length<512) fullEvents.push({type:'outcome',note:'Synthetic limit fixture.'});
  const full=path('full');
  call('workshop',['restore',full,save('full.json',{format:'decision-labs-workshop/v2',events:fullEvents})]);
  const lastH=JSON.parse(call('workshop',['handoff',full,date,'one','two']));
  const lastFile=save('full-handoff.json',lastH), lastResponses=save('full-answers.json',{...make([a,b]),handoffSha256:lastH.sha256});
  for(const cmd of ['intake-check','intake-apply']) assert.match(call('workshop',[cmd,full,lastFile,lastResponses],false),/Too many workshop revisions/);
  assert.equal(JSON.parse(call('workshop',['status',full])).revision,512);
  const apply=()=>new Promise(resolve=>execFile(process.execPath,['scripts/workshop.mjs','intake-apply',dir,hf,rf],
    {cwd:root},(error,stdout,stderr)=>resolve({code:error?.code??0,stdout,stderr})));
  const attempts=await Promise.all([apply(),apply()]);
  assert.deepEqual(attempts.map(x=>x.code).sort(),[0,1]);
  const receipt=JSON.parse(attempts.find(x=>x.code===0).stdout);
  assert.equal(json('status').revision,h.baseRevision+1);
  assert.equal(receipt.items[1].status,'missing');assert.equal(receipt.items[1].packetRevision,null);
  assert.match(fail('review-packet','two',String(receipt.revision)),/No native/);
  assert.deepEqual(json('intake-receipt',String(receipt.revision)),receipt);
  assert.equal(json('reviews','two').history.length,1);
  const next=json('handoff','2027-02-02','two');
  const later={format:'decision-labs-review-responses/v1',handoffSha256:next.sha256,
    responses:[{...a,id:'two',date:'2027-02-02'}]};
  const second=json('intake-apply',save('next.json',next),save('later.json',later));
  assert.equal(second.items[0].reading,450);assert.equal(second.revision,receipt.revision+1);
  assert.deepEqual(json('intake-receipt',String(receipt.revision)),receipt);
  assert.match(fail('review-packet','two',String(receipt.revision)),/No native/);
});
