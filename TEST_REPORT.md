# Candidate verification

Run python -m http.server 8100 at repository root. Browser tests require Python Playwright, Pillow and /usr/bin/chromium.

- node --test tests/winter.mjs passed both tests, including four zones and snow preference edge cases.
- python tests/music.py http://localhost:8100 passed both tracks, pause, seek, station changes and simulated network failure.
- python tests/release.py http://localhost:8100 passed both preview and device-time triggers, ICS downloads, Hindi greeting round trips, malicious input, both PNG dimensions, and horizontal overflow checks at 320, 360, 375, 390, 414, 430, 768, 1024, 1280, 1440, 1920.
- Reviewed Chromium desktop and portrait screenshots. Baseline had a small isolated cabin, flat lighting, a fixed calendar, empty margins and missing mobile navigation. Replaced with dedicated paintings, date, clock and integrated controls.
- No verified YouTube embeds. Native shares, real mobile devices, Firefox, WebKit, full WCAG audit, real midnight attendance and field Web Vitals not verified. Budget under 750 KiB initial home assets, audio on demand under 450 KiB per song.

## Preview and lab

Vercel preview for dbf44e315ebfaf896d50c66afdf113ccbceb182e passed both Python browser suites. Chromium lacked the cloud proxy CA, so HTTPS tests use tests/cloud.py to fulfill same-origin browser requests through TLS-verified curl with content type and CSP. Vercel injected its preview feedback script after the matched HTML. Third-party feedback is outside the app and blocked by CSP.

Local single-run lab using python tests/lab.py (Chromium CDP, 90 ms latency, 500000 bytes/s download). At 320, 390 and 1440 CSS px respectively, observed LCP 624, 496 and 1564 ms, cumulative layout shifts 0.0063, 0.0033 and 0.0014. Resource transfer excluding HTML was about 458, 458 and 601 kB. No field data or INP measurement. Tested preview snow restoration and motion pause. See launch/screens for before and after views.
