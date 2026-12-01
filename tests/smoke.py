import subprocess,time
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(['python3','-m','http.server','8765','-d','dist-test'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
errs=[]
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=b.new_page(viewport={'width':1500,'height':850}); pg.add_init_script(open('tests/fake-supabase.js').read())
    pg.on('pageerror',lambda e: errs.append('PAGEERR '+str(e))); pg.on('console',lambda m: errs.append('CONSOLE '+m.text) if m.type=='error' and 'font' not in m.text.lower() and 'ERR_' not in m.text else None)
    pg.goto('http://localhost:8765/'); pg.wait_for_timeout(5000); pg.screenshot(path='tests/out-l_office.png')
    for n in ['dashboard','tasks','projects','team','performance','messages','notifications','settings']:
        pg.evaluate(f"location.hash='#/{n}'"); pg.wait_for_timeout(1200)
        txt=pg.inner_text('#page')[:60].replace('\n',' | '); print(n,'->',txt)
        if n in('tasks','dashboard'): pg.screenshot(path=f'tests/out-l_{n}.png')
    pg.evaluate("location.hash='#/tasks'"); pg.wait_for_timeout(800); pg.click('tr.row'); pg.wait_for_timeout(1500); pg.screenshot(path='tests/out-l_modal.png')
    print('modal:',pg.inner_text('.modal')[:80].replace('\n',' | '))
    b.close()
srv.terminate(); print('ERRORS:',errs[:8])
