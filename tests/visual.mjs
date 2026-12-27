// Compare actual screenshots to the locked reference. Run after npm run test:browser.
import sharp from "sharp";
import fs from "node:fs";
import assert from "node:assert/strict";
const read = async (file) =>
  sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const blue = (img, x, y) => {
  const at = 3 * (y * img.info.width + x);
  return (
    img.data[at] === 214 && img.data[at + 1] === 231 && img.data[at + 2] === 255
  );
};
function boundary(img) {
  const { width: w, height: h } = img.info;
  const ys = [];
  for (let y = 0; y < h; y++) {
    let n = 0;
    for (let x = 0; x < w; x++) n += blue(img, x, y);
    if (n >= w * 0.1) ys.push(y);
  }
  return { top: ys[0], height: ys.at(-1) + 1 - ys[0] };
}
const output = {};
for (const [label, screen, w] of [
  ["Desktop", "desktop", 1440],
  ["Mobile", "mobile", 390],
]) {
  const before = "docs/approved/ZENGAZ_" + label + "_" + w + ".png";
  const after = "screenshots/homepage-" + screen + ".png";
  const a = await read(before),
    b = await read(after);
  assert.deepEqual(
    [a.info.width, a.info.height],
    [b.info.width, b.info.height],
  );
  const ref = boundary(a),
    now = boundary(b);
  assert.equal(ref.top, now.top);
  const reduction = 1 - now.height / ref.height;
  assert(
    w === 1440 ? reduction === 0 : reduction >= 0.095 && reduction <= 0.155,
  );
  const metrics = {
    approvedHero: ref,
    releaseHero: now,
    heightReductionPercent: +(100 * reduction).toFixed(2),
  };
  if (w === 1440) {
    let sum = 0,
      n = 0;
    for (let j = 3 * w * now.top; j < 3 * w * (now.top + now.height); j++) {
      sum += Math.abs(a.data[j] - b.data[j]);
      n++;
    }
    metrics.heroMeanAbsoluteChannelError = +(sum / n).toFixed(3);
    assert(metrics.heroMeanAbsoluteChannelError < 6);
  }
  const gap = 16;
  await sharp({
    create: {
      width: 2 * w + gap,
      height: b.info.height,
      channels: 3,
      background: "#d6e7ff",
    },
  })
    .composite([
      { input: before, left: 0, top: 0 },
      { input: after, left: w + gap, top: 0 },
    ])
    .png()
    .toFile("screenshots/approved-left-release-right-" + screen + ".png");
  output[screen] = metrics;
}
console.log(output);
fs.writeFileSync("tests/visual-results.json", JSON.stringify(output, null, 2));
