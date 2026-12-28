"""Separate acceptance run against the built site with no knowledge of the CSS declarations."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import os,json,subprocess,time
srv=subprocess.Popen(["node","scripts/serve.mjs"],env={**os.environ,"PORT":"8319"})
rows=[]
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.getenv("CHROME_PATH"),args=['--no-sandbox','--disable-gpu'])
  for w in [320,360,375,390,414,430,768,820,1024,1280,1440,1920]:
   page=b.new_page(viewport={'width':w,'height':844})
   page.add_init_script("""localStorage.setItem('zg4-keranjang',JSON.stringify({'ZG-0003':2,'ZG-0033':1}))""")
   page.goto('http://127.0.0.1:8319/checkout/')
   page.evaluate('document.fonts.ready')
   summary=page.locator(".selection")
   upper=page.locator('#submitTrade')
   a=summary.bounding_box()
   c=upper.bounding_box()
   check={'width':w,'fits':page.evaluate("document.documentElement.scrollWidth<=innerWidth"),'labelled':page.locator("#submitTrade h2").count()==4,'heading_px':page.locator("h1").evaluate("e=>parseFloat(getComputedStyle(e).fontSize)")}
   if w<=800:
    check['collapsed']=not summary.evaluate("e=>e.open")
    summary.locator("summary").click()
    check['single_column']=summary.bounding_box()['y']+summary.bounding_box()['height']<=upper.bounding_box()['y']+1
    check['shows_total']="615.000" in summary.inner_text()
    summary.locator("summary").click()
   else:
    check['on_right']=c['x']+c['width']<a['x']
    check['aligned']=abs(a['y']-c['y'])<4
    page.evaluate("window.scrollTo(0,360)")
    page.wait_for_timeout(450)
    check['sticky']=0<=summary.bounding_box()['y']<=35
   check['target_heights']=page.locator('#submitTrade input:not([type=hidden],[type=checkbox]),#submitTrade button,#submitTrade textarea,.selection summary').evaluate_all('els=>els.filter(e=>e.offsetWidth).every(e=>e.offsetHeight>=44)')
   check['blocked_payment']=page.locator('#submitTrade button[type=submit]').is_disabled()
   rows.append(check)
   page.close()
  b.close()
finally:srv.terminate();srv.wait()
Path('evidence/checkout-review.json').write_text(json.dumps(rows,indent=2))
failed=[r for r in rows if not all(r.values()) or r['heading_px']>36]
print(len(rows),'widths checked',failed)
assert not failed
