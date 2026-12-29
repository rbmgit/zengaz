
from playwright.sync_api import sync_playwright
from pathlib import Path
from urllib.request import urlopen
import subprocess,time,json,os
root=Path(__file__).resolve().parents[1]
os.chdir(root)
server=subprocess.Popen(['node','scripts/serve.mjs'])
base='http://127.0.0.1:'+os.environ.get('PORT','8080')
results=[]; errors=[]; audits={}; out=root/'screenshots'
widths=[320,360,375,390,414,430,768,1024,1280,1440,1920]
def check(label,ok):
 if not ok:print('FAIL',label,flush=True)
 results.append([label,bool(ok)])
def visit(path):
 page.goto(base+path)
 page.locator('.metric' if path=='/admin/' else '#content > *' if path.startswith('/admin/') else 'h1').first.wait_for()
 page.evaluate('document.fonts.ready')
def snap(name):
 page.evaluate('window.scrollTo(0,0)')
 page.wait_for_timeout(300)
 page.screenshot(path=str(out/(name+'.png')))
def scan(key):
 page.add_script_tag(path='node_modules/axe-core/axe.min.js')
 audits[key]=page.evaluate("""async()=> (await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})).violations.map(v=>[v.id,v.impact,v.nodes.length,v.nodes[0].target])""")
 print('axe',key,audits[key],flush=True)
def path_ends(selector,suffix):
 src=page.get_attribute(selector,'src')
 return bool(src) and src.split('?',1)[0].split('#',1)[0].endswith(suffix)
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.getenv('CHROME_PATH') or None,args=['--no-sandbox','--disable-gpu','--disable-dev-shm-usage'])
  page=b.new_page(has_touch=True);page.set_default_timeout(5500)
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.on('dialog',lambda d:d.accept())
  routes=['/','/collections/','/product/blue-astronaut/','/partnership/','/lookbook/','/about/','/contact/','/terms/','/privacy/','/safety/','/penawaran/','/checkout/','/keranjang/','/akun/','/pesanan/','/panduan/','/panduan/membaca-motif/','/faq/']+['/admin/'+(x+'/' if x else '') for x in ['','products','collections','inventory','stock-movements','stocktake','media','partnerships','analytics','users','audit-logs','settings','verification','editorial','seo','orders','quotes','customers','payments']]
  for path in routes:
   visit(path)
   for w in widths:
    page.set_viewport_size({'width':w,'height':844 if w<600 else 960})
    check(path+' width '+str(w),page.evaluate('document.documentElement.scrollWidth<=innerWidth'))
    if path=='/':
     page.wait_for_function('''()=>document.querySelector('.pose-18 img').complete''')
     check('hero lead designs visible and clear of headline '+str(w),page.evaluate('''()=>{
       const rect=s=>document.querySelector(s).getBoundingClientRect()
       const h=rect('#title'),a=rect('.pose-18'),b=rect('.pose-14')
       const inside=x=>x.width>0&&x.left>0&&x.right<innerWidth
       return inside(a)&&inside(b)&&(innerWidth<=700?a.bottom<=h.top&&b.top>h.bottom:a.right<h.left&&b.left>h.right)
     }'''))
   print('checked',path,flush=True)
  for w,label in [(1440,'desktop'),(390,'mobile')]:
   page.set_viewport_size({'width':w,'height':844 if w<600 else 960})
   for path,name in [('/','homepage'),('/collections/','catalogue'),('/product/blue-astronaut/','product'),('/lookbook/','lookbook'),('/about/','about'),('/safety/','safety'),('/partnership/','partnership'),('/penawaran/','rfq'),('/panduan/','guide'),('/admin/','admin'),('/admin/verification/','verification'),('/admin/products/','admin-products')]:
    visit(path)
    page.evaluate('''async()=>{await document.fonts.ready;await Promise.all([...document.images].filter(i=>i.src&&i.getBoundingClientRect().width).map(i=>{i.loading="eager";return i.decode()}))}''')
    snap(name+'-'+label)
    if path in ['/','/lookbook/','/product/blue-astronaut/','/about/','/partnership/','/safety/']:
     page.screenshot(path=str(out/(name+'-'+label+'-full.png')),full_page=True)
    scan(name+'-'+label)
  visit('/')
  check('mobile hero contains only six visible designs',page.locator('.pose-33:visible').count()==0 and page.locator('.object:visible').count()==6)
  page.click('.scroll-tab');page.wait_for_timeout(500)
  check('category scroll',page.locator('.cats').evaluate('el=>el.scrollLeft>0'))
  page.click('.cats [data-group="CLIC by ZENGAZ"]')
  check('CLIC mapping',page.locator('.product:visible').get_attribute('data-sku')=='CL-0037')
  page.click('#clear');page.evaluate('window.scrollTo(0,0)');page.wait_for_timeout(450)
  page.click('.pose-18');check('campaign Shark',page.inner_text('#name')=='Shark Cyan')
  page.click('#flip');check('quick alternate',path_ends('#quick img','36.webp'))
  page.keyboard.press('Escape')
  page.click('#menu');check('navigation',page.locator('#nav').is_visible());page.keyboard.press('Escape');check('menu escape',not page.locator('#nav').is_visible())
  check('8 curated designs',page.locator('#products article:visible').count()==8);page.click('#more');check('load all',page.locator('#products article:visible').count()==37)
  page.click('#more')
  page.click('.cats [data-group="Shark"]');check('filter tab',page.locator('.product:visible').count()==4)
  page.click('#clear')
  page.click('.seek');page.fill('#q','ZG-0014');page.click('#apply');check('homepage search',page.locator('.product:visible').count()==1)
  visit('/lookbook/')
  for i,name in enumerate(['Shark Cyan','Orange Pop','Blue Astronaut','Floral Pop']):
   page.locator('.story').nth(i).click()
   check('lookbook '+name,page.inner_text('#name')==name)
   page.keyboard.press('Escape')
  visit('/collections/')
  n=lambda:page.locator('.product:visible').count()
  check('37 designs',n()==37)
  for term,size in [('astronaut',2),('ZG-0001',1),('ZG-001',1),('xxxxxx',0),('',37)]:
   page.fill('#q',term);check('search '+term,n()==size)
  check('approved prices',page.locator('[data-price]:not([data-price=""])').count()==37)
  page.fill('#q','zg-0001');page.reload();check('shareable query',n()==1)
  page.click('#showfilters');page.click('#reset');page.select_option('#collection','Shark');page.click('#apply');check('collection',n()==4)
  page.click('#showfilters');page.click('#reset');page.select_option('#sort','name');page.click('#apply')
  check('sort',page.locator('.product').first.get_attribute('data-title').startswith('Alien'))
  page.fill('#q','Blue Astronaut');page.click('.product:visible .switch');page.wait_for_selector('.product.ready.on');check('switch image',page.locator('.product.on').count()==1)
  page.click('.product:visible a');page.wait_for_selector('#mainPhoto')
  check('detail',page.url.endswith('/product/blue-astronaut/'))
  page.click('#next');check('next',path_ends('#mainPhoto','-06.webp'))
  page.locator('.stage').focus();page.keyboard.press('ArrowLeft');check('keyboard',path_ends('#mainPhoto','-05.webp'))
  cdp=page.context.new_cdp_session(page)
  for typ,x in [('touchStart',280),('touchMove',180),('touchEnd',0)]:
   cdp.send('Input.dispatchTouchEvent',{'type':typ,'touchPoints':([{'x':x,'y':215}] if x else [])})
  page.wait_for_timeout(200);check('touch swipe',path_ends('#mainPhoto','-06.webp'))
  page.click('#zoom');page.locator('#lightbox img').evaluate('img=>img.decode()')
  check('zoom',page.locator('#lightbox img').evaluate('img=>img.naturalWidth')==1262)
  page.keyboard.press('Escape');check('zoom escape',not page.locator('#lightbox').is_visible())
  page.fill('#qty','3');page.click('[data-rfq]');page.wait_for_selector('.line:visible');page.reload();check('RFQ saved',page.input_value('.line:visible input')=='3');page.click('.line:visible button');check('RFQ removed',not page.is_visible('.line:visible'))
  visit('/admin/products/');page.click('#after');check('pagination','2 / 4' in page.inner_text('#page'));page.fill('#search','Blue Astronaut')
  page.click('[data-edit]');page.fill('[name=name]','Changed demo name');page.click('#productform button')
  check('demo edit','Changed demo name' in page.inner_text('tbody'))
  page.locator('[data-pick]').first.check();page.click('#bulk');page.select_option('#batch [name=status]','draft');page.click('#batch button');page.fill('#commit input','demo');page.click('#commit button')
  check('bulk edit','draft' in page.inner_text('tbody'))
  page.click('#import');page.set_input_files('#file',{'name':'test.csv','mimeType':'text/csv','buffer':b'sku,name\nZG-0001,Sample\nZG-0001,Duplicate\n'})
  page.wait_for_selector('#dialogError:not(:empty)');check('CSV duplicates rejected','duplikat' in page.inner_text('#dialogError'))
  page.set_input_files('#file',{'name':'test.csv','mimeType':'text/csv','buffer':b'sku,name\nZG-0001,"Test, comma"\n'})
  page.wait_for_selector('#commit');page.fill('#commit input','demo');page.click('#commit button')
  check('CSV preview and commit','Test, comma' in page.inner_text('tbody'))
  with page.expect_download() as dl:page.click('#export')
  check('export',dl.value.suggested_filename=='produk.csv')
  visit('/admin/inventory/')
  for kind,qty in [('opening','10'),('outgoing','11')]:
   page.click('#move');page.select_option('[name=kind]',kind);page.fill('[name=quantity]',qty);page.click('#movement button')
   if kind=='opening':check('demo opening','10' in page.inner_text('tbody'))
  check('negative blocked','tidak mencukupi' in page.inner_text('#dialogError'))
  for mode in ['public','admin']:
   page.goto((root/'previews'/(mode+'-preview.html')).as_uri())
   f=page.frame_locator('iframe')
   if mode=='public':
    check('offline hero',f.locator('.pose-14 img').evaluate('async i=>{await i.decode();return i.naturalWidth===512}'))
    f.locator('.pose-18').click();f.locator('#flip').click();f.locator('#quick .close').click()
    f.locator('.seek').click();f.locator('#q').fill('neon visor');f.locator('#apply').click()
    check('offline search',f.locator('.product:visible').count()==1)
    f.locator('.product:visible .switch').click();f.locator('.product.ready.on').wait_for();f.locator('.product:visible a').click();f.locator('#next').click()
    check('offline alternate',f.locator('#mainPhoto').get_attribute('src').startswith('data:'))
    f.locator('[data-rfq]').click();f.locator('.line:visible').wait_for();check('offline RFQ shortlist',f.locator('.line:visible').count()==1)
   else:
    f.locator('#toggle').click();f.locator('nav .navGroup').filter(has_text='KATALOG').locator('summary').click();f.locator('nav a[href="/admin/products/"]').click();f.locator('#search').fill('shark')
    check('offline admin',f.locator('tbody tr').count()==4)
  b.close()
finally:
 server.terminate();server.wait()
 print('Checks',sum(x[1] for x in results),'/',len(results),'errors',errors)
 Path('tests/browser-results.json').write_text(json.dumps(dict(checks=results,errors=errors,axe=audits),indent=2))
assert not errors and all(x[1] for x in results) and all(not v for v in audits.values())

