import {test,expect} from 'vitest';import {z} from 'zod';import Ajv2020 from 'ajv/dist/2020.js';import {EvmInputSchema,runEvm} from '../schemas/evm.ts';
const normal={pv:100,ev:80,ac:90,bac:200,unit:'万元'};
const {pv,...missing}=normal;
const cases=[normal,{...normal,pv:0,ev:0,ac:0},{...normal,ev:220},{...normal,pv:-1},missing,{...normal,ev:'80'},{...normal,unit:''},{...normal,unit:'   '}];
test.each([['EVM-11', missing], ['EVM-12', { ...normal, ev: '80' }]])('%s rejects malformed input', (_id, value) => {
  const result = runEvm(value);
  expect(result.ok).toBe(false);
  expect(result.validation.code).toBe('INVALID_INPUT');
});
test('generated JSON Schema structural parity',()=>{const validate=new Ajv2020().compile(z.toJSONSchema(EvmInputSchema,{target:'draft-2020-12'}));for(const value of cases)expect(validate(value)).toBe(EvmInputSchema.safeParse(value).success);});

import {cases as coreCases} from "../fixtures/evm-cases.mjs";
const fixtureWarnings: Record<string, string[]> = {
  '04': ['ZERO_AC', 'ZERO_PV', 'EAC_UNAVAILABLE'],
  '05': ['EAC_UNAVAILABLE'],
  '06': ['ZERO_AC', 'EAC_UNAVAILABLE'],
  '07': ['ZERO_PV', 'REVIEW_BASELINE'],
};
for (const [id, values, expected] of coreCases) test(`EVM-${id}`, () => {
  const [pv, ev, ac, bac] = values;
  const result = runEvm({ pv, ev, ac, bac, unit: '万元' });
  if (typeof expected === 'string') {
    expect(result.ok).toBe(false);
    expect(result.validation.code).toBe(id === '10' ? 'INVALID_INPUT' : expected);
    return;
  }

  if (!result.ok) throw Error(result.validation.message);
  Object.values(result.metrics).forEach((actual, i) => {
    const value = expected[i];
    if (value === null) {
      expect(actual).toBeNull();
      return;
    }
    if (actual === null) throw Error(`Expected finite metric ${i}, received null`);
    expect(Math.abs(actual - value)).toBeLessThanOrEqual(1e-9 * Math.max(1, Math.abs(value)));
  });
  expect(result.completed).toBe(id === '08');
  expect(result.warnings).toEqual(fixtureWarnings[id] ?? []);
  expect(result.validation.code).toBe('PASS');
  expect(JSON.parse(JSON.stringify(result))).toEqual(result);
});
