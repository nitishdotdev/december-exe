// December Radio: an original, generative winter soundtrack.
//
// The instrumental stations are synthesised in the browser with the Web Audio API (pads, bass,
// bell arpeggios and an optional fireplace). Nothing is streamed or copied from a
// commercial recording, so there are no licensing issues. Stations are playlists
// of generated tracks, each with its own progression and title.
//
// Playback needs a user gesture (browser autoplay policy), so the first play is
// always triggered by a click or key press. Pausing suspends the AudioContext, so
// the timeline stops and resumes exactly where it left off.

const KEY = "december:radio";
const TRACK_BARS = 16;        // one generated track is 16 bars long
const LOOKAHEAD = 0.8;        // seconds scheduled ahead (generous, for throttled background tabs)
const TICK_MS = 100;

const CHORDS = {
  maj: [0, 4, 7],
  min: [0, 3, 7],
  maj7: [0, 4, 7, 11],
  min7: [0, 3, 7, 10],
  sus2: [0, 2, 7],
};

// Each progression step: r = semitones above the station's tonic, q = chord quality.
export const STATIONS = [
  {
    id: "amber",
    name: "Amber Hours",
    blurb: "Warm pads, soft bells and a little nostalgia.",
    bpm: 76,
    tonic: 220,
    scale: [0, 2, 4, 7, 9],
    lead: "bell",
    titles: ["Chai at Midnight", "Lamps on the Lane", "Bells Over the Hill Town"],
    progressions: [
      [{ r: 0, q: "maj7" }, { r: 9, q: "min7" }, { r: 5, q: "maj" }, { r: 7, q: "maj" }],
      [{ r: 0, q: "maj" }, { r: 4, q: "min" }, { r: 9, q: "min7" }, { r: 5, q: "maj" }],
      [{ r: 2, q: "min7" }, { r: 7, q: "maj" }, { r: 0, q: "maj7" }, { r: 0, q: "sus2" }],
    ],
  },
  {
    id: "carol-light",
    name: "Carol Light",
    blurb: "Bright, bell-like and gently festive.",
    bpm: 92,
    tonic: 261.63,
    scale: [0, 2, 4, 7, 9],
    lead: "bell",
    titles: ["Sleigh Bells, Slightly Late", "Snow Outside the Window", "A Small Carol"],
    progressions: [
      [{ r: 0, q: "maj" }, { r: 5, q: "maj" }, { r: 7, q: "maj" }, { r: 0, q: "maj" }],
      [{ r: 0, q: "maj" }, { r: 9, q: "min" }, { r: 2, q: "min7" }, { r: 7, q: "maj" }],
      [{ r: 0, q: "sus2" }, { r: 5, q: "maj" }, { r: 4, q: "min" }, { r: 7, q: "maj" }],
    ],
  },
  {
    id: "desi-winter",
    name: "Desi Winter",
    blurb: "Minor-leaning melodies in a raga-flavoured mode.",
    bpm: 70,
    tonic: 233.08,
    scale: [0, 1, 4, 5, 7, 8, 11],
    lead: "pluck",
    titles: ["Dhundh Over the Rooftops", "Tulsi by the Window", "Aarti in Winter Light"],
    progressions: [
      [{ r: 0, q: "min" }, { r: 8, q: "maj" }, { r: 3, q: "maj" }, { r: 10, q: "maj" }],
      [{ r: 0, q: "min7" }, { r: 5, q: "min" }, { r: 7, q: "maj" }, { r: 0, q: "min" }],
      [{ r: 0, q: "min" }, { r: 10, q: "maj" }, { r: 8, q: "maj" }, { r: 7, q: "sus2" }],
    ],
  },
  {
    id: "winter-nights",
    name: "Winter Nights",
    blurb: "Slow piano and cozy jazz chords for late hours.",
    bpm: 64,
    tonic: 196,
    scale: [0, 2, 3, 5, 7, 9, 10],
    lead: "pluck",
    titles: ["Late Train, Warm Carriage", "Ember Keys", "Snowfall, Unhurried"],
    progressions: [
      [{ r: 0, q: "maj7" }, { r: 9, q: "min7" }, { r: 2, q: "min7" }, { r: 7, q: "maj7" }],
      [{ r: 0, q: "min7" }, { r: 5, q: "min7" }, { r: 10, q: "maj7" }, { r: 3, q: "maj7" }],
      [{ r: 2, q: "min7" }, { r: 7, q: "min7" }, { r: 0, q: "maj7" }, { r: 0, q: "maj7" }],
    ],
  },
  {
    id: "goodbye-2026",
    name: "Goodbye 2026",
    blurb: "Reflective and slow, for the last few hours of the year.",
    bpm: 60,
    tonic: 174.61,
    scale: [0, 2, 4, 7, 9],
    lead: "bell",
    titles: ["Thank You, Year", "The Last Page", "Welcome, Unwritten"],
    progressions: [
      [{ r: 0, q: "sus2" }, { r: 9, q: "min" }, { r: 5, q: "maj" }, { r: 7, q: "sus2" }],
      [{ r: 0, q: "maj" }, { r: 4, q: "min" }, { r: 9, q: "min" }, { r: 2, q: "maj" }],
      [{ r: 5, q: "maj" }, { r: 0, q: "maj7" }, { r: 7, q: "sus2" }, { r: 0, q: "maj" }],
    ],
  },
];

// First-party compositions with a music-box choir. No provider requests.
export const SONGS = [
  {
    id: "hi", title: "तारे जागे · Taare Jaage", language: "Hindi", bpm: 84,
    station: "Desi Christmas", artist: "December.exe", verified: true,
    provider: "local", source: "audio/hi.mp3",
    lyrics: ["तारे जागे, रात ढली", "यीशु आए गली गली", "दीप जलें हर ओर", "गाए मन का मोर"],
  },
  {
    id: "en", title: "Snow on the Sill", language: "English", bpm: 76,
    station: "English Christmas", artist: "December.exe", verified: true,
    provider: "local", source: "audio/en.mp3",
    lyrics: ["Snow on the sill tonight", "Stars in the cups of tea", "One little light for you", "One little light for me"],
  },
];
STATIONS.unshift(
  { id: "mix", name: "December Mix", songs: SONGS },
  ...SONGS.map(song => ({id: song.id, name: song.station, songs: [song]}))
);
const count = st => st.songs?.length ?? st.progressions.length;

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const rand = (a, b) => a + Math.random() * (b - a);
const fmt = (s) => {
  s = Math.max(0, Math.floor(s));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};
const volGain = (v) => Math.pow(v / 100, 1.6) * 0.85;

function loadPrefs() {
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; }
}

export function createRadio({ onChange = () => {} } = {}) {
  const $ = (id) => document.getElementById(id);
  const els = {
    stations: $("stations"),
    npStation: $("np-station"),
    npTitle: $("np-title"),
    npBlurb: $("np-blurb"),
    bar: $("progress-bar"),
    progress: document.querySelector(".progress"),
    time: $("time"),
    play: $("play"),
    prev: $("prev"),
    next: $("next"),
    shuffle: $("shuffle"),
    repeat: $("repeat"),
    fire: $("fire"),
    volume: $("volume"),
    status: $("radio-status"),
  };

  const seek = document.createElement("input");
  seek.type = "range";
  seek.id = "seek";
  seek.setAttribute("aria-label", "Seek in song");
  seek.style.cssText = "width:100%;height:44px;accent-color:var(--amber)";
  els.progress.after(seek);
  const lyric = document.createElement("p");
  lyric.style.cssText = "font:italic 1.35rem/1.6 var(--serif);color:var(--amber)";
  els.npBlurb.after(lyric);
  const prefs = loadPrefs();
  const state = {
    station: Math.trunc(clamp(Number(prefs.station) || 0, 0, STATIONS.length - 1)),
    track: 0,
    shuffle: !!prefs.shuffle,
    repeat: !!prefs.repeat,
    fire: prefs.fire !== false,
    volume: clamp(Number.isFinite(prefs.volume) ? prefs.volume : 60, 0, 100),
    playing: false,
  };

  let ctx = null, master = null, fireBus = null, noiseBuf = null;
  let track = null;
  let timer = 0;
  let unavailable = false;

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({
        station: state.station, shuffle: state.shuffle, repeat: state.repeat,
        fire: state.fire, volume: state.volume,
      }));
    } catch { /* storage unavailable: preferences simply don't persist */ }
  }

  function setStatus(msg) { if (els.status) els.status.textContent = msg; }

  function ensureCtx() {
    if (ctx) return true;
    if (unavailable) return false;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) {
      unavailable = true;
      setStatus("Audio isn't supported in this browser.");
      return false;
    }
    try {
      ctx = new AC();
    } catch {
      unavailable = true;
      setStatus("Audio couldn't start on this device.");
      return false;
    }
    master = ctx.createGain();
    master.gain.value = volGain(state.volume);
    master.connect(ctx.destination);

    fireBus = ctx.createGain();
    fireBus.gain.value = state.fire ? 0.6 : 0;
    fireBus.connect(master);

    // Two seconds of noise, reused for the fireplace rumble and crackles.
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

    const rumble = ctx.createBufferSource();
    rumble.buffer = noiseBuf;
    rumble.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 380;
    const rg = ctx.createGain();
    rg.gain.value = 0.22;
    rumble.connect(lp).connect(rg).connect(fireBus);
    rumble.start();
    return true;
  }

  function crackle(t) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = rand(1500, 4000);
    bp.Q.value = 1.2;
    const g = ctx.createGain();
    const amp = rand(0.05, 0.16);
    g.gain.setValueAtTime(amp, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + rand(0.03, 0.08));
    src.connect(bp).connect(g).connect(fireBus);
    src.start(t, Math.random() * 1.5, 0.12);
  }

  // ----- Musical voices -----

  function padVoice(bus, f, t0, dur) {
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 900;
    lp.Q.value = 0.4;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(0.028, t0 + 0.6);
    g.gain.setValueAtTime(0.028, t0 + dur - 0.6);
    g.gain.linearRampToValueAtTime(0, t0 + dur + 0.2);
    lp.connect(g).connect(bus);
    for (const detune of [-7, 7]) {
      const o = ctx.createOscillator();
      o.type = "sawtooth";
      o.frequency.value = f;
      o.detune.value = detune;
      o.connect(lp);
      o.start(t0);
      o.stop(t0 + dur + 0.3);
    }
  }

  function bassVoice(bus, f, t0, dur) {
    const o = ctx.createOscillator();
    o.type = "sine";
    o.frequency.value = f;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(0.11, t0 + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur * 0.92);
    o.connect(g).connect(bus);
    o.start(t0);
    o.stop(t0 + dur);
  }

  function noteVoice(bus, f, t0, amp, kind) {
    const len = kind === "pluck" ? 0.9 : rand(1.4, 2.4);
    const o = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    const g = ctx.createGain();
    const g2 = ctx.createGain();
    o.type = kind === "pluck" ? "triangle" : "sine";
    o2.type = "sine";
    o.frequency.value = f;
    o2.frequency.value = f * 2.76; // bell-like partial
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(amp, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + len);
    g2.gain.setValueAtTime(amp * 0.25, t0);
    g2.gain.exponentialRampToValueAtTime(0.0001, t0 + len * 0.35);
    o.connect(g).connect(bus);
    o2.connect(g2).connect(bus);
    o.start(t0); o2.start(t0);
    o.stop(t0 + len + 0.05); o2.stop(t0 + len + 0.05);
  }

  function scheduleBar(tr, t0, bar) {
    const st = tr.st;
    const chord = tr.prog[bar % tr.prog.length];
    const beat = tr.barSec / 4;
    const semiFreq = (semi) => st.tonic * Math.pow(2, semi / 12);
    const chordIntervals = CHORDS[chord.q];

    // Pad: chord tones, octave-folded into a warm register.
    for (const iv of chordIntervals) {
      let f = semiFreq(chord.r + iv);
      while (f > 520) f /= 2;
      while (f < 200) f *= 2;
      padVoice(tr.bus, f, t0, tr.barSec);
    }
    // Bass: root, an octave below the tonic.
    bassVoice(tr.bus, semiFreq(chord.r) / 2, t0, tr.barSec);

    // Lead: eighth-note figure drawn mainly from chord tones, with scale passing notes.
    const scale = st.scale;
    let prev = chord.r + chordIntervals[0];
    for (let i = 0; i < 8; i++) {
      const at = t0 + i * (beat / 2) + (i % 2 ? 0.015 : 0);
      if (Math.random() < 0.18) continue; // rests keep it unhurried
      let semi;
      if (Math.random() < 0.6) {
        semi = chord.r + chordIntervals[Math.floor(Math.random() * chordIntervals.length)];
      } else {
        const idx = scale.findIndex((s) => ((s - prev) % 12 + 12) % 12 === 0);
        const step = Math.random() < 0.5 ? 1 : -1;
        semi = scale[(Math.max(idx, 0) + step + scale.length) % scale.length] + (Math.random() < 0.3 ? 12 : 0);
      }
      prev = semi;
      const f = semiFreq(semi) * 2;
      noteVoice(tr.bus, f, at, rand(0.035, 0.07), st.lead);
    }
  }

  // ----- Track handling -----

  function nextIndex() {
    const n = count(STATIONS[state.station]);
    if (state.shuffle && n > 1) {
      let i;
      do { i = Math.floor(Math.random() * n); } while (i === state.track);
      return i;
    }
    return (state.track + 1) % n;
  }

  const buffers = new Map();
  let request = 0, offset = 0;
  async function loadSong(song, token) {
    setStatus("Tuning in…");
    try {
      if (!buffers.has(song.id)) {
        const abort = new AbortController();
        const timeout = setTimeout(() => abort.abort(), 12000);
        try {
          const res = await fetch(song.source, {signal: abort.signal});
          if (!res.ok) throw Error("Song unavailable");
          buffers.set(song.id, await ctx.decodeAudioData(await res.arrayBuffer()));
        } finally { clearTimeout(timeout); }
      }
      if (token !== request || !state.playing) return;
      const source = ctx.createBufferSource();
      source.buffer = buffers.get(song.id);
      source.connect(master);
      source.onended = () => {
        if (token === request && state.playing) {
          startTrack(state.station, state.repeat ? state.track : nextIndex(), ctx.currentTime, 0);
        }
      };
      source.start(0, offset);
      track = {source, song, startTime: ctx.currentTime - offset};
      setStatus("");
    } catch {
      if (token !== request) return;
      startTrack(STATIONS.findIndex(st => st.id === "winter-nights"), 0, ctx.currentTime, .3);
      setStatus("Song unavailable. Playing original Winter Nights ambience.");
    }
  }

  function startTrack(stationIdx, idx, at, fadeSec, position = 0) {
    const token = ++request;
    offset = position;
    if (track?.source) {
      track.source.stop();
      track.source.disconnect();
      track = null;
    }
    if (STATIONS[stationIdx].songs) {
      track?.bus.disconnect();
      track = null;
      state.station = stationIdx;
      state.track = idx;
      save();
      updateNowPlaying();
      if (state.playing) loadSong(STATIONS[stationIdx].songs[idx], token);
      return;
    }
    setStatus("");
    const st = STATIONS[stationIdx];
    if (track) {
      const old = track;
      old.bus.gain.cancelScheduledValues(at);
      old.bus.gain.setValueAtTime(old.bus.gain.value, at);
      old.bus.gain.linearRampToValueAtTime(0, at + fadeSec);
      setTimeout(() => { try { old.bus.disconnect(); } catch { /* already gone */ } }, (fadeSec + 1) * 1000);
    }
    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0, at);
    bus.gain.linearRampToValueAtTime(1, at + fadeSec);
    bus.connect(master);

    track = {
      st,
      bus,
      prog: st.progressions[idx % st.progressions.length],
      barSec: (4 * 60) / st.bpm,
      nextBarTime: at,
      bar: 0,
      startTime: at,
      done: false,
    };
    state.station = stationIdx;
    state.track = idx;
    save();
    updateNowPlaying();
  }

  function tick() {
    if (!ctx || !track || !state.playing) return;
    const now = ctx.currentTime;
    while (!track.song && !track.done && track.nextBarTime < now + LOOKAHEAD) {
      if (track.bar >= TRACK_BARS) {
        // Track finished: hand over to the next one, crossfading at the boundary.
        track.done = true;
        const at = track.nextBarTime;
        startTrack(state.station, state.repeat ? state.track : nextIndex(), at, 2.0);
        break;
      }
      scheduleBar(track, track.nextBarTime, track.bar);
      track.nextBarTime += track.barSec;
      track.bar++;
    }
    if (state.fire && Math.random() < 0.22) crackle(now + 0.02);
    renderProgress();
  }

  function ensureTimer() {
    if (!timer) timer = setInterval(tick, TICK_MS);
  }
  function stopTimer() {
    clearInterval(timer);
    timer = 0;
  }

  // ----- UI -----

  function renderProgress() {
    if (!track || !ctx) return;
    const total = track.source?.buffer.duration ?? TRACK_BARS * track.barSec;
    const elapsed = clamp(ctx.currentTime - track.startTime, 0, total);
    const pct = total ? (elapsed / total) * 100 : 0;
    if (track.song) {
      if (!scrubbing) seek.value = pct;
      const line = track.song.lyrics[Math.floor(elapsed * track.song.bpm / 480) % 4];
      if (lyric.textContent !== line) lyric.textContent = line;
    }
    els.bar.style.width = `${pct.toFixed(2)}%`;
    els.progress.setAttribute("aria-valuenow", String(Math.round(pct)));
    els.time.textContent = `${fmt(elapsed)} / ${fmt(total)}`;
  }

  function updateNowPlaying() {
    const st = STATIONS[state.station];
    const song = st.songs?.[state.track];
    const title = song?.title ?? st.titles[state.track];
    seek.hidden = !song;
    els.progress.hidden = !!song;
    lyric.hidden = !song;
    lyric.lang = song?.id ?? "";
    els.npStation.textContent = st.name;
    els.npTitle.textContent = title;
    els.npBlurb.textContent = song
      ? song.artist + " · " + song.language + " original · synthetic choir"
      : st.blurb;
    const total = TRACK_BARS * (240 / (song?.bpm ?? st.bpm));
    if (!track) {
      els.bar.style.width = "0%";
      els.time.textContent = `${fmt(offset)} / ${fmt(total)}`;
      seek.value = offset * 100 / total;
      lyric.textContent = song?.lyrics[Math.floor(offset * song.bpm / 480) % 4] ?? "";
    }

    els.play.textContent = state.playing ? "❚❚" : "▶";
    els.play.setAttribute("aria-label", state.playing ? "Pause" : "Play");
    els.shuffle.setAttribute("aria-pressed", String(state.shuffle));
    els.repeat.setAttribute("aria-pressed", String(state.repeat));
    els.fire.setAttribute("aria-pressed", String(state.fire));
    els.volume.value = String(state.volume);

    els.stations.querySelectorAll(".station").forEach((b, i) => {
      b.setAttribute("aria-pressed", String(i === state.station));
    });

    if ("mediaSession" in navigator && window.MediaMetadata) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title,
        artist: "December.exe",
        album: st.name,
      });
      navigator.mediaSession.playbackState = state.playing ? "playing" : "paused";
    }
    onChange(api);
  }

  function buildStations() {
    els.stations.innerHTML = "";
    STATIONS.forEach((st, i) => {
      const li = document.createElement("li");
      const b = document.createElement("button");
      b.type = "button";
      b.className = "station";
      b.dataset.index = String(i);
      b.setAttribute("aria-pressed", "false");
      b.innerHTML = `<strong></strong><span></span>`;
      b.querySelector("strong").textContent = st.name;
      b.querySelector("span").textContent = st.songs
        ? st.songs.map(song => song.language).join(" × ")
        : `${st.progressions.length} tracks · ${st.bpm} bpm`;
      b.addEventListener("click", () => setStation(i));
      li.appendChild(b);
      els.stations.appendChild(li);
    });
  }

  // ----- Public API -----

  async function play() {
    if (state.playing || !ensureCtx()) return;
    const token = ++request;
    state.playing = true;
    ensureTimer();
    setStatus("");
    try {
      if (ctx.state !== "running") await ctx.resume();
    } catch {
      if (token === request) {
        state.playing = false;
        stopTimer();
        setStatus("Audio blocked. Press play to retry.");
        updateNowPlaying();
      }
      return;
    }
    if (token !== request) return;
    if (!track) startTrack(state.station, state.track, ctx.currentTime + 0.1, 0.8, offset);
    updateNowPlaying();
  }

  async function pause() {
    state.playing = false;
    ++request;
    if (track?.source) {
      offset = ctx.currentTime - track.startTime;
      track.source.stop();
      track.source.disconnect();
      track = null;
    }
    setStatus("");
    stopTimer();
    if (ctx) {
      try { await ctx.suspend(); } catch { /* ignore */ }
    }
    updateNowPlaying();
  }

  function toggle() { return state.playing ? pause() : play(); }

  function next() {
    const idx = nextIndex();
    if (ctx) startTrack(state.station, idx, ctx.currentTime + 0.05, 0.8);
    else { state.track = idx; save(); updateNowPlaying(); }
  }

  function prev() {
    const n = count(STATIONS[state.station]);
    const idx = (state.track - 1 + n) % n;
    if (ctx) startTrack(state.station, idx, ctx.currentTime + 0.05, 0.8);
    else { state.track = idx; save(); updateNowPlaying(); }
  }

  function setStation(i) {
    if (i === state.station && track) return;
    if (ctx) startTrack(i, 0, ctx.currentTime + 0.05, 0.8);
    else { state.station = i; state.track = 0; save(); updateNowPlaying(); }
  }

  function toggleShuffle() { state.shuffle = !state.shuffle; save(); updateNowPlaying(); }
  function toggleRepeat() { state.repeat = !state.repeat; save(); updateNowPlaying(); }

  function toggleFire() {
    state.fire = !state.fire;
    if (fireBus && ctx) fireBus.gain.setTargetAtTime(state.fire ? 0.6 : 0, ctx.currentTime, 0.3);
    save();
    updateNowPlaying();
  }

  window.addEventListener("film-volume", ({detail}) => {
    if (master) master.gain.setTargetAtTime(volGain(state.volume)*detail, ctx.currentTime, .55);
  });
  function setVolume(v) {
    state.volume = clamp(Math.round(v), 0, 100);
    if (master && ctx) master.gain.setTargetAtTime(volGain(state.volume), ctx.currentTime, 0.05);
    save();
  }

  const api = {
    play, pause, toggle, next, prev, setStation,
    toggleShuffle, toggleRepeat, toggleFire, setVolume,
    get playing() { return state.playing; },
    get fire() { return state.fire; },
    get stationName() { return STATIONS[state.station].name; },
  };

  let scrubbing = false;
  seek.addEventListener("input", () => { scrubbing = true; });
  seek.addEventListener("change", () => {
    scrubbing = false;
    const song = STATIONS[state.station].songs?.[state.track];
    if (!song) return;
    offset = TRACK_BARS * 240 / song.bpm * Math.min(.999, seek.value / 100);
    if (ctx) startTrack(state.station, state.track, ctx.currentTime, 0, offset);
    else updateNowPlaying();
  });

  // Wire the controls.
  buildStations();
  els.play.addEventListener("click", toggle);
  els.prev.addEventListener("click", prev);
  els.next.addEventListener("click", next);
  els.shuffle.addEventListener("click", toggleShuffle);
  els.repeat.addEventListener("click", toggleRepeat);
  els.fire.addEventListener("click", toggleFire);
  els.volume.addEventListener("input", (e) => setVolume(Number(e.target.value)));

  if ("mediaSession" in navigator) {
    const h = navigator.mediaSession;
    try {
      h.setActionHandler("play", play);
      h.setActionHandler("pause", pause);
      h.setActionHandler("nexttrack", next);
      h.setActionHandler("previoustrack", prev);
    } catch { /* some browsers don't expose every action */ }
  }

  // Pause when the tab is closed or the device sleeps, so audio state stays honest.
  window.addEventListener("pagehide", () => { if (state.playing) pause(); });

  updateNowPlaying();
  return api;
}
