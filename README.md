# December.exe

Stay a little longer. Something magical is coming.

An internet experience by Nitish Kumar Singh. Christmas 2026 × New Year 2027.

A static site: plain HTML, CSS and ES modules, with no build step and no accounts.

## Run locally

Any static server works. For example:

```bash
python3 -m http.server 8765
# open http://127.0.0.1:8765
```

## Deploy

Deploy as a static site on Vercel with no build command and the output directory set to the repository root. `vercel.json` sets baseline security headers.

## Structure

```
index.html        Page structure, the illustrated cabin (inline SVG) and sections
css/main.css      Design tokens (palette in :root) and all styles, including reduced-motion rules
js/app.js         App root: mounts snowfall and radio once, countdowns, cabin interactions, shortcuts
js/snow.js        Global persistent snowfall (canvas, three depth layers, wind and gusts)
js/radio.js       December Radio: original, generative music synthesised with the Web Audio API
js/countdown.js   Midnight maths (local time, never negative) and .ics calendar export
vercel.json       Static hosting headers
```

## What is built

- **Cabin hero.** Santa rocks in his chair (click or press Enter to wave). The fireplace flickers, the cat breathes and stretches when clicked, the tree lights twinkle, the clock shows real time, stars twinkle and a shooting star crosses the sky. Two locked gifts link to the midnights.
- **Persistent snowfall.** Mounted once at the app root, so it never resets on navigation. Levels are off, light, normal and heavy, and the choice is remembered. It never blocks clicks, it pauses when the tab is hidden, it thins itself on slow devices, and it is off by default for visitors who prefer reduced motion.
- **Two midnights.** Christmas Mystery (25 Dec 2026, 12:00 AM) and New Year Mystery (1 Jan 2027, 12:00 AM), each with a live countdown in the visitor's local timezone. Each card has an Add to calendar button that downloads a standard `.ics` file with a five-minute alarm, and a Share invitation button (native share, falling back to copying the link). After midnight, each card unlocks and shows its message.
- **December Radio.** Five stations, each with three generated tracks: December Mix, Carol Light, Desi Winter, Winter Nights and Goodbye 2026. Play, pause, previous, next, shuffle, repeat, volume, a progress display, a fireplace ambience toggle, Media Session controls for lock screens, and persisted preferences.
- **Keyboard.** Space plays or pauses, N is next, P is previous, F toggles the fireplace and S cycles the snowfall. Shortcuts are ignored while typing or when a control has focus.

## Music and licensing

The radio plays **original music generated in the browser**. Every sound is synthesised with the Web Audio API (pads, bass, bell and pluck arpeggios, and a fireplace). Nothing is streamed or copied from a commercial recording, so there are no redistribution or licensing issues and the radio never goes silent for licence reasons.

Commercial songs named in the design brief (Wham!, Mariah Carey, ABBA, Avicii, Bollywood tracks and others) are **not** included and are not played. Playing them legally would require official licensed streaming embeds, which is not implemented. Nothing in the site claims that those recordings are playable.

Fonts: the palette and type stack are in place, with Fraunces named first and a Georgia fallback. Fraunces is not yet self-hosted, so the fallback is what visitors see today.

## Known limits

- **Background audio timing.** Browsers throttle timers in background tabs, so long pauses in a hidden tab can produce gaps. The scheduler looks 0.8 s ahead to reduce this, but it cannot remove it.
- **Autoplay.** Playback begins only after a click or key press, as browsers require.
- **Midnight eligibility.** The brief asks for verified live attendance and keepsakes. That needs server-backed time, sessions, heartbeats and rate limiting, which are not built. Until they are, the site claims no exclusive attendance and offers no keepsake.

## Remaining from the brief

- Personalised Christmas and New Year wish creator (English, Hindi and Hinglish templates, recipient and sender names, shareable greeting link).
- "I WAS HERE" keepsake, with downloadable portrait and square versions. This depends on verified attendance, as above.
- Cinematic Christmas and New Year midnight sequences (sleigh, reindeer, fireworks). The current version only unlocks the cards and their messages.
- Self-hosted Fraunces and a separate About and Privacy page.
- Server-backed attendance verification, if it is to be promised.
- Automated accessibility and performance audits on the deployed URL.

## Contributing

Work happens on feature branches and goes through pull requests into `main`, which stays releasable. Each milestone is committed and pushed as it is verified.
