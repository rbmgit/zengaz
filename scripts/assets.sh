#!/usr/bin/env bash
set -eu
# ImageMagick. Campaign coordinates measured in the supplied 1620 x 2025 artwork.
d=public/assets/images/brand
for n in 1 2 3 4 5 6; do
 convert originals/art/$n.png -resize 660x -quality 84 "$d/post-$n.webp"
done
for pair in 3:1134x1134+486+401 1:1215x1215+290+570 6:1134x1134+300+613 2:1280x1150+200+170 4:1215x1120+310+611 5:1350x1090+130+543;do
 n=${pair%:*}
 convert originals/art/$n.png -crop "${pair#*:}" +repage -quality 89 "$d/edit-$n.webp"
 convert "$d/edit-$n.webp" -resize 640x -quality 85 "$d/small-$n.webp"
done
convert originals/art/3.png -crop 1450x864+170+700 +repage -resize 800x -quality 81 "$d/mobile.webp"
for n in $(seq 1 74);do
 convert originals/photos/$n.png -gravity center -crop 1262x1262+0+0 +repage -quality 91 "public/assets/images/products/$(printf '%02d' "$n")-zoom.webp"
done
