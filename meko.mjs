// Network access is opt-in. The browser and the demo bundle never see credentials.
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';

const target = new URL('https://mcp.mekodata.ai/mcp');

export async function session(apiKey, datapack_id, batch) {
  if (!apiKey || !datapack_id || !/^[a-zA-Z0-9_-]+$/.test(datapack_id))
    throw Error('Set MEKO_TOKEN and MEKO_PACK_ID to a dedicated, empty contest datapack.');
  const client = new Client({name:'second-scan',version:'1.0.0'});
  const transport = new StreamableHTTPClientTransport(target,{
    requestInit:{headers:{Authorization:'Bearer '+apiKey,'User-Agent':'SecondScan-ContextCon/1.0'},redirect:'error'}
  });
  try {
    await client.connect(transport);
    async function call(name,args) {
      const res=await client.callTool({name,arguments:{...args,datapack_id}});
      if(res.isError)throw Error('Meko could not complete '+name+'. Check the datapack and free tier quota.');
      return JSON.stringify(res.structuredContent ?? res.content);
    }
    return {
      async search(family,ticket) {
        const tag='SECOND_SCAN_'+batch+'_'+family.code;
        const agent_id='second-scan-'+ticket.agent.toLowerCase();
        const anchor=await call('context_search',{agent_id,
          query:[tag, family.name, ticket.msg].join(' '),limit:6});
        return {anchor,tag,agent_id};
      },
      async policy(ref,ticket) {
        const notes=await call('knowledgebase_search',{query:ref+' '+ticket.msg,agent_id:'second-scan-porto',limit:3});
        if(!notes.includes(ref))throw Error('Upload casebook.md into the challenge datapack and wait for indexing.');
        return notes;
      },
      async record(tag,source,family,agent_id) {
        const text=[tag,'Dispatch approved '+source.source+'.',family.name+'.',family.required,family.response,'Do not reuse if the evidence gate fails.'].join(' ');
        await call('memory_add',{text,agent_id,metadata:{ticket:source.source,revision:source.revision,synthetic:true}});
      },
      async close(){await client.close()}
    };
  }catch(error){await client.close().catch(()=>{});throw error}
}

