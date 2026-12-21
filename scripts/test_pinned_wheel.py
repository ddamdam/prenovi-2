from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=r'C:\Users\damia\AppData\Local\ms-playwright\chromium-1155\chrome-win\chrome.exe')
 p=b.new_page(viewport=dict(width=1340,height=900),reduced_motion="reduce")
 errors=[]
 p.on('pageerror', lambda e: errors.append(str(e)))
 base='http://127.0.0.1:3100/'
 p.goto(base+'prenovi-160/',wait_until='domcontentloaded',timeout=60000)
 shortcut=p.get_by_role('link',name='Skonfiguruj ten dom',exact=True)
 p.locator('#configure-project').wait_for()
 p.evaluate('document.fonts.ready')
 for width,height in [(1340,900),(920,760),(390,844)]:
  p.set_viewport_size(dict(width=width,height=height))
  p.locator('#informacje').evaluate("e=>e.scrollIntoView({block:'start',behavior:'instant'})")
  shortcut.wait_for()
  p.wait_for_timeout(300)
  start=shortcut.bounding_box()
  for name in ['#rzuty','#dzialka','#kontakt','footer']:
   p.locator(name).evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})")
   p.wait_for_timeout(260)
   if width<=900 and name!='#rzuty':
    if name!='footer': assert not shortcut.is_visible()
    continue
   assert shortcut.is_visible() and shortcut.bounding_box()==start,(width,name,shortcut.bounding_box(),start)
   assert shortcut.evaluate('(e)=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}')
  print('Pinned',width,start,flush=True)
  if width==390: p.screenshot(type='jpeg',quality=90,path='audyt/pinned-mobile.jpg')
 p.locator('#informacje').evaluate("e=>e.scrollIntoView({block:'start',behavior:'instant'})")
 shortcut.click()
 p.wait_for_url('**/konfigurator/prenovi-160/',timeout=35000)
 p.set_viewport_size(dict(width=1340,height=900))
 p.goto(base+'zakup-dzialki/#mapa',wait_until='domcontentloaded',timeout=60000)
 m=p.locator('#mapa .leaflet-container')
 m.wait_for()
 m.evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})")
 p.wait_for_timeout(850)
 z=m.locator('.leaflet-control-scale-line')
 val=z.inner_text()
 y=p.evaluate('scrollY')
 pos=m.bounding_box()
 p.mouse.move(pos['x']+pos['width']*.45,pos['y']+pos['height']*.43)
 p.mouse.wheel(0,100)
 p.wait_for_timeout(700)
 out=z.inner_text()
 p.mouse.wheel(0,-100)
 p.wait_for_timeout(700)
 back=z.inner_text()
 print('Scroll',val,out,back,flush=True)
 assert out!=val and out!=back and abs(p.evaluate('scrollY')-y)<2
 p.mouse.move(40,430)
 p.mouse.wheel(0,170)
 p.wait_for_timeout(500)
 assert p.evaluate('scrollY')>y and z.inner_text()==back
 assert not errors,errors
 print('OK')
 b.close()
