/* A larger made-up ODN network the ODN tests share (beta 7.72). Not a test itself: feeder 144C with 8 legs of up to 5 LCPs, a cable from its end with 2 more legs, an existing
   leg and closure, an LCP in a closure before its N01, some NAPs of 1:8. Every name, number and place is made up. */
'use strict';
module.exports.net = ()=>{const recs=[],runs=[];let n=0;const P=(id,more)=>recs.push({id,element:'Pole',poleId:`DEMO_P${String(++n).padStart(4,'0')}-01`,status:'Proposed',closure:false,closureId:'',nap:false,napId:'',nap2:false,nap2Id:'',x:0,y:0,lat:7.1+n*1e-4,lon:125.6+n*1e-4,boq:{},...(more||{})});
recs.push({id:'olt',element:'Site',siteKind:'OLT',poleId:'DEMO OLT',status:'Existing',boq:{}},{id:'odf',element:'ODF',poleId:'ODF-01',status:'Proposed',boq:{odf:'144F',conn:'APC'}});
const LN=(o)=>({nap:true,nap2:true,boq:{napType:'LCP 1x4',napSt:'New',nap2Type:'NAP 1x16',nap2St:'New'},...(o||{})}),NP=(o)=>({nap:true,boq:{napType:'NAP 1x16',napSt:'New'},...(o||{})}),CL=(i,o)=>({closure:true,closureId:i,boq:{clo:'144C',cloSt:'New'},...(o||{})});
const f=['olt'];for(let i=1;i<=9;i++){P('f'+i+'a');P('f'+i,CL('CL-'+String(i).padStart(2,'0'),i===2?{status:'Existing',boq:{clo:'144C',cloSt:'Existing'}}:{}));f.push('f'+i+'a','f'+i);}
runs.push({fid:'fd1',n:1,size:144,ex:false,cid:'',path:f});let rn=1;
const leg=(from,k,L,o)=>{const p=[from];for(let i=1;i<=L;i++){const b=`${k}_${i}`;P(b);p.push(b);const hy=o&&o.hy===i;if(hy){recs[recs.length-1].closure=true;recs[recs.length-1].closureId='CL-H1';Object.assign(recs[recs.length-1],{nap:true,boq:{napType:'LCP 1x4',napSt:'New',clo:'24C',cloSt:'New'}});P(b+'n',NP());p.push(b+'n');}else {P(b+'n',LN());p.push(b+'n');}
 if(i===1){P(b+'x',NP());P(b+'y',NP(o&&o.ex?{status:'Existing',boq:{napType:'NAP 1x16',napSt:'Existing'}}:{}));runs.push({fid:'s'+k,n:100+(++rn),size:12,ex:false,cid:'',path:[p[p.length-1],b+'x',b+'y']});P(b+'2',NP());p.push(b+'2');}
 else for(const q of [2,3,4]){P(b+q,NP(o&&o.n8&&q===3?{boq:{napType:'NAP 1x8',napSt:'New'}}:{}));p.push(b+q);}}
 runs.push({fid:'l'+k,n:++rn,size:12,ex:!!(o&&o.ex),cid:'',path:p});return p;};
for(let i=1;i<=8;i++)leg('f'+i,'g'+i,i===3?2:5,i===2?{ex:true}:i===4?{hy:2}:i===5?{n8:true}:{});
const g=['f9'];for(let i=1;i<=2;i++){P('h'+i+'a');P('h'+i,CL('CL-B'+i));g.push('h'+i+'a','h'+i);}runs.push({fid:'fd2',n:50,size:48,ex:false,cid:'',path:g});leg('h1','k1',1);leg('h2','k2',2);
return {records:recs,runs,meta:{odn:{ver:2}}};};
