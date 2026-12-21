"""Verify the MASTER 120 floor plan on desktop and a touch phone."""
import math
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


URL = "http://127.0.0.1:3100/konfigurator/master-120/"
CHROME = Path.home() / "AppData/Local/ms-playwright/chromium-1155/chrome-win/chrome.exe"


def rotate(page, canvas, mobile):
    # Begin on the canvas itself, away from room buttons and the toolbar.
    start = canvas.evaluate("""el => {
        const r = el.getBoundingClientRect();
        for (const v of [.45, .55, .35, .65]) {
            for (const u of [.25, .31, .19, .13]) {
                const x = Math.round(r.x + u * r.width);
                const y = Math.round(r.y + v * r.height);
                if (document.elementFromPoint(x, y) === el) return [x, y];
            }
        }
    }""")
    assert start, "No exposed area on the plan canvas"
    x, y = start
    if mobile:
        client = page.context.new_cdp_session(page)
        try:
            for step in range(13):
                client.send("Input.dispatchTouchEvent", {
                    "type": "touchMove" if step else "touchStart",
                    "touchPoints": [{"x": x + 10 * step, "y": y}],
                })
            client.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
        finally:
            client.detach()
    else:
        page.mouse.move(x, y)
        page.mouse.down()
        page.mouse.move(x + 120, y, steps=12)
        page.mouse.up()


def check(browser, width, height, mobile):
    page = browser.new_page(viewport=dict(width=width, height=height),
                            is_mobile=mobile, has_touch=mobile, reduced_motion="reduce")
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.set_default_timeout(35000)
    page.goto(URL + "#wnetrze", timeout=90000)
    dialog = page.locator("dialog[open]")
    canvas = dialog.locator("canvas")
    points = dialog.get_by_role("group", name="Pomieszczenia na rzucie")
    expect(canvas).to_have_attribute("data-view", "plan", timeout=35000)
    expect(points.get_by_role("button")).to_have_count(12, timeout=30000)

    def vector():
        # Sample both points in one frame, even when the GPU is busy.
        return points.evaluate("""group => {
            const center = label => {
                const r = group.querySelector('button[aria-label="' + label + '"]').getBoundingClientRect();
                return [r.x + r.width / 2, r.y + r.height / 2];
            };
            const [x, y] = center("Salon");
            const [a, b] = center("Sypialnia 1");
            return [x - a, y - b];
        }""")

    def activate(parent, label):
        button = parent.get_by_role("button", name=label, exact=True)
        if mobile:
            button.tap()
        else:
            button.click()

    page.wait_for_timeout(900)
    left = dialog.get_by_role("button", name="Obróć w lewo", exact=True).bounding_box()
    right = dialog.get_by_role("button", name="Przywróć widok", exact=True).bounding_box()
    assert 0 <= left["x"] < right["x"] <= width - right["width"]
    assert abs(left["x"] + right["x"] + right["width"] - width) < 2
    page.screenshot(path=f"audyt/plan-new-{width}.jpg", type="jpeg", quality=94)
    before = vector()
    rotate(page, canvas, mobile)
    page.wait_for_timeout(550)
    after = vector()
    initial, rotated = math.hypot(*before), math.hypot(*after)
    print(f"{width}px: {initial:.2f} → {rotated:.2f} px after rotation", flush=True)
    assert initial > 0 and math.dist(before, after) > .10 * initial, (before, after)
    assert abs(rotated / initial - 1) <= .01, (initial, rotated)
    activate(dialog, "Przybliż")
    page.wait_for_timeout(500)
    enlarged = math.hypot(*vector())
    assert enlarged > rotated * 1.01, (rotated, enlarged)
    activate(dialog, "Oddal")
    page.wait_for_timeout(500)
    reduced = math.hypot(*vector())
    assert reduced < enlarged * .99, (enlarged, reduced)
    print(f"{width}px zoom: {rotated:.2f} → {enlarged:.2f} → {reduced:.2f} px", flush=True)
    activate(points, "Salon")
    expect(canvas).to_have_attribute("data-view", "panorama-0", timeout=30000)
    if mobile:
        activate(dialog, "Minimapa")
    mini = dialog.get_by_role("group", name="Minimapa domu")
    cells = mini.locator('button:has(> span)')
    expect(cells).to_have_count(12)
    assert cells.evaluate_all("""buttons => buttons.every(button => {
        const r = button.getBoundingClientRect();
        const pin = button.querySelector('span').getBoundingClientRect();
        return Math.abs(pin.x + pin.width/2 - r.x - r.width/2) < 1 &&
               Math.abs(pin.y + pin.height/2 - r.y - r.height/2) < 1;
    })""")
    activate(mini, "Kuchnia")
    expect(canvas).to_have_attribute("data-view", "panorama-1", timeout=30000)
    page.goto(URL + "#spacer/pralnia")
    expect(canvas).to_have_attribute("data-view", "panorama-11", timeout=30000)
    if not mobile:
        page.wait_for_timeout(500)
        page.screenshot(path="audyt/pralnia-new.jpg", type="jpeg", quality=94)
    assert not errors, errors
    page.close()


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=str(CHROME) if CHROME.exists() else None,
                                     args=["--enable-unsafe-swiftshader"])
        try:
            check(browser, 1440, 900, False)
            check(browser, 390, 844, True)
        finally:
            browser.close()
