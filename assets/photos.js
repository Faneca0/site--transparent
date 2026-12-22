import {detectFileExtension} from './file-safety.js';

// Independent queues for each document. Keep thumbnails in memory only.
export function photoQueue(tray,{onRead,state=()=>{},locked=()=>false,showError,clearError=()=>{}}){
 tray.classList.add('photo-actions');
 if(!tray.querySelector('input'))tray.innerHTML=`
<button type="button" data-part="shoot"><svg viewBox="0 0 24 24"><path d="M3 6h4l2-3h6l2 3h4q1 0 1 2v11q0 1-2 1H4q-2 0-2-2V8q0-2 1-2Z"/><circle cx="12" cy="13" r="4"/></svg><span></span></button>
<button type="button" data-part="gallery"><svg viewBox="0 0 24 24"><rect x="2" y="3" width="20" height="18" rx="3"/><circle cx="8" cy="9" r="2"/><path d="m3 18 5-5 3 3 5-6 6 7"/></svg><span></span></button>
<input hidden type="file" data-part="capture-photo" accept="image/jpeg,image/png" capture="environment">
<input hidden type="file" data-part="pick-photos" accept="image/jpeg,image/png,.jpg,.jpeg,.png" multiple>
<small></small>`;
 const $=key=>tray.querySelector('[data-part="'+key+'"],#'+key);
 const camera=$('capture-photo'),album=$('pick-photos');
const labels={
 pt:['Fotografar','Galeria','JPG ou PNG · até 25 páginas e 20 MB no total','Ler fotografias','Remover','Mover para cima','Ordene as páginas antes de ler. A leitura substitui o documento atual.'],
 en:['Take photo','Gallery','JPG or PNG · up to 25 pages and 20 MB total','Read photos','Remove','Move up','Arrange the pages before reading. This replaces the current document.'],
 es:['Hacer foto','Galería','JPG o PNG · hasta 25 páginas y 20 MB en total','Leer fotos','Eliminar','Subir','Ordena las páginas antes de leer. Esto sustituye el documento actual.']
};
const list=document.createElement('ol'),read=document.createElement('button'),note=document.createElement('small');
read.type='button';read.className='read-pages';
tray.append(list,note,read);
let photos=[];
function displayPhotos(){
 const words=labels[document.documentElement.lang.slice(0,2)]||labels.pt;
 $('shoot').querySelector('span').textContent=words[0];
 $('gallery').querySelector('span').textContent=words[1];
 tray.querySelector('small').textContent=words[2];
 list.replaceChildren();list.hidden=note.hidden=read.hidden=!photos.length;
 note.textContent=words[6];read.textContent=words[3]+' ('+photos.length+')';
 photos.forEach(({file,url},i)=>{
  const item=document.createElement('li'),thumb=new Image(),title=document.createElement('span');
  thumb.src=url;thumb.alt='';title.textContent=(i+1)+' · '+file.name;item.append(thumb,title);
  for(const [label,symbol,action] of [[5,'↑',()=>photos.splice(i-1,0,...photos.splice(i,1))],[4,'×',()=>URL.revokeObjectURL(photos.splice(i,1)[0].url)]]){
   if(label===5&&!i)continue;
   const control=document.createElement('button');control.type='button';control.textContent=symbol;
   control.setAttribute('aria-label',words[label]+' '+(i+1));control.onclick=()=>{if(!locked()){action();displayPhotos();state()}};
   item.append(control);
  }
  list.append(item);
 });
}
function resetPhotos(){for(const p of photos)URL.revokeObjectURL(p.url);photos=[];displayPhotos();state()}
for(const [trigger,picker] of [[$('shoot'),camera],[$('gallery'),album]]){
 trigger.onclick=()=>picker.click();
 picker.onchange=()=>{
  const files=Array.from(picker.files);picker.value='';
  if(locked()||!files.length)return;
  clearError();
  const total=photos.map(p=>p.file).concat(files);
  const issue=total.length>25?'pagesError':total.reduce((a,f)=>a+f.size,0)>20*1024*1024?'sizeError':files.some(f=>!['jpg','jpeg','png'].includes(detectFileExtension(f)))?'typeError':null;
  if(issue){showError(issue);return}
  for(const file of files)photos.push({file,url:URL.createObjectURL(file)});
  displayPhotos();state();read.scrollIntoView({block:'nearest'});
 };
}

 read.onclick=()=>{if(!locked()&&photos.length)onRead(photos.map(p=>p.file))};
 displayPhotos();tray.hidden=false;
 return {
  get first(){return photos[0]?.file},get count(){return photos.length},
  refresh:displayPhotos,reset:resetPhotos,
  dispose(){for(const p of photos)URL.revokeObjectURL(p.url);photos=[]}
 };
}
