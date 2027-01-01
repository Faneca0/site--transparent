from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from pathlib import Path
from functools import partial
from urllib.parse import urlparse,parse_qs
from xml.etree import ElementTree
root=Path(__file__).resolve().parents[1]
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root)))
Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}'
urls=[urlparse(n.text).path for n in ElementTree.parse(root/'sitemap.xml').iter() if n.tag.endswith('}loc')]
assert len(urls)==59
for path in urls+['/espaco.html']:
    html=(root/(path.lstrip('/') or 'index.html')).read_text()
    assert 'tb-photo-glass' in html and 'transparent-glass-v1.css' in html, path
print('PASS: all 59 sitemap URLs and personal workspace include common stylesheet')
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True)
    for width in [360,390,430,1366]:
        ctx=browser.new_context(viewport={'width':width,'height':844 if width<500 else 936},is_mobile=width<500,has_touch=width<500,locale='pt-PT',color_scheme='dark')
        def route(r):
            if r.request.url.startswith(base+'/api/'):r.fulfill(status=200,content_type='application/json',body='{"paidAvailable":false}')
            elif r.request.url.startswith(base):r.continue_()
            else:r.abort()
        ctx.route('**/*',route)
        page=ctx.new_page()
        for path,card in [('/','.tb-tool'),('/auto.html','.panel'),('/decisao.html','.panel'),('/comparar-fatura.html','.panel'),('/planos.html','.plan-card'),('/analisar.html','.upload-card')]:
            page.goto(base+path,wait_until='domcontentloaded')
            page.wait_for_timeout(300)
            vp,sw,bg=page.evaluate("[innerWidth,document.documentElement.scrollWidth,getComputedStyle(document.body,'::before').backgroundImage]")
            assert vp==width and sw<=width+2 and page.locator('h1').count()>0,(width,path,vp,sw)
            assert 'transparent-lines.webp' in bg,(path,bg)
            if path=='/':
                hero=page.locator('.tb-welcome')
                assert hero.evaluate('(e)=>{const s=getComputedStyle(e);return (s.backdropFilter||s.webkitBackdropFilter||"none").includes("blur(20px)") && s.backgroundImage==="none"}')
                assert page.evaluate("getComputedStyle(document.body,'::before').position==='fixed' && getComputedStyle(document.body).backgroundImage==='none' && getComputedStyle(document.documentElement).backgroundImage==='none'")
            assert page.locator(card).first.evaluate('(e)=>getComputedStyle(e).backdropFilter.includes("blur")'),(width,path)
            assert page.evaluate('''() => new Promise(resolve=>{const i=new Image();i.onload=()=>resolve(i.naturalWidth>1000);i.onerror=()=>resolve(false);i.src="/assets/transparent-lines.webp"})''')
            print(f'PASS {width}px {path}: wallpaper loaded, frosted card, no horizontal overflow',flush=True)
        page.goto(base+'/auto.html?utm_source=facebook&utm_medium=organic&utm_campaign=janeiro_2027&utm_content=auto_custo_total')
        page.locator('#demo').click()
        assert '17' in page.locator('#summary').inner_text()
        page.locator('a[href*="plano=standard"]:visible').first.click()
        page.wait_for_url('**/analisar.html?*')
        assert parse_qs(urlparse(page.url).query).get('utm_content')==['auto_custo_total']
        assert page.locator('#plan-select').input_value()=='standard'
        print(f'PASS {width}px Auto demonstration, UTM and plan selection (no payments)',flush=True)
        ctx.close()
    browser.close()
