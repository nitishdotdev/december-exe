// December.exe application root.
// Mounts the persistent snowfall, the radio and the countdowns once, then wires
// the cabin's small interactions and the keyboard shortcuts.

import { mountSnow } from "./snow.js";
import { createRadio } from "./radio.js";
import { MIDNIGHTS, remaining, timeZoneLabel, icsFor } from "./countdown.js";

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

// ---------- Snowfall (mounted once, never reset on navigation) ----------
const snow = mountSnow($("#snow"));
const snowBtn = $("#snow-toggle");
const paintSnowLabel = () => {
  snowBtn.textContent = `Snow · ${snow.getLevel()}`;
  snowBtn.classList.toggle("on", snow.getLevel() !== "off");
};
snowBtn.addEventListener("click", () => { snow.cycle(); paintSnowLabel(); });
paintSnowLabel();

// ---------- Radio ----------
const heroPlay = $("#hero-play");
const radio = createRadio({
  onChange: (r) => {
    heroPlay.textContent = r.playing ? "Pause the music" : "Start listening";
    heroPlay.setAttribute("aria-pressed", String(r.playing));
  },
});
heroPlay.addEventListener("click", () => radio.toggle());

// ---------- Countdowns and midnight cards ----------
const cards = $$(".midnight[data-target]").map((el) => ({
  el,
  m: MIDNIGHTS[el.dataset.target],
  units: {
    days: $('[data-unit="days"]', el),
    hours: $('[data-unit="hours"]', el),
    minutes: $('[data-unit="minutes"]', el),
    seconds: $('[data-unit="seconds"]', el),
  },
  status: $('[data-role="status"]', el),
  reveal: $('[data-role="reveal"]', el),
  tz: $('[data-role="tz"]', el),
  count: $('[data-role="count"]', el),
  wasDone: null,
}));

const pad2 = (n) => String(n).padStart(2, "0");

function renderCard(c) {
  const target = c.m.target();
  const r = remaining(target);
  c.units.days.textContent = String(r.days);
  c.units.hours.textContent = pad2(r.hours);
  c.units.minutes.textContent = pad2(r.minutes);
  c.units.seconds.textContent = pad2(r.seconds);

  if (r.done !== c.wasDone) {
    c.wasDone = r.done;
    c.el.classList.toggle("unlocked", r.done);
    c.count.hidden = r.done;
    if (r.done) {
      c.status.textContent = c.m.doneCopy;
      c.reveal.hidden = false;
      c.reveal.textContent = `${c.m.title}. Stay a little longer.`;
    } else {
      c.status.textContent = "Locked. Be here at midnight.";
      c.reveal.hidden = true;
    }
  }

  c.tz.textContent = `Opens ${target.toLocaleString(undefined, {
    weekday: "short", day: "numeric", month: "short", year: "numeric",
    hour: "numeric", minute: "2-digit",
  })} · ${timeZoneLabel(target)} (your device)`;
}

function tickCountdowns() { cards.forEach(renderCard); }
tickCountdowns();
setInterval(tickCountdowns, 250);

function downloadIcs(c) {
  const blob = new Blob([icsFor(c.m, location.href.split("#")[0] + "#midnights")], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `december-exe-${c.m.key}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

async function shareInvite(c) {
  const data = {
    title: "December.exe",
    text: `Be here when the clock strikes twelve. ${c.m.label} midnight. No spoilers.`,
    url: location.href.split("#")[0] + "#midnights",
  };
  try {
    if (navigator.share) { await navigator.share(data); return "Shared."; }
    await navigator.clipboard.writeText(`${data.text} ${data.url}`);
    return "Invitation link copied.";
  } catch (err) {
    if (err && err.name === "AbortError") return "";
    return "Couldn't share on this device.";
  }
}

cards.forEach((c) => {
  $('[data-action="ics"]', c.el).addEventListener("click", () => downloadIcs(c));
  $('[data-action="share"]', c.el).addEventListener("click", async () => {
    const msg = await shareInvite(c);
    if (msg) c.status.textContent = msg;
  });
});

// ---------- Cabin: a clock that keeps real time, plus small interactions ----------
const hourHand = $("#hand-h");
const minuteHand = $("#hand-m");
function moveClock() {
  const now = new Date();
  const h = now.getHours() % 12 + now.getMinutes() / 60;
  const m = now.getMinutes() + now.getSeconds() / 60;
  hourHand.setAttribute("transform", `rotate(${h * 30} 490 240)`);
  minuteHand.setAttribute("transform", `rotate(${m * 6} 490 240)`);
}
moveClock();
setInterval(moveClock, 1000);

const santa = $("#santa");
function wave() {
  santa.classList.remove("waving");
  void santa.getBoundingClientRect(); // restart the animation
  santa.classList.add("waving");
  setTimeout(() => santa.classList.remove("waving"), 3000);
}
santa.addEventListener("click", wave);
santa.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); wave(); } });

const cat = $(".cat");
function stretch() {
  cat.classList.remove("stretch");
  void cat.getBoundingClientRect();
  cat.classList.add("stretch");
}
cat.addEventListener("click", stretch);
cat.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); stretch(); } });
cat.addEventListener("animationend", () => cat.classList.remove("stretch"));

// ---------- Keyboard shortcuts (ignored while typing or on focused controls) ----------
const isInteractive = (el) => el && el.closest && el.closest("button, a, input, select, textarea, [contenteditable]");
document.addEventListener("keydown", (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || isInteractive(e.target)) return;
  switch (e.key) {
    case " ": e.preventDefault(); radio.toggle(); break;
    case "n": case "N": radio.next(); break;
    case "p": case "P": radio.prev(); break;
    case "f": case "F": radio.toggleFire(); break;
    case "s": case "S": snow.cycle(); paintSnowLabel(); break;
    default: break;
  }
});
