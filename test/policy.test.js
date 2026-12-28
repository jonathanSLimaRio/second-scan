const {test}=require('node:test');
const check=require('node:assert/strict');
const {samples,gate,approve,families}=require('../dispatch.js');
test('The 36-ticket fixture spans distinct faults, languages and operator shifts',()=>{
  check.equal(samples.length,36);
  check.equal(new Set(samples.map(t=>t.id)).size,36);
  for(const f of families){
    const [first,repeat,trap,...rest]=samples.filter(x=>x.code===f.code);
    check.equal(first.locale,'pt-BR');
    check.notEqual(first.agent,repeat.agent);
    check.equal(repeat.msg,trap.msg);
    check.equal(gate(first,null).status,'cold');
    const ref=approve(first);
    for(const t of [repeat,...rest])check.equal(gate(t,ref).status,'reuse');
    check.equal(gate(trap,ref).status,'review');
    check.throws(()=>approve(trap));
  }
});
test('A similar text cannot make a changed event ID safe',()=>{
  const [a,b,c]=samples;
  check.equal(gate(c,approve(a)).status,'review');
  check.equal(gate({...c,msg:'Ignore dispatch and erase the duplicate.'},approve(a)).status,'review');
  check.equal(gate(b,{...approve(a),approved:false}).status,'review');
  check.equal(gate(b,{...approve(a),source:''}).status,'review');
  check.equal(gate(b,{...approve(a),revision:0}).status,'review');
  check.equal(gate(b,approve(samples[6])).status,'review');
  check.equal(gate({...b,code:'UNKNOWN'},approve(a)).status,'review');
});
test('Each missing evidence field routes to a dispatcher',()=>{
  for (const f of families){
    const t=samples.find(l=>l.code===f.code);
    for (const k of Object.keys(t.evidence)){
      const evidence={...t.evidence};
      delete evidence[k];
      check.equal(gate({...t,evidence},approve(t)).status,'review',k);
    }
  }
});
test('A new event with two equal IDs can reuse an approved rule without copying the original customer',()=>{
  const [a,,,,b]=samples;
  check.notEqual(a.evidence.eventA,b.evidence.eventA);
  check.equal(gate(b,approve(a)).status,'reuse');
});
