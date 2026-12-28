"""Build with extracted @nusawilayah/data 2025.2.5 package path."""
import sys,json,csv,shutil,re,hashlib
from pathlib import Path
data=Path(sys.argv[1])
out=Path('public/assets/regions');out.mkdir(exist_ok=True)
def rows(k):
 return csv.DictReader((data/'export/csv'/(k+'.csv')).open(encoding='utf-8-sig'))
def dump(n,x):
 b=json.dumps(x,ensure_ascii=False,separators=(',',':')).encode()
 (out/(n+'.json')).write_bytes(b)
 return hashlib.sha256(b).hexdigest()
provs={x['kode']:x['nama'] for x in rows('provinsi')}
tree={i:{} for i in provs}
for level in ['kabupaten','kecamatan','desa']:
 for r in rows(level):
  k=r['kode']; m=tree[k[:2]]
  m.setdefault(r['induk'],[]).append([k,r['nama'],*([r['kode_pos']] if level=='desa' else [])])
dump('index',provs)
index={k:[v,dump(k,tree[k])] for k,v in provs.items()}
Path('src/region-index.mjs').write_text('export default '+json.dumps(index,ensure_ascii=False)+';\n')
shutil.copy(data/'LICENSE',out/'LICENSE.txt')
shutil.copy(data/'README.md',Path('docs/NUSAWILAYAH.md'))
print(len(provs),[sum(1 for x in rows(k)) for k in ['kabupaten','kecamatan','desa']],sum(not re.fullmatch('[0-9]{5}',r['kode_pos']) for r in rows('desa')))
