import json,csv,re,pathlib
from PIL import Image
from collections import Counter
root=pathlib.Path(__file__).resolve().parents[1]; source=json.loads((root/'data/legacy-products.json').read_text()); output=[]
for p in source:
 sku=('CL' if p['brand'].startswith('CLIC') else 'ZG')+'-'+str(int(p['id'].split('-')[1])).zfill(4)
 imgs=[]
 for im in p['images']:
  path=root/'public'/im['src']; image=Image.open(path); n=image.width
  for size in [400,800]:
   copy=image.copy();copy.thumbnail((size,size));copy.save(path.with_name(path.stem+f'-{size}.webp'),quality=83)
  imgs.append(dict(src='/'+im['src'],label=im['label'],original=im['original'],thumb='/'+im['src'].replace('.webp','-400.webp'),standard='/'+im['src'].replace('.webp','-800.webp')))
 output.append(dict(sku=sku,legacy_id=p['id'],name=p['name'],slug=re.sub(r'[^a-z0-9]+','-',p['name'].lower()).strip('-'),brand=p['brand'],collection=p['collection'],price=p['price'],price_status='preliminary',status='published',verification='probable' if p['modelCandidate'] else 'unverified',model_candidate=p['modelCandidate'],reference_page=p['cataloguePage'],official_model=None,official_code=None,description=p['description'],images=imgs,featured=len(output) in [2,13,17,24,31],specifications={},stock=None))
(root/'data/products.json').write_text(json.dumps(output,ensure_ascii=False,indent=2));
for file,fields in [('PRODUCT_MAPPING.csv',['sku','legacy_id','name','brand','collection','price','status','images']),('PRODUCT_VERIFICATION.csv',['sku','name','verification','model_candidate','reference_page','official_model','official_code'])]:
 with (root/file).open('w',newline='',encoding='utf-8-sig') as f:
  w=csv.DictWriter(f,fields,extrasaction='ignore');w.writeheader();w.writerows(output)
(root/'data/excluded-assets.json').write_text(json.dumps([{'original':'75.png','retained':'/assets/images/products/75-excluded.webp','reason':'available WebP is entirely white; original PNG unavailable'}],indent=2))
print(len(output),Counter(p['verification'] for p in output),Counter(p['price'] for p in output));print(Image.open(root/'public/assets/images/products/01.webp').size)
