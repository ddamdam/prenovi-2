from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=r'C:\Users\damia\AppData\Local\ms-playwright\chromium-1155\chrome-win\chrome.exe',args=['--enable-unsafe-swiftshader'])
 p=b.new_page(viewport=dict(width=1344,height=840),reduced_motion='no-preference')
 errors=[]
 p.set_default_timeout(12000)
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.on('response',lambda r:errors.append(str(r.status)+r.url) if r.status>=400 else None)

 def button(name):
  return p.get_by_role('button',name=name,exact=True).last
 p.goto('http://127.0.0.1:3100/konfigurator/master-120/',timeout=60000)
 button('Stolarka').click()
 p.locator('[data-group="entry"]').get_by_role('button',name='Dąb').click()
 p.wait_for_timeout(950)
 garden=p.locator('svg[data-shot="garden"]')
 def current():
  return float(garden.evaluate('e=>getComputedStyle(e).opacity'))
 assert current()==0
 button('Dalej · Dodatki').click()
 p.wait_for_timeout(350)
 assert current()==1
 assert p.locator('video, canvas[aria-hidden=true], [data-flying]').count()==0
 assert not any('photoOrbit' in r or '/film/gable.' in r or '/film/lawn.' in r for r in p.evaluate("performance.getEntriesByType('resource').map(e=>e.name)"))
 button('Stolarka').click()
 button('Przybliż wejście').click()
 p.wait_for_timeout(300)
 button('Dalej · Dodatki').click()
 p.wait_for_timeout(350)
 assert current()==1
 assert garden.evaluate("e=>getComputedStyle(e.closest('[data-entrance]')).transform")=='none'
 p.set_viewport_size(dict(width=390,height=844))
 button("Stolarka").click()
 p.wait_for_timeout(750)
 assert current()==0
 button("Dalej · Dodatki").click()
 p.wait_for_timeout(750)
 assert current()==1
 p.emulate_media(reduced_motion="reduce")
 button("Stolarka").click()
 assert current()==0
 button("Dalej · Dodatki").click()
 assert current()==1
 assert not errors,errors
 print("OK")
 b.close()

