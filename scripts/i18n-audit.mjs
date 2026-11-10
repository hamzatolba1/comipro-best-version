import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import ts from "typescript";

const root = process.cwd();
const scanRoots = ["src/app", "src/components", "src/lib"];
const visibleAttributes = new Set(["alt", "aria-label", "placeholder", "title"]);

async function collect(directory) {
  const entries = await readdir(path.join(root, directory), { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const relative = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await collect(relative));
    else if (/\.[jt]sx?$/.test(entry.name)) files.push(relative);
  }
  return files;
}

function looksLikeVisibleCopy(value) {
  const text = value.replace(/\s+/g, " ").trim();
  return text.length > 0 && /[\p{L}]/u.test(text) && text !== "COMIPRO";
}

const files = (await Promise.all(scanRoots.map(collect))).flat();
const candidates = [];
let routeCount = 0;

for (const file of files) {
  const normalizedFile = file.replaceAll("\\", "/");
  const sourceText = await readFile(path.join(root, file), "utf8");
  const source = ts.createSourceFile(file, sourceText, ts.ScriptTarget.Latest, true, file.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  if (normalizedFile.startsWith("src/app/") && /\/page\.[jt]sx?$/.test(normalizedFile)) routeCount++;

  function visit(node) {
    if (ts.isJsxText(node) && looksLikeVisibleCopy(node.getText(source))) {
      candidates.push({ file, line: source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1, text: node.getText(source).replace(/\s+/g, " ").trim() });
    } else if (ts.isJsxAttribute(node) && node.initializer && ts.isStringLiteral(node.initializer) && visibleAttributes.has(node.name.getText(source)) && looksLikeVisibleCopy(node.initializer.text)) {
      candidates.push({ file, line: source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1, text: node.initializer.text });
    } else if (ts.isJsxExpression(node) && node.expression && (ts.isStringLiteral(node.expression) || ts.isNoSubstitutionTemplateLiteral(node.expression)) && looksLikeVisibleCopy(node.expression.text)) {
      candidates.push({ file, line: source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1, text: node.expression.text });
    }
    ts.forEachChild(node, visit);
  }

  visit(source);
}

console.log(`Page routes inventoried: ${routeCount}`);
console.log(`Files scanned: ${files.length}`);
console.log(`Static visible-copy candidates: ${candidates.length}`);
console.log("Candidates are JSX text/selected accessibility attributes not represented as translation lookups; this scan is intentionally conservative and is not a full semantic translation-coverage percentage.");
for (const item of candidates) console.log(`${item.file}:${item.line}  ${item.text}`);
