from playwright.sync_api import sync_playwright,expect
from pathlib import Path
out=Path('audyt/hero')
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=r'C:\Users\damia\AppData\Local\ms-playwright\chromium-1155\chrome-win\chrome.exe')
    p=b.new_page(viewport=dict(width=1140,height=600))
    for w in [1440,390]:
        grid=2 if w==1440 else 3
        labels=['Cena','Ogród','Wyszukiwarka','Konfigurator','Typ domu','Oryginał']
        html=f'<meta charset=utf-8><style>body{{margin:0;padding:16px 22px 24px;display:grid;grid-template-columns:repeat({grid},1fr);gap:22px;background:#e8eee8;color:#103e38;font:600 19px/2.1 Arial}}img{{display:block;width:100%;border-radius:8px}}</style>'
        for i,name in enumerate(labels,1):
            if (out/f'{i}-{w}.jpg').exists(): html+=f'<div>{i:02} &nbsp; {name}<img src="{i}-{w}.jpg"></div>'
        file=out/'porownanie.html'
        file.write_text(html,encoding="utf-8")
        p.goto(file.absolute().as_uri())
        p.screenshot(type='jpeg',quality=94,full_page=True,path=str(out/f'porownanie-{w}.jpg'))
    b.close()
