import {cities} from './travel-catalog.js';
const R=6371, rad=x=>x*Math.PI/180;
export function distance(a,b){const h=Math.sin(rad(b.lat-a.lat)/2)**2+Math.cos(rad(a.lat))*Math.cos(rad(b.lat))*Math.sin(rad(b.lon-a.lon)/2)**2;return 2*R*Math.asin(Math.sqrt(Math.min(1,h)))}
const kmTotal=points=>points.reduce((s,p,i)=>i?s+distance(points[i-1],p):0,0);
function order(points){
 let best=points.slice(),len=kmTotal(best);
 for(const start of points.slice(0,1)){let out=[start],left=points.filter(p=>p!==start);while(left.length){left.sort((a,b)=>distance(out.at(-1),a)-distance(out.at(-1),b));out.push(left.shift())}
 for(let k=0;k<4;k++)for(let i=1;i<out.length-1;i++)for(let j=i+1;j<out.length;j++){let v=[...out.slice(0,i),...out.slice(i,j+1).reverse(),...out.slice(j+1)];if(kmTotal(v)+1e-8<kmTotal(out))out=v}
 let n=kmTotal(out);if(n<len){best=out;len=n}}
 return best;
}
const fmt=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0');
const mapUrl=(p,prev,mode)=>prev?'https://www.google.com/maps/dir/?'+new URLSearchParams({api:'1',origin:prev.lat+','+prev.lon,destination:p.lat+','+p.lon,travelmode:mode}):'https://www.google.com/maps/search/?'+new URLSearchParams({api:'1',query:p.lat+','+p.lon});
export function createPlan(input,tier='standard'){
 if(!input||!Object.hasOwn(cities,input.city)||!Number.isInteger(input.days)||input.days<1||input.days>2||!['balanced','relaxed'].includes(input.pace)||!['walking','mixed'].includes(input.mode)||!/^\d{4}-\d{2}-\d{2}$/.test(input.date||''))throw new Error('invalid_input');
 const date=new Date(input.date+'T12:00:00Z');if(!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==input.date)throw new Error('invalid_input');
 if(!['standard','premium'].includes(tier))throw new Error('paid_required');
 const excluded=Array.isArray(input.exclude)?input.exclude:[];if(excluded.length>18||excluded.some(x=>typeof x!=='string'))throw new Error('invalid_input');
 if((excluded.length||input.reverse===true||input.outdoor===true)&&tier!=='premium')throw new Error('premium_required');
 let city=cities[input.city],groups=city.days.slice();if(input.reverse===true)groups.reverse();
 const days=groups.slice(0,input.days).map((g,idx)=>{
  let points=g.points.filter(p=>!excluded.includes(p.id)&&(!input.outdoor||p.type==='outside'));
  if(input.pace==='relaxed')points=points.filter((p,i)=>p.min>=40||i%2===0).slice(0,6);
  let ordered=order(points);let clock=9*60,breakTaken=false,stops=[],travel=0,walkKm=0;
  let dayDate=new Date(date);dayDate.setUTCDate(date.getUTCDate()+idx);
  for(const p of ordered){
   const prev=stops.at(-1),km=prev?distance(prev,p):0,mode=input.mode==='mixed'&&km>1.3?'transit':'walking';
   // Estimate, not road-network routing. Allow extra distance and transit wait.
   const mins=prev?Math.max(3,Math.ceil(mode==='transit'?12+km*4:km*1.35/4*60)):0;
   let duration=p.min+(input.pace==='relaxed'?10:0);
   if(p.type==='ticket')duration+=10;
   if(!breakTaken&&clock+mins>=12*60+15){clock+=45;breakTaken=true;}
   if(clock+mins+duration>18*60+30)continue;
   clock+=mins;stops.push({...p,arrival:fmt(clock),departure:fmt(clock+duration),visitMinutes:duration,legMinutes:mins,legKm:Math.round(km*1.35*10)/10,mode,map:mapUrl(p,prev,mode)});clock+=duration;travel+=mins;if(mode==='walking')walkKm+=km*1.35;
  }
  return {en:g.en,pt:g.pt,date:dayDate.toISOString().slice(0,10),stops,travelMinutes:travel,estimatedWalkKm:Math.round(walkKm*10)/10,omitted:points.length-stops.length,breakMinutes:breakTaken?45:0};
 });
 return {city:input.city,name:city.en,namePt:city.pt,source:city.source,country:city.country,tier,days,estimated:true};
}
export function publicCatalog(){return Object.entries(cities).map(([id,c])=>({id,en:c.en,pt:c.pt,country:c.country,source:c.source,availableDays:c.days.length,points:c.days.flatMap(d=>d.points).map(p=>({id:p.id,en:p.name,pt:p.pt,type:p.type,site:p.site||c.source}))}));}
