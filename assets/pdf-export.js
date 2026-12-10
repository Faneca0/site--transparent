// Client-only A4 PDF export. No external scripts, fonts, requests or persistent report storage.
const WIDTH=1240,HEIGHT=1754,MARGIN=96,TOP=194,BOTTOM=HEIGHT-116;
const encode=s=>new TextEncoder().encode(s);
export function imagePdf(pages){
 if(!pages.length)throw Error('empty_pdf');
 const parts=[],offsets=[0];let position=0;
 function add(value){const a=typeof value==='string'?encode(value):value;parts.push(a);position+=a.byteLength;}
 function object(n,body,stream){offsets[n]=position;add(n+' 0 obj\n'+body);if(stream){add('\nstream\n');add(stream);add('\nendstream');}add('\nendobj\n');}
 add('%PDF-1.4\n');add(new Uint8Array([37,226,227,207,211,10]));
 object(1,'<< /Type /Catalog /Pages 2 0 R >>');
 object(2,'<< /Type /Pages /Count '+pages.length+' /Kids ['+pages.map((_,i)=>(3+i*3)+' 0 R').join(' ')+'] >>');
 for(const [i,page] of pages.entries()){
  const n=3+i*3,image=n+1,content=n+2;
  const draw=encode('q\n595.28 0 0 841.89 0 0 cm\n/Im0 Do\nQ\n');
  object(n,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 '+image+' 0 R >> >> /Contents '+content+' 0 R >>');
  object(image,'<< /Type /XObject /Subtype /Image /Width '+WIDTH+' /Height '+HEIGHT+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+page.length+' >>',page);
  object(content,'<< /Length '+draw.length+' >>',draw);
 }
 const xref=position;add('xref\n0 '+offsets.length+'\n0000000000 65535 f \n');for(let i=1;i<offsets.length;i++)add(String(offsets[i]).padStart(10,'0')+' 00000 n \n');
 add('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n');
 return new Blob(parts,{type:'application/pdf'});
}
function collect(root){
 const out=[];const skip='.no-print,button,input,textarea,select,script,style,[hidden],svg,img,progress';
 function walk(node,depth=0){
  if(node.nodeType===3){const v=node.textContent.trim();if(v)out.push({kind:'p',text:v,depth});return;}
  if(node.nodeType!==1||node.matches(skip))return;
  const tag=node.tagName.toLowerCase(),text=node.textContent.trim();
  if(node.matches('.report-risk,.finding-head')){const clean=[...node.children].filter(x=>!x.matches(skip)).map(x=>x.textContent.trim()).filter(Boolean).join(' — ');if(clean)out.push({kind:'h3',text:clean,depth});return;}
  if(['h1','h2','h3','h4','p','blockquote','strong','a'].includes(tag)){
   const clone=node.cloneNode(true);for(const n of clone.querySelectorAll(skip))n.remove();
   const v=clone.textContent.trim();if(v)out.push({kind:tag,text:v,depth});
   return;
  }
  if(tag==='li'){if([...node.children].every(x=>['SPAN','STRONG','MARK','A'].includes(x.tagName))){const clone=node.cloneNode(true);for(const n of clone.querySelectorAll(skip))n.remove();const v=clone.textContent.trim();if(v)out.push({kind:'li',text:'• '+v,depth});return;}for(const c of node.childNodes)walk(c,depth+1);return;}
  for(const c of node.childNodes)walk(c,depth);
 }
 walk(root);return out;
}
export async function makeReportPdf(root,{title,subtitle='',disclaimer='',logo,pageLabel='Página'}={}){
 const c=document.createElement('canvas');c.width=WIDTH;c.height=HEIGHT;const ctx=c.getContext('2d',{alpha:false});
 if(!ctx)throw Error('canvas_unavailable');
 const pages=[];let y=TOP,page=0,hasBody=false;
 const colors={ink:'#071c43',blue:'#0758d5',muted:'#435979',line:'#b6d2f3'};
 function font(size,weight='400'){ctx.font=weight+' '+size+'px Arial, sans-serif';}
 function drawText(s,x,y,color){ctx.fillStyle=color;ctx.fillText(s,x,y);}
 function begin(){page++;ctx.fillStyle='#fff';ctx.fillRect(0,0,WIDTH,HEIGHT);ctx.fillStyle=colors.blue;ctx.fillRect(0,0,WIDTH,12);
  if(logo?.complete&&logo.naturalWidth){const h=112,w=h*logo.naturalWidth/logo.naturalHeight;ctx.drawImage(logo,MARGIN,42,w,h);}
  else{font(34,'700');drawText('Transparent.bond',MARGIN,104,colors.ink);}
  font(24,'600');ctx.textAlign='right';drawText('TRANSPARENT / REPORT',WIDTH-MARGIN,102,colors.muted);ctx.textAlign='left';ctx.strokeStyle=colors.line;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(MARGIN,165);ctx.lineTo(WIDTH-MARGIN,165);ctx.stroke();y=TOP;hasBody=false;
 }
 async function finish(){if(!hasBody)return;ctx.strokeStyle=colors.line;ctx.beginPath();ctx.moveTo(MARGIN,HEIGHT-91);ctx.lineTo(WIDTH-MARGIN,HEIGHT-91);ctx.stroke();font(21);drawText('transparent.bond',MARGIN,HEIGHT-52,colors.muted);ctx.textAlign='right';drawText(pageLabel+' '+page,WIDTH-MARGIN,HEIGHT-52,colors.muted);ctx.textAlign='left';const blob=await new Promise((ok,fail)=>c.toBlob(b=>b?ok(b):fail(Error('pdf_image')),'image/jpeg',.91));pages.push(new Uint8Array(await blob.arrayBuffer()));}
 const style=k=>k==='h1'?{size:54,weight:'700',line:66,before:10,after:24,color:colors.ink}:k==='h2'?{size:38,weight:'700',line:48,before:30,after:13,color:colors.blue}:k==='h3'||k==='h4'?{size:31,weight:'700',line:40,before:20,after:8,color:colors.ink}:k==='blockquote'?{size:26,weight:'400',line:36,before:9,after:12,color:colors.muted,quote:true}:k==='strong'?{size:28,weight:'700',line:37,before:6,after:5,color:colors.ink}:{size:28,weight:'400',line:39,before:5,after:12,color:k==='a'?colors.blue:colors.ink};
 function lines(text,max){const list=[];for(const paragraph of String(text).replace(/\r/g,'').split('\n')){let line='';for(const word of paragraph.split(/\s+/).filter(Boolean)){const candidate=line?line+' '+word:word;if(ctx.measureText(candidate).width<=max){line=candidate;continue;}if(line){list.push(line);line='';}if(ctx.measureText(word).width<=max){line=word;continue;}for(const ch of Array.from(word)){if(line&&ctx.measureText(line+ch).width>max){list.push(line);line='';}line+=ch;}}if(line)list.push(line);else if(!paragraph.trim())list.push('');}return list;}
 async function block(b){const s=style(b.kind),indent=Math.min(3,b.depth||0)*22+(s.quote?24:0),x=MARGIN+indent,max=WIDTH-2*MARGIN-indent; font(s.size,s.weight);
  const wrapped=lines(b.text,max);if(!wrapped.length)return;
  if(y+s.before+s.line*(Math.min(wrapped.length,2)+(b.kind==='h2'||b.kind==='h3'?1:0))>BOTTOM&&hasBody){await finish();begin();}
  y+=s.before;
  for(const line of wrapped){if(y+s.line>BOTTOM&&hasBody){await finish();begin();}font(s.size,s.weight);if(s.quote){ctx.fillStyle='#edf5ff';ctx.fillRect(x-14,y-3,max+14,s.line+1);ctx.fillStyle=colors.blue;ctx.fillRect(x-14,y-3,4,s.line+1);}drawText(line,x,y+s.size,s.color);y+=s.line;hasBody=true;}
  y+=s.after;
 }
 begin();await block({kind:'h1',text:title||'Transparent'});if(subtitle)await block({kind:'p',text:subtitle});for(const b of collect(root))await block(b);if(disclaimer)await block({kind:'blockquote',text:disclaimer});await finish();c.width=0;c.height=0;
 return imagePdf(pages);
}
