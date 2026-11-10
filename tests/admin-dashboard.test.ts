import assert from "node:assert/strict";
import test from "node:test";
import { getDashboardDateWindow } from "../src/lib/admin/dashboard-range.ts";

test("today and preset windows use Casablanca calendar boundaries", () => {
  const now = new Date("2026-11-10T12:00:00.000Z");
  const today = getDashboardDateWindow("today", undefined, undefined, now);
  assert.equal(today.fromDate, "2026-11-10");
  assert.equal(today.toDate, "2026-11-10");
  assert.equal(new Date(today.from).toISOString(), "2026-11-09T23:00:00.000Z");
  assert.equal(new Date(today.to).toISOString(), "2026-11-10T23:00:00.000Z");

  const week = getDashboardDateWindow("7d", undefined, undefined, now);
  assert.equal(week.fromDate, "2026-11-04");
  assert.equal(week.toDate, "2026-11-10");
  assert.equal(Date.parse(week.to) - Date.parse(week.from), 7 * 86_400_000);
  assert.equal(Date.parse(week.from) - Date.parse(week.previousFrom), 7 * 86_400_000);
});

test("custom windows are inclusive, validated, and compare equal durations", () => {
  const custom = getDashboardDateWindow("custom", "2024-02-29", "2024-03-01", new Date("2026-11-10T12:00:00.000Z"));
  assert.equal(custom.fromDate, "2024-02-29");
  assert.equal(custom.toDate, "2024-03-01");
  assert.equal(Date.parse(custom.to) - Date.parse(custom.from), 2 * 86_400_000);
  assert.equal(Date.parse(custom.from) - Date.parse(custom.previousFrom), Date.parse(custom.to) - Date.parse(custom.from));

  const invalid = getDashboardDateWindow("custom", "2026-11-15", "2026-11-10", new Date("2026-11-10T12:00:00.000Z"));
  assert.equal(invalid.range, "30d");
  assert.equal(invalid.fromDate, "2026-10-12");
});

test("custom windows over the one-year cap fall back instead of querying unbounded data", () => {
  const window = getDashboardDateWindow("custom", "2024-01-01", "2026-11-10", new Date("2026-11-10T12:00:00.000Z"));
  assert.equal(window.range, "30d");
  assert.equal(window.fromDate, "2026-10-12");
});
