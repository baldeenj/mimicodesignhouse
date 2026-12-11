// Launch gate: fails if the public legal pages still contain unfilled
// [PLACEHOLDERS] or a missing effective date. Run by `npm run deploy`
// (production only; staging deploys are allowed to carry placeholders).
import { readFileSync, readdirSync } from "node:fs";

const dir = new URL("../src/legal/", import.meta.url);
const versions = JSON.parse(readFileSync(new URL("../worker/terms-versions.json", import.meta.url), "utf8"));
let problems = 0;

for (const file of readdirSync(dir).filter((f) => f.endsWith(".md"))) {
  const lines = readFileSync(new URL(file, dir), "utf8").split("\n");
  lines.forEach((line, i) => {
    // [text] that is not a markdown link, i.e. not followed by "("
    for (const m of line.matchAll(/\[[^\]]+\](?!\()/g)) {
      console.error(`${file}:${i + 1}  unfilled placeholder ${m[0]}`);
      problems++;
    }
  });
  const key = file.replace(/\.md$/, "");
  if (!versions[key]) { console.error(`${file}: no entry in worker/terms-versions.json`); problems++; }
  else if (!versions[key].effective) { console.error(`${file}: "effective" date is empty in worker/terms-versions.json`); problems++; }
}

if (problems) {
  console.error(`\n${problems} legal issue(s). Fill these in before launching.`);
  process.exit(1);
}
console.log("Legal pages: no placeholders, effective dates set.");
