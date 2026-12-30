import {redis,HttpError} from './server.js';
import {RELAUNCH_LANDINGS} from '../assets/metric-source.js';
export const PAGES=Object.freeze(['/','/analisar.html','/planos.html','/como-funciona.html','/contratos.html','/exemplo.html','/ajuda.html','/privacidade.html','/termos.html',...['arrendamento','compra-automovel','credito','seguros','telecomunicacoes','trabalho','energia','ginasio','servicos','empresarial'].map(x=>'/contratos/'+x+'.html'),...["/poupar.html","/cancelar.html","/sms.html","/cartas.html","/auto.html","/simuladores.html","/guias.html","/guias/cancelar-telecomunicacoes.html","/guias/importar-carro-alemanha.html","/guias/calcular-isv.html","/guias/legalizar-carro-importado.html","/guias/comprar-carro-usado.html","/guias/reclamar-fatura-eletricidade.html","/guias/sms-burla.html","/guias/burlas-mb-way.html","/guias/cancelar-subscricoes.html","/guias/fidelizacao.html","/guias/direitos-consumidor.html","/guias/poupanca-domestica.html","/radar-contratos.html","/diagnostico.html","/radar-burlas.html","/direitos.html","/viagens.html"],...["/apoios.html", "/casa.html", "/comparar-fatura.html", "/decisao.html", "/energia.html", "/familia.html", "/ferramentas.html", "/fiscalidade.html", "/garantias.html", "/negociar-auto.html", "/negocio.html", "/planeador-viagem.html", "/preparar-contrato.html", "/reparar.html", "/trabalho.html", "/vida.html"]]);
export const SOURCES=Object.freeze(['direct','google','bing','instagram','facebook','tiktok','whatsapp','linkedin','youtube','internal','other','referral']);
export const TOOL_EVENTS=Object.freeze(['tool_open','tool_bill','tool_scam','tool_compare','tool_subscription','tool_budget','tool_vault','tool_alert','tool_assistant']);
export const RESOURCES=Object.freeze(['/radar-burlas.html','/radar-contratos.html','/diagnostico.html','/direitos.html','/simuladores.html','/auto.html','/poupar.html','/sms.html','/cancelar.html','/cartas.html','/viagens.html',...["/apoios.html", "/casa.html", "/comparar-fatura.html", "/decisao.html", "/energia.html", "/familia.html", "/ferramentas.html", "/fiscalidade.html", "/garantias.html", "/negociar-auto.html", "/negocio.html", "/planeador-viagem.html", "/preparar-contrato.html", "/reparar.html", "/trabalho.html", "/vida.html"]]);
export const EVENTS=Object.freeze(['page','free_analysis','checkout_open','resource_used','plan_click',...TOOL_EVENTS]);
export function metricFields(b){if(!b||!EVENTS.includes(b.event)||!SOURCES.includes(b.source))return null;if(Object.keys(b).some(k=>!['event','page','source','campaign'].includes(k)))return null;if(Object.hasOwn(b,'campaign')&&(b.event!=='page'||!Object.hasOwn(RELAUNCH_LANDINGS,b.campaign)||RELAUNCH_LANDINGS[b.campaign]!==b.page))return null;if(b.page==='/espaco.html')return TOOL_EVENTS.includes(b.event)?['event:'+b.event]:null;
 if(!PAGES.includes(b.page)||TOOL_EVENTS.includes(b.event))return null;
 if(b.event==='resource_used')return RESOURCES.includes(b.page)?['event:'+b.event,'resource:'+b.page]:null;
 if(b.event==='plan_click')return ['event:'+b.event,'plan_from:'+b.page];
 return b.event==='page'?['page:'+b.page,'source:'+b.source,...(b.campaign?['campaign:'+b.campaign]:[])]:b.page==='/analisar.html'?['event:'+b.event]:null;}
export function metricMode(env=process.env){return env.VERCEL_ENV==='production'?'live':'test';}
const day=d=>d.toISOString().slice(0,10);
export async function countMetric(fields,env=process.env,now=new Date()){
 const key='tr:v10:metrics:'+metricMode(env)+':'+day(now);
 const script="local n=tonumber(redis.call('HGET',KEYS[1],'total') or '0'); if n>=2000 then return 0 end; redis.call('HINCRBY',KEYS[1],'total',1); for i=1,#ARGV do redis.call('HINCRBY',KEYS[1],ARGV[i],1) end; if n==0 then redis.call('EXPIRE',KEYS[1],2678400) end; return 1";
 return Number(await redis('EVAL',script,1,key,...fields))===1;
}
export async function metricsSummary(env=process.env,now=new Date()){
 const result={days:30,mode:metricMode(env),enabled:env.TRANSPARENT_METRICS==='true',pages:{},sources:{},events:{},resources:{},planFrom:{},campaigns:{},pageViews:0,capDays:0,complete:true,daily:[]};
 const dates=Array.from({length:30},(_,i)=>day(new Date(now.getTime()-(29-i)*86400000)));
 try{const rows=await Promise.all(dates.map(date=>redis('HGETALL','tr:v10:metrics:'+result.mode+':'+date)));
 for(let j=0;j<rows.length;j++){const row=rows[j];let views=0;if(row!==null&&(!Array.isArray(row)||row.length%2!==0))throw new HttpError(503,'storage_unavailable');
 for(let i=0;i<(row||[]).length;i+=2){const k=String(row[i]),n=Number(row[i+1]);if(!Number.isSafeInteger(n)||n<0)continue;if(k==='total'&&n>=2000)result.capDays++;else if(k.startsWith('page:')&&PAGES.includes(k.slice(5))){const p=k.slice(5);result.pages[p]=(result.pages[p]||0)+n;views+=n;}else if(k.startsWith('source:')&&SOURCES.includes(k.slice(7))){const s=k.slice(7);result.sources[s]=(result.sources[s]||0)+n;}else if(k.startsWith('resource:')&&RESOURCES.includes(k.slice(9))){const p=k.slice(9);result.resources[p]=(result.resources[p]||0)+n;}else if(k.startsWith('plan_from:')&&PAGES.includes(k.slice(10))){const p=k.slice(10);result.planFrom[p]=(result.planFrom[p]||0)+n;}else if(k.startsWith('campaign:')&&Object.hasOwn(RELAUNCH_LANDINGS,k.slice(9))){const c=k.slice(9);result.campaigns[c]=(result.campaigns[c]||0)+n;}else if(k.startsWith('event:')&&(EVENTS.includes(k.slice(6))||k==='event:report_delivered')){const e=k.slice(6);result.events[e]=(result.events[e]||0)+n;}}
 result.pageViews+=views;result.daily.push({date:dates[j],views});}
 }catch{result.complete=false;}return result;
}

