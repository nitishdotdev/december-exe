from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for w,h in [(320,568),(390,844),(1440,900)]:
  t=b.new_page(viewport=dict(width=w,height=h))
  c=t.context.new_cdp_session(t)
  c.send('Network.enable')
  c.send('Network.emulateNetworkConditions',dict(offline=False,latency=90,downloadThroughput=500000,uploadThroughput=100000))
  t.add_init_script("""window.lcp=window.cls=0; new PerformanceObserver(l=>l.getEntries().forEach(e=>window.lcp=e.startTime)).observe({type:'largest-contentful-paint',buffered:true});new PerformanceObserver(l=>l.getEntries().forEach(e=>{if(!e.hadRecentInput)window.cls+=e.value})).observe({type:'layout-shift',buffered:true})""")
  t.goto('http://localhost:8100/')
  t.wait_for_timeout(600)
  print(w,t.evaluate('[lcp,cls,performance.getEntriesByType("resource").reduce((s,e)=>s+e.transferSize,0)]'))
  t.screenshot(path='/tmp/review'+str(w)+'.png')
  t.click('#magic')
  t.select_option('#density','heavy')
  t.click('#sample-scene')
  assert t.get_attribute('body','data-snow')=='heavy'
  assert t.get_attribute('body','data-preview').startswith('2026-12-24')
  t.click('#exit-scene')
  assert t.get_attribute('body','data-snow')=='normal'
  t.click('#motion')
  assert 'paused' in t.get_attribute('body','class')
  t.close()
