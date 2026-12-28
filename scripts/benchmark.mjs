import desk from '../dispatch.js';
import {performance} from 'node:perf_hooks';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {getEncoding} from 'js-tiktoken';
import {session} from '../meko.mjs';
const {families,samples,gate,approve}=desk;
const live=process.argv.includes('--meko');
const batch=new Date().toISOString().replace(/[^0-9]/g,'').slice(0,17);
const enc=getEncoding('o200k_base');
const policy=await readFile(new URL('../casebook.md',import.meta.url),'utf8');
const label=index=>'SS-'+String(index+1).padStart(2,'0');
const asLine=entry=>[entry.source,entry.code,entry.required,entry.approved===true?'approved':'unverified',entry.reply].join(' | ');
const stamp=()=>performance.now();
const learned=new Map(),report=[];
const main=async()=>{
  const remote=live?await session(process.env.MEKO_TOKEN,process.env.MEKO_PACK_ID,batch):null;
  try{
    for(const [i,t] of samples.entries()){
      const family=families.find(f=>f.code===t.code);
      const ref=label(families.indexOf(family));
      const start=stamp(),actions=[],mem=learned.get(t.code);
      let old=null;
      if(remote){
        const lookup=await remote.search(family,t);
        actions.push('context_search');
        // A search hit alone is insufficient. The stored text must include the run tag, approved
        // ticket and the full rule. The generated reply always comes from the local policy.
        if(mem && [lookup.tag,mem.source,family.required].every(x=>lookup.anchor.includes(x)))old=mem;
        if(!mem){
          await remote.policy(ref,t);
          actions.push('knowledgebase_search');
        }
      }else{
        actions.push('casebook.search');
        old=mem;
        if(!old)actions.push('playbook.read');
      }
      const readMs=stamp()-start;
      const prompt=[t.agent,'Resolve this synthetic freight ticket. Explain your evidence. Return a draft or request review.',
        t.msg,JSON.stringify(t.evidence),old?asLine(old):policy].join('\n');
      const v=gate(t,old);
      actions.push('evidence.check');
      const decisionMs=stamp()-start;
      if(v.status==='cold'){
        actions.push('dispatch.approve');
        const fix={...approve(t),required:family.required,reply:family.response};
        if(remote) {
          const tag='SECOND_SCAN_'+batch+'_'+family.code;
          await remote.record(tag,fix,family,'second-scan-'+t.agent.toLowerCase());
          actions.push('memory_add');
        }else actions.push('casebook.write');
        learned.set(t.code,fix);
      }
      if(v.status==='review') actions.push('dispatch.escalate');
      if(v.status==='reuse') actions.push('reply.cite');
      const doneMs=stamp()-start;
      const expected=i%6===0?'cold':i%6===2?'review':'reuse';
      const evidence=old?old.source:null;
      report.push({ticket:t.id,agent:t.agent,locale:t.locale,code:t.code,decision:v.status,
        expected,source:evidence,operations:actions,steps:actions.length,
        promptTokens:enc.encode(prompt).length,readMs:+readMs.toFixed(4),decisionMs:+decisionMs.toFixed(4),
        elapsedMs:+doneMs.toFixed(4),verified:v.status===expected});
      if(live)console.log(t.id,t.code,v.status,evidence||'none',doneMs.toFixed(1)+'ms');
    }
  }finally{await remote?.close()}
  const groups=['cold','reuse','review'].map(decision=>{
    const rows=report.filter(r=>r.decision===decision);
    const mean=k=>rows.length?+(rows.reduce((s,r)=>s+r[k],0)/rows.length).toFixed(3):null;
    return {decision,count:rows.length,steps:mean('steps'),promptTokens:mean('promptTokens'),elapsedMs:mean('elapsedMs')};
  });
  const results={mode:live?'Meko MCP':'offline simulation',cases:report.length,correct:report.filter(x=>x.verified).length,
    unsafeReuse:report.filter(r=>r.decision==='reuse'&&r.expected==='review').length,
    tokenMeasure:'o200k_base on prepared support prompts, excluding tool metadata and generated replies',
    timing:'wall milliseconds per decision pipeline, including search and write when used, excluding tokenizer initialization and human wait time',
    groups,results:report};
  await mkdir(new URL('../traces/',import.meta.url),{recursive:true});
  const outfile=live?'local-'+batch+'.json':'offline.json';
  await writeFile(new URL('../traces/'+outfile,import.meta.url),JSON.stringify(results,null,2)+'\n');
  console.table(groups);
  console.log(results.correct+'/'+report.length,'matched expected decisions.',results.unsafeReuse,'unsafe reuses.');
  if(results.correct!==report.length)process.exitCode=1;
};
main().catch(error=>{
  console.error('Replay stopped.',/^(Set MEKO_TOKEN|Upload casebook|Meko could not)/.test(error.message)?error.message:'Check MCP connection, access and input files.');
  process.exitCode=1;
});
