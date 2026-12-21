from playwright.sync_api import sync_playwright,expect
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=r'C:\Users\damia\AppData\Local\ms-playwright\chromium-1155\chrome-win\chrome.exe')
    p=browser.new_page(viewport=dict(width=1440,height=900), reduced_motion='reduce')
    p.set_default_timeout(30000)
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    base='http://127.0.0.1:3100/'
    def load(slug):
        p.goto(base+slug,wait_until='domcontentloaded',timeout=65000)
        p.wait_for_function('document.querySelector("form button[type=submit]:enabled")')
        p.evaluate('document.fonts.ready')
    def snap(where,fn):
        el=p.locator(where)
        el.evaluate("e=>e.scrollIntoView({block:'start',behavior:'instant'})")
        p.wait_for_timeout(380)
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
        p.screenshot(path=f'audyt/{fn}.png')
    load('')
    assert "4 miesiące" in p.locator('h1').first.inner_text()
    links=p.locator('#domy .allHomes a')
    assert links.count()==2
    assert [a.get_attribute('href') for a in links.all()]==['/projekty/','/konfigurator/']
    for w in [1440,390]:
        p.set_viewport_size(dict(width=w,height=900))
        snap('#domy','home-projects-'+str(w))
        b1,b2=[a.bounding_box() for a in links.all()]
        assert abs(b1['width']-b2['width'])<1 and (b1['y']==b2['y'])==(w==1440)
    print("Home OK")
    for slug,w in [('prenovi-87',1440),('prenovi-166',1440),('prenovi-102',390),('prenovi-87',320)]:
        p.set_viewport_size(dict(width=w,height=900 if w>400 else 844))
        load(slug+'/')
        model=p.locator('h1').first.inner_text()
        cta=p.locator('#configure-project')
        assert cta.get_attribute('href')=='/konfigurator/'+slug+'/'
        assert 'brutto' not in p.locator('section[data-model]').inner_text()
        snap('section[data-model]',f'final-hero-{slug}-{w}')
        snap('#informacje',f'final-info-{slug}-{w}')
        assert p.locator('#rzuty .plan').count()==(2 if slug=='prenovi-166' else 1)
        rooms=p.locator('#informacje details').first
        assert rooms.locator('dl').first.is_visible()
        snap('#informacje details:first-of-type >> nth=0',f'final-rooms-{slug}-{w}')
        for section in ['dzialka','kontakt']:
            box=p.locator('#'+section)
            snap('#'+section,f'final-{section}-{slug}-{w}')
            assert not box.locator('select[name=Model]').count()
            assert box.locator('input[name=Model]').input_value()==model
            assert box.locator('img').first.is_visible()
            if section=='dzialka':
                box.locator('[name="Działka"]').fill("Marki 44")
            box.get_by_role('button',name='Dalej',exact=True).click()
            assert not box.get_by_text('Wstecz',exact=True).count()
            assert box.locator('img').first.is_visible()
            box.locator('[name="Imię"]').fill('Anna')
            box.locator('[type="tel"]').fill('500123456')
            box.get_by_role('button',name='Podgląd zgłoszenia').click()
            expect(box.locator('.preview')).to_contain_text(model)
            if section=='dzialka': expect(box.locator('.preview')).to_contain_text('Marki 44')
        print(slug,w,"OK")
    assert not errors,errors
    browser.close()
