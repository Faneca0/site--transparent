// Estimated AI exposure of new checkout cohorts, not actual invoiced spend.
const numeric=(raw,max)=>typeof raw==='string'&&/^\d+(?:\.\d{1,6})?$/.test(raw)&&Number(raw)<=max?Number(raw):null;
export function exposureConfig(env=process.env){
 const raw=env.AI_EXPOSURE_DAILY_EUR;
 if(raw===undefined||raw==='')return {enabled:false,valid:true};
 const budget=numeric(raw,100000),input=numeric(env.AI_INPUT_EUR_PER_MTOK,10000),output=numeric(env.AI_OUTPUT_EUR_PER_MTOK,10000);
 const tokens=env.AI_EXPOSURE_INPUT_TOKENS===undefined||env.AI_EXPOSURE_INPUT_TOKENS===''?128000:numeric(env.AI_EXPOSURE_INPUT_TOKENS,1000000);
 if(budget===null||budget<=0||input===null||output===null||input+output===0||!Number.isInteger(tokens)||tokens<1)return {enabled:true,valid:false};
 return {enabled:true,valid:true,budgetMicros:Math.round(budget*1e6),input,output,inputTokens:tokens};
}
export function planExposure(tier,c){
 if(!c?.enabled||!c.valid||!['standard','premium'].includes(tier))return null;
 const questions=tier==='premium'?8:3,reportOutput=tier==='premium'?8500:6500;
 // Three report attempts plus every included chat question; rate per million tokens maps to micro-euros per token.
 return Math.ceil((3+questions)*c.inputTokens*c.input+(3*reportOutput+questions*800)*c.output);
}
export function indicativeBalance(plans,costEstimate,partial){
 if(partial||typeof costEstimate!=='number'||!Number.isFinite(costEstimate)||costEstimate<0)return null;
 const entries=Object.values(plans);
 if(!entries.length||entries.some(p=>p.financialUnknown!==0||p.disputed!==0||!['grossCents','refundedCents','feesCents'].every(k=>Number.isSafeInteger(p[k])&&p[k]>=0)))return null;
 return entries.reduce((sum,p)=>sum+p.grossCents-p.refundedCents-p.feesCents,0)-Math.round(costEstimate*100);
}
