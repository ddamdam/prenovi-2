from homes import *
import fitz
def build(k,area,plot,foot,roof,bath,usable,bedrooms,plans,variants,description):
 n=k.split('-')[1].upper()
 name=('STARTER ' if n=='102' else 'MASTER ')+n
 blocks=get(k).select('body>.block-wrapper')
 info=' '.join(blocks[0].stripped_strings)
 price=re.search(r'(\d{3} \d{3}) zł',info)[1]
 text=' '.join(blocks[1].stripped_strings)
 rooms=[]
 for part in re.findall(r'Zestawienie powierzchni\s*:?\s*(.*?)\s*Razem',text):
  vals=re.split(r'\s*m\s*2(?: |$)',part)
  rows=[re.sub('^\\d+\\.? +','',v).replace('.',',') if re.match('^\\d+ +[A-Za-z]+ [\\d.]+$',v) else re.sub(r'^\d+\.? +','',v).rsplit(' ',1) for v in vals if v]
  rows=[' '.join([v[0],v[1].replace('.',',')]) if isinstance(v,list) else v for v in rows]
  rooms.append(rows)
 print(k,price,[len(r) for r in rooms], [v for r in rooms for v in r if not re.search(' [0-9]+,[0-9]+$',v)])
 print(fitz.open('public/'+k+'-0.pdf')[0].get_text().replace('\n',' ')[98:190])
 assert len(rooms)==len(plans)
 levels=len(rooms)//max(1,len(variants))
 pics=[k+'-'+str(i) for i in range(len(urls(k)[0])) if i not in sum(plans,[])]
 return dict(slug=k,name=name,area=area,plot=plot,foot=foot,roof=roof,bath=bath,usable=usable,bedrooms=bedrooms,plans=plans,variants=variants,description=description,price=price,pics=pics,floors=rooms,levels=levels,type='Piętrowy' if levels==2 else 'Parterowy')
homes=[
build(keys[0],'102,66','16,7 × 22,6','125,16','30°','1 + WC','', '3',[[5,6]],[],'Trzy sypialnie i oddzielny gabinet na jednym poziomie. Część dzienna otwiera się na ogród.'),
build(keys[1],'119,08','23,62 × 16,70','144,31','36°','2','','4',[[5]],[],'Salon otwarty aż po dach, przeszklenia o wysokości do 4,4 m i cztery sypialnie. Przy otwartej kuchni zaplanowano spiżarnię.'),
build(keys[2],'132,04','23,70 × 19','156,63','20°','2','','4',[[5]],[],'Parterowy dom z czterema sypialniami i dwiema łazienkami. Otwarta kuchnia łączy się z salonem i jadalnią.'),
build(keys[3],'156,23','26,5 × 22','186,34','20°','2','','3 lub 4',[[5],[7],[8,9]],['4 sypialnie i gabinet','3 sypialnie, gabinet i garaż','4 sypialnie'],'Duży salon z przesuwnym oknem HS o szerokości 6 m. Do wyboru trzy układy, w tym wariant z garażem.'),
build(keys[4],'162,67','16,72 × 17,18','98,40','Płaski','2 + WC','157,15','3 lub 4',[[5,6],[9,10],[11],[12],[13],[14]],['3 sypialnie i gabinet','4 sypialnie i gabinet','3 sypialnie, układ pod garaż'],'Dwukondygnacyjny dom z płaskim dachem. Gabinet na parterze pozwala oddzielić pracę od prywatnej części na piętrze.'),
build(keys[5],'162,67','16,72 × 17,18','98,40','Kopertowy 25°','2 + WC','157,17','3 lub 4',[[5,6],[9,10],[5,6],[11,12]],['3 sypialnie','4 sypialnie'],'Wariant modelu MASTER 160 z dachem kopertowym. Do wyboru dwa układy piętra z trzema lub czterema sypialniami.'),
build(keys[6],'168,77','16,1 × 21','104,50','42°','3','155,50','4',[[5,6],[11,12]],[],'Cztery sypialnie, gabinet i trzy łazienki pod dwuspadowym dachem. Osobna pralnia ułatwia organizację przestrzeni.'),
build(keys[7],'183,12','20,70 × 18,40','113,27','20–22°','2','175,67','4',[[5,6],[13,7]],[],'Przestronny dom piętrowy z czterema sypialniami i gabinetem. Na obu kondygnacjach znalazło się miejsce na zaplecze gospodarcze.')]
Path('app/homes.json').write_text(json.dumps(homes,ensure_ascii=False,indent=2),encoding='utf8')

