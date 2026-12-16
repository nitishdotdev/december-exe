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
    heroPlay.textContent = r.playing ? "Pause music" : "Start listening";
    heroPlay.setAttribute("aria-pressed", String(r.playing));
    document.body.classList.toggle("playing",r.playing);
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
    $$("#parcels span")[cards.indexOf(c)].classList.toggle("opened",r.done);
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
setInterval(tickCountdowns, 1000);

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
    window.prompt("Copy invitation", data.text + " " + data.url); return "";
  }
}

cards.forEach((c) => {
  $('[data-action="ics"]', c.el).addEventListener("click", () => downloadIcs(c));
  $('[data-action="share"]', c.el).addEventListener("click", async () => {
    const msg = await shareInvite(c);
    if (msg) c.status.textContent = msg;
  });
});

// ---------- Keyboard shortcuts (ignored while typing or on focused controls) ----------
const isInteractive = (el) => el && el.closest && el.closest("button, a, input, select, textarea, [contenteditable]");
document.addEventListener("keydown", (e) => {
  if ($("dialog[open]") || e.metaKey || e.ctrlKey || e.altKey || isInteractive(e.target)) return;
  switch (e.key) {
    case " ": e.preventDefault(); radio.toggle(); break;
    case "n": case "N": radio.next(); break;
    case "p": case "P": radio.prev(); break;
    case "f": case "F": radio.toggleFire(); break;
    case "s": case "S": snow.cycle(); paintSnowLabel(); break;
    default: break;
  }
});

window.addEventListener("snowchange", paintSnowLabel);
$("#motion").onclick = (event) => {
  const paused = document.body.classList.toggle("paused");
  event.currentTarget.textContent = paused ? "▶" : "Ⅱ";
  event.currentTarget.setAttribute("aria-label", paused ? "Resume motion" : "Pause motion");
};
$("#dial").onclick = () => radio.toggle();
let dismiss;
for (const [id, message] of Object.entries({
  santa:"One more cup of chai? I saved you the last biscuit.",
  cat:"Purrrrr… five more minutes.",
  moon:"Make a wish. The moon will keep it."
})) {
  $("#"+id).onclick = () => {
    clearTimeout(dismiss);
    $("#secret").textContent = message;
    dismiss = setTimeout(()=> $("#secret").textContent = "", 3500);
  };
}
function lightCabin() {
  const state = document.body.dataset;
  const now = state.preview ? new Date(state.preview) : new Date();
  const hour = now.getHours();
  state.light = hour < 6 || hour >= 19 ? "night" : hour < 12 ? "morning" : hour < 16 ? "afternoon" : "evening";
  const day = now.getDate();
  $("#clock").style.setProperty("--hour", (hour*30 + now.getMinutes()/2)+"deg");
  $("#clock").style.setProperty("--minute", now.getMinutes()*6+"deg");
  const date = now.getFullYear()*100 + now.getMonth()+1;
  const season = date===202612 && day>=24 ?
    ({24:"Christmas Eve",25:"Merry Christmas",31:"One last night"}[day] || "A week to remember") :
    date===202701 && day===1 ? "Welcome to 2027" : date>202612 ? "A winter keepsake" : "The last days of 2026";
  $("#season-line").textContent = season;
  $("#local").textContent = now.toLocaleString("en-GB",{day:"numeric",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit"}) + (state.preview?" · Preview":" · Local");
}
lightCabin();
setInterval(lightCabin,1000);
