// Builds scenario/out/RESULTS.md from scenario/out/*.json
import fs from "node:fs";
import path from "node:path";
const out = path.resolve("scenario/out");
const runs = fs.readdirSync(out).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(fs.readFileSync(path.join(out, f), "utf8")));
const pk = runs.find((r) => r.label === "Asia/Karachi") || runs[0];
const key = (x) => `${x.step}||${x.area}||${x.name}`;
const esc = (v) => String(v).replace(/\|/g, "/").replace(/\s+/g, " ").slice(0, 110);
let md = `# Scenario results (generated)\n\n## Totals per time zone\n\n| Time zone | checks | pass | fail |\n|---|---|---|---|\n`;
runs.forEach((r) => { const f = r.results.filter((x) => !x.pass).length; md += `| ${r.label} | ${r.results.length} | ${r.results.length - f} | ${f} |\n`; });

md += `\n## Step-by-step (time zone ${pk.label})\nEach step lists how many numbers were checked and which failures are NEW at that step. "persisting" = failures already seen at an earlier step that are still wrong.\n\n| Step | checks | fail | new failures (area: check -> expected / actual) | persisting |\n|---|---|---|---|---|\n`;
const steps = [...new Set(pk.results.map((x) => x.step))];
const seen = new Set();
const gk = (x) => `${x.area}|${x.name.replace(/^[A-Z]\d+[a-z]*\s*/, "")}`;
steps.forEach((s) => {
  const rows = pk.results.filter((x) => x.step === s), bad = rows.filter((x) => !x.pass);
  const fresh = bad.filter((x) => !seen.has(gk(x))); fresh.forEach((x) => seen.add(gk(x)));
  md += `| ${esc(s)} | ${rows.length} | ${bad.length} | ${fresh.slice(0, 8).map((x) => `${x.area}: ${esc(x.name)} -> ${esc(x.expected)} / ${esc(x.actual)}`).join("<br>")}${fresh.length > 8 ? `<br>(+${fresh.length - 8} more)` : ""} | ${bad.length - fresh.length} |\n`;
});

md += `\n## Time zone comparison\nChecks whose result or actual value differs between time zones (reference = ${pk.label}).\n\n`;
runs.filter((r) => r !== pk).forEach((r) => {
  const m = new Map(r.results.map((x) => [key(x), x]));
  const diffs = pk.results.filter((x) => m.has(key(x)) && (m.get(key(x)).pass !== x.pass || String(m.get(key(x)).actual) !== String(x.actual)));
  md += `### ${pk.label} vs ${r.label}: ${diffs.length} differences\n\n`;
  if (diffs.length) md += `| Step | check | expected | ${pk.label} | ${r.label} |\n|---|---|---|---|---|\n` + diffs.slice(0, 120).map((x) => `| ${esc(x.step)} | ${x.area}: ${esc(x.name)} | ${esc(x.expected)} | ${esc(x.actual)} | ${esc(m.get(key(x)).actual)} |\n`).join("");
  md += "\n";
});
md += `\n## Assumptions used by the oracle\n${Object.entries(pk.assumptions).map(([k, v]) => `- **${k}**: ${v}`).join("\n")}\n`;
fs.writeFileSync(path.join(out, "RESULTS.md"), md);
console.log("wrote scenario/out/RESULTS.md");
