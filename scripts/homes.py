from assets import *
keys='prenovi-102 master-120 prenovi-130 prenovi-156 prenovi-160 master-160k prenovi-166 prenovi-180'.split()

def urls(k):
 d=get(k)
 b=d.select('body>.block-wrapper')
 imgs=list(dict.fromkeys(a['href'] for x in b[:2] for a in x.select('a[href]') if re.search(r'\.(?:png|webp|jpe?g)$',a['href'],re.I)))
 pdfs=list(dict.fromkeys(a['href'] for a in d.select('a[href$=".pdf"]')))[:2]
 return imgs,pdfs
if __name__=='__main__':
 for k in keys:
  for ls in urls(k):collect(k,ls)
 run()
