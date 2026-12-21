from playwright.sync_api import sync_playwright,expect

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=r'C:\Users\damia\AppData\Local\ms-playwright\chromium-1155\chrome-win\chrome.exe',args=['--enable-unsafe-swiftshader'])
    p = browser.new_page(viewport=dict(width=1280,height=800))
    p.goto('http://127.0.0.1:3100/konfigurator/master-120/#spacer',timeout=90000)
    canvas = p.locator('dialog[open] canvas')
    expect(canvas).to_have_attribute('data-view','panorama-0',timeout=45000)
    def capture(name):
        p.wait_for_timeout(450)
        return p.screenshot(path='audyt/tour-'+name+'.jpg',type='jpeg',quality=90)
    first = capture('initial')
    for i, (dx, dy) in enumerate([(180,0),(175,180),(250,-440),(430,240)]):
        p.mouse.move(495,485)
        p.mouse.down()
        p.mouse.move(495+dx,485+dy,steps=6)
        p.mouse.up()
        assert capture('drag'+str(i)) != first
    p.get_by_role('button',name='Przywróć widok').click()
    expect(p.get_by_role("button",name="Przejdź do · Kuchnia")).to_be_visible()
    browser.close()
