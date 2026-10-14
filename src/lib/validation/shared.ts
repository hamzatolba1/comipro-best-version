export function isEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export function cleanText(value: unknown, maxLength = 2000) {
  return String(value ?? "")
    .replace(/<[^>]*>/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength);
}

export function isSafeRelativePath(value: unknown, fallback = "/dashboard") {
  const path = String(value ?? "");
  if (!path.startsWith("/") || path.startsWith("//") || path.includes("://") || /[\\\u0000-\u0020]/.test(path)) return fallback;
  return path;
}
