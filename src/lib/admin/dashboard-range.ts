export const dashboardRanges = ["today", "7d", "30d", "90d", "year", "custom"] as const;
export type DashboardRange = (typeof dashboardRanges)[number];

export type DashboardDateWindow = {
  range: DashboardRange;
  from: string;
  to: string;
  previousFrom: string;
  previousTo: string;
  fromDate: string;
  toDate: string;
};

const timeZone = "Africa/Casablanca";
const partsFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

function localDateKey(date: Date) {
  const parts = Object.fromEntries(partsFormatter.formatToParts(date).map((part) => [part.type, part.value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}

function shiftDateKey(key: string, days: number) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
}

function localMidnightUtc(key: string) {
  const [year, month, day] = key.split("-").map(Number);
  const target = Date.UTC(year, month - 1, day);
  let candidate = target;

  for (let attempt = 0; attempt < 4; attempt += 1) {
    const parts = Object.fromEntries(partsFormatter.formatToParts(new Date(candidate)).map((part) => [part.type, part.value]));
    const represented = Date.UTC(
      Number(parts.year), Number(parts.month) - 1, Number(parts.day),
      Number(parts.hour), Number(parts.minute), Number(parts.second),
    );
    candidate += target - represented;
  }

  return new Date(candidate);
}

function dateKeyIsValid(value: string | undefined): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

function buildWindow(range: DashboardRange, fromDate: string, toDate: string): DashboardDateWindow {
  const from = localMidnightUtc(fromDate);
  const to = localMidnightUtc(toDate);
  const duration = to.getTime() - from.getTime();
  return {
    range,
    from: from.toISOString(),
    to: to.toISOString(),
    previousFrom: new Date(from.getTime() - duration).toISOString(),
    previousTo: from.toISOString(),
    fromDate,
    toDate: shiftDateKey(toDate, -1),
  };
}

export function getDashboardDateWindow(
  requestedRange: string | undefined,
  requestedFrom: string | undefined,
  requestedTo: string | undefined,
  now = new Date(),
): DashboardDateWindow {
  const today = localDateKey(now);
  const requested = dashboardRanges.includes(requestedRange as DashboardRange)
    ? requestedRange as DashboardRange
    : "30d";

  if (requested === "custom" && dateKeyIsValid(requestedFrom) && dateKeyIsValid(requestedTo) && requestedFrom <= requestedTo) {
    const inclusiveDays = (Date.parse(`${requestedTo}T00:00:00Z`) - Date.parse(`${requestedFrom}T00:00:00Z`)) / 86_400_000 + 1;
    if (inclusiveDays <= 367) return buildWindow(requested, requestedFrom, shiftDateKey(requestedTo, 1));
  }

  const range = requested === "custom" ? "30d" : requested;
  const dayCount = range === "today" ? 1 : range === "7d" ? 7 : range === "90d" ? 90 : range === "year"
    ? Math.max(1, Math.round((Date.parse(`${today}T00:00:00Z`) - Date.parse(`${today.slice(0, 4)}-01-01T00:00:00Z`)) / 86_400_000) + 1)
    : 30;
  const fromDate = range === "year" ? `${today.slice(0, 4)}-01-01` : shiftDateKey(today, -(dayCount - 1));
  return buildWindow(range, fromDate, shiftDateKey(today, 1));
}
