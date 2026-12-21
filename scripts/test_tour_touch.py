from playwright.sync_api import sync_playwright,expect
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=r'C:\Users\damia\AppData\Local\ms-playwright\chromium-1155\chrome-win\chrome.exe',args=['--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport=dict(width=360,height=768),has_touch=True,is_mobile=True)
    page.set_default_timeout(45000)
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.goto('http://127.0.0.1:3100/master-120/#rzuty',timeout=90000)
    page.get_by_role('link',name="Zobacz wnętrze 3D").tap()
    d=page.locator('dialog[open]')
    def tap(name):
        page.get_by_role('button',name=name,exact=True).first.tap()
    def photo():
        page.wait_for_timeout(650)
        return d.locator("canvas").screenshot()
    d.get_by_role('button',name='Przybliż').wait_for()
    page.wait_for_timeout(1000)
    before=photo()
    tap('Przybliż')
    assert photo()!=before,'touch zoom'
    d.locator("canvas").tap(position={'x':145,'y':445})
    d.get_by_role('button',name='Minimapa').wait_for()
    tap('Minimapa')
    d.get_by_role('group',name='Minimapa domu').get_by_role('button',name='Salon',exact=True).tap()
    expect(d.locator("canvas")).to_have_attribute("data-view","panorama-0",timeout=30000)
    tap('Przejdź do · Kuchnia')
    expect(d.locator("canvas")).to_have_attribute("data-view","panorama-1",timeout=30000)
    tap('Dom 360°')
    page.wait_for_timeout(1250)
    slide=page.get_by_role('slider',name='Obrót MASTER 120')
    def angle(): return int(slide.get_attribute('aria-valuenow'))
    start=angle()
    box=slide.bounding_box()
    assert 0 <= box['y'] and box['y']+box['height'] < 768, box
    print(box,flush=True)
    page.screenshot(path='audyt/tour-touch.jpg',type='jpeg',quality=90)
    page.mouse.move(box['x']+box['width']*.75,box['y']+box['height']*.5)
    page.mouse.down()
    page.mouse.move(box['x']+box['width']*.25,box['y']+box['height']*.5,steps=9)
    page.mouse.up()
    page.wait_for_timeout(200)
    assert start!=angle(),'drag orbit'
    tap('Uruchom obrót')
    start=angle()
    page.wait_for_timeout(1000)
    tap('Zatrzymaj obrót')
    assert start!=angle(),'autoplay'
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    page.screenshot(path='audyt/tour-touch.jpg',type='jpeg',quality=90)
    tap('2D')
    expect(page.get_by_role('button',name='Front',exact=True)).to_be_visible()
    assert not errors,errors
    print('OK mobile, plan, walk, orbit')
    browser.close()
