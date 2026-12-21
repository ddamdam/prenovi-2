from playwright.sync_api import sync_playwright
import fitz
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=r'C:\Users\damia\AppData\Local\ms-playwright\chromium-1155\chrome-win\chrome.exe')
 p=b.new_page(viewport=dict(width=1366,height=820),reduced_motion="reduce")
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.on('console',lambda msg:print(msg.text[:240]) if msg.type=='error' else None)
 p.set_default_timeout(35000)
 base="http://127.0.0.1:3100/konfigurator/"
 def btn(name):return p.get_by_role('button',name=name,exact=True)
 def shot(name):
  p.wait_for_timeout(650)
  p.screenshot(type='jpeg',quality=90,path="audyt/"+name+".jpg")
  assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")
 def pdf(name):
  with p.expect_download(timeout=40000) as dl:
   btn('Pobierz PDF').click()
  dl.value.save_as('audyt/'+name+'.pdf')
  with fitz.open('audyt/'+name+'.pdf') as doc:
   page=doc[0]
   assert len(doc)==1 and len(page.get_links()) and 'Cena bazowa' in page.get_text()
   assert '?wariant=v1.' in page.get_links()[0]['uri']
   assert min(page.get_pixmap(clip=fitz.Rect(35,10,555,47)).samples)<120
   print('PDF OK',name,flush=True)
   page.get_pixmap().save("audyt/"+name+".png")
 p.goto(base+'prenovi-87/',timeout=60000)
 p.wait_for_timeout(1600)
 shot('drawer-start')
 btn("Klinkier").click()
 btn("Dach").click()
 btn("Cegła").click()
 btn("Stolarka").click()
 btn("Dodatki").click()
 btn("Orzech").click()
 p.get_by_label('Garaż',exact=True).check()
 shot('drawer-options')
 btn("Podsumowanie i wycena").click()
 shot('drawer-87')
 btn("Udostępnij").click()
 link=p.locator('#variant-url').input_value()
 print(link)
 pdf('variant-87')
 p.goto(link,timeout=60000)
 p.get_by_role('dialog',name="Podsumowanie").wait_for()
 assert all(x in p.get_by_role("dialog").inner_text() for x in ["Cegła","Klinkier","Garaż","Orzech"])
 p.get_by_role('group',name='Ujęcia domu').get_by_role('button',name='Ogród').click()
 p.set_viewport_size(dict(width=390,height=844))
 shot('drawer-mobile')
 btn("Edytuj – Elewacja").click()
 shot('drawer-edit')
 btn('Dach').click()
 shot('drawer-roof')
 btn('Podsumowanie i wycena').click()
 p.get_by_role('dialog').get_by_role('button',name='Zapytaj o wycenę').click()
 p.get_by_role('dialog',name="Wycena STARTER 87").wait_for()
 assert 'Garaż' in p.locator('[name=Konfiguracja]').input_value()
 p.keyboard.press('Escape')
 for slug in ['prenovi-113','master-120','master-160k','prenovi-102','prenovi-130','prenovi-156','prenovi-160','prenovi-166','prenovi-180']:
  p.close()
  p=b.new_page(viewport=dict(width=390,height=844),reduced_motion="reduce")
  p.on('pageerror',lambda e: errors.append(str(e)))
  p.goto(base+slug+'/'+('?wariant=v1.1.2.1.1.1.1.2.2.1.1.2.15' if slug=='master-160k' else ''),timeout=60000)
  if slug in ['prenovi-160','prenovi-156']: btn('Wybierz układ').click()
  if slug!='master-160k': btn('Podsumowanie i wycena').click()
  p.get_by_role('dialog',name="Podsumowanie").wait_for()
  shot('drawer-'+slug)
  pdf('variant-'+slug)
  p.keyboard.press('Escape')
 assert not errors,errors
 print('OK')
 b.close()
