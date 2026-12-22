// All amounts in the model are integer cents. No remote lookups or loading user URLs.
import {reminderFile} from './local.js';
export const fold=s=>String(s).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim();
export const cents=s=>{
 const v=String(s).replace(/[\s€$£]/g,'').trim();
 if(!/^[+-]?(?:\d{1,9}|\d{1,3}(?:\.\d{3}){1,2}|\d{1,3}(?:,\d{3}){1,2})(?:[,.]\d{1,2})?$/.test(v))return null;
 if((v.match(/[.,]/g)||[]).length>1 && !/^[+-]?\d{1,3}(?:(?:\.\d{3})+(?:,\d{1,2})?|(?:,\d{3})+(?:\.\d{1,2})?)$/.test(v))return null;
 const split=v.match(/[.,](\d{1,2})$/);
 const whole=(split?v.slice(0,-split[0].length):v).replace(/\D/g,'');
 return (v.startsWith('-')?-1:1)*(Number(whole)*100+Number((split?.[1]||'').padEnd(2,'0')));
};
export const iso=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
export const today=()=>iso(new Date());
export function parseDate(s){
 const m=/^(\d{1,4})[./-](\d{1,2})[./-](\d{1,4})$/.exec(String(s).trim());
 if(!m)return '';
 const [year,day]=m[1].length===4?[m[1],m[3]]:[m[3],m[1]],month=+m[2];
 if(+year<1900||+year>2200||+day<1||+day>31||month<1||month>12)return '';
 const d=new Date(+year,month-1,+day,12);
 return d.getMonth()+1===month?iso(d):'';
}
export const plusDays=(value,n)=>{const d=new Date(value+'T12:00:00');d.setDate(d.getDate()+n);return iso(d)};
export function nextDate(date,every,now=today()){
 if(!parseDate(date)||![1,3,6,12].includes(every))return '';
 if(date>=now)return date;
 const [y,m,d]=date.split('-').map(Number),[cy,cm]=now.split('-').map(Number);
 let n=Math.max(0,Math.floor(((cy-y)*12+cm-m)/every));
 for(;n<=3800;n++){
  const last=new Date(y,m+n*every,0,12).getDate();
  const candidate=iso(new Date(y,m-1+n*every,Math.min(last,d),12));
  if(candidate>=now)return candidate;
 }
}
export function annual(subs){return subs.reduce((sum,s)=>sum+s.amount*(12/s.every),0)}
export function alerts(state,now=today()){
 const list=state.subs.map(s=>({...s,date:nextDate(s.date,s.every,now),type:s.trial&&s.date>=now?'trial':'sub'}));
 for(const [key,type] of [['docs','doc'],['reminders','rem'],['bills','bill']])for(const x of state[key])if(x.date&&!x.done)list.push({...x,type});
 return list.sort((a,b)=>a.date.localeCompare(b.date));
}
export function calendar(items){
 const arr=items.map(x=>reminderFile(x.date,x.name).split('BEGIN:VEVENT')[1].split('END:VEVENT')[0].replace('TRIGGER:-P7D','TRIGGER:-P'+(x.days??7)+'D'));
 return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Transparent.bond//Alerts//EN',...arr.map(x=>'BEGIN:VEVENT'+x+'END:VEVENT'),'END:VCALENDAR',''].join('\r\n');
}
export function bill(text){
 const plain=fold(text).slice(0,100000);
 const currencies=Object.entries({EUR:/€|\beur\b/,BRL:/r\$|\bbrl\b/,GBP:/£|\bgbp\b/,USD:/\busd\b|(?<!r)\$/}).filter(([,re])=>re.test(plain)).map(([key])=>key);
 const amount=/[-+]?(?:\d{1,3}(?:[ .]\d{3})+|\d{1,9})(?:[,.]\d{1,2})?/;
 const values=[];
 for(const m of plain.matchAll(/(?:\b(?:total\s+(?:a pagar|de la factura|due|amount|payable|da fatura|da factura|com iva)|valor a pagar|amount due|saldo a pagar|importe total|total(?!\s+(?:sem|de iva|net|iva|before|imposto)))\b)[\s:€$£=–]*(?:eur|usd|gbp|brl|r\$)?\s*/g)){
  const token=plain.slice(m.index+m[0].length).match(new RegExp('^('+amount.source+')(?![\\d.,%/])'));
  if(token&&cents(token[1])!==null)values.push(cents(token[1]));
 }
 const due=/(?:data limite(?: de pagamento)?|pagar ate|vencimento|due date|pay by|fecha limite|fecha de vencimiento)[\s:–-]*(\d{1,4}[./-]\d{1,2}[./-]\d{1,4})/.exec(plain);
 const categories=[/eletric|electric|kwh|energia|energy/,/natural gas|gas\b/,/agua|water/,/telecom|internet|mobile|movel|telemovel|fibra|broadband/,/seguro|insurance|apolice/];
 const lines=text.split(/\r?\n/).map(x=>x.trim()).filter(x=>x.length&&/\d/.test(x)&&/(?:\btaxa|fee\b|imposto|encargo|servic[o e]|iva\b|vat\b|discount|descont|extra|aluguer|tarifa|comiss|recargo|mensalidad|penaliza)/i.test(fold(x))).slice(0,12).map(x=>x.slice(0,200));
 const unique=[...new Set(values)];
 return {currencies,amount:unique.length===1&&unique[0]>=0&&currencies.length<2?unique[0]:null,ambiguous:unique.length>1,date:due?parseDate(due[1]):'',category:categories.findIndex(re=>re.test(plain))+1,lines};
}
export function scan(input){
 // Map folded characters back to the original, including accents and surrogate pairs.
 const source=String(input).slice(0,25000),hits=new Set(),domains=new Set(),evidence={};
 const positions=[];let text='',index=0;
 for(const char of source){
  const normalized=char.normalize('NFD').replace(/[\p{M}\u200b-\u200f\ufeff]/gu,'').toLowerCase();
  for(let i=0;i<normalized.length;i++)positions.push(index);
  text+=normalized;index+=char.length;
 }
 positions.push(source.length);
 const rules={
 urgency:/\b(urgente?|imediat[oa]|imediatamente|ultim[oa] aviso|nos proximos \d{1,3} minutos|within \d{1,3} minutes|en los proximos \d{1,3} minutos|immediately|right now|24 ?h|expira|bloquead[oa]|suspended|suspens[ao]|suspendid[oa]|last chance|hoy mismo)\b/,
 secret:/\b(password|passcode|codigo de seis digitos|codigo de 6 digitos|codigo do whatsapp|six.digit code|palavra[- ]passe|senha|contrasena|pin|cvv|credenciais|otp|codig[o]\s+(?:sms|de (?:seguranca|acesso|verificacao|confirmacao))|security code|one.time code|verification code|chave movel|numero do cartao)\b/,
 pay:/\b(mb ?way|bitcoin|crypto|criptomoeda|pix|gift card|transferencia|wire transfer|pague|pay now|pagamento|taxa de entrega|envia dinheiro|envie dinheiro|send money|envia dinero|anticipo|bizum|pago inmediato)\b/,
 lure:/\b(premio|entrega|ganhou|ganaste|sorteio|prize|winner|reembolso|refund|encomenda|delivery|paquete|parcel|alfandega|customs|dinheiro facil|lucro garantido)\b/,
 remote:/\b(anydesk|teamviewer|remote access|partilh[ae] (?:o )?ecra|acesso remoto|\.apk\b|instale (?:a|o) (?:app|aplicacao))\b/,
 impersonation:/\b(?:mudei de numero|guarda (?:este|o meu novo) numero|este e o meu novo numero|telemovel (?:avariou|estragou)|this is my new number|save my new number|he cambiado de numero|este es mi nuevo numero)\b/,
  off:/\b(fora da plataforma|off.platform|por fora|fuera de la plataforma|pagamento antecipado|pagar primeiro)\b/
 };
 for(const [key,re] of Object.entries(rules)){
  const match=re.exec(text);if(!match)continue;
  hits.add(key);
  evidence[key]=source.slice(positions[match.index],positions[match.index+match[0].length]).replace(/[\u200b-\u200f\ufeff]/gu,'').slice(0,64);
 }
 for(const x of source.matchAll(/(?:https?:\/\/|www\.)[^\s<>"']+|\b(?:[a-z\d-]{1,63}\.){1,12}[a-z]{2,24}\b(?:\/[^\s<>"']*)?/giu)){
  try{
   const u=new URL(/^https?:/i.test(x[0])?x[0]:'https://'+x[0].replace(/[.,;:!?)]*$/,'')),h=u.hostname.toLowerCase();
   if(domains.size<12)domains.add(h);
   if(u.protocol==='http:')hits.add('http');
   if(u.username||u.password||h.includes('xn--')||/^[\d.]+$|^\[/.test(h))hits.add('host');
   if(/(^|\.)(bit\.ly|t\.co|tinyurl\.com|is\.gd|cutt\.ly|rb\.gy|shorturl\.at|urlz\.fr|rebrand\.ly|lnkd\.in)$/.test(h))hits.add('short');
  }catch{hits.add('host')}

 }
 return {domains:[...domains],hits:[...hits],evidence,strong:hits.has('impersonation')&&hits.has('pay')||hits.has('host')||hits.has('remote')||hits.size>=3||hits.has('secret')&&domains.size>0};
}
export function offer({monthly,fee,discount,forMonths},months){
 if(![monthly,fee,discount,forMonths,months].every(Number.isSafeInteger)||monthly<0||fee<0||discount<0||discount>monthly||forMonths<0||forMonths>months||months<1||months>120)throw Error('invalid');
 return monthly*months+fee-discount*forMonths;
}
export function guessCategory(name){
 const re=[/renda\b|rent\b|habitacao|mortgage|alquiler/,/lidl|continente|mercadona|aldi|auchan|intermarche|supermercado|grocery|comida|restaur|food|cafe\b/,/gasolina|galp|repsol|bp\b|metro\b|cp\b|fuel|transport|uber|bolt|bus\b|via verde/,/meo\b|vodafone|nos\b|internet|edp\b|energia|eletric|electric|agua|water|gas\b|telecom/,/salud|saude|health|farmac|medic|clinic/,/netflix|spotify|cinema|gin[aá]sio|gym\b|disney|prime video/];
 return re.findIndex(x=>x.test(fold(name)))+1;
}
function csvFields(line,sep){
 const parts=[];let field='',quoted=false;
 for(let i=0;i<line.length;i++){
  const c=line[i];
  if(c==='"'){if(quoted&&line[i+1]==='"'){field+='"';i++}else quoted=!quoted}
  else if(c===sep&&!quoted){parts.push(field.trim());field=''}
  else field+=c;
 }
 if(quoted)return [];
 return [...parts,field.trim()];
}
export function statement(csv){
 const [first,...rest]=csv.trim().split(/\r?\n/).filter(x=>x.trim());
 if(!first||rest.length>1000)throw Error('csv');
 const sep=first.includes(';')?';':first.includes('\t')?'\t':',';
 const names=csvFields(fold(first),sep);
 const fields=[/^(data( de)?( movimento| operacao| valor)?|date|fecha|transaction date)$/, /^(descricao|descritivo|description|name|nome|concepto|detalhe|movimento|operacao|memo)$/, /^(valor|importe|amount|montante|euros|value)(\s*[\[(]?eur[\])]?)?$/];
 const pos=fields.map(re=>names.findIndex(x=>re.test(x)));
 if(pos.includes(-1))throw Error('csv');
 let invalid=0;const rows=[];
 for(const line of rest){
  const cells=csvFields(line,sep),[when,name,value]=pos.map(i=>cells[i]||''),date=parseDate(when),amount=cents(value);
  if(!date||!name||!amount||cells.length!==names.length){invalid++;continue}
  rows.push({date,name:name.slice(0,100),amount:Math.abs(amount),income:amount>0,category:amount>0?0:guessCategory(name)});
 }
 if(!rows.length)throw Error('csv');
 return {rows,invalid};
}
export function budget(data,month,now=today()){
 const rows=data.entries.filter(x=>x.date.slice(0,7)===month),by=Array(7).fill(0);
 let spent=0,income=0;
 for(const x of rows){if(x.income)income+=x.amount;else{by[x.category]+=x.amount;spent+=x.amount}}
 const last=new Date(...month.split('-').map(Number),0).getDate();
 const days=month===now.slice(0,7)?Number(now.slice(-2)):last;
 return {rows,income,spent,by,forecast:Math.round(spent*last/days),balance:income-spent};
}
export function summary(text){
 const pieces=text.slice(0,30000).split(/\n+|(?<=[.!?])\s+/).map(s=>s.trim()).filter(x=>x.length>5);
 return [...new Set(pieces)].map((s,i)=>({s,i,score:(i===0?3:0)+(/(?:[€$%]|\d[\d/.-]+|eur\b)/i.test(s)?3:0)+(/(renova|cancel|prazo|penal|custo|cost|deadline|notice|venc|durac|due|taxa|payment|termin|reembolso|pagar|fecha)/.test(fold(s))?4:0)})).sort((a,b)=>b.score-a.score).slice(0,5).sort((a,b)=>a.i-b.i).map(x=>x.s.slice(0,450)).join('\n\n');
}

// Suggest a recurring debit only after observing the same payee and amount in two consecutive months.
export function recurring(entries,subs){
 const payees=new Set(subs.map(s=>fold(s.name)));
 const groups=new Map();
 for(const x of entries){
  if(x.income||!x.amount||payees.has(fold(x.name)))continue;
  const key=JSON.stringify([fold(x.name),x.amount]);
  if(!groups.has(key))groups.set(key,new Map());
  const byMonth=groups.get(key),m=x.date.slice(0,7);
  if(!byMonth.has(m)||byMonth.get(m).date<x.date)byMonth.set(m,x);
 }
 const rows=[];
 for(const dates of groups.values()){
  const [a,b]=[...dates.values()].sort((a,b)=>b.date.localeCompare(a.date));
  if(!b)continue;
  const apply=d=>Number(d.date.slice(0,4))*12+Number(d.date.slice(5,7));
  if(apply(a)-apply(b)===1&&Math.abs(Number(a.date.slice(-2))-Number(b.date.slice(-2)))<=5)rows.push(a);
 }
 return rows.sort((a,b)=>b.date.localeCompare(a.date)).slice(0,10);
}
// Keep identical purchases visible for review instead of assuming they are duplicates.
export function markDuplicates(existing,rows){
 const key=r=>JSON.stringify([r.date,fold(r.name),r.amount,r.income]);
 const seen=new Set(existing.map(key));
 return rows.map(r=>{const k=key(r),duplicate=seen.has(k);seen.add(k);return {...r,duplicate}});
}
export function providerTrends(bills){
 const groups=new Map(),out=[];
 for(const row of bills){
  const k=JSON.stringify([fold(row.name),row.category]);
  if(!groups.has(k))groups.set(k,new Map());
  const m=groups.get(k);
  m.set(row.month,{...row,amount:(m.get(row.month)?.amount||0)+row.amount});
 }
 for(const months of groups.values()){
  const [now,prev]=[...months.values()].sort((a,b)=>b.month.localeCompare(a.month));
  if(!prev)continue;
  out.push({name:now.name,category:now.category,from:prev.month,to:now.month,amount:now.amount,difference:now.amount-prev.amount});
 }
 return out.sort((a,b)=>b.difference-a.difference);
}

export function dayList(data){
 const start=today(),end=plusDays(start,365),days=new Set();
 for(const x of alerts(data)){
  for(let date=x.date;date&&date<=plusDays(end,365);){
   const when=plusDays(date,-(x.days??7));
   if(date>=start&&when<=end)days.add(Math.floor(Date.parse(when<start?start:when)/86400000));
   if(!['sub','trial'].includes(x.type))break;
   const source=data.subs.find(s=>s.id===x.id);if(!source)break;
   date=nextDate(source.date,source.every,plusDays(date,1));
  }
 }
 return [...days].sort((a,b)=>a-b);
}

// Fees are due in month 1. Compare only the part of each promotion inside the horizon.
export function offerTimeline(a,b,months){
 if(!Number.isInteger(months)||months<1||months>120)throw Error('invalid');
 const plans=[a,b];
 for(const p of plans){
  if(!Number.isSafeInteger(p.forMonths)||p.forMonths<0||p.forMonths>120)throw Error('invalid');
  const total=offer({...p,forMonths:Math.min(months,p.forMonths)},months);
  if(!Number.isSafeInteger(total)||!Number.isSafeInteger(p.monthly*months+p.fee))throw Error('invalid');
 }
 const totals=[0,0],periods=[],rows=[];
 for(let month=1;month<=months;month++){
  const charges=plans.map((p,i)=>{
   const charge=p.monthly-(month<=p.forMonths?p.discount:0)+(month===1?p.fee:0);
   totals[i]+=charge;
   return charge;
  });
  const diff=totals[0]-totals[1],lead=diff===0?'=':diff<0?'A':'B';
  if(periods.at(-1)?.lead===lead)periods.at(-1).end=month;
  else periods.push({start:month,end:month,lead});
  rows.push({month,charges,totals:[...totals],diff,lead});
 }
 return {rows,periods};
}

// Only fixed column labels and numeric values are exported. No contract or user labels.
export function timelineCsv(rows,lang,currency){
 const en=lang==='en',sep=en?',':';';
 const header=({pt:['Mês','Mensal A','Mensal B','Acumulado A','Acumulado B','Diferença A menos B'],es:['Mes','Mensual A','Mensual B','Acumulado A','Acumulado B','Diferencia A menos B'],en:['Month','Monthly A','Monthly B','Total A','Total B','Difference A minus B']})[lang];
 if(!header||!/^[A-Z]{3}$/.test(currency))throw Error('invalid');
 const amount=n=>{if(!Number.isSafeInteger(n))throw Error('invalid');return (n/100).toFixed(2).replace('.',en?'.':',')};
 return '\ufeff'+[header.map((s,i)=>i?s+' ('+currency+')':s).join(sep),...rows.map(({month,charges,totals,diff})=>[month,...[...charges,...totals,diff].map(amount)].join(sep))].join('\r\n');
}
