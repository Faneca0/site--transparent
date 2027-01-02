const source='https://www.airalo.com/products.xml';
export const countries=Object.freeze({portugal:['portugal-esim'],italy:['italy-esim'],france:['france-esim'],spain:['spain-esim'],uk:['united-kingdom-esim','uk-esim'],usa:['united-states-esim','usa-esim','united-states-of-america-esim']});
const fields=(item,tag)=>{const m=item.match(new RegExp('<(?:g:)?'+tag+'(?:\\s[^>]*)?>([\\s\\S]*?)<\\/(?:g:)?'+tag+'>','i'));return decode(m?.[1]||'')};
function decode(s){return s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,'$1').replace(/&(amp|quot|apos|lt|gt|#\d+|#x[0-9a-f]+);/gi,(m,k)=>{const t={amp:'&',quot:'"',apos:"'",lt:'<',gt:'>'};if(k in t)return t[k];let n=k.startsWith('#x')?parseInt(k.slice(2),16):parseInt(k.slice(1),10);return n>0&&n<=0x10ffff?String.fromCodePoint(n):''}).trim()}
export function affiliateLink(url){const u=new URL(url);if(u.protocol!=='https:'||!['airalo.com','www.airalo.com'].includes(u.hostname)||u.username||u.password)throw Error('invalid_url');return 'https://tp.media/r?'+new URLSearchParams({marker:'834653',trs:'630194',p:'8310',u:u.href,campaign_id:'541'});}
export function parseFeed(xml){
 if(typeof xml!=='string'||xml.length>12_000_000||/<!DOCTYPE|<!ENTITY/i.test(xml))throw Error('invalid_feed');
 const result=[];
 for(const m of xml.matchAll(/<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/gi)){
  const item=m[1],title=fields(item,'title').slice(0,200),raw=fields(item,'link'),price=fields(item,'price'),id=fields(item,'id').slice(0,120),match=price.match(/^(\d+(?:\.\d{1,2})?)\s+([A-Z]{3})$/),availability=fields(item,'availability').toLowerCase();
  if(!id||!title||!match||!raw||availability==='out of stock')continue;
  const amount=Number(match[1]);if(!Number.isFinite(amount)||amount<0||amount>10000)continue;
  try{const u=new URL(raw);const country=Object.keys(countries).find(k=>u.pathname.split('/').some(s=>countries[k].includes(s)));if(!country)continue;const link=affiliateLink(u.href);result.push({id,title,amount,currency:match[2],country,link});}catch{}
 }
 return result;
}
let cache=null,loading=null;
async function feedData(){if(cache&&Date.now()-cache.time<3600_000)return cache;if(loading)return loading;loading=(async()=>{
 const r=await fetch(source,{redirect:'error',signal:AbortSignal.timeout(10000),headers:{Accept:'application/xml,text/xml;q=0.9,*/*;q=0.1'}});
 if(!r.ok||!r.body)throw Error('provider_unavailable');let size=0;const chunks=[];for await(const chunk of r.body){size+=chunk.byteLength;if(size>12_000_000)throw Error('feed_too_large');chunks.push(Buffer.from(chunk));}
 const rows=parseFeed(Buffer.concat(chunks).toString('utf8'));if(!rows.length)throw Error('feed_empty');cache={time:Date.now(),rows};return cache;
 })();try{return await loading}finally{loading=null}}
export default async function travelEsim(req,res){const {setup,HttpError,respondError}=await import('./server.js');setup(res);try{
 if(req.method!=='GET')throw new HttpError(405,'method_not_allowed');let country=req.query?.country;if(typeof country!=='string'||!Object.hasOwn(countries,country))throw new HttpError(400,'invalid_input');
 let data;try{data=await feedData()}catch{throw new HttpError(503,'provider_unavailable')}
 const found=data.rows.filter(p=>p.country===country).sort((a,b)=>a.currency.localeCompare(b.currency)||a.amount-b.amount);
 const products=Array.from(new Map(found.map(p=>[p.id,p])).values()).slice(0,30);
 res.setHeader('Cache-Control','public, s-maxage=3600, stale-while-revalidate=300');return res.status(200).json({source:'Airalo catalogue feed',fetchedAt:new Date(data.time).toISOString(),country,products});
 }catch(e){return respondError(res,e)}}
