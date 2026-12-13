// Exact excerpts alone do not prove the generated interpretation is correct.
// Conservative numeric consistency: explicit numeric tokens, not written-out numbers or calculations.
const tokens=value=>String(value||'').normalize('NFKC').match(/\d+(?:[.,]\d+)*/g)||[];
export function numericEvidence(description,evidence){
 const present=new Set(tokens(evidence).map(n=>n.replace(',','.')));
 return tokens(description).every(n=>present.has(n.replace(',','.')));
}
export function supportedChat(answer,evidence,contract,hasEvidence,language){
 if(typeof answer==='string'&&answer.trim()&&hasEvidence(contract,evidence)&&numericEvidence(answer,evidence))return {answer,evidence};
 const messages={pt:'Não foi possível sustentar esta resposta com um excerto verificável do contrato. Confirme a cláusula original ou peça esclarecimento.',es:'No se pudo respaldar esta respuesta con un fragmento verificable del contrato. Revise la cláusula original o solicite aclaración.',fr:'Cette réponse ne peut pas être étayée par un extrait vérifiable du contrat. Vérifiez la clause originale.',de:'Diese Antwort konnte nicht durch einen überprüfbaren Vertragsauszug belegt werden. Prüfen Sie die Originalklausel.',it:'Non è stato possibile sostenere la risposta con un estratto verificabile del contratto. Verifichi la clausola originale.',en:'This answer could not be supported by a verifiable excerpt from the contract. Check the original clause or request clarification.'};
 return {answer:Object.hasOwn(messages,language)?messages[language]:messages.en,evidence:''};
}

// Exact duplicate entries only: distinct excerpts, risk levels and wording remain independent.
export function uniqueItems(items){const seen=new Set();return items.filter(item=>{const key=typeof item==='string'?JSON.stringify(item.normalize('NFKC').replace(/\s+/g,' ').trim()):JSON.stringify(item,Object.keys(item).sort());if(seen.has(key))return false;seen.add(key);return true;});}
