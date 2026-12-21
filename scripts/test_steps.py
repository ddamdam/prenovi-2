from playwright.sync_api import sync_playwright
from PIL import Image,ImageDraw
import sys
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=r'C:\Users\damia\AppData\Local\ms-playwright\chromium-1155\chrome-win\chrome.exe',args=['--enable-unsafe-swiftshader'])
 p=b.new_page(viewport=dict(width=1350,height=850))
 p.set_default_timeout(20000)
 p.on('pageerror',lambda e: print('ERROR',str(e)[:150],flush=True))
 p.on('console',lambda e:print(e.text[:400],flush=True) if e.type=='error' else None)
 p.on('response',lambda r:print('bad',r.status,r.url[:120]) if r.status>=400 else None)
 base='http://127.0.0.1:3100'
 def snap(name,size=810):
  path='audyt/'+name+'.jpg'
  p.screenshot(path=path,type='jpeg',quality=92)
  im=Image.open(path)
  im.thumbnail((size,830));im.save('audyt/'+name+'small.jpg',quality=88)
 p.goto(base+'/konfigurator/prenovi-113/',timeout=60000)
 p.wait_for_selector('svg[role="img"][data-shot="front"]')
 p.wait_for_timeout(1200)
 for w,h in [(1280,720),(920,720),(390,844),(320,680)]:
  p.set_viewport_size(dict(width=w,height=h))
  p.wait_for_timeout(350)
  snap('screen'+str(w))
  assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")
  assert p.get_by_text('Dalej · Dach').bounding_box()['x']<w
 p.get_by_text('Dalej · Dach').click()
 p.get_by_text('Cegła',exact=True).click()
 p.wait_for_timeout(550)
 snap('smallRoof')
 p.get_by_text('Dalej · Stolarka').click()
 p.get_by_text('Dalej · Dodatki').click()
 p.get_by_text('Klimatyzacja',exact=True).click()
 p.get_by_role('button',name='Podsumowanie i wycena',exact=True).last.click()
 p.wait_for_timeout(750)
 snap('screenSummary')
 assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")
 print('responsive ok')
 b.close()
