"""Capture the same 112 degree orbit as the UE study, without viewer controls."""
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=r'C:\Users\damia\AppData\Local\ms-playwright\chromium-1155\chrome-win\chrome.exe',args=['--enable-unsafe-swiftshader'])
 p=b.new_page(viewport=dict(width=1800,height=1080),reduced_motion="reduce",device_scale_factor=1.5)
 p.goto('http://127.0.0.1:3100/konfigurator/master-120/#360',timeout=65000)
 c=p.locator('canvas[tabindex="0"]')
 c.wait_for()
 p.add_style_tag(content="""main *:not(:has(canvas),canvas){visibility:hidden!important}
 main *::after, main *::before {display:none!important}
 main div:has(>canvas), main div:has(>div>canvas),main canvas{width:1280px!important;height:935px!important;position:absolute!important;left:0!important;top:0!important;overflow:visible!important}
 """)
 p.wait_for_load_state('networkidle')
 p.wait_for_timeout(1450)
 box=c.bounding_box()
 x,y=box['x']+box['width']*.75,box['y']+box['height']*.5
 p.mouse.move(x,y)
 p.mouse.down()
 p.mouse.move(x-(112-int(p.locator('output').text_content()[:-1]))*box['width']/280,y)
 p.mouse.up()
 p.wait_for_timeout(1350)
 print(p.locator('output').text_content(),box)
 assert p.locator('output').text_content()=='112°'
 p.screenshot(clip=dict(x=box['x'],y=box['y']+107,width=1280,height=800),path='public/master-120/three-112.png')
 b.close()
