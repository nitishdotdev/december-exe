"""Run with python tests/music.py http://localhost:8717 after starting the static site."""
import sys
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path="/usr/bin/chromium", args=["--no-sandbox"])
    page = browser.new_page()
    if sys.argv[1].startswith("https://"):
        from cloud import verified_route
        verified_route(page, sys.argv[1])
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(sys.argv[1])
    page.set_default_timeout(6000)

    def click(selector):
        page.locator(selector).evaluate("el => el.click()")

    def playing(title):
        page.wait_for_function("""title =>
            document.querySelector('#np-title').textContent.includes(title)
            && document.querySelector('#time').textContent.startsWith('0:01')""", arg=title)

    click("#play")
    playing("Taare Jaage")
    click("#next")
    playing("Snow on the Sill")
    page.locator("#seek").evaluate("""el => {
        el.value = 50;
        el.dispatchEvent(new Event('change'))
    }""")
    page.wait_for_function("document.querySelector('#time').textContent.startsWith('0:25')")
    click("#play")
    paused = page.locator("#time").inner_text()
    page.wait_for_timeout(1200)
    assert paused == page.locator("#time").inner_text()
    click("#play")
    click(".station[data-index='5']")
    playing("Dhundh")
    click(".station[data-index='0']")
    playing("Taare Jaage")
    page.route("**/*.mp3", lambda route: route.abort())
    page.reload()
    click("#play")
    playing("Late Train")
    assert "unavailable" in page.locator("#radio-status").inner_text()
    assert not errors, errors
    browser.close()
