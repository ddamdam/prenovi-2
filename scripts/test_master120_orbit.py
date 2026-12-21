"""Exercise the actual WebGL viewer and capture the terrace at the reported angle."""
from playwright.sync_api import sync_playwright,expect
import sys
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=r'C:\Users\damia\AppData\Local\ms-playwright\chromium-1155\chrome-win\chrome.exe',args=['--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport=dict(width=1510,height=915),reduced_motion="reduce")
    page.set_default_timeout(30000)
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.on('console',lambda msg: errors.append(msg.text[:1000]) if msg.type=='error' else None)
    page.on('response',lambda r: errors.append(str(r.status)+r.url) if r.status>=400 else None)
    def btn(name):return page.get_by_role('button',name=name,exact=True).last
    def snap(name,full=False):
        page.wait_for_timeout(450)
        (page if full else c).screenshot(path='audyt/m120-'+name+'.png',timeout=45000)
        print(name,page.locator('output').inner_text(),errors[:1],flush=True)
    page.goto('http://127.0.0.1:3100/konfigurator/master-120/',wait_until='load',timeout=65000)
    page.wait_for_timeout(1100)
    btn('Dom 360°').click()
    c=page.locator('canvas[tabindex="0"]')
    try:
        c.wait_for()
        page.wait_for_load_state('networkidle',timeout=40000)
        page.wait_for_timeout(1450)
        def rotate(delta):
            box=c.bounding_box()
            x=box['x']+box['width']*(.73 if delta>0 else .27)
            y=box['y']+.46*box['height']
            page.mouse.move(x,y)
            page.mouse.down()
            page.mouse.move(x-delta*box["width"]/280,y)
            page.mouse.up()
            page.wait_for_timeout(450)
        rotate(80)
        expect(page.locator("output")).to_contain_text('112°')
        snap("112")
        if "fast" not in sys.argv:
            rotate(-22)
            snap("90")
            rotate(-58)
            snap("front",True)
            rotate(-122)
            snap("270")
            rotate(-90)
            snap("180")
            rotate(-68)
            btn('Dach').click()
            page.locator('[data-group="roof"]').get_by_role('button',name='Cegła').click()
            page.locator('[data-group="profile"]').get_by_role('button',name='Dachówka').click()
            btn('Dodatki').click()
            btn('Bez tarasu').click()
            snap('tile',True)
            btn('Orzech').click()
            page.set_viewport_size(dict(width=390,height=844))
            snap('mobile',True)
            btn('2D').click()
            btn('Dom 360°').click()
            c.wait_for()
            page.goto("about:blank")
            page.goto("http://127.0.0.1:3100/konfigurator/master-120/#360",timeout=60000)
            c.wait_for()
            page.wait_for_load_state('networkidle')
            expect(page.locator('output')).to_contain_text('112°')
            snap("mobile-direct",True)
    finally:
        print("errors",errors[:2])
        browser.close()
    assert not errors
