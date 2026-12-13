// Use the browser's own PDF renderer: the report never leaves the device.
export function printReport(){ window.print(); }
const sampleButton=document.getElementById('sample-print');
if(sampleButton){
  const labels={pt:'Guardar exemplo em PDF',en:'Save example as PDF',es:'Guardar ejemplo en PDF'};
  const refresh=()=>{sampleButton.textContent=labels[document.documentElement.lang.split('-')[0]]||labels.pt;};
  refresh();document.getElementById('ui-language')?.addEventListener('change',()=>queueMicrotask(refresh));
  sampleButton.addEventListener('click',printReport);
}
