"""Exercise the local two-step lead forms on Chromium desktop and mobile."""

import os
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


BASE = "http://127.0.0.1:3100"
CHROME = Path.home() / "AppData/Local/ms-playwright/chromium-1155/chrome-win/chrome.exe"


def button(area, name):
    return area.get_by_role("button", name=name, exact=True)


def snapshot(page, section, label):
    page.evaluate("document.fonts.ready")
    section.locator("form").evaluate("s => s.scrollIntoView({block:'center', behavior:'instant'})")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    if page.viewport_size["width"] < 760:
        section.locator("form").screenshot(path=f"audyt/lead-{label}.jpg", type="jpeg", quality=94, animations="disabled")
        return
    page.screenshot(path=f"audyt/lead-{label}.jpg", type="jpeg", quality=94, animations="disabled")


def exercise(browser, mobile):
    label = "mobile" if mobile else "desktop"
    page = browser.new_page(
        viewport=dict(width=390, height=844) if mobile else dict(width=1340, height=900),
        is_mobile=mobile, has_touch=mobile, reduced_motion="reduce",
    )
    page.set_default_timeout(12000)
    errors = []
    leaked = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("request", lambda r: leaked.append(r.url) if "lead-test" in (r.url + (r.post_data or "")) else None)
    page.goto(BASE + "/zakup-dzialki/#pomoc", wait_until="domcontentloaded", timeout=60000)
    plot=page.locator("#pomoc")
    preview=button(plot,"Podgląd wiadomości")
    preview.click()
    expect(plot.get_by_role("alert")).to_be_visible()
    plot.locator('[name="given-name"]').fill('Anna')
    plot.locator('[type="email"]').fill("lead-test@example.com")
    plot.locator('[type="tel"]').fill("123")
    preview.click()
    expect(plot.get_by_role("alert")).to_contain_text("9 cyfr")
    plot.locator('[type="tel"]').fill("500123456")
    snapshot(page,plot,label+"-advice")
    preview.click()
    expect(plot).to_contain_text("lead-test@example.com")
    button(plot,"Edytuj dane").click()
    expect(plot.locator('[type="tel"]')).to_have_value("500123456")
    if not mobile:
        # Keep the integration test independent of the external land register.
        if not os.getenv("LEAD_LIVE_PARCEL"):
            parcel_data = dict(id="143402_1.0009.44", no="44", town="Marki", region="Mazowieckie",
                               rings=[[[640000, 490000], [640040, 490000], [640040, 490040],
                                       [640000, 490040], [640000, 490000]]])
            page.route("**/api/dzialki/", lambda route: route.fulfill(json={"parcel": parcel_data}))
        page.goto(BASE + "/zakup-dzialki/#mapa", wait_until="domcontentloaded", timeout=60000)
        area = page.locator("#mapa")
        area.locator(".leaflet-container").wait_for(timeout=30000)
        with page.expect_response("**/api/dzialki/", timeout=30000) as response:
            area.locator('#lookup').fill('143402_1.0009.44')
            area.locator('#lookup').press('Enter')
        assert response.value.ok, response.value.text()
        expect(area.locator('[data-model]').first).to_be_visible()
        button(area, "Wybierz STARTER 102").click()
        expect(area.locator("dialog canvas")).to_be_visible(timeout=20000)
        expect(area.locator("dialog form")).to_have_count(1)
        button(area, "Wróć do mapy").click()
        expect(plot).to_contain_text("STARTER 102")
        expect(plot).to_contain_text("143402_1.0009.44")
    assert not errors, errors
    assert not leaked, leaked
    print(label, "OK", flush=True)
    page.close()


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path=os.getenv("CHROMIUM_EXECUTABLE") or (str(CHROME) if CHROME.is_file() else None),
            args=["--enable-unsafe-swiftshader"],
        )
        for mobile in (True, False):
            exercise(browser, mobile)
        browser.close()
