from pages import *
from PIL import Image,ImageOps
import io,json,re
assets={}
def collect(k,urls):
 for i,u in enumerate(dict.fromkeys(urls)):
  if u.startswith(base): assets[k+'-'+str(i)+('.pdf' if u.endswith('.pdf') else '.webp')]=u
def save(item):
 n,u=item
 p=Path('public/'+n)
 if p.exists():return
 try:
  r=requests.get(u,timeout=35)
  r.raise_for_status()
  if n.endswith('pdf'):
   assert r.content.startswith(b'%PDF')
   p.write_bytes(r.content)
  else:
   im=ImageOps.exif_transpose(Image.open(io.BytesIO(r.content))).convert('RGB')
   im.thumbnail((2400,2200))
   im.save(p,quality=88)
 except Exception as e:print(n,e)
def run():
 with cf.ThreadPoolExecutor(5) as pool:list(pool.map(save,assets.items()))
def photos(d):return [x['src'] for x in d.select('.block-wrapper img[src]') if re.search(r'\.(jpg|jpeg|png|webp)$',x['src'],re.I) and 'footer-form' not in x['src']]
if __name__=='__main__':
 Path('public/logo.svg').write_text(str(get('home').select_one('.header svg')).replace('viewbox','viewBox'))
 for k in ['prenovi-87','prenovi-113']:
  d=get(k)
  collect(k,[a['href'] for a in d.select('a[href$=".jpg"]')])
  collect(k,[a['href'] for a in d.select('a[href$=".pdf"]')][:3])
  collect(k+'x',photos(d)[7:15])
 collect('usterki',[get('home').select_one('a[href$=".pdf"]')['href']])
 for k in 'technologia etapy o-nas pod-klucz zakup-dzialki finansowanie kontakt home'.split():
  collect(k,photos(get(k))[6:14] if k=='home' else photos(get(k))[:6])
 run()
 def links(k,sel):return list(dict.fromkeys(a['href'][len(base):].strip('/') for a in get(k).select(sel) if a['href'].startswith(base)))
 posts=[s for k in ['blog','blog_page_2','blog_page_3'] for s in links(k,'body>section a[href]') if '/' not in s and s!='blog']
 works=[s for k in ['realizacje','realizacje_page_2'] for s in links(k,'a[href]') if s.startswith('realizacja/')]
 Path('source/links.json').write_text(json.dumps([posts,works]))
 batch(posts)
 print(len(posts),len(works))
