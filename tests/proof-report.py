import csv,json
from pathlib import Path as P
from html import escape as esc
root=P("evidence")
data=list(csv.DictReader((root/'SEO_URLS.csv').open(encoding="utf-8-sig")))
assert len(data)==56 and all(row['result']=='PASS' for row in data)
headers=json.loads((root/'headers.json').read_text())
preview=json.loads((root/'preview-vs-production.json').read_text())
html="""<!doctype html><html lang=id><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><meta name=robots content=noindex><title>ZENGAZ Indonesia · Bukti SEO V4.2</title>
<style>*{box-sizing:border-box}body{margin:0;font:16px/1.5 Arial,sans-serif;color:#171a42}main,header>div{max-width:1080px;padding:28px 5%;margin:auto}header{background:#d6e7ff;border-top:6px solid #171a42}b{font-size:13px;letter-spacing:.08em}h1{font-size:clamp(32px,5vw,56px);letter-spacing:-.055em;line-height:1.08;margin:20px 0}h1 span{color:#e80b79}h2{margin-top:36px;font-size:24px;letter-spacing:-.04em}details{border-bottom:1px solid #ced2db;padding:12px 0}summary{cursor:pointer;font-weight:600;overflow-wrap:anywhere}summary span{float:right;color:#005744;font-size:13px;margin-left:12px}pre{white-space:pre-wrap;overflow-wrap:anywhere;font:13px/1.45 monospace;max-height:440px;overflow:auto;padding:16px;background:#f4f5f7}table{width:100%;border-collapse:collapse}th,td{text-align:left;padding:9px;border-bottom:1px solid #ced2db;overflow-wrap:anywhere}p,td{max-width:72ch;overflow-wrap:anywhere}small{font-size:13px;color:#505575}code{overflow-wrap:anywhere}details[open]{border-top:2px solid #171a42}input{padding:12px;border:1px solid #171a42;width:100%;font:inherit}a{color:inherit}@media(max-width:600px){td,th{font-size:13px;padding:6px}}</style>
<header><div><b>ZENGAZ INDONESIA &nbsp; / &nbsp; V4.2</b><h1>Bukti SEO per URL<span>.</span></h1><p>56 URL publik · 37 produk · 74 entri gambar produk</p><p>Setiap halaman menghasilkan HTTP 200, judul dan deskripsi unik, serta konten yang terbaca tanpa JavaScript.</p></div></header><main><small>28 Desember 2026 · Pengujian lokal · Belum diluncurkan</small>
<p>HTML berasal dari fungsi Cloudflare dengan konfigurasi domain produksi dan proyeksi PostgreSQL lokal. Koneksi HTTP Supabase disimulasikan. Chromium juga membaca berkas hasil build melalui HTTP lokal dengan JavaScript dinonaktifkan. Hasil ini tidak mengukur peringkat atau status indeks Google.</p>
<h2>Pratinjau dan produksi</h2><table><tr><th>Dokumen awal</th><th>Pratinjau</th><th>Produksi</th></tr>"""
for label,key in [('Ukuran HTML (byte)','bytes'),('H1','h1s'),('Tautan internal unik','links'),('JSON-LD','schema'),('Kanonis','canonical'),('Robots','robots')]:
 html+='<tr><td>'+label+'</td>'
 for d in preview.values():
  v=d[key]
  if isinstance(v,list):v=len(v) if key=='links' else ', '.join(v)
  html+='<td>'+esc(str(v) if v!='' else '—')+'</td>'
 html+='</tr>'
html+='</table><p>Pratinjau memuat semua rute, gambar dan data wilayah dalam satu berkas. Produksi memuat aset terpisah dan mengambil data wilayah sesuai pilihan. Direktif default berarti tidak ada pembatasan indeks di HTML.</p><h2>Respons asli</h2><p>Buka bagian di bawah untuk memeriksa sumber HTML dan header. Data disimpan langsung di laporan ini.</p>'
for k in ['/','/collections/shark/','/product/blue-astronaut/','/panduan/merawat-desain/','/robots.txt','/sitemap.xml','/collections/?sort=name','/checkout/','/admin/','/produk/blue-astronaut/','/missing-42/','staging/']:
 meta=headers[k]
 raw=(root/'responses'/meta['file']).read_text()
 html+=f'<details><summary>{esc(k)} <span>HTTP {meta["status"]}</span></summary><pre>{esc(json.dumps(meta["headers"],indent=2))}</pre><pre>{esc(raw)}</pre></details>'
html+='<h2>Hasil setiap halaman</h2><label>Cari URL, SKU, desain, atau topik<input id="query" type="search" placeholder="Contoh: Blue Astronaut"></label><section>'
for row in data:
 html+='<details><summary>'+esc(row['url'][17:])+'<span>200 · Lulus</span></summary><h3>'+esc(row['title'])+'</h3><p>'+esc(row['description'])+'</p><table>'
 for label,key in [('H1','h1'),('Kanonis','canonical'),('Open Graph','og_url'),('JSON-LD','schema'),('Tujuan internal','internal_destinations'),('Gambar HTML','image_tags'),('HTML (byte)','html_bytes'),('Robots','robots'),('X-Robots-Tag','x_robots'),('Tujuan pencarian','intent'),('Hipotesis kata kunci','keyword_hypothesis'),('SHA-256','sha256')]:
  html+='<tr><th>'+label+'</th><td>'+esc(row[key])+'</td></tr>'
 html+='</table></details>'
html+='''</section><p>Data kata kunci adalah hipotesis editorial. Angka volume, trafik, posisi, dan tayangan belum tersedia. Cek file evidence/headers.json, tests/crawl.json dan evidence/lighthouse di dalam ZIP untuk data terperinci.</p></main><script>document.getElementById("query").oninput=e=>{for(const d of document.querySelectorAll("section details"))d.hidden=!d.textContent.toLowerCase().includes(e.target.value.toLowerCase().trim())}</script></html>'''
P('ZENGAZ_V4.2_SEO.html').write_text(html)
