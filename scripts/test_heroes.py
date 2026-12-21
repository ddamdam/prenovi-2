from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import sys
base="http://127.0.0.1:3100/"
out=Path("audyt/hero")
out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=r'C:\Users\damia\AppData\Local\ms-playwright\chromium-1155\chrome-win\chrome.exe')
    p=b.new_page(viewport=dict(width=1440,height=900),reduced_motion="reduce")
    p.set_default_timeout(20000)
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.on('console',lambda msg:print(msg.text[-700:]) if msg.type=='error' else None)
    def visit(path):
        p.goto(base+path,wait_until='domcontentloaded',timeout=65000)
        p.wait_for_function('document.querySelector("form button[type=submit]:enabled")',timeout=45000)
        p.evaluate("document.fonts.ready")
    def shot(i):
        s=p.locator('main > section').first
        for w,h in [(1440,900),(1024,768),(390,844),(320,680)]:
            p.set_viewport_size(dict(width=w,height=h))
            p.evaluate("window.scrollTo({top:0,behavior:'instant'})")
            p.wait_for_timeout(160)
            s.evaluate("el=>Promise.all([...el.querySelectorAll('img')].map(img=>img.decode()))")
            assert p.evaluate("document.documentElement.scrollWidth<=innerWidth"),(w,i)
            if w in [1440,390]:
                p.screenshot(type="jpeg",quality=92,path=str(out/f'{i}-{w}.jpg'))
            print(i,w,s.bounding_box()['height'],s.locator('h1').inner_text().replace('\n',' '),flush=True)
    for i in [int(a) for a in sys.argv[1:]] or range(1,6):
        p.set_viewport_size(dict(width=1440,height=900))
        visit(f'hero/{i}/')
        shot(i)
    assert not errors,errors
    b.close()
