import {readdirSync,readFileSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {parse} from 'yaml';
import {z} from 'zod';
import {EvmInputSchema} from '../schemas/evm.ts';
import { evmTool } from './evm-tool.ts';
const metaSchema=z.strictObject({id:z.string().regex(/^[a-z0-9-]+$/),title:z.string().min(1),version:z.string(),reviewStatus:z.enum(['in_review','approved']),tool:z.literal(evmTool.id).optional(),sources:z.array(z.url()).min(1)});
const preview=process.env.PMW_REVIEW_PREVIEW==='1';
const docs='src/content/docs/reference', api='public/api/v1';
const entries=[];const ids=new Set<string>();
for(const name of readdirSync('knowledge').filter(n=>n.endsWith('.md')).sort()){
 const raw=readFileSync(`knowledge/${name}`,'utf8');const m=raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);if(!m)throw Error(`Invalid frontmatter: ${name}`);
 const meta=metaSchema.parse(parse(m[1]));if(ids.has(meta.id))throw Error(`Duplicate ID ${meta.id}`);ids.add(meta.id);
 if(meta.reviewStatus!=='approved'&&!preview)throw Error(`Unapproved knowledge: ${meta.id}. Use PMW_REVIEW_PREVIEW=1 for local review only.`);
 if(/<[^>]+>/.test(m[2]))throw Error('Raw HTML not supported');entries.push({meta,body:m[2]});
}
rmSync(docs,{recursive:true,force:true});rmSync(api,{recursive:true,force:true});mkdirSync(docs,{recursive:true});mkdirSync(`${api}/methods`,{recursive:true});mkdirSync(`${api}/schemas`,{recursive:true});mkdirSync(`${api}/tools`,{recursive:true});
const write=(path:string,data:unknown)=>writeFileSync(path,JSON.stringify(data,null,2)+'\n');
for (const { meta, body } of entries) {
 const banner = preview ? '**开发审核预览，禁止正式发布。**\n\n' : '';
 const toolLink = meta.tool ? '[打开 EVM 工具](/pm-workbench/tools/evm/)\n\n' : '';
 const sources = meta.sources.map((url) => `- <${url}>`).join('\n');
 writeFileSync(`${docs}/${meta.id}.md`, `---\ntitle: ${JSON.stringify(meta.title)}\n---\n${banner}${toolLink}${body}\n## 原始来源\n\n${sources}\n\n版本 ${meta.version}\n`);
 write(`${api}/methods/${meta.id}.json`, { ...meta, body, preview });
}
write(`${api}/index.json`,{schemaVersion:'1.0.0',preview,methods:entries.map(({meta})=>meta),tools:[evmTool.id]});
write(`${api}/schemas/${evmTool.inputSchema}.json`,z.toJSONSchema(EvmInputSchema,{target:'draft-2020-12'}));
write(`${api}/tools/${evmTool.id}.json`, {
 ...evmTool,
 schema: `../schemas/${evmTool.inputSchema}.json`,
 cli: `npm run --silent pmw -- run ${evmTool.id} --input <path> --json`,
 preview,
});
writeFileSync('public/llms.txt',`# PM Workbench\n${preview?'Review preview; not approved for production.\n':''}Index: /pm-workbench/api/v1/index.json\nRepository: https://github.com/hilt21/pm-workbench\n`);
