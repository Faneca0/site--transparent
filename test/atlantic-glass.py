from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from pathlib import Path
from functools import partial
from urllib.parse import urlparse,parse_qs
from xml.etree import ElementTree
import base64
root=Path(__file__).resolve().parents[1]
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root)))
Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}'
urls=[urlparse(n.text).path for n in ElementTree.parse(root/'sitemap.xml').iter() if n.tag.endswith('}loc')]
assert len(urls)==59
for orientation, dims in [('landscape',(1920,1080)),('portrait',(1080,2340))]:
    asset=root/f'assets/transparent-services-{orientation}.svg'
    svg=ElementTree.parse(asset).getroot()
    ns={'s':'http://www.w3.org/2000/svg'}
    assert (int(svg.attrib['width']),int(svg.attrib['height']))==dims
    art=svg.find(".//s:image[@id='tattoo-art']",ns)
    assert art is not None and art.attrib['preserveAspectRatio']=='xMidYMid meet'
    assert base64.b64decode(art.attrib['href'].split(',')[1]).startswith(b'\xff\xd8')
    assert not svg.findall('.//s:text',ns)
    logo=svg.find(".//s:image[@id='original-logo']",ns)
    assert base64.b64decode(logo.attrib['href'].split(',')[1])==(root/'assets/logo-v51.png').read_bytes()
print('PASS: both responsive tattoo compositions embed the exact original logo')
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
            art='transparent-services-portrait.svg' if width<500 else 'transparent-services-landscape.svg'
            assert art in bg,(path,bg)
            assert page.evaluate("getComputedStyle(document.body,'::before').backgroundSize==='contain'"),(width,path)
            if path=='/':
                notice=page.locator('section.metricool-consent')
                notice.wait_for(state='visible')
                result=notice.evaluate("""e=>{let s=getComputedStyle(e),b=e.getBoundingClientRect(),a=[...e.querySelectorAll('button')].map(x=>{let t=getComputedStyle(x),r=x.getBoundingClientRect();return [t.color,t.backgroundColor,t.borderColor,r.width,r.height]});return {bg:s.backgroundColor,width:b.width,buttons:a}}""")
                assert result['bg']=='rgba(20, 23, 26, 0.88)' and result['width']<=width and result['buttons'][0]==result['buttons'][1] and result['buttons'][0][-1]>=48,result
                for button in notice.get_by_role('button').all():
                    assert button.evaluate("""e=>{e.scrollIntoView({block:'center',behavior:'instant'});let r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}""")
                print(f'PASS {width}px balanced cookie consent, usable buttons',flush=True)
                notice.get_by_role('button').last.click()
                assert page.evaluate("JSON.parse(localStorage.getItem('transparent:metricool:consent:v1')).value")=='no'
                assert page.locator('.page-footer .brand-image').evaluate('(e)=>getComputedStyle(e).backgroundColor==="rgba(0, 0, 0, 0)" && getComputedStyle(e).filter.includes("invert(1)")')
                hero=page.locator('.tb-welcome')
                assert hero.evaluate('(e)=>getComputedStyle(e).backgroundImage==="none"')
                assert hero.evaluate('(e)=>getComputedStyle(e).backdropFilter')==('none' if width<500 else 'blur(20px) saturate(1.6)')
                assert page.evaluate("getComputedStyle(document.body,'::before').position==='fixed' && getComputedStyle(document.body).backgroundImage==='none' && getComputedStyle(document.documentElement).backgroundImage==='none'")
            if path=='/analisar.html':
                field=page.locator('#plan-select')
                assert field.evaluate('(e)=>getComputedStyle(e).backgroundColor==="rgb(24, 43, 61)" && getComputedStyle(e).color==="rgb(246, 249, 255)"')
            if width>=500:
                assert page.locator(card).first.evaluate('(e)=>getComputedStyle(e).backdropFilter.includes("blur")'),(width,path)
            assert page.evaluate('''art => new Promise(resolve=>{const i=new Image();i.onload=()=>resolve(i.naturalWidth>1000);i.onerror=()=>resolve(false);i.src="/assets/"+art})''',art)
            print(f'PASS {width}px {path}: wallpaper loaded, contain, responsive surface, no horizontal overflow',flush=True)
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
