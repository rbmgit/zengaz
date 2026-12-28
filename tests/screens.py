from playwright.sync_api import sync_playwright
import subprocess,time,os,sys,json
from pathlib import Path
from urllib.parse import urlsplit
from xml.etree import ElementTree
base='http://127.0.0.1:8262'
root=Path(sys.argv[1] if len(sys.argv)>1 else '.').resolve()
out=Path(sys.argv[2] if len(sys.argv)>2 else 'screenshots/audit').resolve()
out.mkdir(parents=True,exist_ok=True)
paths=[urlsplit(n.text).path for n in ElementTree.parse(root/'dist/sitemap.xml').findall('{*}url/{*}loc')]+['/keranjang/','/checkout/','/akun/','/pesanan/','/penawaran/']
srv=subprocess.Popen(['node','scripts/serve.mjs'],cwd=root,env={**os.environ,'PORT':'8262'})
errors=[]
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.getenv('CHROME_PATH'),args=['--no-sandbox','--disable-gpu'])
  for w in (390,1440):
   page=b.new_page(viewport={'width':w,'height':844 if w==390 else 960})
   page.on('pageerror',lambda e:errors.append(str(e)))
   page.add_init_script("""for(const k of ['keranjang','penawaran'])localStorage.setItem('zg4-'+k,JSON.stringify({'ZG-0003':1,'ZG-0012':2}))""")
   for p in paths:
    a=page.goto(base+p)
    assert a.status==200
    page.evaluate("""async()=>{await document.fonts.ready;await Promise.all([...document.images].filter(i=>i.offsetWidth).map(i=>{i.loading='eager';return i.decode().catch(()=>{})}))}""")
    if page.evaluate("document.documentElement.scrollWidth>innerWidth"):errors.append([w,p])
    page.screenshot(path=str(out/((p.strip('/').replace('/','_') or 'home')+f'-{w}.jpg')),quality=79,full_page=True,animations='disabled')
   page.close()
  b.close()
 print(len(paths)*2,'renders',errors)
 assert not errors
finally:srv.terminate();srv.wait()
