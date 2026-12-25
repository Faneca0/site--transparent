// AT, Sistema Fiscal Português 2026, pp. 30–33. Rates and deductions in cents.
// The last WLTP petrol bracket follows CISV art. 7 (above 235 g/km).
const cc=[[1000,109,84903],[1250,118,85069],[Infinity,561,619488]]
const env={
 petrol:{
 NEDC:[[99,462,42700],[115,809,75099],[145,5256,590394],[175,6124,714017],[195,15597,2362727],[Infinity,20565,3339012]],
 WLTP:[[110,44,4302],[115,110,11580],[120,138,14779],[130,527,61917],[145,638,76273],[175,4154,581956],[195,5138,724739],[235,19301,3419052],[Infinity,23381,4191096]]},
 diesel:{
 NEDC:[[79,578,43904],[95,2345,184858],[120,7922,719563],[140,17573,1892492],[160,19543,2172092],[Infinity,26842,3344790]],
 WLTP:[[110,172,1150],[120,1896,190619],[140,6504,736085],[150,12740,1608057],[160,16081,2117606],[170,22169,2922738],[190,27408,3698798],[Infinity,28235,3827132]]}}
function component(table,value){const [,rate,minus]=table.find(([limit])=>value<=limit);return value*rate-minus}
export function estimate({first,end,fuel,particles,cycle,size,co2}){
 const d=new Date(first+'T00:00:00Z'),last=new Date(end+'T00:00:00Z')
 if(!Number.isFinite(d.getTime())||!Number.isFinite(last.getTime())||last.getUTCFullYear()!==2026||d.getUTCFullYear()<1886||d>=last)throw Error('Confira a data de matrícula e a data de referência de 2026.')
 const after=m=>{const x=new Date(d);x.setUTCDate(1);x.setUTCMonth(x.getUTCMonth()+m);const y=new Date(x);y.setUTCMonth(y.getUTCMonth()+1,0);x.setUTCDate(Math.min(y.getUTCDate(),d.getUTCDate()));return last>x}
 if(!after(6))throw Error('Até 6 meses, confirme o IVA e o ISV nas Finanças e use o modo manual.')
 if(!Number.isInteger(size)||size<1||size>20000||!Number.isInteger(co2)||co2<1||co2>1500)throw Error('Indique valores inteiros válidos de cilindrada e CO₂ conforme os documentos.')
 const years=Array.from({length:10},(_,i)=>after(12*(i+1))).filter(Boolean).length
 const reduction=[10,20,28,35,43,52,60,65,70,75,80][years]
 const cylinder=component(cc,size),carbon=component(env[fuel][cycle],co2)
 const tax=add=>Math.max(10000,Math.round((cylinder+carbon+add)*(100-reduction)/100))
 const low=fuel==='diesel'&&particles==='high'?50000:0,high=fuel==='diesel'&&particles!=='low'?50000:0
 return {cylinder,carbon,reduction,low,high,min:tax(low),max:tax(high)}
}
