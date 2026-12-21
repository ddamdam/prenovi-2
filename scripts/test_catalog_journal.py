from playwright.sync_api import sync_playwright,expect
import sys
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=r'C:\Users\damia\AppData\Local\ms-playwright\chromium-1155\chrome-win\chrome.exe',args=['--enable-unsafe-swiftshader'])
 p=b.new_page(viewport=dict(width=1420,height=860), reduced_motion="reduce")
 errors=[]
 downloads=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.on('download',lambda d: downloads.append(d))
 p.set_default_timeout(22000)
 def go(path):
  print(path,flush=True)
  res=p.goto('http://127.0.0.1:3100/'+path,wait_until='load',timeout=65000)
  assert res.ok,res.status
  p.wait_for_timeout(800)
 def snap(name):
  p.wait_for_timeout(550)
  p.screenshot(path='audyt/'+name+'.jpg',type="jpeg",quality=86)
  assert p.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
 def btn(n):
  return p.get_by_role('button',name=n,exact=True).last
 def size(w,h):p.set_viewport_size(dict(width=w,height=h))
 if 'site' in sys.argv:
  go('katalog/')
  assert p.url.endswith('/katalog-prenovi/'),p.url
  snap('katalog-new')
  btn('Następna strona podglądu').click()
  btn('Powiększ podgląd katalogu').click()
  expect(p.get_by_role('dialog')).to_be_visible()
  p.keyboard.press('Escape')
  size(390,844)
  snap('katalog-mobile')
  for name,value in [('given-name','Test'),('email','test@example.org'),('tel','500123456')]:
   p.locator(f'[name="{name}"]').fill(value)
  btn('Wyślij katalog na e-mail').click()
  expect(p.get_by_role('status')).to_contain_text("nie została wysłana")
  assert not downloads
  size(1420,860)
  go('konfigurator/master-120/#unreal')
  p.get_by_role('slider',name='Obrót MASTER 120').wait_for()
  snap('konfigurator-unreal')
  btn('2D').click()
  size(375,812)
  snap('konfigurator-2d-mobile')
  size(1690,885)
  go('konfigurator/prenovi-130/')
  btn('Klinkier').click()
  snap('klinkier-fix')
  go('zakup-dzialki/#pomoc')
  snap('zakup-pomoc')
 if 'blog' in sys.argv:
  size(1420,860)
  go('blog/')
  snap('blog-now')
  btn('Następny artykuł').click()
  p.get_by_role('link',name='Czytaj artykuł').last.click()
  p.wait_for_timeout(650)
  go('jak-wybrac-idealna-dzialke-pod-budowe/')
  snap('blog-article')
  p.get_by_role('link',name='Zweryfikuj stan prawny').first.click()
  snap('blog-reading')
  size(390,844)
  p.evaluate("window.scrollTo(0,0)")
  snap('blog-article-mobile')
  go('blog/')
  snap('blog-mobile')
 print(errors)
 assert not errors,errors
 b.close()
