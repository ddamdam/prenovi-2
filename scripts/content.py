from assets import *
posts,works=json.loads(Path('source/links.json').read_text())
batch([s.replace('/','~') for s in works]+[posts[17]])
collect('large',[base+'wp-content/uploads/'+s for s in ['2025/02/110_Camera_002_ver3-2048x1229.jpg','2025/04/p_p90_model02_cam05_A-2048x1536.jpg','2025/01/prenovi-116-2.jpg','2025/04/Prenovi-87_Wizualizacja-3-2048x1536.jpg']])
data={}
def txt(x):return ' '.join(x.stripped_strings).replace(' ,',',').replace(' .','.')
for i,s in enumerate(posts):
 a=get(s).article
 if not a: print('missing',s);continue
 body=[txt(x) for x in a.select('p,h2,h3,h4,li') if not x.find_parent('li') and txt(x)]
 cover=next((x['src'] for x in a.select('img[src]') if '.svg' not in x['src']),None)
 if cover:collect('blog'+str(i),[cover])
 data[s]=dict(title=txt(a.h1),body=body,images=['blog'+str(i)+'-0'],date=next(iter(re.findall(r'\d{2}\.\d{2}\.\d{4}',txt(a))),''))
for i,s in enumerate(works):
 d=get(s.replace('/','~'))
 a=get('realizacje' if i<6 else 'realizacje_page_2').find('a',href=base+s+'/')
 title,where=list(a.stripped_strings)[:2]
 pics=list(dict.fromkeys([a.img['src']]+photos(d)))
 collect('work'+str(i),pics)
 data[s]=dict(title=title.split('Prenovi')[-1].strip(),date=where,body=[],images=['work'+str(i)+'-'+str(j) for j in range(len(pics))])
for k in ['polityka-prywatnosci','polityka-cookies']:
 d=get(k)
 data[k]=dict(title=txt(d.h1) if d.h1 else k.replace('-',' ').capitalize(),body=[txt(p) for p in d.select('.block-wrapper p,.block-wrapper li,.block-wrapper h2,.block-wrapper h3') if not p.find_parent('li') and txt(p)],date='',images=[])
Path('source/raw.json').write_text(json.dumps(data,ensure_ascii=False),encoding='utf8')
run()
for v in data.values():v['images']=[x for x in v['images'] if Path('public/'+x+'.webp').exists()]
Path('app/content.json').write_text(json.dumps(data,ensure_ascii=False,indent=2),encoding='utf8')
