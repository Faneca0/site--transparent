from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from pathlib import Path
from functools import partial
import base64, json, statistics, subprocess
root=Path(__file__).resolve().parents[1]
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a): pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root)))
Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}'
assert (root/'assets/atlantic-lens.svg').stat().st_size<12000
assert (root/'assets/transparent-glass-v1.css').stat().st_size<38000
# One orientation-specific fine-line image loads, with original logo.
# Limit the complete embedded image to 450 KiB per orientation.
assert all((root/f'assets/transparent-services-{o}.svg').stat().st_size<450*1024 for o in ('portrait','landscape'))
def snap(page, label):
 data=page.screenshot(type='jpeg',quality=48,scale='css',animations='disabled')
 print('VISUAL_'+label+'='+base64.b64encode(data).decode(),flush=True)
with sync_playwright() as p:
 for engine, browser_type in [('chromium',p.chromium),('webkit',p.webkit)]:
  browser=browser_type.launch(headless=True)
  device=p.devices['iPhone 13']
  ctx=browser.new_context(**{**device,'locale':'pt-PT','color_scheme':'dark'})
  def route(r):
   if r.request.url.startswith(base+'/api/'):r.fulfill(status=200,content_type='application/json',body='{"paidAvailable":false}')
   elif r.request.url.startswith(base):r.continue_()
   else:r.abort()
  ctx.route('**/*',route)
  page=ctx.new_page()
  page.goto(base+'/',wait_until='load')
  page.wait_for_timeout(500)
  page.locator('#ui-language').select_option('pt')
  consent=page.locator('section.metricool-consent')
  consent.wait_for(state='visible')
  assert page.evaluate("""localStorage.getItem('transparent:metricool:consent:v1')===null && !document.querySelector('script[src*="tracker.metricool.com"]')"""), 'consent unexpectedly saved or external tracker loaded'
  look=consent.evaluate("""e=>{let s=getComputedStyle(e),b=e.getBoundingClientRect(),buttons=[...e.querySelectorAll('button')].map(x=>{let c=getComputedStyle(x),r=x.getBoundingClientRect();return {text:c.color,bg:c.backgroundColor,border:c.borderColor,w:r.width,h:r.height}});return {background:s.backgroundColor,color:s.color,radius:s.borderRadius,width:b.width,buttons}}""")
  assert look['background']=='rgba(20, 23, 26, 0.88)' and look['color']=='rgb(246, 249, 255)' and look['radius']=='26px',look
  assert len(look['buttons'])==2 and look['buttons'][0]==look['buttons'][1] and look['buttons'][0]['h']>=48,look
  consent.locator('summary').click()
  assert consent.locator('.metricool-detail').is_visible()
  consent.locator('summary').click()
  for button in consent.get_by_role('button').all():
   hit=button.evaluate("""e=>{e.scrollIntoView({block:'center',behavior:'instant'});const r=e.getBoundingClientRect();return {ok:e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),top:r.top,bottom:r.bottom}}""")
   assert hit['ok'] and hit['top']>=0,hit
  footer=page.locator('.page-footer .footer-brand').evaluate("""e=>{let s=getComputedStyle(e,'::before');return {bg:s.backgroundColor,mask:s.maskImage||s.webkitMaskImage,opacity:getComputedStyle(e.querySelector('img')).opacity}}""")
  assert footer['bg']=='rgb(246, 249, 255)' and 'logo-v51.png' in footer['mask'] and footer['opacity']=='0',footer
  print(engine,'FOOTER_MARK',json.dumps(footer),flush=True)
  print(engine,'CONSENT_GLASS',json.dumps(look),flush=True)
  snap(page,engine+'_CONSENT')
  consent.get_by_role('button',name='Continuar sem estatísticas').click()
  assert page.evaluate("JSON.parse(localStorage.getItem('transparent:metricool:consent:v1')).value")== 'no'
  page.reload(wait_until='load')
  assert not page.locator('section.metricool-consent').count()
  page.locator('#ui-language').select_option('pt')
  page.evaluate('document.activeElement?.blur();window.scrollTo({top:0,behavior:"instant"})')
  page.wait_for_timeout(350)
  r=page.evaluate("""() => {let e=document.querySelector('.glass-tabbar'),h=document.querySelector('.site-header'),c=document.querySelector('.tb-tool'),b=e.getBoundingClientRect(),hr=h.getBoundingClientRect(),s=getComputedStyle(e),cs=getComputedStyle(c),hs=getComputedStyle(h);return {width:innerWidth,scrollWidth:document.documentElement.scrollWidth,tab:{x:b.x,width:b.width,bottom:b.bottom,blur:s.backdropFilter||s.webkitBackdropFilter,radius:s.borderRadius},header:{x:hr.x,width:hr.width,radius:hs.borderRadius},card:{color:cs.color,blur:cs.backdropFilter||cs.webkitBackdropFilter},touch:[...e.querySelectorAll('a')].map(a=>a.getBoundingClientRect().height),paint:performance.getEntriesByType('paint').map(v=>({name:v.name,ms:Math.round(v.startTime)}))}}""")
  heroStyle=page.locator('.tb-welcome').evaluate('(e)=>{const s=getComputedStyle(e);return {background:s.backgroundImage,blur:s.backdropFilter||s.webkitBackdropFilter||"none"}}')
  print(engine,'HERO',json.dumps(heroStyle),flush=True)
  assert heroStyle['background']=='none' and heroStyle['blur']=='none',heroStyle
  assert page.locator('.tb-message').evaluate('(e)=>parseFloat(getComputedStyle(e).paddingTop)<70')
  page.evaluate('window.scrollTo({top:0,behavior:"instant"})')
  page.wait_for_timeout(250)
  wallpaper=page.evaluate("""() => {let e=getComputedStyle(document.body,'::before');return {position:e.position,background:e.backgroundImage,top:e.top,left:e.left,width:e.width,height:e.height,body:getComputedStyle(document.body).backgroundImage,root:getComputedStyle(document.documentElement).backgroundImage}}""")
  assert wallpaper['position']=='fixed' and 'transparent-services-portrait.svg' in wallpaper['background'] and wallpaper['body']=='none' and wallpaper['root']=='none',wallpaper
  assert page.evaluate("getComputedStyle(document.body,'::before').backgroundSize==='contain'")
  for selector in ('.tb-tools-title h2','.lux-pricing-intro'):
   assert page.locator(selector).evaluate('(e)=>getComputedStyle(e).backgroundColor')=='rgba(7, 21, 34, 0.86)',selector
  logo=page.locator('.site-header .brand-image').evaluate("""e=>{let s=getComputedStyle(e),b=e.getBoundingClientRect();return {src:e.getAttribute('src'),width:b.width,height:b.height,background:s.backgroundColor,filter:s.filter,fit:s.objectFit,position:s.objectPosition,border:s.borderRadius}}""")
  assert logo['src']=='/assets/logo-v51.png' and logo['background']=='rgba(0, 0, 0, 0)' and logo['fit']=='cover' and logo['border']=='0px',logo
  assert abs(logo['width']/logo['height']-600/318)<.03 and 'invert(1)' in logo['filter'],logo
  print(engine,'TRANSPARENT_MARK',json.dumps(logo),flush=True)
  snap(page,engine+'_MOBILE_HOME')
  assert r['scrollWidth']<=r['width']+2, r
  assert r['header']['x']>=5 and r['tab']['x']>=5 and max(r['touch'])>=48 and min(r['touch'])>=44,r
  assert 'blur(' in r['tab']['blur'] and r['card']['blur']=='none',r
  assert r['tab']['bottom']<=page.viewport_size['height'],r
  print(engine,'MOBILE',json.dumps(r),flush=True)
  # Contrast for small text: worst-case near white wallpaper darkened by veil (.45)
  # and .48 dark card, using composited sRGB and WCAG luminance.
  def lum(rgb):
   v=[x/255 for x in rgb]
   return sum(a*b for a,b in zip([.2126,.7152,.0722],[x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in v]))
  bg=[255*.24+c*.76 for c in [20,23,26]]
  ratio=(lum([246,249,255])+.05)/(lum(bg)+.05)
  assert ratio>=4.5,ratio
  print('CONTRAST matte card worst-case estimate',round(ratio,2),flush=True)
  page.locator('#tb-tools').scroll_into_view_if_needed()
  page.evaluate('window.scrollTo({top:Math.max(300,document.querySelector("#tb-tools").getBoundingClientRect().top + window.scrollY-100),behavior:"instant"})')
  page.wait_for_function('window.scrollY>0',timeout=8000)
  page.wait_for_timeout(450)
  scroll=page.evaluate("""() => {let e=getComputedStyle(document.body,'::before');return {scrollY:window.scrollY,position:e.position,background:e.backgroundImage,top:e.top,left:e.left,width:e.width,height:e.height}}""")
  assert scroll['scrollY']>0 and all(scroll[k]==wallpaper[k] for k in ('position','background','top','left','width','height')),scroll
  print(engine,'FIXED_WALLPAPER',json.dumps(scroll),flush=True)
  snap(page,engine+'_MOBILE_SCROLL')
  page.locator('.glass-tabbar a[href="/planos.html"]').click()
  page.wait_for_url('**/planos.html')
  assert '6,99' in page.locator('body').inner_text() and '12,99' in page.locator('body').inner_text()
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2')
  details=page.locator('details.pricing-comparison')
  if not details.evaluate('(e)=>e.open'): details.locator('summary').click()
  page.locator('button[data-help]:visible').first.click()
  dialog=page.locator('#feature-dialog')
  assert dialog.evaluate('(e)=>e.open && getComputedStyle(e).backgroundColor==="rgb(25, 45, 62)"')
  dialog.locator('#feature-dialog-close').click()
  assert not dialog.evaluate('(e)=>e.open')
  page.emulate_media(reduced_motion='reduce')
  assert page.locator('.glass-tabbar a').first.evaluate('(e)=>getComputedStyle(e).transitionDuration')=='0s'
  # lightweight scroll profile from requestAnimationFrame, not physical-device benchmark
  samples=page.evaluate("""() => new Promise(resolve=>{let ts=[],start=performance.now();function step(t){ts.push(t);window.scrollBy(0,3);if(t-start<800)requestAnimationFrame(step);else resolve(ts.slice(1).map((v,i)=>v-ts[i]))}requestAnimationFrame(step)})""")
  print(engine,'SCROLL median frame ms',round(statistics.median(samples),1) if samples else 'unavailable','samples',len(samples),flush=True)
  page.goto(base+'/privacidade.html',wait_until='load')
  pref=page.locator('#metricool-preferences')
  pref.get_by_role('button',name='Aceitar estatísticas').click()
  assert page.evaluate("JSON.parse(localStorage.getItem('transparent:metricool:consent:v1')).value")=='yes'
  pref.get_by_role('button',name='Retirar autorização').click()
  assert page.evaluate("JSON.parse(localStorage.getItem('transparent:metricool:consent:v1')).value")=='no'
  print(engine,'CONSENT_PERSISTENCE yes/no and withdrawal',flush=True)
  ctx.close();browser.close()
