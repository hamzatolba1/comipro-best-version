import { readFile, writeFile, mkdir } from "node:fs/promises";
import { createHash } from "node:crypto";

const names = [
  "20261023_opportunities_portal.sql",
  "20261023_recruitment_email_delivery.sql",
  "20261023_workflow_separation.sql",
];
const tables = ["profiles", "orders", "recruitment_members", "recruitment_applications", "recruitment_leads"];
const fingerprint = (table) => `select md5(coalesce(jsonb_agg(to_jsonb(t) - 'language' order by to_jsonb(t)::text)::text,'[]')) from public.${table} t`;
const sql = [
  "begin;",
  "set local lock_timeout='5s';",
  "set local statement_timeout='60s';",
  "select pg_advisory_xact_lock(774291361);",
  "create temporary table release_baseline(name text primary key,fingerprint text) on commit drop;",
  ...tables.map((table) => `insert into release_baseline values('${table}',(${fingerprint(table)}));`),
];
const checksums = [];
for (const name of names) {
  const original = await readFile(`database/migrations/${name}`, "utf8");
  if (!/^\s*begin;/i.test(original) || !/commit;\s*$/i.test(original)) throw Error(`Unexpected transaction wrapper: ${name}`);
  const hash = createHash("sha256").update(original).digest("hex");
  checksums.push({ name, sha256: hash });
  sql.push(`-- Source: ${name}; SHA256: ${hash}`, original.replace(/^\s*begin;\s*/i, "").replace(/\s*commit;\s*$/i, ""));
  sql.push(`insert into public.platform_migration_log(version) values('${name}:${hash}') on conflict do nothing;`);
}
for (const table of tables) {
  sql.push(`do $preserve$ begin if (select fingerprint from release_baseline where name='${table}') is distinct from (${fingerprint(table)}) then raise exception 'release_changed_existing_${table}'; end if; end $preserve$;`);
}
await mkdir("tests/browser/artifacts", { recursive: true });
for (const [mode, ending] of [["preflight", "rollback;"], ["apply", "commit;"]]) {
  await writeFile(`tests/browser/artifacts/workflow-release-${mode}.sql`, [...sql, ending, `select '${mode}_ok' as release_result;`].join("\n\n"));
}
await writeFile("tests/browser/artifacts/workflow-release-checksums.json", JSON.stringify(checksums, null, 2));
console.log("Prepared rollback preflight and atomic apply SQL; no database connection was made.");
