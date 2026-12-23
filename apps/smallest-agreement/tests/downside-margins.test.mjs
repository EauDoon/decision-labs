import test from 'node:test';
import assert from 'node:assert/strict';
import { canonicalProposal, findSmallestAgreement, approvalForOptions, approvalByGroup, analyzeAgreementFrontier, analyzeSupportRobustness, formatDecisionBrief, formatParticipantGroupsCsv, parseParticipantGroupsCsv, duplicateParticipantGroup, compareScenarioInputs, formatEvidenceCsv, proposalFromWorkshopDocument } from '../src/model.js';
const proposal=()=>({title:'Uncertain',threshold:70,groups:[{id:'g',name:'Group',weight:1,supportUncertainty:15}],clauses:[{id:'c',title:'Clause',options:[
 {id:'a',label:'Original',original:true,changeCost:0,support:{g:80}},
 {id:'b',label:'Trial',original:false,changeCost:2,support:{g:90}},
 {id:'c',label:'Open',original:false,changeCost:4,support:{g:100}},
]}]});

test('a nominally passing original requires a change when its lower bound misses',()=>{
 const p=proposal(),result=findSmallestAgreement(p);
 assert.equal(result.status,'found');assert.equal(result.baseline.nominalApproval,80);assert.equal(result.baseline.approval,65);
 assert.equal(result.agreement.options[0].id,'b');assert.equal(result.agreement.nominalApproval,90);assert.equal(result.agreement.approval,75);
 delete p.groups[0].supportUncertainty;assert.equal(findSmallestAgreement(p).status,'already_passing');
});

test('downside is clamped per option before averaging and floors use guarded support',()=>{
 const p=proposal();p.groups[0].supportUncertainty=20;
 const options=[{support:{g:10}},{support:{g:90}}];
 assert.equal(approvalForOptions(p.groups,options),35);assert.equal(approvalByGroup(p.groups,options)[0].nominalApproval,50);
 p.groups[0].minSupport=85;assert.equal(findSmallestAgreement(p).status,'infeasible');
});

test('uniform robustness bound respects threshold, floors, locks and budgets',()=>{
 const p=proposal();let r=analyzeSupportRobustness(p,['b']);
 assert.equal(r.status,'passing');assert.equal(r.additionalDropPoints,5);assert.ok(r.atBoundary.approval+1e-9>=70);
 p.groups[0].minSupport=73;r=analyzeSupportRobustness(p,['b']);assert.equal(r.additionalDropPoints,2);
 p.clauses[0].lockedOptionId='c';assert.equal(analyzeSupportRobustness(p,['b']).status,'failing');
 delete p.clauses[0].lockedOptionId;p.maxChangeCost=1;assert.equal(analyzeSupportRobustness(p,['b']).status,'failing');
 assert.equal(analyzeSupportRobustness(proposal(),['a']).additionalDropPoints,null);
 assert.equal(analyzeSupportRobustness(proposal(),['missing']).status,'invalid');
});

test('zero targets tolerate full downside and failing states never report headroom',()=>{
 const p=proposal();p.threshold=0;assert.equal(analyzeSupportRobustness(p,['a']).additionalDropPoints,100);
 p.threshold=100;assert.equal(analyzeSupportRobustness(p,['c']).status,'failing');
 p.groups[0].supportUncertainty=0;assert.equal(analyzeSupportRobustness(p,['c']).additionalDropPoints,0);
});

test('frontier and briefs disclose the lower-bound basis and preserve margins',()=>{
 const p=proposal(),f=analyzeAgreementFrontier(p),r=findSmallestAgreement(p);
 assert.equal(f.scoreBasis,'declared_lower_bounds');
 assert.deepEqual(f.frontier.map(x=>[x.approval,x.nominalApproval]),[[65,80],[75,90],[85,100]]);
 assert.deepEqual(canonicalProposal(JSON.parse(JSON.stringify(p))),p);
 const brief=formatDecisionBrief(p,r);assert.match(brief,/subtract 15 support points/);assert.match(brief,/Recommended approval before downside margins: 90.0%/);assert.match(brief,/fixed package tolerates: 5 points/);
 for(const supportUncertainty of [-1,101,NaN,Infinity,null,'5']){const invalid=proposal();invalid.groups[0].supportUncertainty=supportUncertainty;assert.throws(()=>canonicalProposal(invalid));}
});

test('guarded search equals independent pessimistic-score transformation over 80 cases',()=>{
 for(let seed=0;seed<80;seed++){
  const p=proposal();p.threshold=seed%101;p.groups=[{id:'a',name:'A',weight:1,supportUncertainty:seed%30,minSupport:seed%50},{id:'b',name:'B',weight:2,supportUncertainty:(seed*3)%45}];
  p.clauses=Array.from({length:3},(_,i)=>({id:`c${i}`,title:`Clause ${i}`,options:Array.from({length:3},(_,j)=>({id:`o${j}`,label:`Option ${j}`,original:j===0,changeCost:j===0?0:j+i,support:{a:(seed*7+i*13+j*19)%101,b:(seed*11+i*17+j*23)%101}}))}));
  const transformed=structuredClone(p);
  for(const c of transformed.clauses)for(const o of c.options)for(const g of transformed.groups)o.support[g.id]=Math.max(0,o.support[g.id]-g.supportUncertainty);
  for(const g of transformed.groups)delete g.supportUncertainty;
  const expected=findSmallestAgreement(transformed),actual=findSmallestAgreement(p);
  assert.equal(actual.status,expected.status,`seed ${seed}`);
  assert.deepEqual(actual.agreement?.options.map(o=>o.id),expected.agreement?.options.map(o=>o.id),`seed ${seed}`);
  assert.equal(actual.agreement?.approval,expected.agreement?.approval);
  assert.deepEqual(analyzeAgreementFrontier(p).frontier.map(x=>[x.changeCost,x.approval,x.optionIds]),analyzeAgreementFrontier(transformed).frontier.map(x=>[x.changeCost,x.approval,x.optionIds]));
 }
});

test('reported sensitivity bound passes and a larger drop fails on nontrivial cases',()=>{
 for(let seed=1;seed<=20;seed++){
  const p=proposal();p.threshold=50+seed/3;p.groups[0].supportUncertainty=seed/7;
  const r=analyzeSupportRobustness(p,['b']);assert.equal(r.status,'passing');
  const at=structuredClone(p);at.groups[0].supportUncertainty+=r.additionalDropPoints;
  assert.ok(approvalForOptions(at.groups,[at.clauses[0].options[1]])+1e-9>=p.threshold);
  at.groups[0].supportUncertainty+=.000002;
  assert.ok(approvalForOptions(at.groups,[at.clauses[0].options[1]])+1e-9<p.threshold);
 }
});

test('vetoes and option relationships stay in force for margins, trade-offs and the budget diagnosis',()=>{
 const p=proposal();p.groups=[{id:'g',name:'Majority',weight:9},{id:'h',name:'Minority',weight:1,veto:true,supportUncertainty:10}];
 for(const [i,h] of [[0,75],[1,75],[2,85]])p.clauses[0].options[i].support.h=h;
 const r=findSmallestAgreement(p);assert.equal(r.agreement.options[0].id,'c');
 assert.deepEqual(analyzeAgreementFrontier(p).frontier.map(x=>x.optionIds),[['c']]);
 p.maxChangeCost=0;assert.equal(findSmallestAgreement(p).minimumPassingCost,4);
 p.clauses.push({id:'d',title:'Second',options:[
  {id:'d0',label:'Keep',original:true,changeCost:0,support:{g:90,h:100}},
  {id:'d1',label:'One',original:false,changeCost:1,support:{g:90,h:100}},
  {id:'d2',label:'Two',original:false,changeCost:2,support:{g:90,h:100}}]});
 p.relationships=[{id:'r',kind:'requires',option:'c',requires:'d1'},{id:'s',kind:'requires',option:'a',requires:'d2'},{id:'t',kind:'requires',option:'b',requires:'d2'}];
 p.groups[1].supportUncertainty=20;
 assert.equal(findSmallestAgreement(p).minimumPassingCost,5);
});

test('spreadsheet tables, copies and comparisons keep declared margins',()=>{
 const p=proposal(),csv=formatParticipantGroupsCsv(p);
 assert.match(csv,/"id","downside_margin"/);
 assert.deepEqual(parseParticipantGroupsCsv(csv,p).proposal,canonicalProposal(p));
 // A table without the column says nothing about margins, so they stay.
 const plain=proposal();delete plain.groups[0].supportUncertainty;
 const older=formatParticipantGroupsCsv(plain);assert.doesNotMatch(older,/downside_margin/);
 assert.equal(parseParticipantGroupsCsv(older,p).proposal.groups[0].supportUncertainty,15);
 assert.equal(parseParticipantGroupsCsv(csv.replace('"15"','""'),p).proposal.groups[0].supportUncertainty,undefined);
 assert.equal(parseParticipantGroupsCsv(csv.replace('"15"','"101"'),p).status,'invalid');
 assert.equal(duplicateParticipantGroup(p,'g').proposal.groups[1].supportUncertainty,15);
 assert.deepEqual(compareScenarioInputs(plain,p),[{field:'Group g: downside margin',before:undefined,after:15}]);
 assert.match(formatEvidenceCsv(p),/"downside_margin"/);assert.doesNotMatch(formatEvidenceCsv(plain),/downside_margin/);
 assert.equal(proposalFromWorkshopDocument(p).proposal.groups[0].supportUncertainty,15);
});
