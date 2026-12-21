from playwright.sync_api import sync_playwright
from PIL import Image
import sys
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=r'C:\Users\damia\AppData\Local\ms-playwright\chromium-1155\chrome-win\chrome.exe',args=['--enable-unsafe-swiftshader'])
 p=b.new_page()
 p.on('pageerror',lambda e: print('ERROR',str(e)[:200]))
 p.on('response',lambda r:print('bad',r.status,r.url[:120]) if r.status>=400 else None)
 for k in sys.argv[1:]:
  p.goto('http://127.0.0.1:3100/'+('' if k=='home' else k+'/'),timeout=90000)
  p.wait_for_timeout(800)
  for w,h in [(1440,900),(390,844),(360,800),(768,1024),(1920,1080)]:
   p.set_viewport_size(dict(width=w,height=h))
   p.evaluate('document.fonts.ready')
   p.wait_for_timeout(350)
   if p.evaluate('document.documentElement.scrollWidth')>w:print('OVERFLOW',w,k)
   if w in [1440,390]:
    f='audyt/'+k+str(w)+'new.jpg'
    p.screenshot(path=f,type='jpeg',quality=92)
    if w==1440:Image.open(f).resize((864,540)).save(f[:-4]+'small.jpg',quality=90)
  print(k,p.title(),flush=True)
 b.close()


