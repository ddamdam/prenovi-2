"""Rebuild the download and its preview from the same project list as Next."""
import json
import subprocess
from io import BytesIO
from pathlib import Path

import fitz
from PIL import Image
from reportlab.lib.colors import HexColor
from reportlab import rl_config
from reportlab.lib.utils import ImageReader
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas
from reportlab.lib.utils import simpleSplit

rl_config.useA85 = False
public = Path("public")
out = Path("output/pdf")
out.mkdir(parents=True, exist_ok=True)
catalog = out / "katalog-prenovi.pdf"
read_data = """
const ts=require('typescript'),fs=require('fs');
const js=ts.transpileModule(fs.readFileSync('app/data.ts','utf8'),{compilerOptions:{
  module:ts.ModuleKind.CommonJS,esModuleInterop:true,target:ts.ScriptTarget.ES2022
}}).outputText;
const mod={};
new Function('require','exports',js)(require('node:module').createRequire(require('node:path').resolve('app/data.ts')),mod);
console.log(JSON.stringify(mod.houses));
"""
homes = json.loads(subprocess.check_output(["node", "-e", read_data]))
W, H = 595, 842
ink, muted, gold, white = "#103e38", "#47655c", "#ffda72", "#ffffff"
pdfmetrics.registerFont(TTFont("Body", str(public / "GeneralSans-Regular.ttf")))
pdfmetrics.registerFont(TTFont("Bold", str(public / "GeneralSans-Semibold.ttf")))
c = Canvas(str(catalog), pagesize=(W, H), pageCompression=1)
c.setTitle("Katalog domów Prenovi | STARTER i MASTER")
c.setAuthor("Prenovi")

def text(x, top, value, size=11, color=ink, bold=False, right=False):
    c.setFillColor(HexColor(color))
    c.setFont("Bold" if bold else "Body", size)
    (c.drawRightString if right else c.drawString)(x, H-top, value)

def block(x,y,w,h,fill):
    c.setFillColor(HexColor(fill))
    c.rect(x,H-y-h,w,h,fill=1,stroke=0)

def picture(name,x,y,w,h,cover=False):
    im = Image.open(public / (name+".webp")).convert("RGB")
    im.thumbnail((1400,1400) if cover else (1650,1650))
    scale=(max if cover else min)(w/im.width,h/im.height)
    iw,ih = scale*im.width,scale*im.height
    buf=BytesIO()
    im.save(buf,format="JPEG",quality=80 if cover else 84,optimize=True)
    c.saveState()
    path=c.beginPath()
    path.rect(x,H-y-h,w,h)
    c.clipPath(path,stroke=0)
    c.drawImage(ImageReader(buf),x+(w-iw)/2,H-y-h+(h-ih)/2,iw,ih)
    c.restoreState()

def footer(index):
    block(32,793,531,0.6,"#cedbd5")
    text(32,817,"PRENOVI",11,bold=True)
    text(139,817,"795 700 707     /     sprzedaz@prenovi.pl",10,muted)
    if index>2:
        text(486,817,"Porównanie",10,ink,True,True)
        c.linkRect("", "all", (416,15,490,40),relative=0,thickness=0)
    text(563,817,str(index).zfill(2),11,ink,True,True)
    c.showPage()

logo=fitz.open(public/"logo.svg")
pix=logo[0].get_pixmap(matrix=fitz.Matrix(5,5),alpha=True)
c.drawImage(ImageReader(BytesIO(pix.tobytes("png"))),32,H-55,142,23.5,mask="auto")
text(562,49,"STARTER   /   MASTER",12,ink,True,True)
picture("large-0",0,86,W,516,True)
block(0,602,W,240,ink)
text(32,689,"Katalog domów",56,white,True)
text(34,730,"10 projektów z prefabrykatów betonowych",19,white)
block(34,766,528,1,gold)
text(34,803,"Rzuty, ceny i wymiary działek",14,white)
text(562,803,"prenovi.pl",14,gold,True,True)
c.showPage()
c.bookmarkPage("all")
c.addOutlineEntry("Porównanie domów","all")
text(32,62,"Porównanie domów",37,ink,True)
text(32,94,"Wybierz wiersz, aby przejść do rzutu domu.",13,muted)
block(32,127,531,42,ink)
cols=[42,151,248,323,476,551]
for j,t in enumerate(["Projekt","Pow. pom.","Sypialnie","Min. działka","Cena","Str."]):
    text(cols[j],153,t,10,white,True,j>3)
n=3
for i,h in enumerate(homes):
    y=169+i*47
    if i%2==0: block(32,y,531,47,"#eff4ed")
    fields=[h["name"],h["area"]+" m²",h["bedrooms"],h["plot"]+" m",h["price"]+" zł",str(n)]
    for j,value in enumerate(fields):
        text(cols[j],y+28,value,10.6,ink,j in (0,4),j>3)
    c.linkRect("",h["slug"],(32,H-y-47,563,H-y),relative=0,thickness=0)
    n+=max(1,len(h["variants"]))
text(32,682,"Jak czytać zestawienie?",16,bold=True)
for i,line in enumerate([
    "Podajemy powierzchnię pomieszczeń i ceny bazowe brutto za stan deweloperski.",
    "Zmiany w projekcie i dodatki wymagają osobnej wyceny.",
    "Minimalne wymiary działki są orientacyjne. Możliwość budowy potwierdza projektant.",
    "Aktualną cenę i zakres prac potwierdź z doradcą Prenovi."
]):
    text(32,706+19*i,line,11,muted)
footer(2)
n=3
for h in homes:
    for v,variant in enumerate(h["variants"] or [""]):
        if not v:
            c.bookmarkPage(h["slug"])
            c.addOutlineEntry(h["name"],h["slug"])
        picture(h["pics"][0],0,0,W,254,True)
        text(32,303,h["name"],31,ink,True)
        text(563,300,h["price"]+" zł",23,ink,True,True)
        text(32,328,h["type"]+"    /    "+(variant or h["bedrooms"]+" sypialnie"),13,muted)
        text(563,327,"Stan deweloperski",11,muted,False,True)
        desc=simpleSplit(h["description"],"Body",11.6,531)
        assert len(desc)<=2
        for i,line in enumerate(desc): text(32,354+i*16,line,11.6)
        block(32,391,531,61,"#eff4ed")
        for x,key,label in [(46,"area","Pow. pomieszczeń"),(222,"foot","Pow. zabudowy"),(382,"plot","Minimalna działka")]:
            text(x,413,label,10,muted)
            text(x,436,h[key]+(" m" if key=="plot" else " m²"),15,ink,True)
        levels=h["levels"]
        width=531 if levels==1 else 260
        for j in range(levels):
            x=32+j*271
            text(x,480,"Parter" if j==0 else "Piętro",13,bold=True)
            pic=h["plans"][v*levels+j][0]
            picture(h["slug"]+"-"+str(pic),x,488,width,294)
        footer(n)
        n+=1
c.save()
doc=fitz.open(catalog)
assert len(doc)==17 and len(doc[1].get_links())==len(homes)
for i in [0,1,4]:
    page=doc[i]
    preview=page.get_pixmap(matrix=fitz.Matrix(2,2))
    Image.frombytes("RGB",(preview.width,preview.height),preview.samples).save(public/f"katalog-{i+1}.webp",quality=90)
(public/catalog.name).write_bytes(catalog.read_bytes())
print(len(doc),"pages,",catalog.stat().st_size,"bytes")
