from playwright.sync_api import sync_playwright,expect
from pathlib import Path

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=str(Path.home() / "AppData/Local/ms-playwright/chromium-1155/chrome-win/chrome.exe"),args=["--enable-unsafe-swiftshader"])
    p = browser.new_page(viewport=dict(width=1480,height=885),reduced_motion="reduce")
    p.set_default_timeout(60000)
    p.goto("http://127.0.0.1:3100/konfigurator/master-120/#spacer/spizarnia",timeout=90000)
    d=p.locator("dialog[open]")
    expect(d.locator("canvas")).to_have_attribute("data-view","panorama-10",timeout=60000)
    nav=d.get_by_role("group",name="Przejdź do pomieszczenia")
    buttons=nav.get_by_role("button")
    def style(b):
        return b.evaluate("""b=>{const s=getComputedStyle(b),r=b.getBoundingClientRect();
        return [s.backgroundSize,s.backgroundPosition,s.backgroundImage,r.width,r.height]}""")
    for w in [1480,935,600]:
        p.set_viewport_size(dict(width=w,height=885))
        p.mouse.move(60,160)
        p.wait_for_timeout(200)
        for i in [3,0,1,2,4,5,6,7,8,9,10,11]:
            b=buttons.nth(i)
            before=style(b)
            b.hover()
            after=style(b)
            if i==3:
                print(w,before,after,flush=True)
                p.screenshot(path=f"audyt/hover-{w}.jpg",type="jpeg",quality=90)
            assert before==after and after[0]=="cover",(w,i,before,after)
            assert buttons.nth(10).get_attribute("aria-pressed")=="true"
            if i!=10:
                label=nav.locator("..").locator("span").first
                expect(label).to_have_text(b.get_attribute("aria-label"),timeout=2000)
                region=label.bounding_box()
                thumb=b.bounding_box()
                assert region["x"]>=0 and region["x"]+region["width"]<=w
                assert abs(region["x"]+region["width"]/2-thumb["x"]-thumb["width"]/2)<65
        print("OK",w)
    browser.close()
