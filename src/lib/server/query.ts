import "server-only";

export function assertQuerySucceeded(error: { code?: string } | null, area: string) {
  if (!error) return;
  console.error("[comipro:database]", { area, code: error.code || "unknown" });
  throw new Error("This information could not be loaded. Please retry.");
}
