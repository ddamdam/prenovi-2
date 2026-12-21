from playwright.sync_api import sync_playwright
from PIL import Image,ImageDraw
import sys
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=r'C:\Users\damia\AppData\Local\ms-playwright\chromium-1155\chrome-win\chrome.exe',args=['--enable-unsafe-swiftshader'])
 p=b.new_page(viewport=dict(width=1350,height=850),reduced_motion='reduce')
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
 for k in ['technologia','etapy','pod-klucz','finansowanie','zakup-dzialki']:
  p.set_viewport_size(dict(width=1350,height=850))
  assert p.goto(base+'/'+k+'/',timeout=60000).status==200
  p.wait_for_selector('h1')
  p.wait_for_timeout(650)
  snap('guide-'+k)
  assert not p.locator('textarea').count()
  assert p.locator('main form').count()==(2 if k=='zakup-dzialki' else 1)
  assert p.locator('main details').count()>=3
  p.locator('main section a.btn').first.click()
  p.wait_for_timeout(450)
  if k=='etapy':
   p.get_by_role('checkbox').first.check()
   assert p.get_by_text('Gotowe 1 z 5').is_visible()
  if k=='finansowanie':
   p.locator('#budzet select').select_option(index=2)
   p.locator('#budzet input').first.fill('100000')
   p.locator('#budzet input').last.fill('200000')
   assert '549000zł' in ''.join(p.locator('#budzet strong').inner_text().split())
   assert not p.locator('#kontakt select, #kontakt [name=Model]').count()
   assert p.locator('#finamax').get_by_text('4,9',exact=False).count()==1
   p.locator('#budzet img').evaluate('img=>img.decode()')
  if k=='zakup-dzialki':
   p.get_by_role('button',name='15 × 20 m').click()
   assert p.locator('#wymiary a[href="/prenovi-113/"]').count()==1
   assert not p.locator('#wymiary a[href="/prenovi-87/"]').count()
  if k=='pod-klucz':assert p.locator('#pracownie article').count()==3
  if k!='etapy':
   p.wait_for_timeout(300)
   snap('tool-'+k)
  p.get_by_role('button',name='Następny etap').click()
  assert p.locator('#przebieg [aria-pressed]').nth(1).get_attribute('aria-pressed')=='true'
  if k=='etapy':
   p.locator('#przebieg').evaluate('(e)=>e.scrollIntoView()')
   p.wait_for_timeout(300)
   snap('tool-'+k)
  p.locator('main details summary').first.click()
  if k=='zakup-dzialki':
   assert p.locator('#pomoc form input[type=email]').count()==1
   assert not p.locator('#pomoc [aria-pressed]').count()
  for w in [390,320]:
   p.set_viewport_size(dict(width=w,height=844))
   p.evaluate('window.scrollTo(0,0)')
   p.wait_for_timeout(220)
   assert p.evaluate("document.documentElement.scrollWidth <= innerWidth"),(k,w,p.evaluate('document.documentElement.scrollWidth'))
   if w==390:snap('mobile-'+k)
  print(k,'OK',flush=True)
 b.close()
