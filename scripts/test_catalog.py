from playwright.sync_api import sync_playwright
from PIL import Image
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=r'C:\Users\damia\AppData\Local\ms-playwright\chromium-1155\chrome-win\chrome.exe')
 p=b.new_page(viewport=dict(width=390,height=844),reduced_motion='reduce')
 p.on('pageerror',lambda e: print('ERROR',str(e)[:150]))
 p.on('response',lambda r:print('bad',r.status,r.url[:120]) if r.status>=400 else None)
 p.set_default_timeout(12000)
 base='http://127.0.0.1:3100'
 p.goto(base+'/projekty/',timeout=60000)
 p.wait_for_timeout(1200)
 cards=p.locator('.cards a')
 paths=cards.evaluate_all('(l)=>l.map(a=>a.pathname)')
 print(paths,flush=True)
 assert len(paths)==10
 badge=p.locator('.cards .lowestPrice')
 assert badge.count()==1 and badge.is_visible()
 assert p.locator('.cards a:has(.lowestPrice)').get_attribute('href')=='/prenovi-87/'
 p.get_by_label('Typ domu').select_option('Piętrowy')
 assert badge.count()==0
 p.get_by_text('Wyczyść filtry').click()
 p.get_by_label('Budżet brutto').select_option('550000')
 assert cards.count()==2
 p.get_by_text('Wyczyść filtry').click()
 assert cards.count()==10
 for s in paths:
  p.goto(base+s)
  p.wait_for_timeout(450)
  name=p.locator('h1').inner_text()
  assert p.locator('#kontakt input[name=Model]').input_value()==name
  assert p.locator('#informacje details').filter(has_text='Dokumenty do pobrania').locator('a[download]').count()==2
  assert p.evaluate("document.documentElement.scrollWidth")<=390
  print(s,name,p.locator('.stat').count(),flush=True)
  layouts=p.get_by_role('group',name='Układ pomieszczeń')
  if layouts.count():
   layouts.get_by_role('button').nth(1).click()
   if '160' in s:assert p.locator('#rzuty .plan').count()==2
   p.locator('.plan img').first.scroll_into_view_if_needed()
   p.wait_for_timeout(400)
   print(p.locator('.plan img').first.get_attribute('src'))
  if '120' in s:
   p.screenshot(path='audyt/120.jpg',type='jpeg')
 p.goto(base+'/porownanie/')
 p.wait_for_timeout(800)
 p.locator('.pair select').first.select_option('master-160k')
 assert '780 000' in p.locator('.compare').inner_text()
 print('comparison OK',flush=True)
 p.set_viewport_size(dict(width=1440,height=900))
 p.goto(base+'/projekty/')
 p.wait_for_timeout(900)
 p.screenshot(path='audyt/catalog10.jpg',type='jpeg',quality=92)
 Image.open('audyt/catalog10.jpg').resize((864,540)).save('audyt/catalog10small.jpg')
 b.close()
