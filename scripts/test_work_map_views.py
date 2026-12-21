from playwright.sync_api import sync_playwright
import json
from pathlib import Path
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=r'C:\Users\damia\AppData\Local\ms-playwright\chromium-1155\chrome-win\chrome.exe',args=['--enable-unsafe-swiftshader'])
 p=b.new_page(viewport=dict(width=1340,height=900),reduced_motion="reduce")
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.set_default_timeout(28000)
 base="http://127.0.0.1:3100/"
 def btn(n):return p.get_by_role("button",name=n,exact=True)
 def shot(n):
  p.wait_for_timeout(900)
  p.screenshot(type="jpeg",path="audyt/"+n+".jpg",quality=90)
  assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")
 def scroll(sel):
  p.locator(sel).evaluate('e=>e.scrollIntoView({block:"start",behavior:"instant"})')
 for k,v in json.loads(Path("app/content.json").read_text(encoding="utf-8")).items():
  if not k.startswith('realizacja/'):continue
  p.goto(base+k+'/',timeout=60000)
  tiles=p.locator('.workTile')
  assert tiles.count()==len(v['images'])
  if k.startswith('realizacja/warszawa_'):
   p.locator('.workTile img').first.evaluate("img=>img.decode()")
   p.wait_for_timeout(1200)
   shot('work-desktop')
   tiles.nth(4).click()
   p.get_by_role('dialog').wait_for()
   assert '5 / 9' in p.get_by_role('dialog').inner_text()
   p.keyboard.press('ArrowRight')
   assert '6 / 9' in p.get_by_role('dialog').inner_text()
   p.keyboard.press('Escape')
   p.set_viewport_size(dict(width=390,height=844))
   p.evaluate('window.scrollTo({top:0,behavior:"instant"})')
   shot('work-mobile')
  assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")
 print('Galleries OK',flush=True)
 p.set_viewport_size(dict(width=1340,height=900))
 p.goto(base+'laboratorium-dzialki.html',timeout=60000)
 p.wait_for_url('**/zakup-dzialki/#mapa')
 p.locator('#mapa .leaflet-container').wait_for()
 with p.expect_response('**/api/dzialki/',timeout=40000) as response:
  p.locator('#lookup').fill('143402_1.0009.44')
  p.locator('#lookup').press('Enter')
 print(response.value.status,response.value.text()[:145],flush=True)
 p.locator('[data-model]').first.wait_for()
 print('Example',p.locator('[data-model]').count(),flush=True)
 assert not p.locator('#mapa dialog input').count()
 shot('matches-list')
 p.set_viewport_size(dict(width=390,height=844))
 shot('matches-mobile')
 p.locator('#mapa [data-model]').nth(1).get_by_role('button').click()
 p.locator('#mapa dialog canvas').wait_for()
 shot('matches-map')
 btn('Wróć do mapy').click()
 print('Map OK',flush=True)
 p.set_viewport_size(dict(width=1300,height=810))
 p.goto(base+'konfigurator/prenovi-113/',timeout=60000)
 btn("Ogród").click()
 for n in ["Klinkier","Dach","Brąz","Stolarka","Dodatki","Orzech"]:
  if n=='Brąz':p.locator('[data-group="roof"]').get_by_role('button',name=n).click()
  else:btn(n).click()
  assert btn("Ogród").get_attribute('aria-pressed')=='true', n
 btn("Bok").click()
 btn("Elewacja").click()
 p.get_by_role('button',name='Jasna cegła i dąb').click()
 assert btn('Bok').get_attribute('aria-pressed')=='true'
 btn('Skos').click()
 btn('Piasek').click()
 assert btn('Skos').get_attribute('aria-pressed')=='true'
 btn('Pokaż moje zmiany od frontu').click()
 assert btn('Front').get_attribute('aria-pressed')=='true'
 print('Views OK',errors)
 assert not errors,errors
 b.close()
