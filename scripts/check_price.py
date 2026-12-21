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
 for w in [320,390,1366]:
  p.set_viewport_size(dict(width=w,height=880))
  p.locator('#domy .cards').evaluate('(el)=>el.scrollIntoView({block:"start"})')
  p.wait_for_timeout(500)
  assert badge.bounding_box()['x']>p.locator('.cards .tag').first.bounding_box()['x']+p.locator('.cards .tag').first.bounding_box()['width']
  assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
  cards.first.screenshot(path='audyt/price-'+str(w)+'.jpg',type='jpeg',quality=95)
 for slug,count in [('/',1),('/prenovi-starter/',1),('/prenovi-master/',0)]:
  p.goto(base+slug)
  p.wait_for_selector('.cards')
  assert badge.count()==count
 print('price label OK')
 b.close()
