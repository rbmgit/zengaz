from pathlib import Path
import csv,hashlib,json,base64,re
from lxml import html
source=Path("docs/approved/ZENGAZ_Homepage.html").read_bytes()
records=json.JSONDecoder().raw_decode(source.decode().split('const data=')[1])[0]
def page(route):
 return html.fromstring((Path('dist')/route/'index.html').read_bytes().decode())
def money(v):
 assert v.startswith("Rp"),v
 return int(re.sub(r'\D','',v))
ps=json.loads(Path("data/products.json").read_text())
assert len(records)==len(ps)==len({x['sku'] for x in records})==len({x['id'] for x in records})==37
pages=[page(''),page('collections')]
for pg in pages:assert len(pg.xpath('//article[@data-sku]'))==37
baskets=[page(k) for k in ['keranjang','checkout']]
with open('PRICE_RECONCILIATION.csv','w',encoding='utf-8-sig',newline='') as f:
 w=csv.writer(f)
 w.writerow(['ID','Legacy ID','SKU','Source design','Rendered name','Source IDR','Home IDR','Catalogue IDR','Detail IDR','Cart IDR','Checkout IDR','Admin data IDR','Delta IDR','URL'])
 for x in sorted(records,key=lambda d:d['id']):
  sku=x['sku']
  p=next(i for i in ps if i['sku']==sku)
  assert p['legacy_id']=='ZG-%03d'%x['id'] and p['price_status']=='approved' and p['collection']==x['group'] and p['name']==x['name']
  for j,k in zip(p['images'],x['photos'],strict=True):assert Path('dist'+j['standard']).read_bytes()==base64.b64decode(k.split(',')[1])
  vals=[]
  for pg in pages:
   c,=pg.xpath('//article[@data-sku=$s]',s=sku)
   assert c.get('data-id')==p['legacy_id'] and c.get('data-title')==c.find_class('productName')[0].text==x['name']
   vals.append(money(c.find_class('names')[0].xpath('span/text()')[0]))
   assert vals[-1]==int(c.get('data-price'))
  url='product/'+p['slug']
  pg=page(url)
  title=pg.xpath('//h1/text()')[0]
  assert title==x['name'] and sku in pg.text_content()
  vals.append(money(pg.find_class('price')[0].text))
  for pg in baskets:
   row,=pg.xpath('//*[@data-key=$s]',s=sku)
   assert row.xpath('.//strong//text()')[0]==title and str(x['price']) in row.text_content().replace('.','')
   vals.append(int(row.get('data-unit')))
  vals.append(p['price'])
  assert set(vals)=={x['price']},(sku,vals)
  w.writerow([x['id'],p['legacy_id'],sku,x['name'],title,x['price'],*vals,max(abs(v-x['price']) for v in vals),'https://zengaz.id/'+url+'/'])
print('PASS 37 names, IDs, SKUs, 74 photographs, 6 price surfaces. Zero discrepancies. IDR',sum(x['price'] for x in records),'Source SHA256',hashlib.sha256(source).hexdigest())
