// Conservative local hints. They are never used as a legal-jurisdiction assertion.
const jurisdictions=[
 ['PT','Portugal',/\b(?:lei portuguesa|leis portuguesas|direito português|portuguese law|derecho portugués|legge portoghese|portugiesischem recht|droit portugais)\b/i],
 ['ES','España',/\b(?:ley española|leyes españolas|derecho español|spanish law|lei espanhola|droit espagnol|spanischem recht|legge spagnola)\b/i],
 ['FR','France',/\b(?:droit français|loi française|french law|lei francesa|derecho francés|französischem recht|legge francese)\b/i],
 ['DE','Deutschland',/\b(?:deutschem recht|deutsches recht|german law|lei alemã|derecho alemán|droit allemand|legge tedesca)\b/i],
 ['IT','Italia',/\b(?:legge italiana|diritto italiano|italian law|lei italiana|derecho italiano|droit italien|italienischem recht)\b/i],
 ['GB','United Kingdom',/\b(?:law of england and wales|laws of england and wales|english law|lei de inglaterra e país de gales)\b/i]
];
const context=/(?:govern(?:ed|ing)?|applicable law|subject to|lei aplicável|regid[oa]|rege-se|submetid[oa]|derecho aplicable|se regirá|régit|droit applicable|soumis|anwendbares recht|unterliegt|legge applicabile|disciplinat[oa])/i;
export function governingLawHint(text){const value=String(text||'');const hits=[];for(const [id,label,pattern] of jurisdictions){const m=pattern.exec(value);if(m&&context.test(value.slice(Math.max(0,m.index-140),m.index+m[0].length+90)))hits.push({id,label});}return hits.length===1?hits[0]:null;}
export function likelyBlankPage(canvas){const ctx=canvas.getContext('2d',{alpha:false}),w=canvas.width,h=canvas.height;if(!ctx||!w||!h)return false;const {data}=ctx.getImageData(0,0,w,h);let ink=0,total=0;for(let i=0;i<data.length;i+=64){total++;if(data[i]<225||data[i+1]<225||data[i+2]<225)ink++;}return total>0&&ink/total<0.0004;}
