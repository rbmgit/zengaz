from playwright.sync_api import sync_playwright
import os,json
from pathlib import Path
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME_PATH'),args=['--no-sandbox','--disable-gpu'])
 p=b.new_page(viewport={'width':390,'height':844})
 p.set_default_timeout(6000)
 p.on('pageerror',lambda e:print(e))
 root=Path('previews/public-preview.html').resolve().as_uri()
 p.goto(root+'#/collections/')
 f=p.frame_locator('iframe')
 q=f.locator
 q('.peek').first.wait_for()
 actual=q('body').evaluate("""()=>Array.from(document.querySelectorAll('.peek'),a=>{a.click();const d=document.querySelector('#quick');const v=[a.dataset.quick,d.querySelector('#name').textContent,d.querySelector('#cost').textContent];d.close();return v})""")
 assert len(actual)==37
 for x in json.loads(Path("data/products.json").read_text()):
  assert [x['sku'],x['name'],'Rp'+format(x['price'],',').replace(',','.')] in actual
 print('PASS 37 Quick View names and prices')
 q('.peek[data-quick="ZG-0003"]').click()
 p.screenshot(path='screenshots/quick-mobile.png')
 q('#quickQty').fill('2')
 q('#quickCart').click()
 q('.line:visible').first.wait_for()
 assert '390.000' in q('#sum').inner_text()
 q('#basket a[href="/collections/"]').click()
 q('.peek[data-quick="ZG-0012"]').click()
 q('#quickCart').click()
 q('.line:visible').nth(1).wait_for()
 assert '575.000' in q('#sum').inner_text() and q('#bagCount').inner_text()=='3'
 q('[data-key="ZG-0012"] input').fill('2')
 q('[data-key="ZG-0012"] input').press('Tab')
 assert '760.000' in q('#sum').inner_text()
 p.screenshot(path='screenshots/cart-mobile.png')
 q('#next').click()
 q('#estimate').wait_for()
 assert q('#estimate').is_disabled() and q('#submitTrade button[type=submit]').is_disabled()
 for i,v in enumerate(['Jawa Tengah','Kabupaten Tegal','Slawi','Slawi Wetan']):
  q('#loc'+str(i)).click()
  q('#picker input').fill(v)
  q('#options button').first.click()
 assert q('[name=postcode]').input_value()=='52411'
 q('#loc0').click();q('#picker input').fill('Jawa Barat');q('#options button').first.click()
 assert q('[name=postcode]').input_value()=='' and q('#loc2').is_disabled()
 print('PASS offline postcode and parent reset')
 for w in [320,360,390,430,768,1440]:
  p.set_viewport_size({'width':w,'height':844})
  p.wait_for_timeout(160)
  assert q(".selection").evaluate("e=>e.open")==(w>800)
  assert q('html').evaluate('el=>el.scrollWidth<=innerWidth')
  if w in [390,1440]:
   height=q('#basket').evaluate('el=>el.offsetHeight')
   p.set_viewport_size({'width':w,'height':height+120})
   p.screenshot(path=f'screenshots/checkout-{w}.png')
 if not q(".selection").evaluate("e=>e.open"):q(".selection summary").click()
 q('[data-key="ZG-0012"] button').click()
 assert '390.000' in q('#sum').inner_text()
 print('PASS preview cart counts 3, qty changes, subtotal, remove, disabled checkout, 6 widths')
 b.close()
