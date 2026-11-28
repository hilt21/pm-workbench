import { z } from 'zod';
import {calculateEvm,error} from '../engine/evm.ts';
const amount=z.number().finite().nonnegative();
export const EvmInputSchema=z.strictObject({pv:amount,ev:amount,ac:amount,bac:amount,unit:z.string().regex(/\S/,"Unit must contain a non-whitespace character")});
export function runEvm(raw:unknown) {
 const parsed=EvmInputSchema.safeParse(raw);
 if(!parsed.success) return error('INVALID_INPUT',parsed.error.issues.map(i=>`${i.path.join('.')||'input'}: ${i.message}`).join('; '));
 return calculateEvm(parsed.data);
}
