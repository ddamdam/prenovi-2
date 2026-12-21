"""Run against the local Next server. Verify live renders, including the flat roof."""
from pathlib import Path
import os
import sys
from playwright.sync_api import sync_playwright

base = os.environ.get("PRENOVI_URL", "http://127.0.0.1:3100")
chrome = Path.home() / "AppData/Local/ms-playwright/chromium-1155/chrome-win/chrome.exe"
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=str(chrome) if chrome.exists() else None,
                                 args=["--enable-unsafe-swiftshader"])
    page = browser.new_page(reduced_motion="reduce")
    page.set_default_timeout(16000)
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)

    def button(label):
        return page.get_by_role("button", name=label, exact=True).last

    def snapshot(label):
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.screenshot(path=f"audyt/preview-{model}-{label}.png")

    def options(group):
        choices = page.locator(f'[data-group="{group}"] button')
        assert choices.count() == (2 if group == "profile" else 3), (model, group)
        seen = set()
        for option in choices.all():
            option.click()
            assert option.get_attribute("aria-pressed") == "true"
            current = page.locator('svg[role="img"][data-shot]')
            page.wait_for_timeout(175)
            image = current.screenshot()
            if image in seen:
                page.screenshot(path=f"audyt/preview-{model}-problem.png")
            assert image not in seen, (model, group, option.inner_text())
            seen.add(image)

    for model in sys.argv[1:] or "87 102 113 130 156 160 k 166 180 120".split():
        slug = {"k":"master-160k/", "120":"master-120/"}.get(model,f"prenovi-{model}/")
        page.set_viewport_size(dict(width=1350,height=850))
        page.goto(base+"/konfigurator/"+slug,wait_until="domcontentloaded",timeout=60000)
        page.wait_for_function("performance.getEntriesByType('resource').filter(r=>r.name.includes('/cinema/') || r.name.includes('/film/')).length>=6")
        assert page.locator("output").count()==0
        page.wait_for_timeout(250)
        snapshot("front")
        options("plaster")
        options("cladding")
        button("Dach").click()
        if model in ["113","166"]:
            assert button("Bok").get_attribute("aria-pressed") == "true"
        options("roof")
        if model != "160":
            options("profile")
        else:
            assert not page.locator('[data-group="profile"]').count()
        options("gutter")
        button("Cegła").click()
        snapshot("roof")
        button("Stolarka").click()
        options("frames")
        options("entry")
        snapshot("changed")
        button("Przybliż wejście").click()
        button("Dodatki").click()
        assert button("Ogród").get_attribute("aria-pressed")=="true"
        options("deck")
        button("Orzech").click()
        snapshot("garden")
        button("Podsumowanie i wycena").click()
        page.set_viewport_size(dict(width=390,height=844))
        snapshot("mobile")
        button("Powiększ wizualizację").click()
        page.locator("dialog[open]").wait_for()
        button("Pokaż cały kadr").click()
        button("Zamknij wizualizację").click()
        button("Resetuj").click()
        page.set_viewport_size(dict(width=320,height=700))
        snapshot("narrow")
        assert button("Dom 360°").bounding_box()["x"] < 320
        if model in ["87","113","k"]:
            button("Piasek").click()
            button("Dom 360°").click()
            page.wait_for_selector("output")
            button("2D").click()
            assert button("Piasek").get_attribute("aria-pressed") == "true"
        assert not errors, errors[:2]
        print(model,"OK",flush=True)
    browser.close()
