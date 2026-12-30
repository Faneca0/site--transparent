// Exact excerpts alone do not prove the generated interpretation is correct.
// Conservative numeric consistency: explicit numeric tokens, not written-out numbers or calculations.
// Keep whole grouped numbers together (e.g. 1 000,50), so fragments such as
// 1 or 000 cannot be mistaken for separate contractual amounts.
// Do not guess whether a single dot/comma with three decimals is a thousands separator.
const tokens=value=>String(value||'').normalize('NFKC').match(/[-−]?\d{1,3}(?:[ \u00a0\u202f]\d{3})+(?:[.,]\d+)?|[-−]?\d+(?:[.,]\d+)*/g)||[];
function numericKey(value){
 const s=value.replace(/[ \u00a0\u202f]/g,'').replace('−','-');
 if(/^-?\d{1,3}(?:\.\d{3})+,\d+$/.test(s))return s.replace(/\./g,'').replace(',','.');
 if(/^-?\d{1,3}(?:,\d{3})+\.\d+$/.test(s))return s.replace(/,/g,'');
 return s.replace(',','.');
}
export function numericEvidence(description,evidence){
 const present=new Set(tokens(evidence).map(numericKey));
 return tokens(description).every(n=>present.has(numericKey(n)));
}
export function supportedChat(answer,evidence,contract,hasEvidence,language){
 if(typeof answer==='string'&&answer.trim()&&hasEvidence(contract,evidence)&&numericEvidence(answer,evidence))return {answer,evidence};
 const messages={pt:'Não foi possível sustentar esta resposta com um excerto verificável do contrato. Confirme a cláusula original ou peça esclarecimento.',es:'No se pudo respaldar esta respuesta con un fragmento verificable del contrato. Revise la cláusula original o solicite aclaración.',fr:'Cette réponse ne peut pas être étayée par un extrait vérifiable du contrat. Vérifiez la clause originale.',de:'Diese Antwort konnte nicht durch einen überprüfbaren Vertragsauszug belegt werden. Prüfen Sie die Originalklausel.',it:'Non è stato possibile sostenere la risposta con un estratto verificabile del contratto. Verifichi la clausola originale.',en:'This answer could not be supported by a verifiable excerpt from the contract. Check the original clause or request clarification.'};
 return {answer:Object.hasOwn(messages,language)?messages[language]:messages.en,evidence:''};
}

// Exact duplicate entries only: distinct excerpts, risk levels and wording remain independent.
export function uniqueItems(items){const seen=new Set();return items.filter(item=>{const key=typeof item==='string'?JSON.stringify(item.normalize('NFKC').replace(/\s+/g,' ').trim()):JSON.stringify(item,Object.keys(item).sort());if(seen.has(key))return false;seen.add(key);return true;});}

// Traceability, not an assurance of legal validity or document completeness.
export function documentMarkers(parts,quote){
 const norm=s=>String(s||'').normalize('NFKC').replace(/\s+/g,' ').trim();
 const q=norm(quote);
 return q.length<12?[]:parts.flatMap((part,i)=>norm(part).includes(q)?[String.fromCharCode(65+i)]:[]);
}
export function traceReport(report,parts,omitted){
 const r={...report};
 for(const k of ['findings','obligations','costs','deadlines','attachments','rewrites','actionDrafts','negotiationPoints','legalReferences'])
  if(Array.isArray(r[k]))r[k]=r[k].map(x=>({...x,evidenceDocuments:documentMarkers(parts,x.evidence||x.contractQuote)}));
 for(const k of ['comparison','contradictions'])if(Array.isArray(r[k]))r[k]=r[k].map(x=>({...x,evidenceDocumentsA:documentMarkers(parts,x.evidenceA),evidenceDocumentsB:documentMarkers(parts,x.evidenceB)}));
 if(r.terminationCalculation)r.terminationCalculation={...r.terminationCalculation,evidenceDocuments:documentMarkers(parts,r.terminationCalculation.evidence)};
 const count=k=>Array.isArray(r[k])?r[k].length:0;
 r.transparentCheck={version:1,documents:parts.length,findings:count('findings'),costs:count('costs'),deadlines:count('deadlines'),obligations:count('obligations'),comparisons:count('comparison'),legalReferences:count('legalReferences'),openQuestions:count('questions')+count('limitations')+count('missingClauses'),excluded:omitted};
 return r;
}
