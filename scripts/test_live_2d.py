from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=r'C:\Users\damia\AppData\Local\ms-playwright\chromium-1155\chrome-win\chrome.exe',args=['--enable-unsafe-swiftshader'])
 p=b.new_page(viewport=dict(width=1350,height=850),reduced_motion='reduce')
 errors=[]
 p.set_default_timeout(12000)
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.on('response',lambda r:errors.append(str(r.status)+r.url) if r.status>=400 else None)
 def snap(name):
  p.wait_for_timeout(480)
  p.screenshot(path='audyt/film-'+name+'.jpg',type='jpeg',quality=94)
  assert p.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
 def button(name):
  p.get_by_role('button',name=name,exact=True).last.click()
 def setopt(group,val):
  p.locator('[data-group="'+group+'"]').get_by_role('button',name=val,exact=True).click()
 def summary():
  button('Podsumowanie i wycena')
  p.get_by_role('button',name='Powiększ wizualizację').wait_for()
 p.goto('http://127.0.0.1:3100/konfigurator/master-120/',timeout=60000)
 p.get_by_role('button',name='Powiększ wizualizację').wait_for()
 assert p.locator('output').count()==0
 def check(group,values):
  seen=set()
  for v in values:
   setopt(group,v)
   p.wait_for_timeout(160)
   screen=p.locator('svg[role="img"][aria-label^="MASTER 120"]').screenshot()
   assert screen not in seen,(group,v)
   seen.add(screen)
  print(group,len(seen),flush=True)
 snap('live')
 p.get_by_role('button',name='Galeria').first.click()
 button('Zamknij galerię')
 check('plaster',['Biel','Szary','Piasek'])
 check('cladding',['HPL · dąb','Tynk','Klinkier'])
 button('Dalej · Dach')
 check('profile',['Blacha na rąbek','Dachówka'])
 check('roof',['Grafit','Brąz','Cegła'])
 check('gutter',['Grafit','Brąz','Srebro'])
 snap('live-roof')
 button('Ogród')
 button('Dalej · Stolarka')
 assert p.get_by_role('button',name='Front',exact=True).get_attribute('aria-pressed')=='true'
 check('frames',['Antracyt','Dąb','Biel'])
 button('Ogród')
 check('entry',['Antracyt','Biel','Dąb'])
 button('Przybliż wejście')
 snap('live-entry')
 button('Pokaż cały dom')
 button('Dalej · Dodatki')
 assert p.get_by_role('button',name='Ogród',exact=True).get_attribute('aria-pressed')=='true'
 button('Front')
 check('deck',['Modrzew','Bez tarasu','Orzech'])
 snap('live-garden')
 summary()
 button('Resetuj')
 p.set_viewport_size(dict(width=390,height=844))
 snap('live-mobile')
 button('Dalej · Dach')
 setopt('roof','Cegła')
 setopt('profile','Dachówka')
 snap('live-mobile-roof')
 p.set_viewport_size(dict(width=320,height=700))
 snap('live-narrow')
 assert p.locator('output').count()==0
 assert not errors,errors
 print("OK")
 b.close()
