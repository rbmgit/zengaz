// Rasterize the locked layout's outline masks once. No artwork retouching.
import fs from "node:fs";
import sharp from "sharp";
const masks = JSON.parse(fs.readFileSync("scripts/hero-masks.json"));
const target = "public/assets/images/reset";
fs.mkdirSync(target, { recursive: true });
for (const [id, [[left, top, r, b], outline]] of Object.entries(masks)) {
  const width = r - left,
    height = b - top;
  const points = outline
    .split(",")
    .map((p) =>
      p
        .split(" ")
        .map((v, i) => (parseFloat(v) * (i ? height : width)) / 100)
        .join(","),
    )
    .join(" ");
  const mask = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><polygon fill="white" points="${points}"/></svg>`,
  );
  const original = `public/assets/images/products/${String(2 * id - 1).padStart(2, "0")}-zoom.webp`;
  const crop = await sharp(original)
    .extract({ left, top, width, height })
    .ensureAlpha()
    .composite([{ input: mask, blend: "dest-in" }])
    .png()
    .toBuffer();
  for (const size of [128, 256, 512])
    await sharp(crop)
      .resize(size)
      .webp({ quality: 91, alphaQuality: 100, smartSubsample: true })
      .toFile(`${target}/${id}-${size}.webp`);
}

// Exact same lookbook crops, scaled for narrow viewports.
for (const id of [1, 3, 4, 6]) {
  const dir = "public/assets/images/brand";
  await sharp(`${dir}/edit-${id}.webp`)
    .resize(432)
    .webp({ quality: 85 })
    .toFile(`${dir}/compact-${id}.webp`);
}
