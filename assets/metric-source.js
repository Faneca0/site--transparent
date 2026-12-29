// Only fixed categories leave the browser. No raw URL or referrer is transmitted.
const campaignSources=['google','bing','instagram','facebook','tiktok','whatsapp','linkedin','youtube'];
export function metricSource(search,referrer,origin){
 const campaign=new URLSearchParams(search).get('utm_source')?.trim().toLowerCase();
 if(campaign==='referral'||campaignSources.includes(campaign))return campaign;
 if(!referrer)return 'direct';
 try{
  const u=new URL(referrer);
  if(u.origin===origin)return 'internal';
  const h=u.hostname.toLowerCase();
  if(h==='youtu.be')return 'youtube';
  if(h==='fb.com'||h.endsWith('.fb.com'))return 'facebook';
  if(h==='wa.me'||h.endsWith('.wa.me'))return 'whatsapp';
  if(h==='lnkd.in'||h.endsWith('.lnkd.in'))return 'linkedin';
  for(const s of campaignSources)if(h===s+'.com'||h.endsWith('.'+s+'.com')||(s==='google'&&/(^|\.)google\.(pt|co\.uk|fr|de|es|it)$/.test(h)))return s;
  return 'other';
 }catch{return 'other';}
}

