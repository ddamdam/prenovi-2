"""Verify mobile layout, network failure and short room switches."""
from playwright.sync_api import sync_playwright,expect

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=r'C:\Users\damia\AppData\Local\ms-playwright\chromium-1155\chrome-win\chrome.exe',args=['--enable-unsafe-swiftshader'])
    p = browser.new_page(viewport=dict(width=320,height=660), has_touch=True, is_mobile=True)
    errors = []
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.route('**/panorama/7-3.webp', lambda route: route.abort())
    p.goto('http://127.0.0.1:3100/konfigurator/master-120/#spacer',timeout=90000)
    d = p.locator('dialog[open]')
    def wait_for(view):
        expect(d.locator("canvas")).to_have_attribute("data-view",view,timeout=40000)
    wait_for('panorama-0')
    for w,h in [(320,660),(667,375),(844,390),(1024,768),(1536,864)]:
        p.set_viewport_size(dict(width=w,height=h))
        p.wait_for_timeout(300)
        p.screenshot(path=f'audyt/tour-view-{w}.jpg',type='jpeg',quality=90)
        boxes = [b.bounding_box() for b in d.get_by_role('group',name='Tryb prezentacji').get_by_role('button').all()]
        close = d.get_by_role('button',name='Zamknij prezentację').bounding_box()
        print(w, boxes[-1],close)
        assert boxes[0]['x']>=0 and boxes[-1]['x']+boxes[-1]['width']<=close['x']+1
    nav = d.get_by_role('group',name='Przejdź do pomieszczenia')
    nav.evaluate('el=>[1,2,1,7].forEach(i=>el.children[i].click())')
    wait_for('error')
    expect(d.get_by_role('alert')).to_contain_text("Nie udało się wczytać panoramy.")
    p.unroute('**/panorama/7-3.webp')
    d.get_by_role('button',name="Spróbuj ponownie").click()
    wait_for('panorama-7')
    nav.get_by_role('button',name='Salon',exact=True).click()
    wait_for('panorama-0')
    assert not errors,errors
    browser.close()
