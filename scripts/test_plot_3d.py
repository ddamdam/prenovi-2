"""Run against the local demo. Requires access to GUGiK maps and ULDK."""
from playwright.sync_api import sync_playwright, expect
import sys, math

with sync_playwright() as pw:
    browser = pw.chromium.launch(
        executable_path=r'C:\Users\damia\AppData\Local\ms-playwright\chromium-1155\chrome-win\chrome.exe',
        args=["--enable-unsafe-swiftshader"],
    )
    p = browser.new_page(viewport=dict(width=1440,height=900), reduced_motion="reduce", has_touch=True)
    p.set_default_timeout(22000)
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.on('console', lambda m: print(m.type, m.text[:230]) if m.type == 'error' else None)
    p.on('response', lambda r: print("WMS", r.status, r.url) if '/WMS/' in r.url else None)
    requests=[]
    p.on("request", lambda r: requests.append((r.url, r.post_data)))
    fixture = "--fixture" in sys.argv
    if fixture:
        parcel = dict(id="143402_1.0009.44", no="44", town="Marki", region="Mazowieckie",
                      rings=[[[640000,490000],[640055,490000],[640055,490055],[640000,490055],[640000,490000]]])
        p.route("**/api/dzialki/",lambda r:r.fulfill(json={"parcel":parcel}))
        p.route("**/ORTO/WMS/**",lambda r:r.fulfill(status=404))
    p.goto('http://127.0.0.1:3100/projekty/#dzialka', wait_until='domcontentloaded', timeout=65000)
    m=p.locator('#mapa')
    m.locator('.leaflet-container').wait_for(timeout=40000)
    def btn(el,text):
        return el.get_by_role('button',name=text,exact=True)
    p.wait_for_timeout(1700)
    m.screenshot(path="audyt/dzialka3d-wybor.png")
    with p.expect_response('**/api/dzialki/', timeout=45000) as response:
        m.locator('#lookup').fill('143402_1.0009.44')
        m.locator('#lookup').press('Enter')
    assert response.value.ok,response.value.text()
    print(response.value.text()[:300])
    d=m.get_by_role('dialog')
    d.wait_for()
    assert not d.locator("form,input").count()
    p.wait_for_timeout(800)
    def check_cards():
        assert d.locator("article").evaluate_all("els=>els.every(e=>e.scrollHeight<=e.clientHeight+1)")
    check_cards()
    d.screenshot(path="audyt/dzialka3d-domy.png")
    p.set_viewport_size(dict(width=390,height=844))
    p.wait_for_timeout(450)
    check_cards()
    d.screenshot(path="audyt/dzialka3d-domy-390.png")
    assert d.evaluate('el=>el.scrollWidth<=el.clientWidth')
    p.set_viewport_size(dict(width=1440,height=900))
    btn(d,'Wybierz MASTER 120').click()
    launch=btn(m,'Zobacz na działce w 3D')
    canvas=d.locator("canvas")
    canvas.wait_for(timeout=40000)
    try:
        expect(canvas).to_have_attribute("data-map","grid" if fixture else "map",timeout=42000)
    except Exception:
        print(errors)
        p.screenshot(path="audyt/dzialka3d-error.png")
        raise
    p.wait_for_timeout(350)
    d.screenshot(path='audyt/dzialka3d-desktop.png')
    compass=d.get_by_label("Północ układu mapy").locator("span")
    def bearing():
        return compass.evaluate('e=>parseFloat(e.style.transform.slice(7))')
    bounds = canvas.bounding_box()
    x,y = bounds['x'] + bounds['width']/2,bounds['y'] + bounds['height']/2
    rotations=[]
    for i in range(5):
        rotations.append(bearing())
        p.mouse.move(x-160,y)
        p.mouse.down()
        p.mouse.move(x+160,y,steps=4)
        p.mouse.up()
    rotations.append(bearing())
    assert sum(abs(math.remainder(b-a, math.tau)) for a,b in zip(rotations, rotations[1:])) > math.tau,rotations
    print("orbit 360",rotations)
    before=canvas.screenshot()
    p.mouse.move(x,y)
    p.mouse.down()
    p.mouse.move(x,y+76,steps=3)
    p.mouse.up()
    assert canvas.screenshot()==before, "vertical drag changed camera"
    p.mouse.wheel(0,180)
    btn(d,"Przesuń dom").click()
    initial_bearing=bearing()
    expect(d).to_contain_text("Przeciągnij dom")
    before=canvas.screenshot()
    canvas.click(position={"x": 28, "y": 142})
    assert canvas.screenshot()==before, "tap moved house"
    p.mouse.move(x,y)
    p.mouse.down()
    p.mouse.move(x+55,y+25,steps=4)
    assert canvas.screenshot()!=before, "no live drag"
    assert bearing()==initial_bearing
    p.mouse.up()
    d.screenshot(path="audyt/parcel-drag.png")
    btn(d,"Anuluj").click()
    btn(d,"Przesuń dom").click()
    assert canvas.screenshot()==before,"cancel did not restore position"
    p.mouse.move(x,y)
    p.mouse.down()
    p.mouse.move(x+61,y-17,steps=3)
    p.mouse.up()
    btn(d,"Gotowe").click()
    expect(btn(d,'Przesuń dom')).to_be_visible()
    d.get_by_role('button',name='Obróć o').click()
    d.screenshot(path='audyt/dzialka3d-obrot.png')
    submit=btn(d,"Poproś o bezpłatną weryfikację")
    submit.click()
    expect(d.locator('[role="alert"]')).to_be_visible()
    for name,value in [('given-name','Test'),('email','test@example.org'),('tel','500123456')]:
        d.locator(f'[name="{name}"]').fill(value)
    consent=d.locator('input[type=checkbox]')
    assert consent.count()==2 and not consent.first.is_checked() and not consent.last.is_checked()
    consent.first.check()
    submit.click()
    expect(d).to_contain_text("Zgłoszenie jest gotowe")
    assert not d.locator("a[href^='mailto:']").count()
    assert not any('test@example.org' in url+(body or '') for url,body in requests)
    btn(d,"Edytuj dane").click()
    expect(consent.first).to_be_checked()
    btn(d,"Przybliż dom").click()
    canvas.focus()
    p.keyboard.press("ArrowRight")
    before=canvas.screenshot()
    p.keyboard.press("ArrowUp")
    assert canvas.screenshot()==before
    btn(d,'Przywróć').click()
    p.mouse.move(0,0)
    for w,h in [(390,844),(320,568)]:
        p.set_viewport_size(dict(width=w,height=h))
        p.wait_for_timeout(550)
        d.screenshot(path=f'audyt/dzialka3d-{w}.png')
        assert d.evaluate("el=>el.scrollWidth<=el.clientWidth")
        btn(d,'Sprawdź z doradcą').click()
        expect(d.locator('[name="email"]')).to_have_value('test@example.org')
        d.screenshot(path=f'audyt/dzialka3d-kontakt-{w}.png')
        p.keyboard.press("Escape")
        expect(canvas).to_be_visible()
        if w==390:
            session=p.context.new_cdp_session(p)
            def gesture(start,end):
                for event,points in [('touchStart',start),('touchMove',end),('touchEnd',[])]:
                    session.send('Input.dispatchTouchEvent',{'type':event,'touchPoints':[
                        dict(x=x,y=y,id=i) for i,(x,y) in enumerate(points)
                    ]})
                p.wait_for_timeout(200)
            before=canvas.screenshot()
            gesture([(130,300)],[(130,400)])
            assert canvas.screenshot()==before
            btn(d,"Przesuń dom").click()
            before=canvas.screenshot()
            gesture([(180,330)],[(210,345)])
            assert canvas.screenshot()!=before
            btn(d,"Gotowe").click()
            initial=bearing()
            gesture([(130,300)],[(240,340)])
            assert abs(initial-bearing())>.2
            before=canvas.screenshot()
            gesture([(130,300),(230,300)],[(90,300),(280,300)])
            assert canvas.screenshot()!=before
            session.detach()
            print("touch and pinch OK")
    p.keyboard.press("Escape")
    expect(d).not_to_be_visible()
    p.set_viewport_size(dict(width=1440,height=900))
    launch.wait_for()
    p.wait_for_timeout(600)
    m.screenshot(path="audyt/dzialka3d-start.png")
    launch.click()
    canvas.wait_for()
    d.get_by_role('button',name='Zmień dom, obecnie').click()
    btn(d,'Wybierz STARTER 87').click()
    canvas.wait_for()
    expect(d.locator("h3")).to_contain_text("STARTER 87")
    btn(d,'Wróć do mapy').click()
    assert not any("email" in str(body) or "phone" in str(body) for _, body in requests if body)
    if "all" in sys.argv:
        m.get_by_role("button", name="Zmień dom").click()
        d.wait_for()
        models = d.locator("article button").evaluate_all("els=>els.map(e=>e.getAttribute('aria-label'))")
        assert len(models)==10
        p.route('**/WMS/HighResolution**',lambda route:route.abort())
        for i,name in enumerate(models):
            if i == 1: p.route('**/WMS/StandardResolution**',lambda route:route.abort())
            if i: m.get_by_role("button", name="Zmień dom").click()
            btn(d,name).click()

            expect(canvas).to_have_attribute("data-map","grid" if i else "map",timeout=20000)
            if i: expect(d).to_contain_text('Brak zdjęcia')
            btn(d,'Przywróć').click()
            btn(d,'Wróć do mapy').click()
            print(name,"OK")
        assert not errors,errors
    browser.close()
    assert not errors,errors
    print("parcel 3D OK")
