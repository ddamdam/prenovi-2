from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=r'C:\Users\damia\AppData\Local\ms-playwright\chromium-1155\chrome-win\chrome.exe')
    p=browser.new_page(viewport=dict(width=390,height=844),is_mobile=True,has_touch=True)
    p.on('console', lambda e:print(e.text[-2300:]) if e.type=='error' else None)
    for path in sorted(Path('public').glob('*-0.pdf')):
        slug=path.name[:-6]
        if slug=='usterki': continue
        p.goto(f'http://127.0.0.1:3100/{slug}/#informacje',timeout=45000,wait_until='domcontentloaded')
        p.wait_for_selector('#informacje')
        p.wait_for_function('document.querySelector("form button[type=submit]:enabled")')
        box=p.locator('#informacje')
        assert box.locator('dl').first.locator('dt').count()==5
        assert box.locator('details').count()==4
        assert box.evaluate('e=>e.scrollWidth<=e.clientWidth')
        assert Path(f'public/{slug}-1.pdf').is_file()
        print('ok',slug)
    browser.close()
