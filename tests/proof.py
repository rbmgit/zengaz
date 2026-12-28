"""Run after DB evidence capture. Uses local HTTP only, no external network."""
from pathlib import Path as P
import json,csv,re,subprocess,time,os,hashlib
from lxml import html
from playwright.sync_api import sync_playwright
from xml.etree import ElementTree as ET
from urllib.parse import urlsplit
os.chdir(P(__file__).resolve().parents[1])
folder=P("evidence");resp=folder/"responses"
h=json.loads((folder/"headers.json").read_text())
def read(k):return (resp/h[k]['file']).read_text()
pages=[urlsplit(x[0].text).path for x in ET.fromstring(read('/sitemap.xml'))]
prod='https://zengaz.id'
rows=[];issues=[];titles=set();descs=set()
def classify(p,t):
 if p.startswith('/product/'):return 'Desain dan harga','korek ZENGAZ '+t+' harga'
 if p.startswith('/collections/'):return 'Katalog' if p=='/collections/' else 'Perbandingan motif','korek ZENGAZ '+t
 if p.startswith('/panduan/'):return 'Panduan','ZENGAZ '+t
 return {'/':('Navigasi merek','ZENGAZ Indonesia'),'/faq/':('Bantuan','cara pesan ZENGAZ'),'/safety/':('Penyimpanan','keselamatan korek ZENGAZ'),'/partnership/':('Kemitraan','kemitraan toko ZENGAZ'),'/lookbook/':('Inspirasi visual','foto motif ZENGAZ'),'/about/':('Identitas','tentang ZENGAZ Indonesia')}.get(p,('Layanan',t+' ZENGAZ Indonesia'))
def inspect(raw):
 d=html.fromstring(raw)
 return dict(title=d.xpath('string(//title)'),description=d.xpath('string(//meta[@name="description"]/@content)'),canonical=d.xpath('string(//link[@rel="canonical"]/@href)'),robots=d.xpath('string(//meta[@name="robots"]/@content)') or "default",h1s=[' '.join(n.text_content().split()) for n in d.xpath('//h1')],links=sorted(set(d.xpath('//a[starts-with(@href,"/")]/@href'))),schema=[i['@type'] for txt in d.xpath('//script[@type="application/ld+json"]/text()') for i in json.loads(txt)['@graph']],photos=len(d.xpath('//img')),og=d.xpath('string(//meta[@property="og:url"]/@content)'),bytes=len(raw.encode()))
preview=inspect(P('previews/public-preview.html').read_text())
(folder/'preview-vs-production.json').write_text(json.dumps({'offline_shell':preview,'production_home':inspect(read('/'))},ensure_ascii=False,indent=2))
srv=subprocess.Popen(['node','scripts/serve.mjs'],env={**os.environ,'PORT':'8298'})
try:
 time.sleep(.6)
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=os.getenv('CHROME_PATH'),args=['--no-sandbox','--disable-gpu'])
  tab=browser.new_page(java_script_enabled=False,viewport={'width':1440,'height':960})
  for k in pages:
   raw=read(k)
   audit=inspect(raw)
   r=tab.goto('http://127.0.0.1:8298'+k,wait_until="domcontentloaded")
   static=inspect(r.text())
   nojs=tab.locator('h1').count()==1 and tab.locator('h1').is_visible() and len(tab.locator('main').inner_text())>35
   fields=['title','description','canonical','robots','h1s','links','schema','og']
   diffs=[f for f in fields if audit[f]!=static[f]]
   ok=all([nojs,r.status==200,h[k]['status']==200,audit['title'] and audit['title'] not in titles,audit['description'] and audit['description'] not in descs,audit['canonical']==audit['og']==prod+k,not diffs,'noindex' not in audit['robots'],not h[k]['headers'].get('x-robots-tag'),len(audit['h1s'])==1,audit['links'],audit['schema'],'data:image/' not in raw])
   if not ok:issues.append([k,diffs,nojs])
   titles.add(audit['title']);descs.add(audit['description'])
   heading=audit['h1s'][0]
   intent,term=classify(k,heading)
   if k in ['/','/collections/shark/','/product/blue-astronaut/','/panduan/merawat-desain/']:tab.screenshot(path=str(folder/('no-js-'+h[k]['file']+'.png')))
   rows.append(dict(url=prod+k,status=h[k]['status'],result='PASS' if ok else 'CHECK',js_disabled=nojs,canonical=audit['canonical'],title=audit['title'],description=audit['description'],h1=heading,robots=audit['robots'],x_robots=h[k]['headers'].get('x-robots-tag','absent'),og_url=audit['og'],schema=' + '.join(audit['schema']),internal_destinations=len(audit['links']),image_tags=audit['photos'],html_bytes=audit['bytes'],intent=intent,keyword_hypothesis=term,response=h[k]['file'],sha256=hashlib.sha256(raw.encode()).hexdigest()))
  browser.close()
finally:srv.terminate();srv.wait()
with (folder/'SEO_URLS.csv').open('w',encoding='utf-8-sig',newline='') as f:
 w=csv.DictWriter(f,fieldnames=rows[0]);w.writeheader();w.writerows(rows)
print(len(rows),'URLs',len(titles),'titles',len(descs),'descriptions',issues)
assert not issues
