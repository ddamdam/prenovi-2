"""Exercise the parcel lookup paths without relying on live UUG/ULDK data."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect


with sync_playwright() as pw:
    chrome = Path.home() / "AppData/Local/ms-playwright/chromium-1155/chrome-win/chrome.exe"
    browser = pw.chromium.launch(executable_path=chrome if chrome.exists() else None)
    page = browser.new_page(reduced_motion="reduce")
    calls = []
    pending = []

    def server(route):
        query = route.request.post_data_json.get("query", "")
        if query.endswith(".41"):
            route.fulfill(status=404, json={"error": "Brak wyniku."})
        elif query.endswith(".42"):
            pending.append(route)
        else:
            route.fulfill(status=503, json={"error": "Unavailable"})

    def gugik(route):
        calls.append(route.request.url)
        headers = {"Access-Control-Allow-Origin": "*"}
        if "GetAddress" in route.request.url:
            place = dict(city="Marki", street="Andersa", number="1", x=21.11, y=52.34)
            route.fulfill(headers=headers, json={"results": {"1": place}})
        elif "GetParcelByXY" in route.request.url or "GetParcelById" in route.request.url:
            no = "42" if ".42&" in route.request.url else "44"
            route.fulfill(headers=headers, body=(
                f"0\n143402_1.0009.{no}|Marki|01-09|{no}|wołomiński|SRID=2180;"
                "POLYGON((643511 500736,643563 500712,643545 500669,643492 500692,643511 500736))"
            ))
        else:
            route.abort()

    page.route("**/api/dzialki/", server)
    page.route("https://uldk.gugik.gov.pl/**", gugik)
    page.route("https://services.gugik.gov.pl/uug/**", gugik)
    page.goto("http://127.0.0.1:3100/projekty/#dzialka", wait_until="domcontentloaded")
    section = page.locator("#mapa")
    section.locator(".leaflet-container").wait_for()
    field = section.locator("#lookup")
    dialog = section.locator("dialog[open]")

    def search(query):
        field.fill(query)
        field.press("Enter")

    search("143402_1.0009.41")
    expect(section).to_contain_text("Brak wyniku.")
    page.wait_for_timeout(1400)
    assert not calls, calls
    search("143402_1.0009.42")
    expect(dialog).to_contain_text("działka 42")
    assert len(calls) == 1 and len(pending) == 1
    pending.pop().abort()
    page.keyboard.press("Escape")
    expect(dialog).to_have_count(0)
    search("Marki, Andersa 1")
    expect(dialog).to_contain_text("działka 44")
    assert len(calls) == 3 and "GetAddress" in calls[1] and "GetParcelByXY" in calls[2]
    browser.close()
    print("OK: no retry on 404, delayed fallback, address and point on 503")
