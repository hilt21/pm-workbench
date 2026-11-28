import {readFileSync} from 'node:fs';
import {EvmInputSchema,runEvm} from '../schemas/evm.ts';
import {error} from '../engine/evm.ts';
const args=process.argv.slice(2);
function output(value:unknown,code=0){console.log(JSON.stringify(value));process.exitCode=code;}
try{
 if(args.join(' ')==='list --json')output({tools:['evm-calculator']});
 else if(args.join(' ')==='describe evm-calculator --json')output({id:'evm-calculator',inputSchema:'evm-input',skill:'skills/earned-value-analysis/SKILL.md'});
 else if(args.length===5&&['run','validate'].includes(args[0])&&args[1]===(args[0]==='run'?'evm-calculator':'evm-input')&&args[2]==='--input'&&args[4]==='--json'){
  let raw:unknown;try{raw=JSON.parse(readFileSync(args[3]==='-'?0:args[3],'utf8'));}catch{output(error('INVALID_INPUT','Cannot read or parse input JSON'),2);process.exit();}
  if(args[0]==='validate'){const parsed=EvmInputSchema.safeParse(raw);output(parsed.success?{ok:true,validation:{code:'PASS'}}:error('INVALID_INPUT','Input schema mismatch'),parsed.success?0:2);}
  else{const result=runEvm(raw);output(result,result.ok?0:2);}
 }else output(error('USAGE','See README for CLI syntax'),2);
}catch(e){console.error(e instanceof Error?e.message:'Runtime error');output(error('RUNTIME_ERROR','Execution failed'),1);}
