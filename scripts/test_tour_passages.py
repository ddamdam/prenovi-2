"""Aim at each door from a panorama, then navigate using its actual hotspot."""
import math
from playwright.sync_api import sync_playwright, expect

rooms = [
    (1581,708,1960,717,-.12), (1842,1078,2020,1175,-.32),
    (530,1060,299,1130,-.37), (504,649,366,374,-.35),
    (790,644,762,328,-.35), (1152,649,1128,330,-.35),
    (1131,921,1128,1040,-.42), (844,1085,725,1019,-.47),
    (1401,1092,1440,480,-.165), (913,813,521,810,-.08),
    (1620,1100,1622,911,-.155), (1247,1143,1069,1196,-.408)
]
opposite = [(6,5,1169,734),(5,6,1126,894),(7,4,815,734),(4,7,818,894),
            (2,3,532,734),(3,2,541,894),(9,8,1402,891),(8,9,1311,814),(6,0,1311,759)]
doors = [(0,1,1830,894),(0,8,1402,891),(0,9,1311,814),(8,11,1311,1142),
         (1,10,1690,1131),(9,2,541,894),(9,3,532,734),(9,4,815,734),
         (9,5,1169,734),(9,6,1126,894),(9,7,818,894)]

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=r'C:\Users\damia\AppData\Local\ms-playwright\chromium-1155\chrome-win\chrome.exe',
                                args=['--enable-unsafe-swiftshader'])
    for w,h in [(1132,884),(375,812)]:
        p = browser.new_page(viewport=dict(width=w,height=h),has_touch=True,reduced_motion="reduce")
        errors=[]
        p.on("pageerror",lambda e: errors.append(str(e)))
        p.goto("http://127.0.0.1:3100/konfigurator/master-120/#spacer/lazienka-1",timeout=90000)
        d = p.locator("dialog[open]")
        c = d.locator("canvas")
        nav = d.get_by_role("group",name="Przejdź do pomieszczenia").locator("button")
        def loaded(i):
            expect(c).to_have_attribute("data-view",f"panorama-{i}",timeout=30000)
        loaded(6)
        names = nav.evaluate_all('buttons=>buttons.map(b=>b.ariaLabel)')
        def aim(i,x,z,tilt=-.105):
            nav.nth(i).click()
            loaded(i)
            a,b,u,v,pitch = rooms[i]
            angle = math.remainder(math.atan2(u-a,b-v)-math.atan2(x-a,b-z),math.tau)
            # Use pointer capture so a 180-degree turn works even on a phone.
            ax,ay = w*.5,h*.31
            p.mouse.move(ax,ay)
            p.mouse.down()
            p.mouse.move(ax+angle*200,ay+(tilt-pitch)*250,steps=4)
            p.mouse.up()
            p.wait_for_timeout(160)
        def snap(label):
            p.screenshot(path=f"audyt/tour-{label}-{w}.jpg",type="jpeg",quality=92)
        # A door behind the viewer or above the frame must not stick to an edge.
        corridor=d.get_by_role("button",name="Przejdź do · Korytarz",exact=True)
        aim(6,1150,810)
        expect(corridor).to_be_visible()
        start=corridor.bounding_box()
        aim(6,1150,810,.12)
        assert corridor.bounding_box()["y"] > start["y"] + 40
        aim(6,1150,810,-1.16)
        expect(corridor).to_have_count(0)
        aim(6,1131,1040)
        expect(corridor).to_have_count(0)
        snap("away")
        nav.nth(0).click()
        loaded(0)
        expect(d.get_by_role("button",name="Przejdź do · Kuchnia",exact=True)).to_be_visible()
        expect(corridor).to_have_count(0)
        for i,j,x,z in opposite+doors+[(b,a,x,z) for a,b,x,z in doors]:
            if (i,j)==(8,11):
                # Centre of the utility room, independently of the door at 1311,1142.
                x,z=(999+1302)/2,(1076+1289)/2
            aim(i,x,z,-.16 if (i,j) in [(1,10),(8,11)] else -.105)
            b=d.get_by_role("button",name="Przejdź do · "+names[j],exact=True)
            markers=d.locator('button[aria-label^="Przejdź do · "]')
            positions=markers.evaluate_all("""buttons=>buttons.map(b=>{
                const r=b.getBoundingClientRect()
                return [r.x,r.y,r.right,r.bottom,b.querySelectorAll('svg').length]
            })""")
            assert positions and len(set(box[1] for box in positions))==1,positions
            assert all(box[-1]==1 and box[0]>=0 and box[2]<=w for box in positions),positions
            assert all(a[2]<b[0] for a,b in zip(positions,positions[1:])),positions
            if (i,j) in [(1,10),(8,11)]:
                icon=b.bounding_box()
                view=c.bounding_box()
                for axis,span in [('x','width'),('y','height')]:
                    assert abs(icon[axis]+icon[span]/2-view[axis]-view[span]/2)<3,icon
                snap("kitchen-pantry" if i==1 else "hall-laundry")
            if (i,j) in [(6,5),(3,2),(4,7),(9,8),(9,3)]:
                snap(f"pass-{i}-{j}")
            print(w,i,j,flush=True)
            expect(b).to_be_visible(timeout=2000)
            b.tap(timeout=3000)
            loaded(j)
        aim(4,607,455,-.15)
        snap("art")
        aim(0,2112,632,.20)
        snap("gable")
        aim(8,1392,1311)
        snap("entry")
        nav.nth(10).click()
        loaded(10)
        p.wait_for_timeout(300)
        snap("pantry")
        assert not errors,errors
        p.close()
    browser.close()
