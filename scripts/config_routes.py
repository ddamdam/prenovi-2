from pathlib import Path
p=Path('app/data.ts')
s=p.read_text(encoding="utf8")
s+='''\nexport function configPath(h: House) {return h.slug==="prenovi-87"?"konfigurator":"konfigurator/"+h.slug}\n'''
p.write_text(s,encoding="utf8")
p=Path('app/[[...path]]/page.tsx')
s=p.read_text(encoding="utf8").replace('import { houses, nav }','import { houses, nav,configPath }')
s=s.replace('  "": "Domy z prefabrykatów betonowych",','  "": "Domy z prefabrykatów betonowych",').replace('  ...Object.fromEntries(houses.map((h) => [h.slug, h.name])),','''  ...Object.fromEntries(houses.map((h) => [h.slug, h.name])),
  ...Object.fromEntries(houses.map(h=>[configPath(h),"Konfigurator 360° · "+h.name])),''')
s=s.replace('if (s === "konfigurator") return <Configurator />;', '''const model=houses.find(h=>configPath(h)===s)
 if(model){
 const photos=Object.entries(content).filter(([slug,v])=>slug.startsWith("realizacja/")&&v.title===model.name).flatMap(([,v])=>v.images.map(id=>({id,place:"Budowa · "+v.date})))
 return <Configurator key={s} house={model} photos={photos}/>
 }''')
p.write_text(s,encoding='utf8')
p=Path('app/sections.tsx')
s=p.read_text(encoding='utf8').replace('import { houses,','import {configPath, houses,').replace('  const starter = h.slug === "prenovi-87";','')
a=s.index('{starter && (')
b=s.index(')}',a)
s=s[:a]+'''<Link className="sub" href={"/"+configPath(h)+"/"}>
              <Rotate3d />
              Skonfiguruj ten dom w 3D
            </Link>'''+s[b+2:]
p.write_text(s,encoding='utf8')
p=Path('app/ui.tsx')
s=p.read_text(encoding='utf8').replace('const [variant, configure] = useState(""),','const [configured,setConfigured]=useState(""),[variant, configure] = useState(""),').replace('pick(q.get("model") === "STARTER 87" ? "STARTER 87" : "");','''const valid=houses.find(h=>h.name===q.get("model"))?.name||""
      pick(valid)
      setConfigured(valid)''').replace('picked === "STARTER 87" && variant','picked && picked === configured && variant')
p.write_text(s,encoding='utf8')
p=Path('app/Configurator.tsx')
s=p.read_text(encoding='utf8').replace('import Link', '''import {useRouter} from "next/navigation"
import {configPath,houses,type House} from "./data"
import ProjectGallery,{type SitePhoto} from "./ProjectGallery"
import Link''',1).replace('  ChevronLeft,','  ChevronDown, ChevronLeft,')
s=s.replace('export default function Configurator() {','''export default function Configurator({house,photos}:{house:House;photos:SitePhoto[]}) {
 const router=useRouter()
 const deckAngle=["prenovi-87","master-120"].includes(house.slug)?115:house.slug==="prenovi-102"?65:155
 const roofLabel=house.slug==="prenovi-160"?"Obróbka dachu":"Dach"''')
s=s.replace('g.title + " – "', '(g.id==="roof"?roofLabel:g.title) + " – "').replace('<legend>{g.title}</legend>','<legend>{g.id==="roof"?roofLabel:g.title}</legend>')
s=s.replace('createStarter(el);','createStarter(el,house.slug);').replace('  }, []);','  }, [house.slug]);')
a=s.index('  const gallery = [')
b=s.index('  return (',a)
s=s[:a]+'''  const gallery=(house.slug==="prenovi-87"?[1,4,3,2]:[1,2,3,4]).map(n=>house.slug+"-"+n)
'''+s[b:]
s=s.replace('<Link href="/prenovi-87/">','<Link href={"/"+house.slug+"/"}>').replace('<h1>STARTER 87</h1>', '''<h1 className={styles.model}>{house.name}<ChevronDown size={22}/>
<select aria-label="Wybierz model domu" value={house.slug} onChange={e=>{
const next=houses.find(h=>h.slug===e.target.value)
if(next)router.push("/"+configPath(next)+"/")
}}>{houses.map(h=><option key={h.slug} value={h.slug}>{h.name} · {h.area} m²</option>)}</select></h1>''').replace('87,02 m² · parterowy · 3 sypialnie','{house.area} m² · {house.type.toLowerCase()} · {house.bedrooms} sypialnie').replace('        <canvas','        <ProjectGallery house={house} photos={photos}/>\n        <canvas').replace('alt="Elewacja STARTER 87"','alt={"Elewacja "+house.name}').replace('(angle < 70 || angle > 160)','Math.abs(angle-deckAngle)>42').replace('normalize(115 - angle','normalize(deckAngle - angle').replace('"/kontakt/?model=STARTER+87&wariant="','"/kontakt/?model="+encodeURIComponent(house.name)+"&wariant="')
p.write_text(s,encoding='utf8')
