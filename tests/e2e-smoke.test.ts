import assert from "node:assert/strict";
import test from "node:test";
import { catalogServices, getServiceBySlug, offlineCategories, onlineCategories } from "../src/lib/services/catalog.ts";

test("Comipro marketplace exposes public online, offline, and rental services", () => {
  assert.ok(catalogServices.some((service) => service.type === "online"));
  assert.ok(catalogServices.some((service) => service.type === "offline"));
  assert.ok(catalogServices.some((service) => service.type === "rental"));
  assert.ok(onlineCategories.includes("Digital Marketing"));
  assert.ok(offlineCategories.includes("Home & Construction"));
});

test("offline services keep country restrictions and rental redirects externally", () => {
  const plumbing = getServiceBySlug("plumbing");
  const rental = getServiceBySlug("rental-services");

  assert.equal(plumbing?.type, "offline");
  assert.ok(plumbing?.countries?.includes("Morocco"));
  assert.equal(rental?.externalUrl, "https://rentiliya.com");
});
