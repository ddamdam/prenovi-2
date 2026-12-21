from pathlib import Path
p=Path('app/data.ts')
s=p.read_text(encoding='utf8').replace('export const houses = [','''import homes from "./homes.json";
export type House = (typeof homes)[number];
export const houses: House[] = [''').replace('slug: "prenovi-87",','slug: "prenovi-87", bedrooms:"3",usable:"",levels:1,plans:[[5,6]],variants:[],').replace('slug: "prenovi-113",','slug: "prenovi-113", bedrooms:"3",usable:"108,29",levels:2,plans:[[5,6],[9,10]],variants:[],').replace('];\nexport type House = (typeof houses)[number];','''...homes
].sort((a,b)=>a.price.localeCompare(b.price))
export const featured = houses.filter(h=>['prenovi-87','prenovi-113'].includes(h.slug))
export function specs(h:House){
return [
 ["Powierzchnia pomieszczeń", h.area+" m²"],
 ["Wymiary działki od", h.plot+" m"],
 ["Powierzchnia zabudowy", h.foot+" m²"],
 ["Kondygnacje", String(h.levels)],
 ["Sypialnie", h.bedrooms],
 ["Łazienki",h.bath],
 ["Gabinet", h.floors.some(f=>f.some(r=>r.toLowerCase().includes("gabinet")))?"Tak":"Nie"],
 ["Dach",h.roof]
]
}''')
p.write_text(s,encoding='utf8')
p=Path('app/sections.tsx')
s=p.read_text(encoding='utf8').replace('import { houses, type House, faq }','import { houses, type House, faq,specs }').replace('import { Button, Pic','import { Listings, Button, Pic')
s=s[:s.index('  const list = houses.filter')]+s[s.index('  return (',s.index('  const list = houses.filter')):]
s=s[:s.index('      <div className="cards">')]+'''      <Listings filter={filter} home={home}/>
'''+s[s.index('      {filter !== "MASTER"'):]
s=s.replace('  return (\n    <section className="space wrap">','  if (!items.length) return null;\n  return (\n    <section className="space wrap">',1)
s=s[:s.index('const traits =')]+s[s.index('export function Project'):]
s=s.replace('const starter = h === houses[0];','const starter = h.slug==="prenovi-87";').replace('3 sypialnie','{h.bedrooms} sypialnie').replace('traits.map','specs(h).map').replace('t[starter ? 1 : 2]','t[1]').replace('{!starter && (','{h.usable && (').replace('</span>108,29 m²','</span>{h.usable} m²')
s=s.replace('  ArrowUpRight,','')
p.write_text(s,encoding='utf8')
p=Path('app/[[...path]]/page.tsx')
s=p.read_text(encoding='utf8').replace('  Compare,','').replace('import { Pic,','import { Compare, Pic,')
p.write_text(s,encoding='utf8')
p=Path('app/ui.tsx')
s=p.read_text(encoding='utf8').replace('h = houses[i]','h = featured[i]').replace('import { houses,','import { specs,featured,houses,')
a=s.index('  const [i, set]',s.index('export function Plans'))
b=s.index('  return (',a)
s=s[:a]+'''  const [level,set]=useState(0),[choice,choose]=useState(0)
  const i=choice*h.levels+level
'''+s[b:]
s=s.replace('{h.floors.map((_, j)', '{h.floors.slice(0,h.levels).map((_, j)').replace('className={"btn " + (i === j','aria-pressed={level===j} className={"btn " + (level === j').replace('<h2>Rzuty domu</h2>','''<h2>Rzuty domu</h2>
{h.variants.length>0&&<label className="variantChoice">Wariant domu<select value={choice} onChange={e=>choose(Number(e.target.value))}>{h.variants.map((v,j)=><option value={j} key={v}>{v}</option>)}</select></label>}''').replace('pics={[h.slug + "-" + (i ? 9 : 5), h.slug + "-" + (i ? 10 : 6)]}', 'pics={h.plans[i].map(num=>h.slug+"-"+num)}').replace('name={h.name + " rzut i układ 3D"}','name={h.name+" · "+(level?"Piętro":"Parter")}')
p.write_text(s,encoding='utf8')
