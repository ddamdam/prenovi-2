import json,re
from pathlib import Path
from playwright.sync_api import sync_playwright
data=Path("app/data.ts").read_text(encoding="utf-8")
rows=[re.findall(r'"([^"]+)"',s) for s in re.findall(r'pics: \[([^\]]+)\]',data)]+[h["pics"] for h in json.loads(Path("app/homes.json").read_text(encoding="utf8"))]
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=r'C:\Users\damia\AppData\Local\ms-playwright\chromium-1155\chrome-win\chrome.exe')
    p=b.new_page(viewport=dict(width=1640,height=1380))
    p.goto((Path.cwd()/'public').as_uri()+'/')
    p.set_content('<style>div{display:flex;gap:4px}figure{margin:0;font:13px Arial}img{display:block;width:158px;height:118px;object-fit:contain;background:#EEE}</style>'+''.join('<div>'+''.join(f'<figure><img src="{s}.webp">{s}</figure>' for s in row)+'</div>' for row in rows))
    p.screenshot(path='audyt/house-pics.png',full_page=True)
    b.close()
