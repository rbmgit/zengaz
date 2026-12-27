let out = {};
for (let p of ["home", "collections", "product"]) {
  let r = require(process.argv[2] + "/" + p + ".json"),
    a = r.audits;
  out[p] = {
    version: r.lighthouseVersion,
    agent: r.userAgent,
    form: r.configSettings.formFactor,
    throttling: r.configSettings.throttlingMethod,
    scores: Object.fromEntries(
      Object.entries(r.categories).map(([k, v]) => [k, v.score * 100]),
    ),
    metrics: Object.fromEntries(
      [
        "first-contentful-paint",
        "largest-contentful-paint",
        "cumulative-layout-shift",
        "total-blocking-time",
        "total-byte-weight",
      ].map((k) => [k, a[k].numericValue]),
    ),
    warnings: r.runWarnings,
    failures: Object.keys(a).filter(
      (k) => a[k].score !== null && a[k].score < 0.9,
    ),
  };
}
console.log(out);
require("fs").writeFileSync(
  "tests/lighthouse-summary.json",
  JSON.stringify(out, null, 2),
);
