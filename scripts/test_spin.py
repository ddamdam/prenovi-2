"""Verify that the exterior remains interactive while full frames are pending."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
import os

with sync_playwright() as pw:
    chrome = Path.home()/"AppData/Local/ms-playwright/chromium-1155/chrome-win/chrome.exe"
    browser = pw.chromium.launch(**({"executable_path":str(chrome)} if chrome.exists() else {}))
    for w,h in [(1440,880),(390,844)]:
        p = browser.new_page(viewport={"width":w,"height":h}, reduced_motion="reduce")
        requests, errors = [], []
        p.on("pageerror", lambda e: errors.append(str(e)))
        p.on("request", lambda r: requests.append(r.url) if "/turn/" in r.url else None)
        p.goto(os.getenv("PRENOVI_URL","http://127.0.0.1:3100")+"/konfigurator/master-120/#360",timeout=60000)
        c = p.locator('canvas[role=slider]').first
        expect(c).to_have_attribute("data-quality","full",timeout=30000)
        p.wait_for_function("performance.getEntriesByType('resource').filter(r=>r.name.includes('/turn/spin-')).length>=20")
        c.evaluate("""el => {
          window.spinFrames = new Set();
          window.overlay = false;
          new MutationObserver(() => {
            if (el.dataset.quality === 'motion') spinFrames.add(el.dataset.frame)
            if (getComputedStyle(el.parentElement,'::after').content.includes('Wczytuję')) window.overlay = true
          }).observe(el,{attributes:true})
        }""")
        requests.clear()
        box=c.bounding_box()
        x,y=box['x']+.86*box['width'],box['y']+.6*box['height']
        p.mouse.move(x,y)
        p.mouse.down()
        p.mouse.move(x-box['width']*.7,y,steps=40)
        p.mouse.up()
        expect(c).not_to_have_attribute("aria-busy","true",timeout=8000)
        expect(c).to_have_attribute("data-quality","full")
        assert int(c.get_attribute("data-frame"))*3 == int(c.get_attribute("aria-valuenow"))
        frames,overlay=p.evaluate("[spinFrames.size,window.overlay]")
        print(w, frames, 'motion frames,',len(requests),'requests, overlay:',overlay)
        assert not errors and not overlay and frames>5 and len(requests)<12
        p.get_by_role("button",name="Uruchom obrót").click()
        p.wait_for_timeout(700)
        expect(c).to_have_attribute("data-quality","motion")
        p.get_by_role("button",name="Zatrzymaj obrót").click()
        expect(c).to_have_attribute("data-quality","full")
        assert not p.evaluate("window.overlay")
        p.close()
    browser.close()
