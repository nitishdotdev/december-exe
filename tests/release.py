"""Run against a local static server using Python Playwright and Chromium."""
from playwright.sync_api import sync_playwright
from PIL import Image
import sys
base = sys.argv[1].rstrip('/') + '/'
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    page = browser.new_page(timezone_id='Asia/Kolkata')
    if sys.argv[1].startswith("https://"):
        from cloud import verified_route
        verified_route(page, sys.argv[1])
    page.set_default_timeout(4500)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('response', lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.goto(base)
    for w in (320,360,375,390,414,430,768,1024,1280,1440,1920):
        page.set_viewport_size(dict(width=w,height=844 if w<768 else 900))
        page.wait_for_timeout(100)
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),w
    page.set_viewport_size(dict(width=320,height=660))
    for kind, greeting in [('christmas','Merry Christmas'), ('newyear','Welcome to 2027')]:
        page.click('#magic')
        page.click('[data-film='+kind+']')
        page.evaluate('window.real=Date.now;Date.now=()=>real()+16000')
        page.wait_for_function("s=>document.querySelector('.film-copy').textContent.includes(s)",arg=greeting)
        page.click('#exit-film')
        page.evaluate('Date.now=real')
        with page.expect_download() as out:
            page.click('[data-target='+kind+'] [data-action=ics]')
        assert 'BEGIN:VEVENT' in out.value.path().read_text()
        page.click('#wishes')
        page.select_option('[name=day]',kind)
        page.select_option('[name=language]',index=1)
        page.fill('[name=sender]','<img src=x>')
        page.fill('textarea','दिल से नमस्ते ❤️')
        page.click('#wish-close + h2 ~ form button')
        for selector,h in [('#story',1920),('#square',1080)]:
            with page.expect_download() as download:
                page.click(selector)
            assert Image.open(download.value.path()).size == (1080,h)
        page.evaluate("Object.defineProperty(navigator,'clipboard',{value:null,configurable:true})")
        page.click('#wish-link')
        url=page.locator('textarea').input_value()
        page.click('#wish-close')
        page.goto(url)
        page.click('#unwrap')
        assert '<img src=x>' in page.locator('dialog[open] canvas').get_attribute('aria-label')
        page.keyboard.press('Escape')
    for payload in ['!', 'a'*2500]:
        page.goto(base+'#wish='+payload)
        page.wait_for_selector('dialog[open] form')
        page.keyboard.press('Escape')
    for day,key in [('2026-12-25','christmas'),('2027-01-01','newyear')]:
        page.goto(base)
        page.evaluate("""day=>{window.target=+new Date(day+'T00:00:00'); Date.now=()=>target-5000}""",day)
        page.wait_for_selector('#midnight-film[open]')
        page.evaluate('Date.now=()=>target+6000')
        page.wait_for_selector('[data-target='+key+'].unlocked')
        page.wait_for_selector('.film-copy:not(:empty)')
        page.click('#exit-film')
    assert not errors,errors
    print('Responsive widths, two previews, calendar, greeting exports, malicious inputs and automatic triggers passed.')
