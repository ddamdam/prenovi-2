import requests,concurrent.futures as cf
from pathlib import Path
from bs4 import BeautifulSoup
base='https://prenovi.pl/'
def get(k):
 p=Path('source/'+k+'.html')
 if not p.exists():
  r=requests.get(base+('' if k=='home' else k.replace('_page_','/page/').replace('realizacja~','realizacja/')+'/'),timeout=30)
  r.raise_for_status()
  p.write_bytes(r.content)
 return BeautifulSoup(p.read_bytes(),'html.parser')
def batch(keys):
 with cf.ThreadPoolExecutor(5) as pool:
  for f in [pool.submit(get,k) for k in keys]:
   if e:=f.exception():print(e)
if __name__=='__main__':batch('home prenovi-87 prenovi-113 technologia etapy finansowanie pod-klucz zakup-dzialki o-nas realizacje blog blog_page_2 blog_page_3 kontakt polityka-prywatnosci polityka-cookies'.split())

