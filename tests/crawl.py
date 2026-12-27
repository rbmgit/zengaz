"""Fetch the generated site on an isolated loopback port. No external requests."""
import subprocess,os,time,json,re,urllib.request,urllib.parse,xml.etree.ElementTree as xml
from pathlib import Path
import lxml.html
os.chdir(Path(__file__).resolve().parents[1])
base='http://127.0.0.1:8311'
proc=subprocess.Popen(['node','scripts/serve.mjs'],env={**os.environ,'PORT':'8311'})
def read(path):
 with urllib.request.urlopen(base+path) as r:
  assert r.status==200 and r.geturl()==base+path
  return r.read()
try:
 time.sleep(.5)
 assert b'https://zengaz.id/sitemap.xml' in read('/robots.txt')
 root=xml.fromstring(read('/sitemap.xml'))
 urls={}; assets=set()
 for entry in root:
  full=entry[0].text
  assert full.startswith('https://zengaz.id/') and full.endswith('/')
  url=full[17:]
  assert url not in urls
  page=lxml.html.fromstring(read(url).decode())
  assert len(page.xpath('//h1'))==1 and page.xpath('//link[@rel="canonical"]/@href')[0]==full
  assert not page.xpath('//meta[@name="robots"]')
  assert not re.search('sementara|indikatif|demo data|preview only|belum aktif',page.text_content(),re.I)
  types=[x['@type'] for x in json.loads(page.xpath('//script[@type="application/ld+json"]/text()')[0])['@graph']]
  links=sorted(set(urllib.parse.urlsplit(x.get('href')).path for x in page.xpath('//a[starts-with(@href,"/")]')))
  images=[i[0].text[17:] for i in list(entry)[1:]]
  if '/product/' in url:
   assert len(images)==2 and all(x in lxml.html.tostring(page).decode() for x in images)
   assert page.xpath('//*[@id="mainPhoto"]/@alt')[0] and 'Product' in types
  assets.update(images)
  assets.update(x.get('src') for x in page.xpath('//img[starts-with(@src,"/")]'))
  urls[url]=dict(title=page.xpath('//title/text()')[0],description=page.xpath('//meta[@name="description"]/@content')[0],h1=' '.join(page.xpath('//h1//text()')),schema=types,links=links,images=images)
 for f in assets:assert read(f)
 for k in ['description','title']:assert len(set(v[k] for v in urls.values() if v[k]))==len(urls)
 for path,d in urls.items():
  d['inbound']=[p for p,x in urls.items() if path!=p and path in x['links']]
  assert d['inbound'],path
  for dest in d['links']:
   if dest not in urls: assert b'noindex' in read(dest)
 reached={'/'}
 for _ in urls:reached.update(x for p in list(reached) for x in urls[p]['links'] if x in urls)
 assert len(reached)==len(urls)
 print('Reachable',len(urls),'images',len(assets),'canonical edges',sum(len(d['inbound']) for d in urls.values()),'image sitemap entries',sum(len(x['images']) for x in urls.values()))
 Path('tests/crawl.json').write_text(json.dumps(urls,indent=2,ensure_ascii=False))
finally:
 proc.terminate();proc.wait()
