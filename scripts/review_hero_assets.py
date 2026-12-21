from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=r'C:\Users\damia\AppData\Local\ms-playwright\chromium-1155\chrome-win\chrome.exe')
 p=b.new_page(viewport=dict(width=1080,height=800))
 groups=[['large-'+str(i) for i in range(4)]+['home-'+str(i) for i in range(8)]+[slug+'-'+str(n) for slug in ['prenovi-87','prenovi-113','master-120','prenovi-130','prenovi-160','prenovi-166'] for n in [0,1,2]],['cinema/'+s+'/'+n+'-1' for s in ['102','113','130','156','160','166','180','k','87'] for n in ['front','garden']]+['cinema/113/angle-stone','cinema/166/side-1','cinema/87/studio/front-1-0','cinema/87/studio/wide-1']+['work'+str(i)+'-0' for i in [0,1,2,3,4,5,7,9,10,11]]]
 for i,group in enumerate(groups):
  html='<style>body{display:grid;grid-template-columns:repeat(4,1fr);margin:0;font:14px Arial;}img{display:block;width:264px;height:138px;object-fit:contain;background:#eee;}</style>'
  for s in group:html+=f'<div><img src="{(Path("public")/(s+".webp")).absolute().as_uri()}">{s}</div>'
  out=Path('audyt/hero-review.html')
  out.write_text(html)
  p.goto(out.absolute().as_uri())
  p.screenshot(path='audyt/hero-review'+str(i)+'.jpg',type='jpeg',full_page=True,quality=85)
 b.close()
