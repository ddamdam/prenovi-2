import sys
from playwright.sync_api import sync_playwright

url = 'http://127.0.0.1:3100/zakup-dzialki/#mapa'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=r'C:\Users\damia\AppData\Local\ms-playwright\chromium-1155\chrome-win\chrome.exe')
    for width, height in [(1340, 900), (390, 844)]:
        page = browser.new_page(viewport=dict(width=width,height=height))
        page.set_default_timeout(10000)
        def parcel(route):
            req = route.request.post_data_json
            no = '45' if req.get('lng', 0) > 21.1085 else '44'
            x = 643536 if no == '44' else 643584
            cy=500705 if no=='44' else 500693
            ring = [[x-12,cy-15],[x+12,cy-15],[x+12,cy+15],[x-12,cy+15],[x-12,cy-15]]
            route.fulfill(json={'parcel': {'id': '143402_1.0009.'+no, 'no': no, 'town': 'Marki', 'region': 'Mazowieckie', 'rings': [ring]}})
        if '--live' not in sys.argv:
            page.route('**/api/dzialki/', parcel)
        requests = []
        page.on("request", lambda r: requests.append(r.url) if r.url.endswith('/api/dzialki/') else None)
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(url, wait_until='domcontentloaded', timeout=60000)
        m = page.locator('#mapa .leaflet-container')
        m.wait_for(timeout=50000)
        page.evaluate("document.fonts.ready")
        m.evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})")
        page.wait_for_timeout(1200)
        scale = m.locator('.leaflet-control-scale-line')
        z = scale.inner_text()
        pos = m.bounding_box()
        x, y = pos['x'] + pos['width']/2, pos['y'] + pos['height']/2
        page.mouse.move(x, y)
        page.mouse.wheel(0, 100)
        page.wait_for_timeout(750)
        after = scale.inner_text()
        assert z != after, (z,after)
        print(width, "wheel", z, after)
        def select(dx, dy, double=False, cached=False):
            m.evaluate("""e=>{
              const tile = e.querySelector('.leaflet-tile');
              const sample = () => {
                const b=tile.getBoundingClientRect();
                return [e.querySelector('.leaflet-control-scale-line').innerText, b.x, b.y, b.width]
              };
              window.records=[sample()];
              window.sampling=setInterval(()=>window.records.push(sample()),16)
            }""")
            before = len(requests)
            if cached:
                if double:
                    page.mouse.dblclick(x+dx, y+dy, delay=55)
                else:
                    page.mouse.click(x+dx, y+dy)
                print('cached',page.locator('#lookup').input_value())
            else:
                with page.expect_response('**/api/dzialki/', timeout=30000) as response:
                    page.mouse.click(x+dx, y+dy)
                data=response.value.json()
                print(width, 'single',data.get('parcel',{}).get('id'),data.get('error'))
                assert data.get('parcel')
            page.wait_for_timeout(750)
            dialog = page.locator('#mapa dialog[open]')
            if dialog.count():
                page.keyboard.press('Escape')
                dialog.wait_for(state='hidden')
            samples = page.evaluate('()=>{clearInterval(window.sampling);return [...new Set(window.records.map(v=>JSON.stringify(v)))]}')
            print('tile positions',samples[:6])
            assert len(samples)==1
            assert len(requests)==before+(0 if cached else 1)
            assert m.locator('path').count()>0
        select(0,0)
        first=page.locator('#lookup').input_value()
        select(67,18)
        assert page.locator('#lookup').input_value()!=first
        select(67,18,True,True)
        select(2,1,cached=True)
        assert first==page.locator('#lookup').input_value()
        page.get_by_role('button',name='Pokaż całą działkę').click()
        page.wait_for_timeout(500)
        print('fit', scale.inner_text())
        page.locator('#lookup').fill('143402_1.0009.44')
        page.locator('#lookup').press('Enter')
        page.locator('#mapa dialog[open]').wait_for()
        page.keyboard.press('Escape')
        page.locator('#mapa h3').filter(has_text='Działka 44').wait_for(timeout=35000)
        page.wait_for_timeout(500)
        print('example',scale.inner_text())
        assert scale.inner_text()!=after
        assert not errors,errors
        page.close()
    browser.close()
