// Countdown maths for the two midnights.
// Targets are local midnights on the visitor's device. They are rebuilt on every
// call, so a timezone change or a sleeping tab still lands on the right instant.

export const MIDNIGHTS = {
  christmas: {
    key: "christmas",
    label: "Christmas",
    target: () => new Date(2026, 11, 25, 0, 0, 0, 0),
    title: "Merry Christmas",
    doneCopy: "Merry Christmas from the cabin.",
    eventTitle: "Christmas Mystery · December.exe",
  },
  newyear: {
    key: "newyear",
    label: "New Year",
    target: () => new Date(2027, 0, 1, 0, 0, 0, 0),
    title: "Happy New Year 2027",
    doneCopy: "2026 has ended. Your story hasn't. Welcome to 2027.",
    eventTitle: "New Year Mystery · December.exe",
  },
};

// Returns non-negative parts. Never negative, even after the target has passed.
export function remaining(targetDate, now = Date.now()) {
  const ms = Math.max(0, targetDate.getTime() - now);
  const s = Math.ceil(ms / 1000);
  return {
    done: ms === 0,
    days: Math.floor(s / 86400),
    hours: Math.floor((s % 86400) / 3600),
    minutes: Math.floor((s % 3600) / 60),
    seconds: s % 60,
  };
}

export function timeZoneLabel(date = new Date()) {
  try {
    const part = new Intl.DateTimeFormat(undefined, { timeZoneName: "short" })
      .formatToParts(date)
      .find((p) => p.type === "timeZoneName");
    return part ? part.value : "";
  } catch {
    return "";
  }
}

// Builds a standard .ics file so the midnight lands in the visitor's calendar.
export function icsFor(midnight, url = "") {
  const start = midnight.target();
  const end = new Date(start.getTime() + 15 * 60 * 1000);
  const fmt = (d) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  // Calendar invitations never carry a private greeting fragment or query.
  let invitation;
  try {
    const link = new URL(url);
    if (["http:", "https:"].includes(link.protocol)) invitation = link.origin + "/#midnights";
  } catch { /* optional */ }
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//December.exe//EN",
    "BEGIN:VEVENT",
    `UID:${midnight.key}-${start.getFullYear()}@december.exe`,
    `DTSTAMP:${fmt(new Date())}`,
    `DTSTART:${fmt(start)}`,
    `DTEND:${fmt(end)}`,
    `SUMMARY:${midnight.eventTitle}`,
    "DESCRIPTION:Be here when the clock strikes twelve. No spoilers. Just be here.",
    ...(invitation ? [`URL:${invitation}`] : []),
    "BEGIN:VALARM",
    "TRIGGER:-PT5M",
    "ACTION:DISPLAY",
    "DESCRIPTION:Midnight in five minutes",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  // RFC 5545 line folding counts UTF-8 octets, including continuation space.
  const encoder = new TextEncoder();
  return lines.map(line => {
    let bytes = 0, result = "";
    for (const char of line) {
      const size = encoder.encode(char).length;
      if (bytes + size > 75) {
        result += "\r\n ";
        bytes = 1;
      }
      result += char;
      bytes += size;
    }
    return result;
  }).join("\r\n") + "\r\n";
}
