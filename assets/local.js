// No network calls, provider keys or persistent document storage.
const groups={
 telecom:/\b(?:telecomunica[cç][õo]es|telecomunicaciones|telecommunications|telecom|internet|fibra|banda larga|mobile plan|broadband|telefon[ií]a)\b/iu,
 rental:/arrendamento|senhorio|inquilino|lease agreement|landlord|tenant|arrendamiento|alquiler/i,
 employment:/contrato de trabalho|empregador|employment agreement|employer|contrato de trabajo/i,
 credit:/cr[eé]dito|empr[eé]stimo|taeg|loan agreement|borrower|pr[eé]stamo/i,
 vehicle:/ve[ií]culo|autom[oó]vel|matr[ií]cula|vehicle purchase|car purchase/i,
 insurance:/seguro|ap[oó]lice|pr[eé]mio de seguro|insurance|policyholder|p[oó]liza/i,
 energy:/eletricidade|energia el[eé]trica|g[aá]s natural|electricity|energy supply/i,
 gym:/gin[aá]sio|academia|fitness|gym membership|gimnasio/i,
 services:/presta[cç][aã]o de servi[cç]os|service agreement|servicios|subscri[cç][aã]o/i,
 business:/fornecimento|fornecedor|supplier agreement|business agreement|proveedor/i
};
const patterns={
 commitment:/\b(?:fideliza[cç][aã]o|per[ií]odo de perman[eê]ncia|permanencia|minimum (?:contract )?term|commitment period)\b/iu,
 renewal:/\b(?:renova automaticamente|renova[cç][aã]o autom[aá]tica|renova[cç][aã]o|automatic renewal|auto[- ]renew(?:al)?|renovaci[oó]n)\b/iu,
 cancel:/\b(?:rescis[aã]o|den[uú]ncia|cancelamento|resolu[cç][aã]o do contrato|termination|cancellation|rescisi[oó]n|cancelaci[oó]n)\b/iu,
 fees:/\b(?:penaliza[cç][aã]o|penalidades?|taxas?|comiss(?:[aã]o|[õo]es)|encargos?|penalt(?:y|ies)|fees?|surcharges?|penalizaci[oó]n|comisi[oó]n)\b/iu,
 notice:/\b(?:aviso pr[eé]vio|anteced[eê]ncia|notice period|preaviso)\b/iu,
 changes:/\b(?:unilateral(?:mente)?|change of terms|changes to terms|modificar las condiciones)\b/iu,
 liability:/\b(?:responsabilidade|indemniza[cç][aã]o|liability|indemnity|responsabilidad)\b/iu,
 duration:/\b(?:prazo de vig[eê]ncia|dura[cç][aã]o do contrato|dura[cç][aã]o inicial|contract duration|term of agreement|duraci[oó]n del contrato)\b/iu,
 warranty:/\b(?:garantias?|warrant(?:y|ies)|garant[ií]as?)\b/iu,
 privacy:/\b(?:dados pessoais|prote[cç][aã]o de dados|personal data|data protection|datos personales)\b/iu,
 payment:/\b(?:pagamentos?|mensalidades?|presta[cç][aã]o mensal|monthly fees?|payments?|cuotas?|pagos?)\b/iu
};
export function preAnalyse(text){
 const raw=String(text||'');const value=raw.trim();const offset=raw.length-raw.trimStart().length;
 const categoryMatch=Object.entries(groups).map(([key,re])=>({key,match:value.match(re)})).filter(x=>x.match).sort((a,b)=>a.match.index-b.match.index)[0];
 const category=categoryMatch?.key||'auto';
 const matches=Object.entries(patterns).flatMap(([key,re])=>{const match=value.match(re);return match?[{key,term:match[0],start:offset+match.index,end:offset+match.index+match[0].length}]:[];});
 const topics=matches.map(x=>x.key);
 const readable=value.length>=40&&(value.match(/\p{L}/gu)||[]).length/value.length>=0.35;
 return {category,categoryTerm:categoryMatch?.match[0]||'',categoryStart:categoryMatch?offset+categoryMatch.match.index:null,topics,matches,readable};
}
export function previewTopics(screening){return screening.readable?screening.matches.map(m=>m.key):[];}
export function redact(text){return String(text).replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi,'[EMAIL]').replace(/\b[A-Z]{2}\d{2}(?:[ ]?\d){10,30}\b/gi,'[IBAN]').replace(/\b(?:NIF|NIPC|VAT|DNI|NIE)\s*[:#]?\s*[A-Z]?\d{7,10}[A-Z]?\b/gi,'[ID]').replace(/\b(?:\+351[ -]?)?9[1236](?:[ -]?\d){7}\b/g,'[PHONE]');}
export function combineDocuments(a,b){return b.trim()?JSON.stringify({documentA:a,documentB:b}):a;}
export function reminderFile(date,title){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date)))throw Error('invalid_date');
 const d=new Date(date+'T00:00:00Z');if(d.toISOString().slice(0,10)!==date)throw Error('invalid_date');
 const clean=String(title||'Contract reminder').replace(/[\r\n]/g,' ').replace(/\\/g,'\\\\').replace(/,/g,'\\,').replace(/;/g,'\\;').slice(0,120);
 const day=date.replace(/-/g,''),end=new Date(d.getTime()+86400000).toISOString().slice(0,10).replace(/-/g,'');
 return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Transparent//Contract reminder//EN','BEGIN:VEVENT','UID:'+day+'-'+Math.random().toString(36).slice(2)+'@transparent','DTSTAMP:'+new Date().toISOString().replace(/[-:]|\.\d{3}/g,''),'DTSTART;VALUE=DATE:'+day,'DTEND;VALUE=DATE:'+end,'SUMMARY:'+clean,'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:Contract reminder','TRIGGER:-P7D','END:VALARM','END:VEVENT','END:VCALENDAR',''].join('\r\n');
}
export function estimate(monthly,months,fee){const vals=[monthly,months,fee].map(Number);if(vals.some(x=>!Number.isFinite(x)||x<0)||vals[1]>1200)throw Error('invalid_amount');return Math.round((vals[0]*vals[1]+vals[2])*100)/100;}

// Lightweight language detection for the free, on-device screening; uncertain text uses the site language.
const languageTerms={pt:new Set('o os uma umas em pelo pela pelos pelas das dos do da não são serão deverá pagamento prestação serviços renovação cancelamento contrato prazo cláusulas cliente mensalidade português vigência'.split(' ')),en:new Set('the this that these those of to and shall must will from with for agreement service services payment notice renewal termination contract customer months fees'.split(' ')),es:new Set('el los las una unas del al por para sus sin se será deberá pago servicios servicio renovación cancelación contrato plazo cláusulas cliente mensualidad español vigencia'.split(' '))};
export function detectDocumentLanguage(text,fallback='pt'){const tokens=String(text||'').slice(0,20000).toLowerCase().match(/\p{L}+/gu)||[];const scores=Object.entries(languageTerms).map(([lang,terms])=>({lang,score:tokens.reduce((n,w)=>n+(terms.has(w)?1:0),0)})).sort((a,b)=>b.score-a.score);return scores[0].score>=3&&scores[0].score>=scores[1].score+2?scores[0].lang:fallback;}
