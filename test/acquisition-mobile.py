from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from pathlib import Path
from functools import partial
from urllib.parse import urlparse,parse_qs
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(Path(__file__).resolve().parents[1])))
Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}'
query='?utm_source=facebook&utm_medium=organic&utm_campaign=janeiro_2027&utm_content=auto_custo_total'
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True)
    for width in [360,390,430]:
        ctx=browser.new_context(viewport={'width':width,'height':844},is_mobile=True,has_touch=True,device_scale_factor=2)
        events=[]
        def intercept(route):
            req=route.request
            if req.url.startswith(base+'/api/metrics'):
                events.append(req.post_data_json);route.fulfill(status=200,content_type='application/json',body='{"accepted":true}')
            elif req.url.startswith(base+'/api/'):
                route.fulfill(status=200,content_type='application/json',body='{"paidAvailable":false}')
            elif req.url.startswith(base): route.continue_()
            else: route.abort()
        ctx.route('**/*',intercept)
        page=ctx.new_page()
        for path in ['/','/auto.html','/decisao.html','/comparar-fatura.html','/planos.html','/analisar.html']:
            page.goto(base+path+query,wait_until='domcontentloaded')
            page.wait_for_timeout(250)
            vp,sw=page.evaluate('[innerWidth,document.documentElement.scrollWidth]')
            assert vp==width,(width,path,vp)
            assert sw<=width+2,(width,path,sw)
            assert page.locator('h1').count()>0,(width,path,'missing h1')
            print(f'PASS mobile {width} {path}: viewport={vp}, scrollWidth={sw}',flush=True)
        page.goto(base+'/auto.html'+query)
        page.locator('#demo').click()
        assert '17' in page.locator('#summary').inner_text(), 'Auto demo result missing'
        page.locator('a[href*="plano=standard"]:visible').first.click()
        page.wait_for_url('**/analisar.html?*')
        q=parse_qs(urlparse(page.url).query)
        assert q.get('utm_campaign')==['janeiro_2027'] and q.get('utm_content')==['auto_custo_total'],page.url
        assert page.locator('#plan-select').input_value()=='standard'
        assert any(e.get('event')=='plan_click' and e.get('january')=='auto_custo_total' for e in events),events
        print(f'PASS mobile {width}: Auto demo and UTM-to-paid-plan, mocked API; no real checkout',flush=True)
        ctx.close()
    browser.close()
