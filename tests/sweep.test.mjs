import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { makeSweep, runSweep, crossingBook, thresholdCrossings, relaxThreshold } from '../scripts/sweep-model.mjs';
import { inspectPacket, makePlan, runExperiment } from '../scripts/experiment-model.mjs';
import { createPartnershipReviewPacket,clonePreset as deal } from '../apps/partnership-breakpoint/src/model.js';
import { createCartReviewPacket,clonePreset as cart } from '../apps/common-cart/src/model.js';
import { createAgreementReviewPacket } from '../apps/smallest-agreement/src/model.js';
import { fixture } from '../apps/smallest-agreement/tests/review-fixture.mjs';
import { createWeekendReviewPacket, DEFAULT_SCENARIO } from '../apps/weekend-gap/src/model.js';

const root = fileURLToPath(new URL('../',import.meta.url));
const base = () => createPartnershipReviewPacket(deal('balanced'),'slack');
function spec() {
  return {id:'cost',question:'Which tested fixed costs preserve a 500-unit monthly buffer?',
    axis:{path:'/participants/0/fixedMonthlyCost',from:1800,values:[1600,1800,2000,2300],reason:'Test operating quotes.'},
    target:{metric:'profit-slack',row:'platform',operator:'at-least',value:500}};
}
function command(name,args,ok=true) {
  const r = spawnSync(process.execPath,['scripts/'+name+'.mjs',...args],{cwd:root,encoding:'utf8',timeout:30000});
  assert.ifError(r.error);
  assert.equal(r.status,ok?0:1,r.stderr||r.stdout);
  return ok ? r.stdout : r.stderr;
}

test('native ascending points include the baseline, equality and an exportable threshold crossing',()=>{
  const baseline=base(), original=JSON.stringify(baseline);
  const plan=makeSweep(baseline,spec()), sweep=runSweep(plan);
  assert.deepEqual(sweep.result.points.map(p=>[p.value,p.reading,p.status,p.baseline]),[
    [1600,900,'meets',false],[1800,700,'meets',true],[2000,500,'meets',false],[2300,200,'misses',false],
  ]);
  assert.deepEqual(sweep.result.crossings,[{number:1,direction:'leaves',from:2000,to:2300,evidence:['cost-p03','cost-p04']}]);
  assert.equal(sweep.result.target.unit,'units/month');
  assert.equal(new Set(sweep.result.points.map(p=>p.inputSha256)).size,4);
  assert.deepEqual(crossingBook(sweep,1).entries,sweep.book.entries.slice(2));
  assert.throws(()=>crossingBook(sweep,2),/Unknown crossing/);
  assert.equal(sweep.result.planSha256,plan.sha256);
  assert.equal(JSON.stringify(baseline),original);
});

test('solver outcomes can cross repeatedly when neighboring sampled thresholds change the selected package',()=>{
  const baseline=createAgreementReviewPacket(fixture(),'margin'), d=spec();
  d.axis={path:'/threshold',from:60,values:[35,45,55,60,65,75,85],reason:'Explore approval thresholds.'};
  d.target={row:'package',metric:'margin',operator:'at-least',value:5};
  const {result}=runSweep(makeSweep(baseline,d));
  assert.deepEqual(result.points.map(p=>p.reading),[10,0,5,0,10,0,-40]);
  assert.deepEqual(result.crossings.map(c=>[c.from,c.to,c.direction]),[
    [35,45,'leaves'],[45,55,'enters'],[55,60,'leaves'],[60,65,'enters'],[65,75,'leaves']]);
  assert.match(result.points.at(-1).label,/Original package/);
});
test('at-most cart coverage handles a zero and weekend settlement remains in AUD',()=>{
  const d=spec();
  d.axis={path:'/buyers/0/quantity',from:2,values:[1,2,3],reason:'Change requested quantity.'};
  d.target={row:'B01',metric:'offer-count',operator:'at-most',value:1};
  const cartResult=runSweep(makeSweep(createCartReviewPacket(cart(),'coverage'),d)).result;
  assert.deepEqual(cartResult.points.map(p=>p.reading),[1,2,2]);
  assert.deepEqual(cartResult.crossings.map(c=>[c.from,c.to]),[[1,2]]);
  const demand=DEFAULT_SCENARIO.redemptionDemandAud;
  d.axis={path:'/redemptionDemandAud',from:demand,values:[0,demand],reason:'Test an empty arrival stream.'};
  d.target={row:'friday',metric:'demand',operator:'at-most',value:0};
  const result=runSweep(makeSweep(createWeekendReviewPacket(DEFAULT_SCENARIO,'days'),d)).result;
  assert.equal(result.target.unit,'AUD');
  assert.equal(result.points[0].reading,0);
  assert.equal(result.crossings[0].direction,'leaves');
});
test('unavailable native measurements have no threshold verdict and never bridge a missing reading',()=>{
  const cfg=deal('balanced');
  delete cfg.participants[0].capacity;
  const d=spec();d.target.metric='capacity-slack';
  const {result}=runSweep(makeSweep(createPartnershipReviewPacket(cfg,'slack'),d));
  assert.ok(result.points.every(p=>p.reading===null && p.status==='unavailable'));
  assert.deepEqual(result.crossings,[]);
  const points=['meets','unavailable','misses','meets'].map((status,i)=>({status,id:'p'+i,value:i}));
  assert.deepEqual(thresholdCrossings(points).map(c=>c.evidence),[['p2','p3']]);
});
test('bounds, preconditions, unknown identities and edited portable plans fail closed',()=>{
  for(const adjust of [
    d=>d.axis.values=[1],d=>d.axis.values=[1800,1700],d=>d.axis.values=[1800,1800],
    d=>d.axis.values=[1600,2000],d=>d.axis.values=Array.from({length:13},(_,i)=>1800+i),
    d=>d.axis.from=1600,d=>d.axis.path='/constructor/prototype/fake',
    d=>d.target.metric='unknown',d=>d.target.row='absent',d=>d.target.operator='above',d=>d.axis.values=[-1,1800],
  ]) {
    const d=spec();adjust(d);assert.throws(()=>makeSweep(base(),d));
  }
  const plan=makeSweep(base(),spec()), reordered=JSON.parse(JSON.stringify(plan));
  reordered.design.axis=Object.fromEntries(Object.entries(reordered.design.axis).reverse());
  assert.deepEqual(runSweep(reordered).result,runSweep(plan).result);
  for (const change of [p=>p.design.target.value++,p=>p.design.axis.values.pop(),p=>p.baseline.review.rows[0][1]++]) {
    const copy=structuredClone(plan); change(copy); assert.throws(()=>runSweep(copy),/SHA-256/);
  }
  const d=spec();
  const paired=makePlan(base(),{id:'pair',question:d.question,
    changes:[{path:d.axis.path,from:1800,to:2000,reason:d.axis.reason}],
    prediction:{metric:d.target.metric,row:d.target.row,direction:'decrease'}});
  const legacy={format:'decision-labs-experiment/v1',baseline:paired.baseline,design:paired.design};
  assert.deepEqual(runExperiment(paired).result,runExperiment(legacy).result);
  const flipped=structuredClone(paired);flipped.design.prediction.direction='increase';
  assert.throws(()=>runExperiment(flipped),/SHA-256/);
});
test('fresh-process sweep to choice report, crossing evidence and private restore',t=>{
  const temp=mkdtempSync(join(tmpdir(),'decision-threshold-'));
  t.after(()=>rmSync(temp,{recursive:true,force:true}));
  const save=(name,text)=>{const path=join(temp,name);writeFileSync(path,text);return path;};
  const packet=save('p.json',JSON.stringify(base())), d=save('d.json',JSON.stringify(spec()));
  const plan=save('plan.json',command('sweep',['plan',packet,d]));
  const first=command('sweep',['run',plan]);
  assert.equal(command('sweep',['run',plan]),first);
  for (const [args,count] of [[['book',plan],4],[['crossing',plan,'1'],2]]) {
    const book=save('evidence.json',command('sweep',args));
    assert.equal(JSON.parse(command('casebook',['verify',book])).verified,count);
  }
  assert.match(command('sweep',['crossing',plan,'2'],false),/Unknown crossing/);
  const dir=join(temp,'journal'),ws=(type,...args)=>command('workshop',[type,dir,...args]);
  ws('init','Which operating quote?','Analyst');ws('sweep',plan);
  assert.match(command('workshop',['sweep',dir,plan],false),/Duplicate/);
  assert.equal(JSON.parse(ws('status')).revision,2);
  assert.doesNotMatch(ws('report','1'),/Sampled decision thresholds/);
  ws('option','low','Low quote');ws('option','high','High quote');ws('criterion','buffer','2','Monthly buffer');
  ws('rate','low','buffer','4','Meets the buffer','cost-p03');ws('rate','high','buffer','1','Misses the buffer','cost-p04');
  ws('decide','low','Owner','Adopt the lower quote.');
  const report=ws('report');
  assert.match(report,/leaves between sampled inputs 2000 and 2300/);
  assert.match(report,/Adopt the lower quote/);
  assert.match(command('workshop',['sweep',dir,plan],false),/decided/);
  const copy=join(temp,'restored');
  command('workshop',['restore',copy,save('backup.json',ws('backup'))]);
  assert.equal(command('workshop',['report',copy]),report);
});

// Input snapshots are byte-sensitive in the native models. Sorting all object
// keys must preserve the original strings and every ordered array.
function sortKeys(value) {
  if (Array.isArray(value)) return value.map(sortKeys);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.keys(value).sort().map(k=>[k,sortKeys(value[k])]));
  }
  return value;
}

test('recursively sorted sealed plans replay identical results and native books in every workbench',()=>{
  const agreement=fixture();
  const cases=[
    [base(),'/participants/0/fixedMonthlyCost',1800,2000,'platform','profit-slack'],
    [createCartReviewPacket(cart(),'coverage'),'/buyers/0/quantity',2,3,'B01','requested-units'],
    [createAgreementReviewPacket(agreement,'margin'),'/threshold',agreement.threshold,100,'package','margin'],
    [createWeekendReviewPacket(DEFAULT_SCENARIO,'days'),'/redemptionDemandAud',DEFAULT_SCENARIO.redemptionDemandAud,0,'friday','demand'],
  ];
  for (const [packet,path,from,to,row,metric] of cases) {
    const sortedPacket=sortKeys(packet);
    assert.deepEqual(inspectPacket(sortedPacket),inspectPacket(packet));
    const d=spec();
    d.axis={path,from,values:[from,to].sort((a,b)=>a-b),reason:'Test formatting and value preservation.'};
    d.target={operator:'at-most',value:0,row,metric};
    const paired={id:'pair',question:d.question,changes:[{to,path,reason:d.axis.reason,from}],
      prediction:{direction:'decrease',row,metric}};
    for (const [plan,runner] of [[makePlan(packet,paired),runExperiment],[makeSweep(packet,d),runSweep]]) {
      const original=runner(plan);
      const reformatted=JSON.parse(JSON.stringify(sortKeys(plan),null,4));
      assert.deepEqual(reformatted.baseline,sortedPacket);
      assert.equal(reformatted.sha256,plan.sha256);
      assert.equal(JSON.stringify(runner(reformatted)),JSON.stringify(original),packet.format);
    }
  }
});

test('a structurally changed native snapshot or result is refused even with a freshly recomputed plan seal',()=>{
  const choose = packet=>makeSweep(packet,spec());
  const packet=base();
  const edited=structuredClone(packet);
  edited.review.rows[0][1]++;
  assert.throws(()=>choose(sortKeys(edited)),/canonical input or result/);
  const changed=structuredClone(packet);
  changed.scenario.participants[0].fixedMonthlyCost++;
  assert.throws(()=>choose(sortKeys(changed)),/canonical input or result/);
  const swapped=structuredClone(packet);
  swapped.scenario.participants.reverse();
  assert.throws(()=>choose(sortKeys(swapped)),/canonical input or result/);
  const spaced=structuredClone(packet);
  spaced.inputJSON=JSON.stringify(spaced.scenario,null,2);
  assert.throws(()=>choose(spaced),/canonical input or result/);
});

test('intersect keeps only jointly passing samples and explains misses and unavailable readings',t=>{
  const temp=mkdtempSync(join(tmpdir(),'joint-sweep-'));
  t.after(()=>rmSync(temp,{recursive:true,force:true}));
  const plans=(cfg,extra={})=>{
    const write=(id,row,metric,value,axis={})=>{
      const design={...spec(),id,axis:{path:'/deal/monthlyVolume',from:100000,
        values:[90000,100000,110000,120000],reason:'Compare order volumes.',...axis},
        target:{row,metric,operator:'at-least',value}};
      const path=join(temp,id+'.json');
      writeFileSync(path,JSON.stringify(makeSweep(createPartnershipReviewPacket(cfg,'slack'),design)));
      return path;
    };
    return [write('margin','platform','profit-slack',500),write('room','distributor','capacity-slack',10000,extra)];
  };
  const args=plans(deal('balanced'));
  const joint=JSON.parse(command('sweep',['intersect',...args]));
  assert.deepEqual(joint.meetingValues,[100000,110000]);
  assert.deepEqual(joint.interiorValues,[]);
  assert.deepEqual(joint.fewestChanges,[]);
  assert.deepEqual(joint.points.map(p=>p.status),['misses','meets','meets','misses']);
  assert.deepEqual(joint.points[2].checks.map(c=>[c.id,c.reading]),[['margin-p03',1100],['room-p03',10000]]);
  assert.deepEqual(joint.targets.map(t=>t.unit),['units/month','transactions/month']);
  assert.match(command('sweep',['intersect',args[0],args[0]],false),/distinct/);
  const changed=deal('balanced');
  delete changed.participants[1].capacity;
  const original=join(temp,'original.json');
  copyFileSync(args[0],original);
  const missing=plans(changed);
  assert.deepEqual(JSON.parse(command('sweep',['intersect',...missing])).points.map(p=>p.status),
    ['misses','unavailable','unavailable','unavailable']);
  assert.match(command('sweep',['intersect',original,missing[1]],false),/same baseline/);
  assert.match(command('sweep',['intersect',...plans(deal('balanced'),{values:[100000,110000]})],false),/same baseline/);
});

test('intersect isolates each minimal target conflict and never treats an unavailable reading as a miss',t=>{
  const temp=mkdtempSync(join(tmpdir(),'sweep-conflict-'));
  t.after(()=>rmSync(temp,{recursive:true,force:true}));
  const cfg=deal('balanced');
  const write=(id,row,metric,value)=>{
    const design={...spec(),id,axis:{path:'/deal/monthlyVolume',from:100000,
      values:[90000,100000,110000,120000],reason:'Compare order volumes.'},
      target:{row,metric,operator:'at-least',value}};
    const path=join(temp,id+'.json');
    writeFileSync(path,JSON.stringify(makeSweep(createPartnershipReviewPacket(cfg,'slack'),design)));
    return path;
  };
  const profit=()=>write('profit','platform','profit-slack',1000);
  const capacity=()=>write('capacity','distributor','capacity-slack',20000);
  const extra=()=>write('extra','platform','profit-slack',0);
  const check=(...plans)=>JSON.parse(command('sweep',['intersect',...plans]));
  // Profit rules out 90k and 100k. Capacity rules out 110k and 120k.
  const result=check(profit(),capacity(),extra());
  assert.deepEqual(result.meetingValues,[]);
  assert.deepEqual(result.minimalConflicts,[['capacity','profit']]);
  const lower=write('lower','platform','profit-slack',500);
  const wide=write('wide','distributor','capacity-slack',0);
  assert.deepEqual(check(lower,wide).interiorValues,[110000]);
  const high=write('high','platform','profit-slack',1050);
  const spare=write('spare','distributor','capacity-slack',19000);
  const ties=check(profit(),capacity(),high,spare).fewestChanges;
  assert.deepEqual(ties.map(p=>p.value),[90000,100000,110000,120000]);
  assert.deepEqual(ties[2].targets,[{id:'capacity',threshold:10000},{id:'spare',threshold:10000}]);
  assert.deepEqual(check(extra(),profit(),capacity()).minimalConflicts,result.minimalConflicts);
  assert.deepEqual(check(profit(),extra()).minimalConflicts,[]);
  const impossible=write('impossible','platform','profit-slack',1600);
  assert.deepEqual(check(profit(),impossible,capacity()).minimalConflicts,
    [['impossible'],['capacity','profit']]);
  delete cfg.participants[1].capacity;
  const incomplete=check(profit(),capacity(),extra());
  assert.deepEqual(incomplete.meetingValues,[]);
  assert.deepEqual(incomplete.minimalConflicts,[]);
  assert.deepEqual(incomplete.fewestChanges,[]);
  assert.deepEqual(incomplete.interiorValues,[]);
  assert.equal(incomplete.points.at(-1).status,'unavailable');
});

test('relax only the named threshold and never infer an unavailable reading',t=>{
  const temp=mkdtempSync(join(tmpdir(),'relax-sweep-'));
  t.after(()=>rmSync(temp,{recursive:true,force:true}));
  const cfg=deal('balanced');
  function write(id,row,metric,operator,value) {
    const design={...spec(),id,axis:{path:'/deal/monthlyVolume',from:100000,
      values:[90000,100000,110000,120000],reason:'Compare order volumes.'},target:{row,metric,operator,value}};
    const path=join(temp,id+'.json');
    writeFileSync(path,JSON.stringify(makeSweep(createPartnershipReviewPacket(cfg,'slack'),design)));
    return path;
  }
  const floor=()=>write('profit','platform','profit-slack','at-least',1000);
  const room=()=>write('room','distributor','capacity-slack','at-least',20000);
  const upper=()=>write('upper','platform','profit-slack','at-most',500);
  const relax=(id,...plans)=>JSON.parse(command('sweep',['relax',id,...plans]));
  const plans=[floor(),room()];
  const before=command('sweep',['intersect',...plans]);
  const report=relax('room',...plans);
  assert.deepEqual([report.threshold,report.change,report.sampleValues],[10000,10000,[110000]]);
  assert.deepEqual(relax('profit',...plans).sampleValues,[100000]);
  assert.equal(command('sweep',['intersect',...plans]),before);
  assert.match(command('sweep',['relax','absent',...plans],false),/Unknown/);
  const ceiling=relax('upper',floor(),upper());
  assert.deepEqual([ceiling.threshold,ceiling.change,ceiling.sampleValues],[1100,600,[110000]]);
  assert.equal(relax('room',room(),upper()).change,0);
  const blocked=relax('room',floor(),upper(),room());
  assert.deepEqual([blocked.threshold,blocked.change,blocked.sampleValues],[null,null,[]]);
  delete cfg.participants[1].capacity;
  assert.equal(relax('room',floor(),room()).threshold,null);
  assert.equal(relax('profit',floor(),room()).threshold,null);
});

test('a tied best reading includes all measured witnesses with no missing companion',()=>{
  const joint={targets:[{id:'fixed'},{id:'floor',operator:'at-least',value:9}],
    points:[5,5,7,null,4].map((reading,value)=>({value,checks:[
      {status:value===2 ? 'unavailable' : 'meets'}, {reading}]}))};
  const best=relaxThreshold(joint,'floor');
  assert.deepEqual([best.threshold,best.change,best.sampleValues],[5,4,[0,1]]);
});
