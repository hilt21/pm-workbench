export type EvmInput = { pv: number; ev: number; ac: number; bac: number; unit: string };
export type EvmError = { ok: false; toolId: 'evm-calculator'; toolVersion: '0.1.0'; schemaVersion: '1.0.0'; validation: { code: string; message: string } };
export function error(code: string, message: string): EvmError { return {ok:false,toolId:'evm-calculator',toolVersion:'0.1.0',schemaVersion:'1.0.0',validation:{code,message}}; }
export function calculateEvm(input: EvmInput) {
  const {pv,ev,ac,bac}=input;
  if ([pv,ev,ac,bac].some(x=>!Number.isFinite(x)||x<0)) return error('INVALID_NUMBER','Values must be finite and nonnegative.');
  if (pv>bac || ev>bac) return error('BASELINE_MISMATCH','PV and EV must not exceed BAC; reconcile the approved baseline.');
  const cpi=ac===0?null:ev/ac, spi=pv===0?null:ev/pv;
  const completed=bac>0 && ev===bac;
  const eac=completed?null:cpi!==null&&cpi>0?bac/cpi:null;
  const cv=ev-ac, sv=ev-pv;
  if ([cpi,spi,eac,cv,sv].some(x=>x!==null&&!Number.isFinite(x))) return error('NUMERIC_OVERFLOW','Calculation exceeds the supported numeric range.');
  const warnings:string[]=[];
  if(ac===0) warnings.push('ZERO_AC');
  if(pv===0) warnings.push('ZERO_PV');
  if(pv===0&&ev>0) warnings.push('REVIEW_BASELINE');
  if(eac===null&&!completed) warnings.push('EAC_UNAVAILABLE');
  return {ok:true as const,toolId:'evm-calculator' as const,toolVersion:'0.1.0' as const,schemaVersion:'1.0.0' as const,inputs:{...input},metrics:{cv,sv,cpi,spi,eac,actualCostAtCompletion:completed?ac:null},completed,warnings,assumption:completed?'EV_EQUALS_BAC_ACTUAL_COST': 'CURRENT_CPI_PERSISTS',validation:{code:'PASS'}};
}
