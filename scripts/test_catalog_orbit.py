"""Smoke-test all real WebGL views on the local dev server."""
from playwright.sync_api import sync_playwright
import sys
slugs = sys.argv[1:] or "prenovi-87 prenovi-113 prenovi-156 master-160k prenovi-102 prenovi-130 prenovi-160 prenovi-166 prenovi-180 master-120".split()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=r'C:\Users\damia\AppData\Local\ms-playwright\chromium-1155\chrome-win\chrome.exe',args=['--enable-unsafe-swiftshader'])
    failures=[]
    for slug in slugs:
        p=browser.new_page(viewport=dict(width=1480,height=892),reduced_motion="reduce")
        errors=[]
        p.on("pageerror",lambda e: errors.append(str(e)))
        p.on("console",lambda m: errors.append(m.text[:900]) if m.type=="error" else None)
        try:
            p.goto('http://127.0.0.1:3100/konfigurator/'+slug+'/#360',wait_until="load",timeout=70000)
            c=p.locator('canvas[tabindex="0"]')
            c.wait_for(timeout=40000)
            p.wait_for_load_state('networkidle',timeout=40000)
            p.wait_for_timeout(1200)
            if p.locator("dialog[open]").count(): p.keyboard.press('Escape')
            p.wait_for_timeout(650)
            c.screenshot(path='audyt/orbit-'+slug+'.png',timeout=45000)
            print(slug,p.locator("output").inner_text(),errors[:1],flush=True)
            if errors: failures.append(slug)
        except Exception as e:
            print(slug,str(e)[:250],errors[:1],flush=True)
            failures.append(slug)
            p.screenshot(path='audyt/orbit-error-'+slug+'.png')
        finally: p.close()
    browser.close()
    assert not failures, failures
