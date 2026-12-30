// Map normalized evidence to the exact original characters; never synthesize an excerpt.
const normalize=s=>String(s||'').normalize('NFKC').replace(/\s+/g,' ').trim();
export function indexDocument(source){
 source=String(source||'');let text='',start=[],end=[],pending=null;
 for(const match of source.matchAll(/\P{M}\p{M}*|\p{M}+/gu)){
  const a=match.index,b=a+match[0].length;
  for(const char of match[0].normalize('NFKC')){
   if(/\s/u.test(char)){if(text){if(!pending)pending=[a,b];else pending[1]=b;}continue;}
   if(pending){text+=' ';start.push(pending[0]);end.push(pending[1]);pending=null;}
   text+=char;for(let i=0;i<char.length;i++){start.push(a);end.push(b);}
  }
 }
 // If normalization across grapheme boundaries differed, only use literal matches.
 return {source,text,start,end,valid:text===normalize(source)};
}
export function locateEvidence(index,quote){
 const q=normalize(quote);if(q.length<12)return null;
 const raw=String(quote||'').trim(),literal=index.source.indexOf(raw);
 if(literal>=0)return {start:literal,end:literal+raw.length};
 if(!index.valid)return null;
 const i=index.text.indexOf(q);if(i<0)return null;
 const a=index.start[i],b=index.end[i+q.length-1];
 if(normalize(index.source.slice(a,b))!==q)return null;
 return {start:a,end:b};
}
