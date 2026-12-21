"""Capture room thumbnails. The overhead plan comes from the Unreal section."""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
out=Path('public/master-120/rooms')
out.mkdir(exist_ok=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=r'C:\Users\damia\AppData\Local\ms-playwright\chromium-1155\chrome-win\chrome.exe',args=['--enable-unsafe-swiftshader'])
    p=browser.new_page(viewport=dict(width=1280,height=820),reduced_motion="reduce")
    p.goto('http://127.0.0.1:3100/konfigurator/master-120/#spacer',timeout=75000)
    d=p.locator('dialog[open]')
    p.add_style_tag(content="""dialog[open]{width:1200px!important;height:780px!important}
    dialog[open] canvas{position:fixed;inset:0;width:250px!important;height:250px!important;z-index:100!important}
    dialog[open] canvas ~ *{visibility:hidden!important}""")
    d.locator('[aria-label="Minimapa"]').wait_for(state="attached",timeout=60000)
    p.wait_for_load_state('networkidle',timeout=45000)
    p.wait_for_timeout(1500)
    assets={}
    for i in range(12):
        d.locator('[aria-label="Przejdź do pomieszczenia"] button').nth(i).evaluate('el=>el.click()')
        expect(d.locator("canvas")).to_have_attribute("data-view",f"panorama-{i}",timeout=30000)
        p.wait_for_timeout(500)
        img=d.locator('canvas').screenshot(type='jpeg',quality=87)
        assets[f'{i}.jpg']=img
        assert len(img)>3500
        print(i,flush=True)
    browser.close()
    for filename,img in assets.items():
        (out/filename).write_bytes(img)
