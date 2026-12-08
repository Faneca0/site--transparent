// No network calls, AI API keys or persistent document storage.
const groups={
 telecom:/telecom|internet|fibra|banda larga|mobile plan|broadband|telefon[ií]a/i,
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
 renewal:/renova[cç][aã]o|renova automaticamente|automatic renewal|auto.renew|renovaci[oó]n/i,
 cancel:/rescis[aã]o|den[uú]ncia|cancelamento|termination|cancellation|rescisi[oó]n/i,
 fees:/penaliza[cç][aã]o|penalidade|taxa|comiss[aã]o|penalty|fee|surcharge|penalizaci[oó]n|comisi[oó]n/i,
 notice:/aviso pr[eé]vio|anteced[eê]ncia|notice period|preaviso/i,
 changes:/unilateral|alterar unilateralmente|change.*terms|modificar las condiciones/i,
 liability:/responsabilidade|indemniza[cç][aã]o|liability|indemnity|responsabilidad/i
};
export function preAnalyse(text){
 const value=String(text||'').trim();
 const category=Object.keys(groups).find(k=>groups[k].test(value))||'auto';
 const topics=Object.keys(patterns).filter(k=>patterns[k].test(value));
 const readable=value.length>=40&&(value.match(/\p{L}/gu)||[]).length/value.length>=0.35;
 return {category,topics,readable,characters:value.length,words:value?value.split(/\s+/).length:0};
}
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
