// Christmas 2026 presentation. All effects are decorative and local to the browser.
// Site-owner switch: change this constant and redeploy to disable the theme globally.
export const WINTER_ENABLED=true;
export const WINTER_START=Date.UTC(2026,11,1),WINTER_END=Date.UTC(2027,0,7);
export function winterSeason(now=Date.now()){return WINTER_ENABLED&&Number.isFinite(now)&&now>=WINTER_START&&now<WINTER_END;}
export function flakeCount(width){return width<=720?24:48;}
export function mountWinter(doc=document,win=window){
 if(!winterSeason()||doc.documentElement.dataset.winterMounted==='true'||!doc.body)return;
 const root=doc.documentElement;root.dataset.winterMounted='true';
 const reduced=win.matchMedia('(prefers-reduced-motion: reduce)');
 const decorate=(parent,cls)=>{const span=doc.createElement('span');span.className=cls;span.setAttribute('aria-hidden','true');parent.append(span);};
 for(const logo of doc.querySelectorAll('.brand')){if(!logo.querySelector(':scope > img.brand-image'))continue;logo.classList.add('winter-logo-anchor');decorate(logo,'winter-hat');}
 const isReport=doc.body.classList.contains('report-print');
 const surfaces='.site-header,.glass-tabbar,.site-header .nav nav,.home-hero.glass-hero,.lux-stage .lux-report,.lux-steps,.premium-strip,.lux-price-tile,.home-tile,.plan-card,.analysis-intro,.upload-card,.lux-example-card,.service-card,.topic-card,.feature-card,.legal-topic .report-card';
 for(const el of doc.querySelectorAll(isReport?'.site-header':surfaces)){if(win.getComputedStyle(el).position==='static')el.classList.add('winter-anchor');decorate(el,'winter-cap'+(el.matches('.lux-price-tile,.home-tile,.service-card,.feature-card')?' winter-small':''));}
 const hero=doc.querySelector('.home-hero.glass-hero');if(hero)decorate(hero,'winter-twinkle');
 const canvas=doc.createElement('canvas');canvas.className='winter-snowfall';canvas.setAttribute('aria-hidden','true');doc.body.append(canvas);
 const ctx=canvas.getContext('2d',{alpha:true});let raf=0,last=0,width=0,height=0,flakes=[];
 const resize=()=>{width=Math.max(1,win.innerWidth);height=Math.max(1,win.innerHeight);const dpr=Math.min(win.devicePixelRatio||1,1.5);canvas.width=Math.ceil(width*dpr);canvas.height=Math.ceil(height*dpr);if(!ctx)return;ctx.setTransform(dpr,0,0,dpr,0,0);flakes=Array.from({length:flakeCount(width)},()=>({x:Math.random()*width,y:Math.random()*height,r:.7+Math.random()*1.8,v:12+Math.random()*23,drift:4+Math.random()*9,phase:Math.random()*Math.PI*2,a:.25+Math.random()*.49}));};
 const active=()=>!reduced.matches&&!doc.hidden&&!!ctx;
 const stop=()=>{if(raf)win.cancelAnimationFrame(raf);raf=0;last=0;if(ctx)ctx.clearRect(0,0,width,height);};
 function frame(time){raf=0;if(!active()){stop();return;}if(!last||time-last>=32){const dt=last?Math.min((time-last)/1000,.08):0;last=time;ctx.clearRect(0,0,width,height);for(const f of flakes){f.y+=f.v*dt;f.x+=Math.sin(time/1300+f.phase)*f.drift*dt;if(f.y>height+5){f.y=-5;f.x=Math.random()*width;}if(f.x< -5)f.x=width+5;if(f.x>width+5)f.x=-5;ctx.beginPath();ctx.arc(f.x,f.y,f.r,0,Math.PI*2);ctx.fillStyle='rgba(255,255,255,'+f.a+')';ctx.fill();ctx.strokeStyle='rgba(123,177,223,.22)';ctx.lineWidth=.6;ctx.stroke();}}raf=win.requestAnimationFrame(frame);}
 const syncMotion=()=>{stop();if(active()){resize();raf=win.requestAnimationFrame(frame);}};
 root.classList.add('winter-2026');
 reduced.addEventListener?.('change',syncMotion);doc.addEventListener('visibilitychange',syncMotion);win.addEventListener('resize',()=>{if(active())resize();},{passive:true});
 win.addEventListener('pagehide',stop);win.addEventListener('pageshow',syncMotion);syncMotion();
}
if(typeof document!=='undefined')mountWinter();
