// Offline consistency checks for the interactive data. No network, browser or model weights required.
'use strict';
const assert=require('node:assert/strict');
global.window={flows:Object.create(null)};
for(const file of ['mla','csa','engram','extra','training','apps'])require('./flow-'+file+'.js');
const all=window.flows;
function run(id,change={}){
 const d=all[id];
 return d.build({...Object.fromEntries(d.controls.map(c=>[c.key,c.value])),...change});
}
const close=(a,b)=>assert(Math.abs(a-b)<Math.max(1,Math.abs(b))*1e-8,a+' != '+b);
let combinations=0,steps=0,panels=0;
for(const [name,d] of Object.entries(all)){
 const reference=run(name);
 const choices=d.controls.reduce((list,c)=>list.flatMap(v=>c.options.map(([value])=>({...v,[c.key]:value}))),[{}]);
 for(const c of d.controls)assert(c.options.some(([x])=>x===c.value));
 steps+=reference.steps.length;panels+=reference.metrics.length;
 for(const v of choices){
  combinations++;
  const a=d.build(v);
  assert.deepEqual(a.steps.map(x=>x.name),reference.steps.map(x=>x.name));
  assert(a.limit && a.check.length===2 && d.refs.length>0);
  for(const m of a.metrics)assert([m.a,m.b].every(x=>x>=0&&Number.isFinite(x))&&m.formula&&m.name&&m.unit);
  for(const s of a.steps){
   assert(s.nodes.length>=2&&s.source&&s.why&&s.cost&&s.title&&s.code&&s.op&&new URL(s.url).protocol==='https:');
   if(s.strip)assert(s.strip.active.every(i=>i>=0&&i<s.strip.cells.length));
   for(const [label,shape] of s.nodes)assert(label&&shape&&!/NaN|undefined|Infinity/.test(shape));
  }
  const m=a.metrics;
  if(name==='mla'){
   close(m[0].a*2**20,61*v.B*v.T*128/v.P*320*2);
   close(m[0].b*2**20,61*v.B*v.T*576*2);
   close(m[2].b/m[2].a,3.4);
  }else if(name==='engram'){
   const z=a.scene;
   z.addresses.forEach((row,i)=>assert.equal(Number(BigInt(z.rolling)%BigInt(z.moduli[i]))+z.offsets[i],row));
   close(m[0].b/m[0].a,264/512);
  }else if(name==='csa'){
   close(m[2].b*2**20,356*(3*Math.floor(v.T/2)+v.T));
   close(m[2].b,m[3].b);
   if(v.mode===1)close(m[1].a,m[1].b);
  }else if(name==='lora')close(m[0].b,(5120+1280)*v.R);
  else if(name==='replay')close(m[0].b,20*(v.T+(v.debug?v.T:Math.min(v.T,128))));
  else if(name==='moe')close(m[0].b/m[0].a,7/385);
 }
}
assert.equal(run('engram').scene.addresses[0],143094925);
assert.deepEqual(run('engram').scene.both,run('engram',{sample:1}).scene.both);
assert.notDeepEqual(run('engram').scene.both,run('engram',{sample:3}).scene.both);
close(run('tools').metrics[0].b,1.2);
close(run('tools',{gate:1}).metrics[0].b,2);
close(run('zero').metrics[0].b,5.5);
close(run('rag').metrics[0].b,6);
console.log('Verified',Object.keys(all).length,'flows,',steps,'steps,',panels,'comparisons and',combinations,'configurations.');

