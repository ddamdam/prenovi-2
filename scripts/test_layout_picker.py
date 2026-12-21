from playwright.sync_api import sync_playwright,expect
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=r'C:\Users\damia\AppData\Local\ms-playwright\chromium-1155\chrome-win\chrome.exe')
    p=b.new_page(viewport=dict(width=1440,height=900),reduced_motion="reduce")
    p.set_default_timeout(30000)
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    base='http://127.0.0.1:3100/'
    p.goto(base,wait_until='domcontentloaded',timeout=65000)
    p.wait_for_function('document.querySelector("form button[type=submit]:enabled")')
    p.locator('#domy').evaluate("e=>e.scrollIntoView({block:'start',behavior:'instant'})")
    p.wait_for_timeout(750)
    p.screenshot(path='audyt/home-projects-1440.png')
    p.get_by_role('link',name='Skonfiguruj dom marzeń',exact=True).click()
    p.wait_for_url('**/konfigurator/',timeout=60000)
    p.get_by_role("dialog",name="Wybierz dom do konfiguracji").get_by_role("link",name="STARTER 87").click()
    p.wait_for_url('**/konfigurator/prenovi-87/',timeout=60000)
    p.get_by_role("button",name="Elewacja",exact=True).wait_for()
    assert p.locator('dialog[open]').count()==0
    print('CTA OK')
    for slug,levels,count in [('prenovi-156',1,3),('prenovi-160',2,3),('master-160k',2,2)]:
        url=base+'konfigurator/'+slug+'/'
        p.goto(url,wait_until='domcontentloaded',timeout=65000)
        d=p.get_by_role('dialog',name='Wybierz układ domu')
        d.wait_for()
        opts=d.get_by_role('group',name='Układ pomieszczeń').get_by_role('button')
        assert opts.count()==count
        plans=d.locator('button img')
        assert plans.count()==levels
        before=plans.last.get_attribute('src')
        opts.nth(1).click()
        selected=opts.nth(1).inner_text()
        assert plans.last.get_attribute('src')!=before
        plans.evaluate_all("imgs=>Promise.all(imgs.map(el=>el.decode()))")
        for w in [1440,390,320]:
            p.set_viewport_size(dict(width=w,height=900 if w==1440 else 844))
            p.wait_for_timeout(300)
            assert d.evaluate('e=>e.scrollWidth<=e.clientWidth')
            if w>320:p.screenshot(path=f'audyt/layout-{slug}-{w}.png')
        d.get_by_role('button',name='Powiększ rzut').last.click()
        z=p.get_by_role('dialog',name='Powiększony rzut')
        z.wait_for()
        p.keyboard.press('Escape')
        z.wait_for(state='hidden')
        expect(d).to_be_visible()
        d.get_by_role('button',name='Wybierz układ',exact=True).click()
        d.wait_for(state='hidden')
        p.get_by_role('button',name='Podsumowanie i wycena',exact=True).click()
        edit=p.get_by_role('button',name="Edytuj – Układ domu")
        expect(edit).to_contain_text(selected)
        p.get_by_role('button',name="Udostępnij",exact=True).click()
        shared=p.locator('#variant-url').input_value()
        edit.click()
        d.wait_for()
        expect(opts.nth(1)).to_have_attribute('aria-pressed','true')
        opts.first.click()
        p.keyboard.press('Escape')
        d.wait_for(state='hidden')
        expect(p.get_by_role('button',name='Układ domu')).to_contain_text(selected)
        if slug=='prenovi-156':
            p.goto(shared,wait_until='domcontentloaded',timeout=65000)
            expect(edit).to_contain_text(selected,timeout=20000)
            assert not d.count()
        print(slug,selected,'OK')
        p.set_viewport_size(dict(width=1440,height=900))
    assert not errors,errors
    b.close()
