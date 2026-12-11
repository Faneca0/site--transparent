// Minimal PDF fixture constructed locally; no real contracts or external service.
export const fixtureLines=[
 'SYNTHETIC CONTRACT FOR TESTING ONLY.',
 'The monthly service fee is 25 euros. The contract renews automatically.',
 'Either party may request clarification before signing this fictional contract.'
];
export function textPdf(lines=fixtureLines){
 const stream='BT /F1 12 Tf 50 750 Td 16 TL '+lines.map((l,i)=>(i?'T* ':'')+'('+l.replace(/[\\()]/g,'\\$&')+') Tj').join(' ')+' ET';
 const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Count 1 /Kids [3 0 R] >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>','<< /Length '+Buffer.byteLength(stream)+' >>\nstream\n'+stream+'\nendstream'];
 let result='%PDF-1.4\n',offsets=[0];for(let i=0;i<objects.length;i++){offsets.push(Buffer.byteLength(result));result+=(i+1)+' 0 obj\n'+objects[i]+'\nendobj\n';}
 const xref=Buffer.byteLength(result);result+='xref\n0 '+offsets.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';return Buffer.from(result);
}
