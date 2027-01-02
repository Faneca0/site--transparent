from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root)))
Thread(target=server.serve_forever,daemon=True).start();base=f'http://127.0.0.1:{server.server_port}'
with sync_playwright() as p:
 for engine in ('chromium','webkit'):
  b=getattr(p,engine).launch()
  for w,h in ((360,780),(390,844),(430,932),(1366,900)):
   ctx=b.new_context(viewport={'width':w,'height':h},device_scale_factor=1,locale='en-GB',is_mobile=w<500,has_touch=w<500,color_scheme='dark')
   ctx.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base) else r.abort())
   page=ctx.new_page();page.goto(base+'/?utm_source=validation',wait_until='load')
   assert page.locator('[data-platform]').count()==4
   assert page.locator('form').count()==0
   assert page.locator('h1').inner_text()=='Choose your department'
   cards=page.locator('[data-platform]').evaluate_all('(a)=>a.map(e=>({w:e.getBoundingClientRect().width,h:e.getBoundingClientRect().height,href:e.href}))')
   assert all(c['w']>=44 and c['h']>=44 and '.transparent.bond/' in c['href'] and 'utm_source=validation' in c['href'] for c in cards),cards
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2'),(engine,w)
   style=page.evaluate('''() => ({bg:getComputedStyle(document.body,'::before').backgroundImage,pos:getComputedStyle(document.body,'::before').position,blur:getComputedStyle(document.querySelector('.portal-choice')).backdropFilter||getComputedStyle(document.querySelector('.portal-choice')).webkitBackdropFilter})''')
   assert ('portrait' if w<500 else 'landscape') in style['bg'],style
   assert style['pos']=='fixed' and 'blur(' in style['blur'],style
   page.locator('#lang').click();assert page.locator('h1').inner_text()=='Escolhe o teu departamento'
   assert all('lang=pt' in v for v in page.locator('[data-platform]').evaluate_all('(a)=>a.map(e=>e.href)'))
   print('PASS',engine,w,h,style,flush=True);ctx.close()
  ctx=b.new_context(viewport={'width':390,'height':844},locale='pt-PT',is_mobile=True,has_touch=True)
  ctx.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base) else r.abort())
  ctx.add_init_script("try {localStorage.setItem('transparent:v2:language','en')} catch {}")
  page=ctx.new_page();page.goto(base+'/',wait_until='load')
  assert page.locator('h1').inner_text()=='Escolhe o teu departamento'
  assert page.locator('html').get_attribute('lang')=='pt-PT'
  assert all('lang=pt' in v for v in page.locator('[data-platform]').evaluate_all('(a)=>a.map(e=>e.href)'))
  for path in ('/auto-portal.html','/contracts-portal.html','/consumer-portal.html','/travel.html'):
   page.goto(base+path,wait_until='load');assert page.locator('html').get_attribute('lang')=='pt-PT',(engine,path)
  page.goto(base+'/?lang=pt',wait_until='load');page.locator('#lang').click();page.reload(wait_until='load');assert page.locator('h1').inner_text()=='Choose your department'
  print('PASS',engine,'pt-PT browser incl old English storage and explicit English choice',flush=True);ctx.close()
  b.close()
