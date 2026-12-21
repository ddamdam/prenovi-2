from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=r'C:\Users\damia\AppData\Local\ms-playwright\chromium-1155\chrome-win\chrome.exe',args=['--enable-unsafe-swiftshader'])
 p=b.new_page(viewport=dict(width=1350,height=850),reduced_motion='reduce',has_touch=True)
 errors=[]
 p.set_default_timeout(12000)
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.on('response',lambda r:errors.append(str(r.status)+r.url) if r.status>=400 else None)

 p.goto("http://127.0.0.1:3100/#linie-domow",timeout=60000)
 section=p.locator('section[aria-labelledby="linie-domow"]')
 def tab(name):
  return section.get_by_role('tab',name=name)
 def shoot(w,name):
  p.set_viewport_size(dict(width=w,height=880 if w>760 else 844))
  section.locator('h2').evaluate('el=>el.scrollIntoView({block:"start"})')
  tab(name).click()
  panel=section.get_by_role("tabpanel")
  assert panel.count()==1
  assert panel.get_by_role('button').count()==0
  area='87 i 103 m²' if name=='STARTER' else '116–183 m²'
  assert panel.get_by_text(area,exact=True).is_visible()
  assert panel.get_by_role('link',name="Poznaj linię "+name).get_attribute('href')=='/prenovi-'+name.lower()+'/'
  panel.locator("img[data-shown=true]").evaluate("img=>img.decode()")
  p.wait_for_timeout(240)
  assert p.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
  p.screenshot(path='audyt/lines-'+str(w)+'-'+name+'.jpg',quality=92,type='jpeg')
 for w in [390,1350,320,820,760]:
  for n in ['STARTER','MASTER']:
   shoot(w,n)
 p.set_viewport_size(dict(width=390,height=844))
 section.locator('h2').evaluate('el=>el.scrollIntoView({block:"start"})')
 touch=p.context.new_cdp_session(p)
 for x in [78,300]:
  for kind,coords in [('touchStart',[dict(x=x,y=300)]),('touchMove',[dict(x=390-x,y=300)]),('touchEnd',[])]:
   touch.send('Input.dispatchTouchEvent',dict(type=kind,touchPoints=coords))
  p.wait_for_timeout(200)
  assert tab('MASTER').get_attribute('aria-selected')=='true'
  assert section.get_by_role('tabpanel').get_by_role('link',name="Zobacz projekt MASTER 166").is_visible()
 tab('MASTER').press('ArrowLeft')
 assert tab('STARTER').get_attribute('aria-selected')=='true'
 tab('STARTER').press('End')
 assert tab('MASTER').get_attribute('aria-selected')=='true'
 active=section.get_by_role('tabpanel')
 def check_model():
  name=active.locator('a[aria-label^="Zobacz projekt"]').inner_text().strip()
  assert active.locator('img[data-shown=true]').get_attribute("alt").endswith(name)
  return name
 assert check_model()=="MASTER 166"
 p.emulate_media(reduced_motion="no-preference")
 active.get_by_role('link',name="Zobacz projekt MASTER 166").wait_for(state="hidden")
 assert check_model()!="MASTER 166"
 tab('STARTER').click()
 assert check_model()=="STARTER 87"
 active.get_by_role("link",name="Zobacz projekt STARTER 102").wait_for()
 assert check_model()=="STARTER 102"
 assert active.get_by_role("link",name="Zobacz projekt STARTER 102").get_attribute("href")=="/prenovi-102/"
 active.get_by_role("link",name="Zobacz projekt STARTER 102").hover()
 p.wait_for_timeout(6000)
 assert check_model()=="STARTER 102"
 p.mouse.move(1,1)
 p.wait_for_timeout(300)
 p.screenshot(path="audyt/lines-automatic.jpg",quality=92,type="jpeg")
 tab('MASTER').click()
 section.get_by_role('link',name='Poznaj linię MASTER').click()
 p.wait_for_url('**/prenovi-master/')
 assert p.locator('.cards .card').count()==8
 p.go_back()
 tab('STARTER').click()
 section.get_by_role('link',name='Poznaj linię STARTER').click()
 p.wait_for_url('**/prenovi-starter/')
 assert p.locator('.cards .card').count()==2
 assert not errors,errors
 print("OK")
 b.close()

