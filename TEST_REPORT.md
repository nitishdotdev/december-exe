# Candidate verification

Run python -m http.server 8100 at repository root. Browser tests require Python Playwright, Pillow and /usr/bin/chromium.

- node --test tests/winter.mjs passed both tests, including four zones and snow preference edge cases.
- python tests/music.py http://localhost:8100 passed both tracks, pause, seek, station changes and simulated network failure.
- python tests/release.py http://localhost:8100 passed both preview and device-time triggers, ICS downloads, Hindi greeting round trips, malicious input, both PNG dimensions, and horizontal overflow checks at 320, 360, 375, 390, 414, 430, 768, 1024, 1280, 1440, 1920.
- Reviewed Chromium desktop and portrait screenshots. Baseline had a small isolated cabin, flat lighting, a fixed calendar, empty margins and missing mobile navigation. Replaced with dedicated paintings, date, clock and integrated controls.
- No verified YouTube embeds. Native shares, real mobile devices, Firefox, WebKit, full WCAG audit, real midnight attendance and field Web Vitals not verified. Budget under 750 KiB initial home assets, audio on demand under 450 KiB per song.
