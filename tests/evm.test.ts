import {test,expect} from 'vitest';import {z} from 'zod';import Ajv2020 from 'ajv/dist/2020.js';import {EvmInputSchema,runEvm} from '../schemas/evm.ts';
const normal={pv:100,ev:80,ac:90,bac:200,unit:'万元'};
const {pv,...missing}=normal;
const cases=[normal,{...normal,pv:0,ev:0,ac:0},{...normal,ev:220},{...normal,pv:-1},missing,{...normal,ev:'80'},{...normal,unit:''},{...normal,unit:'   '}];
test('EVM-11 missing, EVM-12 numeric string',()=>{for(const value of [missing,{...normal,ev:'80'}])expect(runEvm(value).validation.code).toBe('INVALID_INPUT');});
test('generated JSON Schema structural parity',()=>{const validate=new Ajv2020().compile(z.toJSONSchema(EvmInputSchema,{target:'draft-2020-12'}));for(const value of cases)expect(validate(value)).toBe(EvmInputSchema.safeParse(value).success);});

import {cases as coreCases} from "../fixtures/evm-cases.mjs";
for (const [id,values,expected] of coreCases) test(`EVM-${id}`,()=>{const [pv,ev,ac,bac]=values;const r=runEvm({pv,ev,ac,bac,unit:"万元"});if(typeof expected==="string"){expect(r.ok).toBe(false);expect(r.validation.code).toBe(id==="10"?"INVALID_INPUT":expected);return;}if(!r.ok)throw Error(r.validation.message);Object.values(r.metrics).forEach((v,i)=>{const e=expected[i];if(e===null)expect(v).toBeNull();else expect(Math.abs(Number(v)-Number(e))).toBeLessThanOrEqual(1e-9*Math.max(1,Math.abs(Number(e))));});expect(r.completed).toBe(id==="08");expect(JSON.parse(JSON.stringify(r))).toEqual(r);});
