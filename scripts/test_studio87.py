from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=r'C:\Users\damia\AppData\Local\ms-playwright\chromium-1155\chrome-win\chrome.exe')
 p=b.new_page(viewport=dict(width=1270,height=810),reduced_motion="reduce")
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.set_default_timeout(30000)

 p.goto("http://127.0.0.1:3100/konfigurator/prenovi-87/",timeout=60000)
 def opt(group,name): p.locator('[data-group="'+group+'"]').get_by_role('button',name=name,exact=True).click()
 def snap(name,w=1450,h=880):
  p.set_viewport_size(dict(width=w,height=h))
  p.wait_for_timeout(550)
  p.locator('div[aria-busy=false] > svg[role=img]').last.wait_for()
  assert p.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
  p.screenshot(type="jpeg",path="audyt/"+name+".jpg",quality=96)
 p.wait_for_timeout(1200)
 opt("plaster","Szary")
 opt("cladding","Tynk")

 snap("studio-gray",1080,898)
 def check_file(name):
  p.locator('svg[role=img][data-shot] image[href$="/'+name+'.webp"]').wait_for(state="attached")
 for index,clad in enumerate(['Tynk','HPL · dąb','Klinkier']):
  opt("cladding",clad)
  check_file('front-'+str(index)+'-0')
  p.get_by_role('button',name="Dalej · Dach").click()
  opt("profile","Blacha na rąbek")
  check_file('front-'+str(index)+'-1')
  opt("profile","Dachówka")
  check_file('front-'+str(index)+'-0')
  p.get_by_role('button',name="Elewacja",exact=True).click()
 opt("cladding","Klinkier")
 snap("studio-brick",1080,898)
 snap("studio-wide",1894,904)
 snap("studio-tablet",865,1024)
 snap("studio-mid",970,850)
 snap("studio-narrow",390,844)
 p.get_by_role('button',name="Dalej · Dach").click()
 opt("profile","Blacha na rąbek")
 opt("roof","Cegła")
 opt("gutter","Srebro")
 snap("studio-roof",1366,800)
 p.get_by_role('button',name="Dalej · Stolarka").click()
 opt("entry","Dąb")
 opt("frames","Biel")
 snap("studio-door",1366,800)
 p.get_by_role('button',name="Przybliż wejście").click()
 snap("studio-zoom",1366,800)
 p.get_by_role('button',name='Dalej · Dodatki').click()
 assert p.get_by_role('button',name='Front',exact=True).get_attribute('aria-pressed')=='true'
 p.get_by_role('button',name='Ogród',exact=True).click()
 snap("studio-garden",1894,904)
 opt("deck","Orzech")
 snap("studio-walnut",1080,898)
 snap("studio-garden-mobile",390,844)
 opt("deck","Bez tarasu")
 snap("studio-lawn",1366,800)
 p.get_by_role("button",name="Podsumowanie i wycena",exact=True).last.click()
 snap("studio-summary",1366,800)
 p.keyboard.press('Escape')
 p.get_by_role("button",name="Powiększ wizualizację").click()
 snap("studio-large",1366,800)
 p.keyboard.press('Escape')
 url = p.url
 quote=p.get_by_role('button',name="Zapytaj o wycenę")
 quote.click()
 contact=p.get_by_role('dialog',name="Wycena STARTER 87")
 contact.wait_for()
 assert p.url == url
 assert contact.locator('[name=Model]').input_value()=='STARTER 87'
 assert 'Klinkier' in contact.locator('[name=Konfiguracja]').input_value()
 assert contact.locator('select').count()==0
 for name in ['Mam działkę','Mazowieckie','6–12 miesięcy']:
  option=contact.get_by_role('button',name=name,exact=True)
  option.click()
  assert option.get_attribute('aria-pressed')=='true'
  option.click()
  assert option.get_attribute('aria-pressed')=='false'
  option.click()
 snap('quote-project',1366,800)
 contact.get_by_role('button',name="Dalej",exact=True).click()
 snap('quote-contact',1366,800)
 snap('quote-mobile',390,844)
 contact.locator('input[name="Imię"]').fill('Ala')
 contact.locator('input[name="Telefon"]').fill('500 123 456')
 contact.get_by_role('button',name='Wróć do konfiguracji').click()
 contact.wait_for(state='hidden')
 p.get_by_role('button',name='Podsumowanie i wycena',exact=True).click()
 p.get_by_role('button',name='Edytuj – Elewacja').click()
 opt("cladding","Tynk")
 p.get_by_role('button',name='Podsumowanie i wycena',exact=True).last.click()
 quote.click()
 assert contact.locator('[name=Region]').input_value()=='Mazowieckie'
 assert contact.locator('[name="Imię"]').input_value()=='Ala'
 contact.get_by_role('button',name='Podgląd zgłoszenia').click()
 contact.locator('.preview').wait_for()
 summary=contact.locator('.preview').inner_text()
 assert 'Klinkier' not in summary and 'Tynk' in summary and 'Mazowieckie' in summary
 assert 'Mam działkę' in summary and '6–12 miesięcy' in summary
 snap('quote-preview',390,844)
 p.keyboard.press('Escape')
 contact.wait_for(state='hidden')
 assert p.url==url
 assert not errors,errors
 print("OK")
 b.close()
