// Promotional codes are explicitly configured by the owner; no live discount is enabled by default.
export const normalizeCode=value=>typeof value==='string'?value.trim().toUpperCase():'';
const validCode=code=>/^[A-Z0-9][A-Z0-9_-]{2,23}$/.test(code);
const validPercent=n=>Number.isInteger(n)&&n>=1&&n<=25;
export function promotionConfig(env=process.env){
 if(env.VERCEL_ENV==='preview'&&env.TRANSPARENT_TEST_CHECKOUT==='true')return {TESTE10:10};
 if(env.VERCEL_ENV!=='production')return {};
 try{const x=JSON.parse(env.PROMOTION_CODES_JSON||'{}');if(!x||typeof x!=='object'||Array.isArray(x))return {};return Object.fromEntries(Object.entries(x).filter(([k,v])=>validCode(k)&&validPercent(v)).slice(0,50));}catch{return {};}
}
export function promotionQuote(plan,value,env=process.env){
 if(!plan||!Number.isInteger(plan.price))return null;
 const code=normalizeCode(value);
 if(!code)return {code:'',percent:0,amount:plan.price};
 const codes=promotionConfig(env);
 if(!validCode(code)||!Object.hasOwn(codes,code))return null;
 const percent=codes[code];return {code,percent,amount:plan.price-Math.round(plan.price*percent/100)};
}
export function paymentAmount(plan,metadata){
 if(!plan)return null;
 const code=metadata?.promotion_code,percent=metadata?.promotion_percent;
 if(code===undefined&&percent===undefined)return plan.price;
 if(!validCode(code)||typeof percent!=='string'||!/^\d{1,2}$/.test(percent)||!validPercent(Number(percent)))return null;
 return plan.price-Math.round(plan.price*Number(percent)/100);
}
