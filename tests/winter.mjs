// Run with Node 22.7+ via node --test tests/winter.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { MIDNIGHTS, remaining, icsFor, timeZoneLabel } from "../js/countdown.js";
import { mountSnow } from "../js/snow.js";

test("local midnight follows changes of zone, including on a suspended tab", () => {
  const original = process.env.TZ;
  try {
    for (const [zone, date] of [
      ["Asia/Kolkata", "2026-12-24T18:30:00Z"],
      ["America/Los_Angeles", "2026-12-25T08:00:00Z"],
      ["Pacific/Kiritimati", "2026-12-24T10:00:00Z"],
      ["Pacific/Pago_Pago", "2026-12-25T11:00:00Z"],
    ]) {
      process.env.TZ = zone;
      for (const event of Object.values(MIDNIGHTS)) {
        const target = event.target();
        const expected = Date.parse(date) + (event.key === "christmas" ? 0 : 7 * 86400000);
        assert.equal(target.getTime(), expected);
        assert.ok(timeZoneLabel(target));
        assert.deepEqual(remaining(target, expected - 1),
          { days: 0, hours: 0, minutes: 0, seconds: 1, done: false });
        for (const now of [expected, expected + 99999999]) {
          assert.deepEqual(remaining(target, now),
            { days: 0, hours: 0, minutes: 0, seconds: 0, done: true });
        }
        const output = icsFor(event, "https://example.com/?q=private#wish");
        const stamp = ms => new Date(ms).toISOString().replace(/[-:]/g, "").replace(".000", "");
        assert.ok(output.includes("DTSTART:" + stamp(expected) + "\r\n"));
        assert.ok(output.includes("DTEND:" + stamp(expected + 900000) + "\r\n"));
        assert.ok(output.endsWith("END:VCALENDAR\r\n"));
        assert.ok(output.includes("URL:https://example.com/#midnights\r\n"));
        assert.ok(output.split("\r\n").every(line => Buffer.byteLength(line) <= 75));
        assert.doesNotMatch(output, /private|wish/);
      }
    }
  } finally {
    if (original === undefined) delete process.env.TZ;
    else process.env.TZ = original;
  }
});

test("snow respects automatic motion, explicit choices, storage failure, preview and pause", () => {
  const media = Object.assign(new EventTarget(), { matches: true });
  globalThis.window = Object.assign(new EventTarget(), {
    matchMedia: () => media, innerWidth: 390, innerHeight: 800,
  });
  let paused = false, sync;
  globalThis.MutationObserver = class {
    constructor(fn) { sync = fn; }
    observe() {}
  };
  globalThis.document = Object.assign(new EventTarget(), {
    body: { classList: { contains: () => paused }, dataset: {} },
  });
  let renders = 0;
  globalThis.requestAnimationFrame = () => ++renders;
  globalThis.cancelAnimationFrame = id => { if (id) renders--; };
  globalThis.localStorage = {
    getItem() { throw Error("blocked"); },
    setItem() { throw Error("blocked"); },
  };
  const ctx = { setTransform() {}, clearRect() {} };
  const snow = mountSnow({ getContext: () => ctx });
  assert.equal(snow.getLevel(), "off");
  assert.equal(renders, 0);
  media.matches = false;
  media.dispatchEvent(new Event("change"));
  assert.equal(snow.getLevel(), "normal");
  media.matches = true;
  media.dispatchEvent(new Event("change"));
  assert.equal(renders, 0);
  snow.cycle();
  assert.equal(renders, 1);
  assert.equal(snow.getLevel(), "light");
  const preview = detail => window.dispatchEvent(new CustomEvent("preview-snow", { detail }));
  preview("heavy");
  assert.equal(document.body.dataset.snow, "heavy");
  snow.cycle();
  assert.equal(renders, 0);
  preview(null);
  assert.equal(snow.getLevel(), "light");
  document.hidden = true;
  document.dispatchEvent(new Event("visibilitychange"));
  assert.equal(renders, 0);
  paused = true;
  document.hidden = false;
  document.dispatchEvent(new Event("visibilitychange"));
  assert.equal(renders, 0);
  paused = false;
  sync();
  sync();
  assert.equal(renders, 1);
});
