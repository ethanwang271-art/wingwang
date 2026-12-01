"use client";
// app/page.tsx  (everything for the home page lives in this one file)

import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type MouseEvent as ReactMouseEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import Lenis from "lenis";
import * as THREE from "three";

// ---- About me section: edit these ----
const ABOUT_TITLE = "who am i?";
// Each line in quotes is one paragraph. This is the short intro at the top, like the "about" on linkedin.
// Anything in [square brackets] is a placeholder: swap it for your own words (and drop the brackets).
const ABOUT_TEXT = [
  "hi! i'm ethan wang, a student in toronto. i'm a photographer and do engineering things for fun: i shoot events, street and sports, and i build small electronics projects to learn hardware and code.",
];

// words in ABOUT_TEXT that get circled in blue, like with a marker, when the "who am i" page shows ("" = none)
const ABOUT_CIRCLE = "ethan wang";

// ---- The rest of your about me: edit these ----
// These show under the intro on the first page of the camera's screen, as short sections in two columns.
// Think of them as the sections of your linkedin profile. Keep each one short so it all fits on a phone
// (about 3 sections a column fits best).
// side = which column it's in. points = an optional list of bullet points under the text.
const ABOUT_SECTIONS: { title: string; text: string; side: "left" | "right"; points?: string[] }[] = [
  { side: "left", title: "photography", text: "i shoot events, street and sports on my canon r8 and edit in lightroom classic." },
  { side: "left", title: "projects", text: "i'm teaching myself electronics and 3d design. my first build, aeon salmon v1, is a desk robot built around a raspberry pi pico 2 w." },
  { side: "left", title: "skills", text: "photography, photo editing, lightroom classic, teamwork." },
  {
    side: "right", title: "experience", text: "Co-op Student at Scarborough Health Network, Sept 2025 - Jan 2026.",
    points: ["Assisted nurses and staff with keeping PPE in stock", "Aided in patient discharges", "Delivered medicine to nurses"],
  },
  { side: "right", title: "open to", text: "freelance shoots, collaborations, internships or part-time roles. reach me through the contact page or linkedin." },
  // to add education back:
  // { side: "left", title: "education", text: "[program], [school], [start year] to [end year]." },
];

// ---- The other pages on the camera's screen (photos, videos, projects): edit these ----
// photos: the three albums shot most recently show up by themselves, newest first (by the date stored in the photos).
// To always show certain albums instead, put their folder names here, e.g. ["OASIS", "senior sunrise"]
const HOME_ALBUMS: string[] = [];
// which photo each album shows on this page, and which part of it stays in view (the tiles are tall and thin).
// "photo" is the file name inside the album's folder, written exactly. "focus" is optional: "50% 50%" is the middle,
// "50% 20%" keeps nearer the top, "30% 50%" keeps more of the left. Albums not listed use their normal cover.
// (the covers on the main photos page are set separately, in app/photos/FolderCarousel.tsx)
const HOME_COVERS: Record<string, { photo: string; focus?: string }> = {
  "senior volleyball team '26-27": { photo: "2- christian.jpg" },
  "OASIS": { photo: "IMG_9842.JPG" },
};
// videos: the one video to feature. Put the file in public/videos/ and write its path, for example "/videos/reel.mp4".
// Leave src "" to show a "coming soon" box. poster = an optional picture shown before it plays.
const HOME_VIDEO = { title: "coming soon", caption: "to be announced", src: "", poster: "" };
// projects: a short list. Copy the example block (without the //) to add one, newest first.
const HOME_PROJECTS: { date: string; title: string; text: string; href: string }[] = [
  { date: "nov '26", title: "aeon salmon v1", text: "a unfinished small desk robot with a face & emotions, built around a pico 2 w, its my personal starting project in robotics. it currently is a work in progress and its in its development phase", href: "/projects/robot" },
  // { date: "mar '26", title: "my project", text: "one line about it", href: "/projects" },
];

// the last page on the camera's screen
const CONTACT_TITLE = "contact me";
const CONTACT_TEXT = "want to shoot something together, or just say hi?";
// two live lines under it: the time where you are, and how long until golden hour there (both tick over by themselves).
// {time} is swapped for the time (e.g. "3:42 pm"). CONTACT_TIME_ZONE is your time zone's name, and CONTACT_PLACE is
// where you are on the map (for working out when the sun is low). Set a line to "" to hide it
const CONTACT_TIME_LINE = "it's {time} in toronto";
const CONTACT_GOLDEN_LINE = true;
const CONTACT_TIME_ZONE = "America/Toronto";
const CONTACT_PLACE = { lat: 43.6532, lon: -79.3832 };
// the empty space under them is a shutter: press it and the screen blinks like a camera taking a shot, with a soft
// click, and a counter of how many shots each visitor has taken. SHUTTER_SOUND = false to make it silent
const SHUTTER_SOUND = true;
// the details next to it (underneath on phones), one per row. Anything in [square brackets] is a placeholder:
// swap it for your own words (and drop the brackets). Delete a row or add one (5 or 6 fits best).
// A row can have `links` instead of `text`: each one shows as its name and opens in a new tab.
const CONTACT_MORE: { title: string; text?: string; links?: { label: string; href: string }[] }[] = [
  { title: "what i shoot", text: "events, portraits, sports & collabs" },
  { title: "when i'm free", text: "weekends, mostly" },
  { title: "how fast i reply", text: "usually within a day" },
  // (toronto is already in the time line on the left; to show it here too:)
  // { title: "where i am", text: "toronto" },
  { title: "where else i am", links: [
    { label: "instagram", href: "https://instagram.com/etnwingwang" },
    { label: "github", href: "https://github.com/ethanwang271-art" },
    { label: "linkedin", href: "https://www.linkedin.com/in/ethan-wang-9206563a1/" },
  ] },
];

// ---- tweak these (smooth scrolling) ----
const LENIS_LERP = 0.12;  // higher = snappier, the page catches up to your scrolling faster; lower = floatier glide (try 0.06 to 0.2)
const LENIS_WHEEL = 3;    // higher = each flick of the wheel or trackpad travels further (1 = normal)

// what Lenis needs so the browser doesn't fight its smooth scrolling
const LENIS_CSS = `
.lenis.lenis-smooth { scroll-behavior: auto !important; }
.lenis.lenis-smooth [data-lenis-prevent] { overscroll-behavior: contain; }
.lenis.lenis-stopped { overflow: hidden; }
.lenis.lenis-smooth iframe { pointer-events: none; }
`;

// the little line under "scroll" that draws itself over and over
const INTRO_CSS = `
@keyframes sc-hint { 0% { transform: scaleY(0); transform-origin: top; } 50% { transform: scaleY(1); transform-origin: top; } 51% { transform-origin: bottom; } 100% { transform: scaleY(0); transform-origin: bottom; } }
.sc-hint { animation: sc-hint 2.2s cubic-bezier(.65,0,.35,1) infinite; }
@media (prefers-reduced-motion: reduce) { .sc-hint { animation: none; } }
`;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

// ---- tweak these ----

// ---- colours ----
const PAGE_BG = "255,255,255";    // r,g,b of the page's background (white)
const PAGE_INK = "17,17,17";      // r,g,b of the writing on it (near black)
const MARKER_BLUE = "100,159,255"; // r,g,b of your name on "who am i" and the marker circle round it (the site blue)
const BLUE = "100,159,255";       // r,g,b of the blue (taken from your new swatch, #649FFF). Used by the line, the glow, the button and the cursor

/* the custom cursor now lives in app/components/cursor.tsx, so every page has it */

// the "Contact me" button: dark blue-tinted box, blue border, monospace text
// the marker circle: drawn round its word over about a second, each time the "who am i" page comes up
const MARKER_CSS = `
.marker { position: relative; display: inline-block; white-space: nowrap; isolation: isolate; margin: 0 0.3em; }
.marker svg { position: absolute; left: -0.45em; right: -0.45em; top: -0.32em; bottom: -0.38em; width: calc(100% + 0.9em); height: calc(100% + 0.7em); overflow: visible; pointer-events: none; }
.marker path { stroke-dasharray: 1; stroke-dashoffset: 1; transition: stroke-dashoffset .1s linear; }
.marker.drawn path { stroke-dashoffset: 0; transition: stroke-dashoffset 1s cubic-bezier(.55,.1,.35,1) .35s; }
@media (prefers-reduced-motion: reduce) { .marker path, .marker.drawn path { stroke-dashoffset: 0; transition: none; } }
`;

// ---- the camera's screen: white, with dark writing ----
const SCREEN_BG = "#ffffff";   // the screen's background
const SCREEN_INK = "17,17,17"; // r,g,b of the main writing on it (the softer greys below are made from this)

// the buttons (résumé, see all photos, contact me...): solid blue, a little deeper than the site blue so the white
// writing on them is easy to read
const BUTTON_BLUE = "#2f6fde";
const BUTTON_BLUE_HOVER = "#255bbd";

const CONTACT_CSS = `
/* the hidden camera buttons: nothing shows until you point at one (it lights up), and pressing it sinks it in like a real button */
.cam-btn { background: transparent; border: 0; padding: 0; -webkit-tap-highlight-color: transparent; transition: background .25s ease, box-shadow .25s ease; }
/* pointing at one gives it a faint white glow, so you can find them again */
@media (hover: hover) {
  .cam-btn:hover { background: rgba(255,255,255,.05); box-shadow: 0 0 0 1px rgba(255,255,255,.22), 0 0 14px 1px rgba(255,255,255,.16); }
}
.cam-btn:active { background: rgba(0,0,0,.35); box-shadow: inset 0 3px 8px rgba(0,0,0,.6), 0 0 0 1px rgba(255,255,255,.22); }
.cam-btn:focus-visible { outline: 2px solid rgb(${BLUE}); outline-offset: 2px; }
/* the picture the menu button pops up */
@keyframes menu-pop { from { opacity: 0; transform: translateY(10px); } }
@keyframes menu-fade { from { opacity: 0; } }
.menu-back { animation: menu-fade .25s ease both; }
.menu-card { animation: menu-pop .3s cubic-bezier(.2,.7,.2,1) both; }
/* the screen's pages were drawn for a black screen; these swap their light colours for dark ones on the white screen */
.scr-light, .scr-light .text-white { color: rgb(${SCREEN_INK}); }
.scr-light .text-neutral-300 { color: rgba(${SCREEN_INK}, .92); }
.scr-light .text-neutral-400 { color: rgba(${SCREEN_INK}, .82); }
.scr-light .text-neutral-500 { color: rgba(${SCREEN_INK}, .78); }
.scr-light .text-white\\/70 { color: rgba(${SCREEN_INK}, .75); }
.scr-light .border-white\\/15, .scr-light .border-white\\/10, .scr-light .border-white\\/25 { border-color: rgba(${SCREEN_INK}, .14); }
.scr-light .divide-white\\/10 > * { border-color: rgba(${SCREEN_INK}, .12); }
.scr-light .bg-white\\/5 { background-color: rgba(${SCREEN_INK}, .04); }
.scr-light .bg-neutral-900 { background-color: #ececec; }
.scr-light .decoration-white\\/30 { text-decoration-color: rgba(${SCREEN_INK}, .3); }
.scr-light .hover\\:text-white:hover, .scr-light .group:hover .group-hover\\:text-white { color: #000; }
.scr-light .hover\\:decoration-white:hover { text-decoration-color: #000; }
.scr-light .focus-visible\\:outline-white:focus-visible { outline-color: #000; }

/* the links (résumé, see all photos, contact me...): blue words with a wobbly hand-drawn line under them,
   which draws itself again when you point at it */
.contact-btn {
  display: inline-flex;
  align-items: center;
  gap: .35rem;
  padding: .2rem 0 .5rem;
  border: 0;
  background: none;
  color: ${BUTTON_BLUE};
  font-family: var(--font-geist-sans), ui-sans-serif, system-ui, sans-serif;
  font-size: 1rem;
  font-weight: 500;
  text-decoration: none;
  transition: color .2s ease, transform .1s ease;
}
.contact-btn:hover { color: ${BUTTON_BLUE_HOVER}; }
.contact-btn:active { transform: translateY(1px); }
.contact-btn:focus-visible { outline: 2px solid ${BUTTON_BLUE}; outline-offset: 4px; border-radius: 2px; }
.ink-word { position: relative; }
.ink-line { position: absolute; left: 0; bottom: -.4em; width: 100%; height: .5em; overflow: visible; pointer-events: none; }
.ink-line path { stroke-dasharray: 1; stroke-dashoffset: 0; }
@keyframes ink-redraw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
.contact-btn:hover .ink-line path, .contact-btn:focus-visible .ink-line path { animation: ink-redraw .6s cubic-bezier(.65,0,.35,1); }
@media (prefers-reduced-motion: reduce) { .contact-btn .ink-line path { animation: none !important; } }
.contact-arrow { width: 1em; height: 1em; flex-shrink: 0; transition: transform .2s ease; }
/* the little "live" dot before the time line: it breathes slowly */
@keyframes live-dot { 0%, 100% { box-shadow: 0 0 0 0 rgba(47,111,222,.45); } 50% { box-shadow: 0 0 0 .35em rgba(47,111,222,0); } }
.live-dot { display: inline-block; width: .5em; height: .5em; border-radius: 50%; background: ${BUTTON_BLUE}; animation: live-dot 2.4s ease-in-out infinite; }
@media (prefers-reduced-motion: reduce) { .live-dot { animation: none; } }
/* the shutter: the screen blinks black and fades back, like a camera's screen when it takes a shot */
@keyframes shot-flash { from { opacity: .92; } to { opacity: 0; } }
.shot-flash { position: absolute; inset: 0; z-index: 5; background: #000; pointer-events: none; animation: shot-flash .38s cubic-bezier(.2,.7,.3,1) forwards; }
/* the doodle floats gently, and hops when you take a shot */
@keyframes doodle-float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-4%); } }
@keyframes doodle-hop { 0% { transform: translateY(0) rotate(0); } 40% { transform: translateY(-10%) rotate(-4deg); } 100% { transform: translateY(0) rotate(0); } }
.doodle-plane { transform-box: fill-box; transform-origin: center; animation: doodle-float 3.2s ease-in-out infinite; }
.shutter-pad:active .doodle-plane, .doodle-hop .doodle-plane { animation: doodle-hop .45s ease-out; }
.shutter-pad { cursor: pointer; }
.shutter-pad:focus-visible { outline: 2px solid ${BUTTON_BLUE}; outline-offset: 4px; border-radius: 6px; }
.shutter-hint { opacity: .55; transition: opacity .2s ease; }
.shutter-pad:hover .shutter-hint { opacity: 1; }
@media (prefers-reduced-motion: reduce) { .doodle-plane { animation: none; } }
.contact-btn:hover .contact-arrow, .contact-btn:focus-visible .contact-arrow { transform: translate(2px, -2px); }
`;

// make the whole page the same white
const BG_CSS = `
html, body { background-color: rgb(${PAGE_BG}) !important; }
`;

// ---- the live lines on the contact page ----
// how high the sun is in the sky (degrees above the horizon) at a moment, at CONTACT_PLACE. It's the standard
// approximate formula (good to well under a degree), so no weather service is needed
function sunHeight(when: number) {
  const r = Math.PI / 180, d = when / 86400000 - 10957.5; // days since noon on 1 jan 2000
  const g = (357.529 + 0.98560028 * d) * r, q = 280.459 + 0.98564736 * d;
  const L = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * r, e = (23.439 - 0.00000036 * d) * r;
  const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)), dec = Math.asin(Math.sin(e) * Math.sin(L));
  const ha = ((18.697374558 + 24.06570982441908 * d) * 15 + CONTACT_PLACE.lon) * r - ra;
  const lat = CONTACT_PLACE.lat * r;
  return Math.asin(Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(ha)) / r;
}
// golden hour: the sun between 4 degrees below and 6 degrees above the horizon (the soft, warm light)
const isGolden = (when: number) => { const h = sunHeight(when); return h > -4 && h < 6; };
const clockFmt = (when: number) =>
  new Intl.DateTimeFormat("en-US", { timeZone: CONTACT_TIME_ZONE, hour: "numeric", minute: "2-digit", hour12: true }).format(when).toLowerCase();
const span = (ms: number) => { const m = Math.max(1, Math.round(ms / 60000)), h = Math.floor(m / 60); return h ? `${h}h ${m % 60}m` : `${m}m`; };
function goldenText(now: number) {
  const step = 2 * 60000;
  if (isGolden(now)) {
    let end = now;
    while (isGolden(end) && end - now < 4 * 3600000) end += step;
    return `it's golden hour, until ${clockFmt(end)}`;
  }
  for (let at = now + step; at - now < 36 * 3600000; at += step) {
    if (isGolden(at)) return at - now < 6 * 3600000 ? `golden hour in ${span(at - now)}` : `next golden hour at ${clockFmt(at)}`;
  }
  return "";
}
// both lines, kept up to date: checked every few seconds, and only redrawn when the words change.
// (Before the page has loaded in the browser it shows nothing, so it never shows a wrong time.)
const statusText = () => { const now = Date.now(); return `${clockFmt(now)}|${CONTACT_GOLDEN_LINE ? goldenText(now) : ""}`; };
const clockTick = (onChange: () => void) => { const id = window.setInterval(onChange, 5000); return () => window.clearInterval(id); };

// "updated 2 days ago" in the footer: how long since the site was last built and put online (see next.config.ts)
const SITE_UPDATED = process.env.SITE_UPDATED ?? "";
const updatedText = () => {
  const at = Date.parse(SITE_UPDATED);
  if (!Number.isFinite(at)) return "";
  const mins = Math.max(0, Math.floor((Date.now() - at) / 60000)), hours = Math.floor(mins / 60), days = Math.floor(hours / 24);
  const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"} ago`;
  if (mins < 1) return "just now";
  if (mins < 60) return plural(mins, "minute");
  if (hours < 24) return plural(hours, "hour");
  if (days < 2) return "yesterday";
  if (days < 30) return plural(days, "day");
  return "on " + new Date(at).toLocaleDateString("en-CA", { month: "short", day: "numeric", year: "numeric", timeZone: CONTACT_TIME_ZONE }).toLowerCase();
};
function LastUpdated() {
  const text = useSyncExternalStore(clockTick, updatedText, () => "");
  return text ? <span>updated {text}</span> : null;
}
function LiveStatus() {
  const [time, golden] = useSyncExternalStore(clockTick, statusText, () => "|").split("|");
  if (!time) return <div style={{ minHeight: "3.2em" }} />;
  const row = "flex items-center gap-[0.65em] leading-snug";
  return (
    <div className="mt-[1.1em] space-y-[0.35em] text-neutral-400" style={{ fontSize: "clamp(0.85rem, 3.1cqmin, 1.65rem)" }}>
      {CONTACT_TIME_LINE && (
        <p className={row}>
          <span className="flex w-[0.9em] justify-center"><span className="live-dot" aria-hidden="true" /></span>
          {CONTACT_TIME_LINE.replace("{time}", time)}
        </p>
      )}
      {golden && (
        <p className={row}>
          <svg viewBox="0 0 24 24" className="h-[0.9em] w-[0.9em] shrink-0" fill="none" stroke="#e0951b" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
            <circle cx="12" cy="12" r="4.2" fill="#f5b440" />
            {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
              <line key={a} x1="12" y1="2.5" x2="12" y2="5" transform={`rotate(${a} 12 12)`} />
            ))}
          </svg>
          {golden}
        </p>
      )}
    </div>
  );
}

// ---- the shutter ----
// how many shots this visitor has taken (kept in their browser; if the browser won't keep it, it just counts this visit)
const SHOTS_KEY = "wingwang-shots";
let shotsFallback = 0;
const readShots = () => { try { return Number(localStorage.getItem(SHOTS_KEY)) || 0; } catch { return shotsFallback; } };
const onShots = (cb: () => void) => { window.addEventListener("wingwang-shots", cb); return () => window.removeEventListener("wingwang-shots", cb); };
const addShot = () => {
  const n = readShots() + 1;
  shotsFallback = n;
  try { localStorage.setItem(SHOTS_KEY, String(n)); } catch { /* private window: just this visit */ }
  window.dispatchEvent(new Event("wingwang-shots"));
};
// the click: two tiny bursts of noise, like a shutter opening and closing (made on the spot, no sound file)
let shutterAudio: AudioContext | null = null;
function shutterClick() {
  if (!SHUTTER_SOUND) return;
  try {
    const ctx = (shutterAudio ??= new AudioContext());
    for (const [at, vol] of [[0, 0.22], [0.075, 0.16]]) {
      const len = Math.floor(ctx.sampleRate * 0.035), buf = ctx.createBuffer(1, len, ctx.sampleRate), ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
      const src = ctx.createBufferSource(), gain = ctx.createGain(), tone = ctx.createBiquadFilter();
      tone.type = "bandpass"; tone.frequency.value = 2600; tone.Q.value = 0.8; gain.gain.value = vol;
      src.buffer = buf; src.connect(tone).connect(gain).connect(ctx.destination);
      src.start(ctx.currentTime + at);
    }
  } catch { /* no sound available: the blink still happens */ }
}
// the doodle: a little paper plane (like the one on the contact page) on a dashed loop, with a star
function PlaneDoodle() {
  const ink = "#262b3d";
  return (
    <svg viewBox="0 0 260 130" className="h-full max-h-[15em] w-full max-w-[30em]" fill="none" aria-hidden="true">
      <path d="M8 112 C 48 116, 70 84, 96 88 C 128 93, 128 124, 102 118 C 76 112, 98 60, 150 58 C 172 57, 182 60, 190 62" stroke={ink} strokeWidth="2" strokeLinecap="round" strokeDasharray="1 9" opacity=".75" />
      <g className="doodle-plane" stroke={ink} strokeWidth="2.6" strokeLinejoin="round">
        <path d="M250 34 L196 30 L214 52 Z" fill="#ffffff" />
        <path d="M250 34 L214 52 L208 72 Z" fill="#dbe7ff" />
        <path d="M250 34 L208 72 L222 54 Z" fill="#c4d3ff" />
      </g>
      <path d="M234 6 L237 13 L244 16 L237 19 L234 26 L231 19 L224 16 L231 13 Z" fill="#649fff" stroke={ink} strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  );
}
function ShutterPad() {
  const shots = useSyncExternalStore(onShots, readShots, () => 0);
  const [flash, setFlash] = useState(0);
  const take = (e: ReactMouseEvent<HTMLButtonElement>) => {
    shutterClick(); addShot(); setFlash((n) => n + 1);
    // the blink: a black layer over the whole camera screen that fades away by itself
    const screen = e.currentTarget.closest<HTMLElement>("[data-camera-screen]");
    if (!screen) return;
    const blink = document.createElement("div");
    blink.className = "shot-flash";
    blink.addEventListener("animationend", () => blink.remove());
    screen.appendChild(blink);
  };
  return (
    <button type="button" onClick={take} aria-label="take a photo" className="shutter-pad mt-[1em] mb-[1em] hidden min-h-0 flex-1 flex-col items-start justify-end text-left md:flex">
      {/* (a new key each shot restarts the doodle's hop) */}
      <span key={`doodle-${flash}`} className={`flex min-h-0 w-full flex-1 items-center justify-center overflow-hidden ${flash ? "doodle-hop" : ""}`}><PlaneDoodle /></span>
      <span className="shutter-hint mt-[0.4em] text-neutral-400" style={{ fontSize: "clamp(0.7rem, 2.4cqmin, 1.15rem)" }}>
        {shots ? `shots taken: ${shots}` : "tap here to take a shot"}
      </span>
    </button>
  );
}

// a link on the camera's screen: blue words, a hand-drawn line under them, and a small arrow
function InkLink({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} className="contact-btn" draggable={false}>
      <span className="ink-word">
        {label}
        <svg className="ink-line" viewBox="0 0 100 12" preserveAspectRatio="none" aria-hidden="true">
          <path d="M1 7 C 18 4, 34 9, 52 6 S 86 4, 99 6.5" pathLength={1} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </svg>
      </span>
      <ArrowUpRight />
    </Link>
  );
}

// small up-right arrow shown on the links
function ArrowUpRight() {
  return (
    <svg viewBox="0 0 24 24" className="contact-arrow" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M7 17L17 7" />
      <path d="M8 7h9v9" />
    </svg>
  );
}

// the W logo in dots, behind the camera. Faint at first; each dot fills in as the pointer passes over it, and
// they all fade away as you scroll in towards the camera's screen (then start fresh next time)
function LogoDots() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current, ctx = cv?.getContext("2d");
    const section = cv?.closest("section");
    if (!cv || !ctx || !section) return;
    const blades = LOGO_BLADES.map((b) => ({ path: new Path2D(b.d), blue: b.blue }));
    let dots: { x: number; y: number; blue: boolean; lit: number; jit: number }[] = [];
    let W = 0, H = 0, dirty = true, anyLit = false;
    const layout = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      W = cv.clientWidth; H = cv.clientHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      const sc = Math.min((H * LOGO_SIZE) / LOGO_BOX.h, (W * 0.92) / LOGO_BOX.w);
      const ox = W / 2 - (LOGO_BOX.x + LOGO_BOX.w / 2) * sc, oy = H / 2 - (LOGO_BOX.y + LOGO_BOX.h / 2) * sc;
      // a grid of dots over the logo (rows offset like brick), keeping the ones inside a blade
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const g = LOGO_DOT_GAP;
      dots = [];
      for (let y = oy + LOGO_BOX.y * sc + g / 2, row = 0; y < oy + (LOGO_BOX.y + LOGO_BOX.h) * sc; y += g, row++) {
        for (let x = ox + LOGO_BOX.x * sc + (row % 2 ? g : g / 2); x < ox + (LOGO_BOX.x + LOGO_BOX.w) * sc; x += g) {
          const lx = (x - ox) / sc, ly = (y - oy) / sc;
          const b = blades.find((bl) => ctx.isPointInPath(bl.path, lx, ly));
          if (b) dots.push({ x, y, blue: b.blue, lit: 0, jit: 0.75 + Math.random() * 0.5 });
        }
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      anyLit = false; dirty = true;
    };
    const draw = (show: number) => {
      ctx.clearRect(0, 0, W, H);
      const base = LOGO_DOT_SIZE;
      for (const d of dots) {
        const v = d.lit;
        const size = base * (1 + 0.35 * v);
        ctx.fillStyle = `rgba(${d.blue ? LOGO_BLUE : LOGO_INK},${((v > 0 ? 0.3 + 0.7 * v : LOGO_DOT_FAINT) * show).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(d.x, d.y, size / 2, 0, Math.PI * 2); // round dots
        ctx.fill();
      }
    };
    let px = -1e5, py = -1e5, bx = -1e5, by = -1e5, raf = 0, last = performance.now(), shown = -1;
    const onMove = (e: PointerEvent) => { px = e.clientX; py = e.clientY; };
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      // fade out as you scroll on towards the screen
      const r = section.getBoundingClientRect();
      const p = clamp(-r.top / Math.max(1, r.height - window.innerHeight), 0, 1);
      const show = 1 - smooth(0.04, 0.3, p / CAMERA_TURN);
      if (Math.abs(show - shown) > 0.002) { shown = show; dirty = true; }
      if (show <= 0.001 && anyLit) { dots.forEach((d) => (d.lit = 0)); anyLit = false; dirty = true; }
      // light every dot near the line the pointer moved along since last frame (so fast moves don't skip any)
      const c = cv.getBoundingClientRect(), x = px - c.left, y = py - c.top;
      if (show > 0.6 && (x !== bx || y !== by) && px > -1e4) {
        const rad = Math.min(W, H) * LOGO_BRUSH;
        const fx = bx < -1e4 ? x : bx, fy = by < -1e4 ? y : by;
        const sx = x - fx, sy = y - fy, sl = sx * sx + sy * sy;
        for (const d of dots) {
          if (d.lit !== 0) continue;
          const u = sl > 0 ? clamp(((d.x - fx) * sx + (d.y - fy) * sy) / sl, 0, 1) : 0;
          const dx = d.x - (fx + sx * u), dy = d.y - (fy + sy * u);
          if (dx * dx + dy * dy < (rad * d.jit) ** 2) { d.lit = 0.01; anyLit = true; dirty = true; }
        }
      }
      bx = x; by = y;
      // lit dots fill in quickly, one after another, as the brush passes
      if (anyLit) for (const d of dots) if (d.lit > 0 && d.lit < 1) { d.lit = Math.min(1, d.lit + dt * 6); dirty = true; }
      if (dirty) { draw(Math.max(0, show)); dirty = false; }
      raf = requestAnimationFrame(tick);
    };
    layout();
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onMove, { passive: true });
    window.addEventListener("resize", layout);
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onMove);
      window.removeEventListener("resize", layout);
    };
  }, []);
  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" />;
}

/* ---------- The camera ---------- */

const CAMERA_TURN_SCROLL = 100;             // how much scrolling it takes to turn round and zoom in on the screen, in % of the window's height
const CAMERA_TURN_WHEEL = 2.4;              // how far each flick of the wheel or trackpad goes while the camera turns round to the screen (lower = more resistance)
const CAMERA_PAGE_SCROLL = 170;             // how much scrolling each page on the screen takes, in % of the window's height (more = harder to scroll past one by accident)
const CAMERA_SCREEN_WHEEL = 2.45;          // how far each flick of the wheel or trackpad goes while you're on the screen (the rest of the page uses LENIS_WHEEL; lower = slower)
const CAMERA_START_SIZE = 0.62;             // how big the whole camera is at the start (1 = as big as fits)
// once zoomed in on the screen, the white page behind the camera fades to this dark colour, so no white shows
// round the camera's edges (r,g,b)
const CAMERA_ZOOM_BG = "20,20,22";
// the hidden buttons on the camera's back (an easter egg): press them like real ones once you've zoomed in.
// x, y = where each is on the model, r = its size. go = the page it opens ("" = it does something else, see below)
const CAMERA_BUTTONS: { name: string; x: number; y: number; r: number; go: string }[] = [
  { name: "menu", x: 178, y: -74, r: 19.5, go: "" },          // opens the picture of me (MENU_PHOTO)
  { name: "info", x: -205, y: 24, r: 19.5, go: "/contact" },
  { name: "playback", x: -205, y: 142, r: 17.5, go: "/photos" },
];
const MENU_PHOTO = "/ethan.jpg"; // the picture the menu button pops up: put a photo of you at public/ethan.jpg
const MENU_CAPTION = "woah, it's me";
const CAMERA_SCREEN_SIZE = 0.86;            // once zoomed in, how much of the window's width the camera's screen may fill (it also always fits the height)
const CAMERA_SWIPE = 50;                    // how far (px) you have to swipe or drag across the screen to go to the next page
const CAMERA_YAW = 0;                       // how far it's turned at the start, in degrees (0 = facing you straight on)
const CAMERA_TILT = 0;                      // how much you look down on it at the start, in degrees
const CAMERA_SPIN = 0.45;                   // at the start you can drag the camera round to look at it from any side: degrees it turns per pixel dragged
const CAMERA_MOUSE = 6;                     // how much it leans to follow the mouse at the start, in degrees (0 = not at all)
const CAMERA_REST = 20;                    // the gentle sway pauses after this many seconds with no mouse, scrolling or keys (and whenever you are in another app), so the camera stops redrawing and your computer can rest
const CAMERA_SPIN_UNTIL = 0.48;              // you can still drag the camera round until it has zoomed this far towards its screen (0 = only before any scrolling, 1 = right up to the screen)
const CAMERA_TURN_SNAP_FROM = 0.72;         // the last part of the zoom (from this far through it, 0 to 1) snaps to the screen or back to here when you stop in it
const CAMERA_TURN_SNAP = 0.5;               // how long that snap takes, in seconds
const CAMERA_SNAP = 0.55;                   // when you stop scrolling between two pages, it glides to the nearest one in this many seconds (0 = off)
const CAMERA_DOTS = "235,235,235";          // r,g,b of the little dots on the camera's back screen (soft white)
const CAMERA_DOTS_LIT = "255,255,255";      // r,g,b of a dot once the pointer has passed over it (bright white)
const CAMERA_DOT_GAP = 7;                   // how far apart the dots on the screen are (lower = more, finer dots; about 4.5 = 1mm)
const CAMERA_DOT_FAINT = 0.2;               // how visible the dots are before you hover over them (0 = hidden until lit)
const CAMERA_DOT_TURN = 0.05;               // the dots only light up when you can see the screen: how much it has to face you (0 = side on, 1 = straight from the back)
const CAMERA_BRUSH = 0.05;                  // how big the patch that lights up under the pointer is, compared to the window (0.05 = 5% of its shorter side)
const CAMERA_SHARPNESS = 2;                 // how sharp the camera is drawn on high-resolution screens (2 = fully sharp, 1 = fastest)
const CAMERA_XRAY_GHOST = 0.055;             // in x-ray view, how visible the outside of the camera stays (0 = gone, 1 = solid)
const CAMERA_XRAY_LINES = "30,48,80";       // in x-ray view, r,g,b of the fine lines round the edges of the outside
const CAMERA_APERTURE_BLADES = 7;           // how many blades the aperture inside the lens has (the kit lens has 7)
// ---- your W logo behind the camera, made of dots that light up where the pointer passes (like the camera's screen) ----
const LOGO_SIZE = 0.78;            // how tall the logo is, compared to the window (it also always fits the width)
const LOGO_DOT_GAP = 4.5;          // how far apart its dots are, in px (lower = more, finer dots)
const LOGO_DOT_SIZE = 1.45;        // how wide each dot is, in px (it grows a little when lit)
const LOGO_DOT_FAINT = 0.42;       // how visible the dots are before the pointer passes over them (0 = hidden until lit)
const LOGO_BRUSH = 0.05;           // how big the patch that lights up under the pointer is, compared to the window
const LOGO_INK = "17,17,17";       // r,g,b of the black parts of the W
const LOGO_BLUE = "31,95,217";     // r,g,b of the blue part of the W
// the four blades of the W, traced from your logo (each is two curves meeting at its tips). blue = the blue blade
const LOGO_BLADES = [
  { d: "M140 100 Q150 270 230 360 Q215 240 140 100 Z", blue: false },
  { d: "M230 360 Q250 240 283 175 Q285 270 230 360 Z", blue: false },
  { d: "M283 175 Q280 270 335 360 Q318 240 283 175 Z", blue: true },
  { d: "M425 100 Q415 270 335 360 Q350 240 425 100 Z", blue: false },
];
const LOGO_BOX = { x: 140, y: 100, w: 285, h: 260 }; // the area the blades above fill

// the pages on the camera's screen, in order
// the videos page is switched off until there's a video (its code is kept below: set SHOW_VIDEOS to true to bring it back)
const SHOW_VIDEOS = false;
const SCREEN_PAGES = ["who am i", "photos", ...(SHOW_VIDEOS ? ["videos"] : []), "projects", "contact"];
const pageNo = (name: string) => SCREEN_PAGES.indexOf(name); // where a page is on the screen (0 = first)
// worked out from the settings above: how tall the camera part is, and how much of its scrolling is the turn
const CAMERA_SCROLL = CAMERA_TURN_SCROLL + CAMERA_PAGE_SCROLL * SCREEN_PAGES.length;
const CAMERA_HEIGHT = `${CAMERA_SCROLL + 100}vh`;
const CAMERA_TURN = CAMERA_TURN_SCROLL / CAMERA_SCROLL;

// where the camera is and which way it faces. cx/cy = where it sits on the page, scale = how big (pixels per unit),
// yaw/tilt/roll = turned round / tipped forward / tipped on its side (radians),
// px/py/pz = the point on the model it turns around, depth = how strong the perspective is (higher = flatter)
type CameraPose = { yaw: number; tilt: number; roll: number; cx: number; cy: number; scale: number; px: number; py: number; pz: number; depth: number };

// The camera is a solid 3D model, built here out of simple pieces: flat outlines given a thickness, round shapes
// spun around a line, and boxes. Units are about 4.5 per millimetre. x = right, y = down, z = away from you when
// the lens points at you (so the lens sticks out towards -z, and the body sits from z 0 to 185).
type V3 = { x: number; y: number; z: number };

// where the lens is (its middle, seen from the front)
const LENS_X = 0, LENS_Y = 30;
// the screen on the back: the middle of its picture, its size (3 by 2, like the real one) and how far back it is
const SCREEN_X = 19, SCREEN_Y = 62.5, SCREEN_W = 352, SCREEN_H = 231, SCREEN_Z = 198; // nearly fills the black glass, so its dark rim is thin
// Places to attach other models later (a flash, a microphone, a tripod...), in the camera's own units.
// To add one: write a function like buildLens below that adds its pieces to the kit, shift its pieces to start
// at one of these points, and add the function to CAMERA_PARTS.
const CAMERA_ANCHORS = {
  hotShoe: { x: 6, y: -208, z: 120 },    // the flash shoe on top of the viewfinder
  coldShoe: { x: 210, y: -171, z: 24 },  // the extra shoe on the cage, on the top bar beside the viewfinder hump
  tripod: { x: 0, y: 241, z: 95 },       // the screw thread underneath
  lensFront: { x: LENS_X, y: LENS_Y, z: -477 }, // the front of the filter
};

// where a point on the model lands on the page in a pose (z = how far behind the turning point it is)
function poseProjector(o: CameraPose) {
  const cY = Math.cos(o.yaw), sY = Math.sin(o.yaw), cT = Math.cos(o.tilt), sT = Math.sin(o.tilt);
  const cR = Math.cos(o.roll), sR = Math.sin(o.roll), s = o.scale, F = o.depth;
  return (p: V3) => {
    const X = p.x - o.px, Y = p.y - o.py, Z = p.z - o.pz;
    const x1 = X * cY + Z * sY, z1 = -X * sY + Z * cY;
    const y2 = Y * cT - z1 * sT, z2 = Y * sT + z1 * cT;
    const k = F / (F + z2);
    const a = x1 * s * k, b = y2 * s * k;
    return { x: o.cx + a * cR - b * sR, y: o.cy + a * sR + b * cR, z: z2 };
  };
}

// where the camera's back screen ends up on the page (its picture area)
// where the camera's screen is on the page: the box round it, and its four corners as they appear
// (top-left, top-right, bottom-right, bottom-left), so the pages can be laid exactly over it even while it's still turning
type ScreenBox = { x: number; y: number; w: number; h: number; q: { x: number; y: number }[] };
function screenBoxFor(o: CameraPose): ScreenBox {
  const proj = poseProjector(o);
  const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => proj({ x: SCREEN_X + (a * SCREEN_W) / 2, y: SCREEN_Y + (b * SCREEN_H) / 2, z: SCREEN_Z }));
  const xs = q.map((p) => p.x), ys = q.map((p) => p.y);
  const x = Math.min(...xs), y = Math.min(...ys);
  // name the corners by where they sit on the page (the camera may be on its side, as it is on phones)
  const pick = (f: (p: { x: number; y: number }) => number) => q.reduce((m, p) => (f(p) < f(m) ? p : m));
  const tl = pick((p) => p.x + p.y), br = pick((p) => -(p.x + p.y)), tr = pick((p) => p.y - p.x), bl = pick((p) => p.x - p.y);
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y, q: [tl, tr, br, bl] };
}

// a css transform that stretches a w x h box onto four corners (top-left, top-right, bottom-right, bottom-left)
function quadTransform(w: number, h: number, q: { x: number; y: number }[], ox: number, oy: number) {
  const [p0, p1, p2, p3] = q.map((p) => ({ x: p.x - ox, y: p.y - oy }));
  const dx1 = p1.x - p2.x, dx2 = p3.x - p2.x, dx3 = p0.x - p1.x + p2.x - p3.x;
  const dy1 = p1.y - p2.y, dy2 = p3.y - p2.y, dy3 = p0.y - p1.y + p2.y - p3.y;
  const den = dx1 * dy2 - dx2 * dy1;
  if (Math.abs(den) < 1e-9) return "none";
  const g = (dx3 * dy2 - dx2 * dy3) / den, k = (dx1 * dy3 - dx3 * dy1) / den;
  const a = p1.x - p0.x + g * p1.x, b = p3.x - p0.x + k * p3.x, d = p1.y - p0.y + g * p1.y, e = p3.y - p0.y + k * p3.y;
  const m = [a / w, d / w, 0, g / w, b / h, e / h, 0, k / h, 0, 0, 1, 0, p0.x, p0.y, 0, 1];
  return `matrix3d(${m.map((v) => +v.toFixed(6)).join(",")})`;
}

// the dots on the camera's back screen: a grid over its picture (rows offset like brick), worked out once
const CAMERA_SCREEN_DOTS: V3[] = (() => {
  const out: V3[] = [], g = CAMERA_DOT_GAP;
  for (let v = g / 2, row = 0; v < SCREEN_H; v += g, row++) {
    for (let u = row % 2 ? g : g / 2; u < SCREEN_W; u += g) {
      out.push({ x: SCREEN_X - SCREEN_W / 2 + u, y: SCREEN_Y - SCREEN_H / 2 + v, z: SCREEN_Z });
    }
  }
  return out;
})();

// ---- shape helpers ----

// how a flat outline's (u, v) and its thickness (t) map onto the model:
// "front" = drawn as seen from the front, thick front to back. "side" = drawn from the side (u = front to back),
// thick left to right. "top" = drawn from above (v = front to back), thick top to bottom.
type Basis = "front" | "side" | "top";
const BASIS: Record<Basis, THREE.Matrix4> = {
  front: new THREE.Matrix4(),
  side: new THREE.Matrix4().set(0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1),
  top: new THREE.Matrix4().set(1, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 1),
};

// turn every triangle to face the other way (needed after a shape is mirrored into place)
function flipWinding(g: THREE.BufferGeometry) {
  const idx = g.getIndex();
  if (idx) {
    const a = idx.array;
    for (let i = 0; i < a.length; i += 3) { const t = a[i + 1]; a[i + 1] = a[i + 2]; a[i + 2] = t; }
    idx.needsUpdate = true;
  } else {
    const n = g.getAttribute("position").count, a = new Uint32Array(n);
    for (let i = 0; i < n; i += 3) { a[i] = i; a[i + 1] = i + 2; a[i + 2] = i + 1; }
    g.setIndex(new THREE.BufferAttribute(a, 1));
  }
}
function place<T extends THREE.BufferGeometry>(g: T, m: THREE.Matrix4): T {
  g.applyMatrix4(m);
  if (m.determinant() < 0) flipWinding(g);
  return g;
}

// an outline written like an SVG path ("M x y L x y Q ... C ... Z")
function shapeOf(d: string): THREE.Shape {
  const t = d.match(/[MLQCZ]|-?\d*\.?\d+(?:e-?\d+)?/g) || [];
  const s = new THREE.Shape();
  let i = 0, cmd = "";
  const n = () => parseFloat(t[i++]);
  while (i < t.length) {
    if (/[MLQCZ]/.test(t[i])) cmd = t[i++];
    if (cmd === "Z") { s.closePath(); break; }
    if (cmd === "M") { s.moveTo(n(), n()); cmd = "L"; }
    else if (cmd === "L") s.lineTo(n(), n());
    else if (cmd === "Q") s.quadraticCurveTo(n(), n(), n(), n());
    else if (cmd === "C") s.bezierCurveTo(n(), n(), n(), n(), n(), n());
    else i++;
  }
  return s;
}
// a rectangle with rounded corners, as an outline
const rr = (x0: number, y0: number, x1: number, y1: number, r: number) =>
  `M ${x0 + r} ${y0} L ${x1 - r} ${y0} Q ${x1} ${y0} ${x1} ${y0 + r} L ${x1} ${y1 - r} Q ${x1} ${y1} ${x1 - r} ${y1} L ${x0 + r} ${y1} Q ${x0} ${y1} ${x0} ${y1 - r} L ${x0} ${y0 + r} Q ${x0} ${y0} ${x0 + r} ${y0} Z`;

// a flat outline with a thickness, from t0 to t1. bevel = how rounded its edges are, holes = [x, y, radius] drilled through
function extrude(d: string | THREE.Shape, t0: number, t1: number, basis: Basis = "front", bevel = 0, holes: [number, number, number][] = []) {
  const shape = typeof d === "string" ? shapeOf(d) : d;
  for (const [x, y, r] of holes) {
    const h = new THREE.Path();
    h.absarc(x, y, r, 0, Math.PI * 2, true);
    shape.holes.push(h);
  }
  const b = Math.max(0, Math.min(bevel, (t1 - t0) / 2 - 0.05));
  const g = new THREE.ExtrudeGeometry(shape, { depth: t1 - t0 - 2 * b, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 3, curveSegments: 8 });
  g.translate(0, 0, t0 + b);
  return place(g, BASIS[basis]);
}

function box(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) {
  const g = new THREE.BoxGeometry(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0));
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  return g;
}

// a point on a circle around one of the three directions: axis "z" = the lens's direction, "y" = up and down, "x" = left to right.
// (c1, c2) = the centre (x,y for "z"; x,z for "y"; y,z for "x"), t = how far along the axis
type Axis = "x" | "y" | "z";
function around(axis: Axis, c1: number, c2: number, t: number, r: number, a: number): V3 {
  const p = c1 + r * Math.cos(a), q = c2 + r * Math.sin(a);
  return axis === "z" ? { x: p, y: q, z: t } : axis === "y" ? { x: p, y: t, z: q } : { x: t, y: p, z: q };
}

// a round part: prof = [how far along the axis, radius] going round the outline of its cross-section (a closed loop)
function lathe(prof: [number, number][], axis: Axis, c1: number, c2: number, segs = 72) {
  let loop = prof.map(([t, r]) => new THREE.Vector2(Math.max(r, 0.001), t));
  // go round the way that puts the outside on the outside
  let area = 0;
  loop.forEach((p, i) => { const q = loop[(i + 1) % loop.length]; area += p.x * q.y - q.x * p.y; });
  if (area < 0) loop = loop.reverse();
  loop.push(loop[0].clone());
  // sharp corners stay sharp: a corner gets two points, so each side keeps its own shading
  const pts: THREE.Vector2[] = [];
  loop.forEach((q, i) => {
    pts.push(q);
    if (i === 0 || i === loop.length - 1) return;
    const a = loop[i - 1], b = loop[i + 1];
    const turn = Math.abs(Math.atan2((q.x - a.x) * (b.y - q.y) - (q.y - a.y) * (b.x - q.x), (q.x - a.x) * (b.x - q.x) + (q.y - a.y) * (b.y - q.y)));
    if (turn > 0.45) pts.push(q.clone());
  });
  const g = new THREE.LatheGeometry(pts, segs);
  const m = new THREE.Matrix4();
  if (axis === "z") m.set(1, 0, 0, c1, 0, 0, 1, c2, 0, 1, 0, 0, 0, 0, 0, 1);
  else if (axis === "y") m.set(1, 0, 0, c1, 0, 1, 0, 0, 0, 0, 1, c2, 0, 0, 0, 1);
  else m.set(0, 1, 0, 0, 1, 0, 0, c1, 0, 0, 1, c2, 0, 0, 0, 1);
  return place(g, m);
}
// a ring (or with r0 = 0, a solid cylinder) from t0 to t1 along the axis. chamfer = how much its outer edges are cut off
function ring(r0: number, r1: number, t0: number, t1: number, axis: Axis, c1: number, c2: number, chamfer = 0, segs = 72) {
  const c = Math.min(chamfer, Math.abs(t1 - t0) / 2, (r1 - r0) / 2);
  const p: [number, number][] = c > 0
    ? [[t0, r0], [t0, r1 - c], [t0 + Math.sign(t1 - t0) * c, r1], [t1 - Math.sign(t1 - t0) * c, r1], [t1, r1 - c], [t1, r0]]
    : [[t0, r0], [t0, r1], [t1, r1], [t1, r0]];
  return lathe(p, axis, c1, c2, segs);
}
const cyl = (r: number, t0: number, t1: number, axis: Axis, c1: number, c2: number, chamfer = 0, segs = 48) => ring(0, r, t0, t1, axis, c1, c2, chamfer, segs);

// a surface made from a grid of points: f(u, v) gives the point (u and v go from 0 to 1). closeU = it joins up
// with itself going round. It's made to face away from `inside`. flat = every little face is flat (for ridges)
function surface(nu: number, nv: number, f: (u: number, v: number) => V3, closeU: boolean, inside: V3, flat = false) {
  const cols = closeU ? nu : nu + 1, rows = nv + 1;
  const pos = new Float32Array(cols * rows * 3), uv = new Float32Array(cols * rows * 2);
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const p = f(i / nu, j / nv), k = j * cols + i;
      pos[k * 3] = p.x; pos[k * 3 + 1] = p.y; pos[k * 3 + 2] = p.z;
      uv[k * 2] = (i / nu) * 14; uv[k * 2 + 1] = (j / nv) * 18;
    }
  }
  const idx: number[] = [];
  let vote = 0;
  const P = (k: number) => new THREE.Vector3(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]);
  const mid = new THREE.Vector3(inside.x, inside.y, inside.z);
  for (let j = 0; j < nv; j++) {
    for (let i = 0; i < nu; i++) {
      const a = j * cols + i, b = j * cols + ((i + 1) % cols), c = (j + 1) * cols + ((i + 1) % cols), d = (j + 1) * cols + i;
      idx.push(a, b, c, a, c, d);
      const A = P(a), n = P(b).sub(A).cross(P(c).sub(A));
      vote += Math.sign(n.dot(A.sub(mid)));
    }
  }
  let g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  if (vote < 0) flipWinding(g);
  if (flat) g = g.toNonIndexed();
  g.computeVertexNormals();
  return g;
}
// a ridged ring, like the grip on a dial or a zoom ring: radius r at the top of the ridges, `depth` deep, from t0 to t1
function ribbed(r: number, depth: number, teeth: number, t0: number, t1: number, axis: Axis, c1: number, c2: number) {
  const nu = teeth * 4, at = [0.12, 0.3, 0.7, 0.88], rad = [r - depth, r, r, r - depth];
  return surface(nu, 1, (u, v) => {
    const i = Math.round(u * nu) % nu, tooth = Math.floor(i / 4), ph = i % 4;
    return around(axis, c1, c2, t0 + (t1 - t0) * v, rad[ph], ((tooth + at[ph]) / teeth) * Math.PI * 2);
  }, true, around(axis, c1, c2, (t0 + t1) / 2, 0, 0), true);
}

// a diamond-knurled ring (a grid of tiny pyramids, like the grip on a metal dial): n pyramids round it, `rows` along it
function knurled(r: number, depth: number, n: number, rows: number, t0: number, t1: number, axis: Axis, c1: number, c2: number) {
  const nu = n * 2, nv = rows * 2;
  return surface(nu, nv, (u, v) => {
    const i = Math.round(u * nu) % nu, j = Math.round(v * nv);
    return around(axis, c1, c2, t0 + (t1 - t0) * v, r - ((i + j) % 2 ? depth : 0), (i / nu) * Math.PI * 2);
  }, true, around(axis, c1, c2, (t0 + t1) / 2, 0, 0), true);
}

// a picture drawn on a little canvas, to stick onto the model (button labels, dial letters, the screen's dots)
function drawnTexture(w: number, h: number, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void) {
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  const c = cv.getContext("2d");
  if (c) draw(c, w, h);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
// white writing (each line in `lines` on its own row)
const label = (lines: string[], size = 0) => drawnTexture(256, 256, (c, w, h) => {
  const longest = Math.max(...lines.map((l) => l.length));
  const px = size || Math.min(200 / lines.length, 330 / Math.max(1.6, longest));
  c.fillStyle = "#e9e9e9";
  c.font = `700 ${px}px Arial, Helvetica, sans-serif`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  lines.forEach((l, i) => c.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * px * 1.05));
});
// a flat picture stuck on the model at `at`, w wide and h tall. right / up = which way its right and its top point
function decal(tex: THREE.Texture, w: number, h: number, at: V3, right: V3, up: V3) {
  const g = new THREE.PlaneGeometry(w, h);
  const r = new THREE.Vector3(right.x, right.y, right.z).normalize(), u = new THREE.Vector3(up.x, up.y, up.z).normalize();
  g.applyMatrix4(new THREE.Matrix4().makeBasis(r, u, new THREE.Vector3().crossVectors(r, u)).setPosition(at.x, at.y, at.z));
  return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
}

// ---- what it's made of ----
function cameraMaterials() {
  const std = (color: number, roughness: number, metalness = 0, more: THREE.MeshStandardMaterialParameters = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness, ...more });
  const glass = (color: number, opacity: number, more: THREE.MeshPhysicalMaterialParameters = {}) =>
    new THREE.MeshPhysicalMaterial({ color, roughness: 0.04, metalness: 0, transparent: true, opacity, depthWrite: false, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.6, ...more });
  // a fine leather-like grain for the rubber on the grip
  const grain = drawnTexture(128, 128, (c, w, h) => {
    // pebbles like the leather-look rubber on the real camera: rounded bumps with dark creases between them
    c.fillStyle = "#2c2c2c";
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 150; i++) {
      const x = Math.random() * w, y = Math.random() * h, r = 6 + Math.random() * 6;
      // drawn again past each edge, so the pattern repeats without a seam
      for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) {
        const g = c.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
        g.addColorStop(0, "#e2e2e2");
        g.addColorStop(0.7, "#b0b0b0");
        g.addColorStop(1, "#3c3c3c");
        c.fillStyle = g;
        c.beginPath();
        c.arc(x + ox, y + oy, r, 0, Math.PI * 2);
        c.fill();
      }
    }
  });
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
  grain.colorSpace = THREE.NoColorSpace;
  return {
    // the outside
    body: std(0x171718, 0.6),                                   // the body's matt black plastic
    gloss: std(0x0c0c0d, 0.3),                                  // buttons and dials
    rubber: std(0x121213, 0.82, 0, { bumpMap: grain, bumpScale: 3 }), // the grip
    rubberPlain: std(0x0f0f10, 0.92),                           // eyecup, thumb rest, covers
    cage: std(0x1b1c1f, 0.46, 0.85),                            // the cage's dark metal
    silver: std(0xc6c7cb, 0.28, 1),                             // the lens mount, the flash shoe
    steel: std(0x9c9ea3, 0.36, 1),                              // screws
    dimSilver: std(0x7d7f84, 0.35, 1),                          // the thin ring on the lens
    barrel: std(0x131314, 0.48),                                // the lens's plastic
    barrelSoft: std(0x161617, 0.7, 0, { side: THREE.DoubleSide }), // the hood
    ribs: std(0x0d0d0e, 0.88),                                  // the rubber rings on the lens
    black: std(0x030303, 1),                                    // inside the lens: nothing shines
    red: std(0xc2221d, 0.4),                                    // the dot on the record button
    lamp: std(0x3a0d0a, 0.15),                                  // the little lamp on the front
    screenGlass: new THREE.MeshPhysicalMaterial({ color: 0x030304, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 }),
    // glass
    lensGlass: glass(0xcfe6f2, 0.3, { iridescence: 0.9, iridescenceIOR: 1.6 }),
    filterGlass: glass(0xffffff, 0.1),
    blade: std(0x26262b, 0.42, 0.85),                           // the aperture blades
    // the insides
    pcb: std(0x0e5a3c, 0.55),                                   // circuit boards
    chip: std(0x18181b, 0.45),
    chipTop: std(0x6c6f76, 0.35, 0.6),
    can: std(0xb9bbc0, 0.42, 1),                                // metal covers, motors, sockets
    gold: std(0xd9ab45, 0.3, 1),
    copper: std(0xc0763a, 0.35, 1),
    flex: std(0xd07e2c, 0.55),                                  // the orange ribbon cables
    frame: std(0x3a3d44, 0.5, 0.6),
    cell: std(0x2a2b30, 0.6),                                   // the rings that hold each piece of glass
    ceramic: std(0xd2d2ca, 0.6),
    sensor: new THREE.MeshPhysicalMaterial({ color: 0x1d3a4a, roughness: 0.12, metalness: 0.5, iridescence: 1, iridescenceIOR: 1.9, clearcoat: 1 }),
    battery: std(0x2a2c31, 0.6),
    paper: std(0x9da0a6, 0.7),                                  // labels
    card: std(0x1e52b0, 0.5),
    brass: std(0xb9953f, 0.35, 1),
    conn: std(0xd8d2bf, 0.6),                                   // plastic plugs on the boards
    oled: std(0x0b1020, 0.3, 0, { emissive: 0x7fb0ff, emissiveIntensity: 0.9 }), // the tiny screen inside the viewfinder
  };
}
type CameraMaterials = ReturnType<typeof cameraMaterials>;

// The kit the parts are built with: shell = something on the outside (it goes see-through in x-ray view),
// inside = something inside (only seen in x-ray view), glass = lens glass and other parts that are always there,
// mark = writing or a picture stuck on the outside
type Kit = {
  M: CameraMaterials;
  shell: (g: THREE.BufferGeometry, m: THREE.Material, lines?: boolean) => THREE.Mesh;
  inside: (g: THREE.BufferGeometry, m: THREE.Material) => THREE.Mesh;
  glass: (g: THREE.BufferGeometry, m: THREE.Material) => THREE.Mesh;
  mark: (mesh: THREE.Mesh) => void;
};

// ---- the body (a small full-frame mirrorless camera, no logos). Seen from the front, the grip is on the left,
// the lens sits a little right of the middle, and the viewfinder hump is above the lens. ----
function buildBody(k: Kit) {
  const { M } = k;
  // the main box, drawn from above and given its height
  k.shell(extrude("M -350 0 L 216 0 Q 246 0 246 30 L 246 155 Q 246 185 216 185 L -320 185 Q -350 185 -350 155 Z", -128, 185, "top", 12), M.body);

  // the grip: its outline from above at each height, top to bottom [how far down, how far it sticks out], smoothed.
  // The top slopes forward (where the shutter button sits), then a dip for your middle finger, then it fills out
  const gripPlan = (g: number) =>
    shapeOf(`M -150 0 Q -182 0 -190 ${-0.35 * g} L -200 ${-0.72 * g} Q -207 ${-g} -246 ${-g} L -300 ${-g} Q -346 ${-g} -350 ${-0.5 * g} L -350 0`).getPoints(10);
  const K: [number, number][] = [[-125, 8], [-120, 40], [-104, 88], [-62, 82], [30, 96], [150, 96], [176, 92], [184, 76]];
  const spline = (a: number, b: number, c: number, d: number, t: number) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  const levels = 36, rings: V3[][] = [];
  for (let j = 0; j <= levels; j++) {
    const s = (j / levels) * (K.length - 1), i = Math.min(K.length - 2, Math.floor(s)), t = s - i;
    const q = (n: number) => K[clamp(n, 0, K.length - 1)];
    const y = spline(q(i - 1)[0], q(i)[0], q(i + 1)[0], q(i + 2)[0], t), g = spline(q(i - 1)[1], q(i)[1], q(i + 1)[1], q(i + 2)[1], t);
    rings.push(gripPlan(g).map((p) => ({ x: p.x, y, z: p.y })));
  }
  // close it over at the top and the bottom
  const capOf = (r: V3[]) => r.map(() => ({ x: r.reduce((s, p) => s + p.x, 0) / r.length, y: r[0].y, z: r.reduce((s, p) => s + p.z, 0) / r.length }));
  rings.unshift(capOf(rings[0]));
  rings.push(capOf(rings[rings.length - 1]));
  const gn = rings[0].length - 1;
  k.shell(surface(gn, rings.length - 1, (u, v) => rings[Math.round(v * (rings.length - 1))][Math.round(u * gn)], false, { x: -260, y: 30, z: -30 }), M.rubber, false);

  // the viewfinder hump: it leans out a little over the lens mount, with the flash shoe on top
  k.shell(extrude("M -92 -120 L -66 -184 Q -62 -192 -50 -192 L 62 -192 Q 74 -192 78 -184 L 104 -120 Z", -14, 185, "front", 7), M.body);
  k.shell(box(-40, 52, -196, -191, 62, 180), M.silver);
  for (const [a, b, c, d] of [[-40, -30, -207, -196], [42, 52, -207, -196], [-40, -22, -209, -205], [34, 52, -209, -205]]) k.shell(box(a, b, c, d, 62, 180), M.silver);
  k.shell(box(-30, 42, -197.5, -195.5, 70, 176), M.gloss);
  // the viewfinder eyecup on the back, and the window you look through
  // a soft rubber rim, open in the middle...
  const cup = shapeOf("M -70 -184 L 82 -184 Q 96 -184 98 -170 L 106 -72 Q 106 -52 86 -52 L -74 -52 Q -94 -52 -94 -72 L -86 -170 Q -84 -184 -70 -184 Z");
  cup.holes.push(shapeOf(rr(-70, -168, 82, -68, 18)));
  k.shell(extrude(cup, 178, 214, "front", 5), M.rubberPlain);
  // ...and set back inside it: the floor, a raised frame, the wide window you look through, and the eye sensor beside it
  k.shell(box(-74, 86, -172, -64, 178, 199), M.rubberPlain, false);
  k.shell(extrude(rr(-60, -160, 72, -76, 12), 199, 205, "front", 2), M.body);
  k.shell(extrude(rr(-14, -152, 64, -84, 9), 205, 206.6, "front", 0.6), M.screenGlass, false);
  k.shell(extrude(rr(-52, -146, -24, -92, 7), 205, 206.4, "front", 0.6), M.black, false);

  // the ring the lens locks into
  k.shell(ring(150, 166, -9, 3, "z", LENS_X, LENS_Y, 2), M.body);
  k.shell(ring(128, 150, -12, 0, "z", LENS_X, LENS_Y, 1), M.silver);
  // on the front: the lens release button beside it, and the little lamp by the grip
  k.shell(extrude(rr(186, -22, 218, 50, 13), -9, 2, "front", 3.5), M.gloss);
  k.shell(cyl(9, -3, 2, "z", -136, -96, 1), M.lamp);

  // on top, grip side: the shutter button on the slope of the grip, the main dial just behind it, and a small button
  k.shell(cyl(24, -126, -108, "y", -282, -60, 2), M.body);
  k.shell(cyl(16, -131, -125, "y", -282, -60, 2), M.gloss);
  k.shell(ribbed(23, 1.8, 30, -16, 14, "z", -298, -122), M.gloss, false);
  k.shell(cyl(22.5, -17.5, 15.5, "z", -298, -122, 1.5), M.gloss);
  k.shell(cyl(7, -128, -116, "y", -258, -26, 1), M.gloss);
  // the mode dial next to the hump, with its letters
  k.shell(ribbed(40, 2.2, 44, -150, -126, "y", -140, 95), M.gloss, false);
  k.shell(cyl(40, -153.5, -150, "y", -140, 95, 1.5), M.gloss);
  k.mark(decal(drawnTexture(256, 256, (c, w, h) => {
    const names = ["M", "Av", "Tv", "P", "Fv", "A+", "SCN", "C1", "C2", "B"];
    c.fillStyle = "#e9e9e9";
    c.font = "700 27px Arial, Helvetica, sans-serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    names.forEach((nm, i) => {
      c.save();
      c.translate(w / 2, h / 2);
      c.rotate((i / names.length) * Math.PI * 2);
      c.fillText(nm, 0, -86);
      c.restore();
    });
  }), 74, 74, { x: -140, y: -153.9, z: 95 }, { x: -1, y: 0, z: 0 }, { x: 0, y: 0, z: -1 }));
  // the record button with its red dot
  k.shell(cyl(10, -131.5, -126, "y", -222, 53, 1.5), M.gloss);
  k.shell(cyl(4.5, -132.4, -131, "y", -222, 53), M.red);
  // the back dial with the power switch round it
  k.shell(cyl(46, -134, -126, "y", -272, 124, 1.5), M.body);
  k.shell(box(-234, -218, -134, -128, 140, 158), M.body);
  k.shell(ribbed(37, 2, 40, -152, -134, "y", -272, 124), M.gloss, false);
  k.shell(cyl(37, -155, -152, "y", -272, 124, 1.5), M.gloss);
  // on top, the other side: the photo / video switch
  k.shell(cyl(30, -141, -126, "y", 176, 120, 2), M.body);
  k.shell(cyl(24, -146, -141, "y", 176, 120, 1.5), M.gloss);
  k.shell(box(196, 214, -141, -133, 86, 100), M.body);

  // on the back: the flip-out screen with its hinge...
  k.shell(extrude(rr(-166, -60, 204, 183, 7), 183, 197, "front", 3), M.body);
  k.shell(box(-160, 198, -55, 180, 196.4, 197.5), M.screenGlass);
  k.shell(extrude(rr(206, -40, 232, 165, 5), 181, 196, "front", 3), M.body);
  // ...the thumb rest, and the buttons with their labels
  // (the rubber on the back has the same grain as the grip)
  const grained = (g: THREE.BufferGeometry) => {
    const uv = g.getAttribute("uv");
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.06, uv.getY(i) * 0.06);
    return g;
  };
  // the big pad of grained rubber under your thumb: it starts beside the screen, steps round the top buttons,
  // runs down the edge of the back and curves round the ring of buttons
  k.shell(grained(extrude("M -185 -80 Q -185 -90 -195 -90 L -238 -90 Q -248 -90 -248 -80 L -246 -48 Q -244 -34 -268 -20 L -298 -4 Q -310 2 -326 2 L -326 162 Q -326 172 -316 172 L -306 172 Q -298 172 -296 160 L -291 112 Q -290 56 -252 32 L -200 6 Q -185 -4 -185 -20 Z", 183, 188, "front", 2.5)), M.rubber, false);
  // the speaker holes beside the viewfinder
  k.mark(decal(drawnTexture(128, 128, (c) => {
    c.fillStyle = "#050505";
    for (const [x, y] of [[64, 64], [64, 28], [64, 100], [28, 64], [100, 64], [40, 40], [88, 40], [40, 88], [88, 88]]) { c.beginPath(); c.arc(x, y, 8, 0, Math.PI * 2); c.fill(); }
  }), 24, 24, { x: -116, y: -70, z: 185.3 }, { x: -1, y: 0, z: 0 }, { x: 0, y: -1, z: 0 }));
  const back = (tex: THREE.Texture, x: number, y: number, size: number) =>
    k.mark(decal(tex, size, size, { x, y, z: 191.6 }, { x: -1, y: 0, z: 0 }, { x: 0, y: -1, z: 0 }));
  const icon = (draw: (c: CanvasRenderingContext2D) => void) => drawnTexture(128, 128, (c) => { c.fillStyle = c.strokeStyle = "#e9e9e9"; c.lineWidth = 9; draw(c); });
  const buttons: [number, number, number, THREE.Texture][] = [
    [178, -74, 16, label(["MENU"])],
    [-270, -64, 17, label(["AF", "ON"])],
    [-316, -64, 13, label(["*"], 230)],
    [-320, -28, 12, icon((c) => { for (let i = 0; i < 9; i++) c.fillRect(22 + (i % 3) * 32, 22 + Math.floor(i / 3) * 32, 20, 20); })],
    [-205, 24, 16, label(["INFO"])],
    [-205, 142, 14, icon((c) => { c.fillStyle = c.strokeStyle = "#5aa8ee"; c.strokeRect(18, 26, 92, 76); c.beginPath(); c.moveTo(48, 42); c.lineTo(86, 64); c.lineTo(48, 86); c.closePath(); c.fill(); })],
    [-266, 142, 14, icon((c) => { c.fillStyle = c.strokeStyle = "#5aa8ee"; c.strokeRect(38, 44, 52, 62); c.fillRect(28, 26, 72, 10); c.fillRect(52, 14, 24, 10); })],
  ];
  for (const [x, y, r, tex] of buttons) {
    k.shell(cyl(r, 183, 191, "z", x, y, 2), M.gloss);
    k.shell(ring(r, r + 3.5, 183, 188.6, "z", x, y, 1), M.body, false); // the raised rim round each button
    back(tex, x, y, r * 1.55);
  }
  k.shell(ring(22, 40, 183, 189.5, "z", -239, 76, 2), M.gloss);
  k.shell(ring(40, 43.5, 183, 188.6, "z", -239, 76, 1), M.body, false);
  k.shell(cyl(17, 183, 191, "z", -239, 76, 2), M.gloss);
  back(label(["Q", "SET"]), -239, 76, 21);
  // the four ways the ring round it presses, and the magnifier under the top buttons
  for (const [dx, dy] of [[0, -31], [0, 31], [-31, 0], [31, 0]]) k.shell(cyl(1.8, 189.5, 190.2, "z", -239 + dx, 76 + dy), M.conn, false);
  k.mark(decal(icon((c) => { c.strokeStyle = "#5aa8ee"; c.lineWidth = 12; c.beginPath(); c.arc(52, 52, 26, 0, Math.PI * 2); c.stroke(); c.beginPath(); c.moveTo(72, 72); c.lineTo(108, 108); c.stroke(); }),
    13, 13, { x: -330, y: -9, z: 188.4 }, { x: -1, y: 0, z: 0 }, { x: 0, y: -1, z: 0 }));

  // small details: the red dot on the mount for lining a lens up, the white mark the mode dial turns to,
  // the words by the power switch and the photo / video switch, and the textured rubber beside the mount
  k.shell(cyl(3.5, -12.9, -12, "z", LENS_X, LENS_Y - 145), M.red, false);
  k.shell(box(-93, -89, -129, -128, 91, 99), M.conn, false);
  const onTop = (words: string[], x: number, z: number, size: number) =>
    k.mark(decal(label(words), size, size, { x, y: -128.5, z }, { x: -1, y: 0, z: 0 }, { x: 0, y: 0, z: -1 }));
  onTop(["ON"], -206, 132, 15);
  onTop(["OFF"], -206, 166, 15);
  onTop(["LOCK"], -206, 149, 15);
  onTop(["PHOTO"], 222, 150, 20);
  onTop(["VIDEO"], 222, 134, 20);
  k.shell(box(174, 178, -146.6, -146, 100, 116), M.conn, false);
  const panel = extrude(rr(172, -34, 240, 178, 12), -2.5, 0, "front", 1), panelUv = panel.getAttribute("uv");
  for (let i = 0; i < panelUv.count; i++) panelUv.setXY(i, panelUv.getX(i) * 0.06, panelUv.getY(i) * 0.06); // the same size of grain as the grip
  k.shell(panel, M.rubber, false);
  // the name of the little button on top of the grip, lying on the slope beside it
  k.mark(decal(label(["M-Fn"]), 22, 22, { x: -234, y: -124.4, z: -26 }, { x: -1, y: 0, z: 0 }, { x: 0, y: 5, z: -32 }));
  // what each socket is, on the covers at the side
  const onSide = (words: string[], y: number, z: number, size: number) =>
    k.mark(decal(label(words), size, size, { x: 249.9, y, z }, { x: 0, y: 0, z: 1 }, { x: 0, y: -1, z: 0 }));
  onSide(["MIC"], -27, 112, 26);
  onSide(["HDMI"], 52, 112, 26);
  onSide(["USB"], 100, 112, 26);

  // underneath: the tripod thread and the battery door under the grip
  k.shell(ring(11, 22, 183.5, 186.5, "y", 0, 95), M.steel);
  k.shell(extrude(rr(-334, -76, -198, 168, 14), 184.5, 187.5, "top", 1), M.gloss);
  k.shell(box(-290, -250, 187, 189.5, 120, 134), M.body);
  // on the sides: the strap loops, and the covers over the sockets
  k.shell(box(246, 254, -118, -94, 82, 106), M.silver);
  k.shell(box(-358, -350, -118, -94, 82, 106), M.silver);
  k.shell(extrude(rr(40, -64, 150, 10, 10), 245, 249.5, "side", 2), M.rubberPlain);
  k.shell(extrude(rr(40, 22, 150, 128, 10), 245, 249.5, "side", 2), M.rubberPlain);
}

// ---- the cage round the body (dark metal, with rows of threaded holes, no logos). It's one frame that hugs the camera:
// a base plate underneath, a strut up each side, and a top that steps over the viewfinder hump ----
function buildCage(k: Kit) {
  const C = k.M.cage;
  // an outline with other outlines cut out of it (for slots and openings that aren't round)
  const cut = (d: string, ...gaps: string[]) => {
    const s = shapeOf(d);
    for (const g of gaps) s.holes.push(shapeOf(g));
    return s;
  };

  // the base plate, drawn from above: it reaches forward under the grip, has an opening for the battery door,
  // and is scooped out in the middle so the lens clears it
  k.shell(extrude(cut("M -358 -112 L -190 -112 L -150 -44 L -96 -44 Q -76 -44 -66 -20 Q -56 8 -30 8 L 30 8 Q 56 8 66 -20 Q 76 -44 96 -44 L 240 -44 Q 254 -44 254 -30 L 254 170 Q 254 182 242 182 L -358 182 Q -372 182 -372 168 L -372 -98 Q -372 -112 -358 -112 Z",
    rr(-336, -82, -196, 170, 14)), 187, 205, "top", 3,
    [[-150, -10, 6], [-110, -24, 6], [110, -24, 6], [150, -24, 6], [190, -24, 6], [-120, 164, 6], [-70, 164, 6], [60, 164, 6], [110, 164, 6], [160, 164, 6], [210, 164, 6]]), C);
  // the lip that comes up in front of the bottom of the grip
  k.shell(extrude("M -372 205 L -372 152 Q -372 142 -362 142 L -300 142 L -236 166 L -200 166 Q -190 166 -190 176 L -190 205 Z", -112, -99, "front", 3), C);
  // the rail underneath for tripod clamps, and the quick-release plate
  k.shell(extrude("M -31 205 L 168 205 L 180 223 L -43 223 Z", -150, 252, "side"), C);
  k.shell(extrude(rr(-85, 10, 85, 180, 16), 223, 238, "top", 3), C);
  k.shell(cyl(30, 238, 241, "y", 0, 95, 1), k.M.silver);
  k.shell(box(-22, 22, 240.4, 241.6, 91, 99), k.M.gloss);

  // the strut up the grip side, drawn from the side: a wall round the bottom of the grip, a thin bar up the back,
  // then a wider block with holes that the top bar bends down into (it sits behind the strap loop)
  k.shell(extrude("M 115.5 -150 L 176.5 -150 L 176.5 -48 Q 176.5 -38 171 -30 L 164 -20 L 164 128 L 184 162 L 184 205 L -112 205 L -112 152 Q -112 142 -102 142 L -64 142 L -30 170 L 112 170 L 136 128 L 136 -8 L 115.5 -40 Z",
    -372, -352, "side", 3, [[146, -120, 8], [146, -84, 8], [10, 188, 5.5], [60, 188, 5.5]]), C);

  // the strut up the other side. Low down it's a block across the front corner of the body, set at an angle, with a row of holes...
  const corner = extrude(rr(-25, 30, 27, 204, 9), 1, 17, "front", 2.5, [[1, 60, 9], [1, 96, 9], [1, 132, 9], [1, 168, 9]]);
  const c45 = Math.SQRT1_2;
  place(corner, new THREE.Matrix4().set(c45, 0, c45, 237.2, 0, 1, 0, 0, c45, 0, -c45, 8.8, 0, 0, 0, 1));
  k.shell(corner, C);
  // ...then it steps back and carries on up the side, with a slot for a strap and a round socket, narrowing at the top to meet the top bar
  k.shell(extrude(cut("M 16 205 L 62 205 L 62 44 L 76 14 L 76 -96 Q 76 -110 66 -118 L 52 -132 Q 48.5 -136 48.5 -142 L 48.5 -146 L -0.5 -146 L -0.5 -128 L 24 -108 L 30 -4 L 16 30 Z", rr(44, -104, 60, -74, 7)),
    250, 268, "side", 3), C);
  k.shell(ring(8, 15, 268, 271, "x", -56, 53, 1), k.M.steel);
  k.shell(cyl(8, 268, 268.8, "x", -56, 53), k.M.black, false);

  // the top bar: one slim strip, 4 mm thick, along the front of the top. Seen from behind it bends down into the
  // side strut with a rounded corner, runs low over the photo / video switch, climbs over the front of the viewfinder
  // hump (in front of the flash shoe, so that stays free), then drops down again on the grip side
  k.shell(extrude("M -112 -176 L -106 -176 Q -98 -176 -94 -181 L -82 -196 Q -75 -207 -62 -207 L 88 -207 Q 98 -207 104 -198 L 118 -174 Q 124 -165 136 -165 L 249 -165 Q 267.5 -165 267.5 -146 L 267.5 -136 L 250.5 -136 L 250.5 -146 Q 250.5 -150 246 -150 L 116 -150 Q 110 -150 107 -155 L 77 -188 Q 74 -192 69 -192 L -64 -192 Q -68 -192 -70 -189 L -88 -166 Q -92 -160 -98 -160 L -112 -160 Z",
    0, 48, "front", 2.5), C);
  // its threaded holes over the hump, and the four screws holding it on
  for (const x of [-20, 6, 32]) for (const z of [14, 34]) k.shell(cyl(5, -207.6, -206.9, "y", x, z), k.M.black, false);
  for (const x of [-46, 72]) for (const z of [10, 38]) k.shell(cyl(6, -208.6, -206.5, "y", x, z, 1), k.M.steel);
  // a cold shoe for accessories on the low part, beside the hump: a base with two lips the foot slides under
  k.shell(extrude("M 186 -164 L 186 -180 L 200 -180 L 200 -176 L 193 -176 L 193 -171 L 227 -171 L 227 -176 L 220 -176 L 220 -180 L 234 -180 L 234 -164 Z", 6, 42, "front", 1), C);
  // on the grip side it angles back over the dials, staying just above them...
  k.shell(extrude("M -100 1 L -120 1 Q -131 1 -137 11 L -183 98 Q -193 117 -213 117 L -330 117 L -330 175 L -184 175 Q -175 175 -170 166 L -106 47 L -100 47 Z",
    -175.6, -160.4, "top", 3, [[-290, 131, 5.5], [-290, 161, 5.5], [-254, 131, 5.5], [-254, 161, 5.5], [-218, 146, 5.5]]), C);
  // ...to a rounded corner that bends down into the grip-side strut
  k.shell(extrude("M -300 -176 L -346 -176 Q -371.5 -176 -371.5 -150 L -371.5 -140 L -352.5 -140 L -352.5 -150 Q -352.5 -160 -342 -160 L -300 -160 Z", 116, 176, "front", 3), C);
}


// one piece of lens glass: zf = where its front is, R = its radius, th = how thick in the middle,
// k1 / k2 = how curved its front and back are (above 0 = the middle bulges towards the front of the lens)
function lensElement(zf: number, R: number, k1: number, th: number, k2: number): [number, number][] {
  const n = 10, p: [number, number][] = [];
  for (let i = 0; i <= n; i++) { const r = (R * i) / n; p.push([zf + k1 * r * r, r]); }
  for (let i = n; i >= 0; i--) { const r = (R * i) / n; p.push([zf + th + k2 * r * r, r]); }
  return p;
}
// The glass inside the kit zoom: 8 pieces in 8 groups, front to back [front, radius, front curve, thickness, back curve].
// The real lens's exact curves aren't published, so this is a sensible layout for a zoom like it, not a copy
const LENS_GLASS: [number, number, number, number, number][] = [
  [-405, 92, 0.0016, 8, 0.003],    // 1: the big front piece (thin in the middle)
  [-352, 70, 0.0022, 34, -0.0018], // 2: fat in the middle
  [-296, 52, -0.002, 7, 0.003],    // 3: thin in the middle
  [-232, 46, 0.003, 24, -0.003],   // 4: just behind the aperture
  [-186, 44, 0.001, 6, 0.004],     // 5: the piece that moves to steady the picture
  [-150, 50, 0.0025, 22, -0.002],  // 6
  [-100, 52, -0.0015, 6, 0.003],   // 7: the piece that moves to focus
  [-44, 66, 0.0012, 22, -0.0006],  // 8: the back piece, nearest the sensor
];
const LENS_APERTURE_Z = -252;

// ---- the lens (the 24-50mm kit zoom, pulled out ready to shoot, with its hood on backwards, a step-up ring and a wide filter stack; no writing but the zoom numbers) ----
function buildLens(k: Kit) {
  const { M } = k, X = LENS_X, Y = LENS_Y;
  const L = (prof: [number, number][], m: THREE.Material, lines = true) => k.shell(lathe(prof, "z", X, Y), m, lines);
  // the back of the barrel, widening from the mount, and a black wall so you can't see daylight through the lens
  L([[-12, 128], [-12, 142], [-26, 156], [-112, 157], [-112, 128]], M.barrel);
  k.shell(cyl(128, -15, -13, "z", X, Y), M.black, false);
  // the zoom ring (ridged rubber), a thin metal ring, then the diamond-knurled control ring
  L([[-112, 140], [-112, 156.8], [-196, 156.8], [-196, 140]], M.barrel, false);
  k.shell(ribbed(160, 3, 90, -195, -113, "z", X, Y), M.ribs, false);
  L([[-196, 140], [-196, 158.5], [-201, 158.5], [-201, 140]], M.dimSilver);
  L([[-201, 140], [-201, 157], [-250, 157], [-250, 140]], M.barrel, false);
  k.shell(knurled(160.2, 2.6, 96, 7, -249, -202, "z", X, Y), M.ribs, false);
  L([[-250, 128], [-250, 157], [-256, 157], [-262, 150], [-262, 128]], M.barrel);
  // the inner barrel that slides out a long way when the lens is ready to shoot, and its front with the ring round the glass
  L([[-260, 118], [-260, 131], [-395, 131], [-395, 118]], M.barrel);
  L([[-395, 118], [-395, 131], [-401, 142], [-417, 142], [-417, 130], [-411, 128], [-411, 96], [-403, 96], [-403, 118]], M.barrel);
  // the switches on the side, near the body
  k.shell(box(146, 158.5, Y - 60, Y + 50, -106, -42), M.barrel);
  const lensSwitch = (y: number, words: string[]) => {
    // the label, the slot the switch slides in, the switch itself, and the white line on it
    k.mark(decal(label(words), 30, 30, { x: 158.9, y: y - 19, z: -74 }, { x: 0, y: 0, z: 1 }, { x: 0, y: -1, z: 0 }));
    k.shell(box(158.5, 159.3, y - 3, y + 13, -92, -56), M.black, false);
    k.shell(box(158.5, 162.5, y - 1, y + 11, -90, -70), M.gloss);
    k.shell(box(162.5, 162.9, y, y + 10, -81, -79), M.conn, false);
  };
  lensSwitch(Y - 22, ["CONTROL", "AF | MF"]);
  lensSwitch(Y + 32, ["STABILIZER", "ON | OFF"]);
  // the zoom numbers along the top, read from behind the camera
  const a0 = -0.62, a1 = 0.62, zr = -58, zf = -106, cols = 16;
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= cols; i++) {
    const a = a0 + ((a1 - a0) * i) / cols;
    for (const [z, v] of [[zr, 0], [zf, 1]]) {
      pos.push(X + 157.6 * Math.sin(a), Y - 157.6 * Math.cos(a), z);
      uv.push(1 - i / cols, v);
    }
    if (i < cols) { const b = i * 2; idx.push(b, b + 1, b + 3, b, b + 3, b + 2); }
  }
  const band = new THREE.BufferGeometry();
  band.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  band.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  band.setIndex(idx);
  band.computeVertexNormals();
  k.mark(new THREE.Mesh(band, new THREE.MeshBasicMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    map: drawnTexture(1024, 256, (c, w) => {
      c.fillStyle = "#e9e9e9";
      c.font = "600 84px Arial, Helvetica, sans-serif";
      c.textAlign = "center";
      c.textBaseline = "middle";
      ["24", "28", "35", "50"].forEach((n, i) => c.fillText(n, w * (0.2 + i * 0.2), 150));
      c.fillRect(w / 2 - 4, 20, 8, 56);
    }),
  })));

  // The hood, put on backwards (how it's stored): a short, nearly straight sleeve clipped to the very front of the
  // lens and pointing back towards the body, standing clear of the inner barrel. Its two wide petals are on the
  // sides; at the top and bottom a deep U is cut out, where you can see the inner barrel behind it.
  L([[-417, 141], [-417, 158], [-401, 160], [-401, 141]], M.barrel);
  k.shell(surface(144, 14, (u, v) => {
    const a = u * Math.PI * 2, back = -272 - 66 * smooth(0.66, 0.985, Math.abs(Math.sin(a))), z = -409 + (back + 409) * v;
    return around("z", X, Y, z, 160 + 12 * ((z + 409) / 137), a);
  }, true, { x: X, y: Y, z: -340 }), M.barrelSoft, false);
  // the step-up ring: screwed into the lens's own thread, it steps out to the size of the bigger filter
  L([[-413, 126], [-417, 131], [-423, 186], [-431, 186], [-431, 178], [-425, 126]], M.cage);
  // the stack on the front of it: a ring with square teeth, a diamond-knurled ring, then the filter itself
  L([[-431, 178], [-431, 189], [-445, 189], [-445, 178]], M.barrel, false);
  k.shell(ribbed(194, 5, 46, -444, -432, "z", X, Y), M.cage, false);
  L([[-445, 178], [-445, 190.5], [-459, 190.5], [-459, 178]], M.barrel, false);
  k.shell(knurled(193.6, 2.2, 120, 2, -458, -446, "z", X, Y), M.cage, false);
  L([[-459, 181], [-459, 195], [-475, 195], [-477, 193], [-477, 181]], M.barrel);
  k.shell(ribbed(196.2, 1.2, 150, -475, -467, "z", X, Y), M.ribs, false);
  k.glass(cyl(182, -470, -468, "z", X, Y), M.filterGlass);

  // the glass, and the aperture blades (you can see them down the barrel from the front)
  for (const [z, R, k1, th, k2] of LENS_GLASS) k.glass(lathe(lensElement(z, R, k1, th, k2), "z", X, Y, 64), M.lensGlass);
  const N = CAMERA_APERTURE_BLADES, open = 30, out = 60;
  for (let i = 0; i < N; i++) {
    const b0 = 0.3 + (i / N) * Math.PI * 2, b1 = 0.3 + ((i + 1) / N) * Math.PI * 2, s = new THREE.Shape();
    s.moveTo(X + open * Math.cos(b0), Y + open * Math.sin(b0));
    s.lineTo(X + open * Math.cos(b1), Y + open * Math.sin(b1));
    for (let q = 0; q <= 8; q++) { const a = b1 + 0.4 - (q / 8) * 1.7; s.lineTo(X + out * Math.cos(a), Y + out * Math.sin(a)); }
    s.closePath();
    k.glass(extrude(s, LENS_APERTURE_Z + i * 0.9, LENS_APERTURE_Z + i * 0.9 + 0.8), M.blade);
  }
}

// ---- inside the lens (seen in x-ray view) ----
function buildLensInsides(k: Kit) {
  const { M } = k, X = LENS_X, Y = LENS_Y;
  // the ring that holds each piece of glass
  for (const [z, R, k1, th, k2] of LENS_GLASS) {
    const e0 = z + k1 * R * R, e1 = z + th + k2 * R * R;
    k.inside(ring(R - 1, R + 7, Math.min(e0, e1) - 2, Math.max(e0, e1) + 2, "z", X, Y, 1.5, 64), M.cell);
  }
  // the aperture's housing and the little motor that turns it
  k.inside(ring(60, 82, LENS_APERTURE_Z - 4, LENS_APERTURE_Z + 10, "z", X, Y, 2), M.frame);
  k.inside(cyl(8, LENS_APERTURE_Z - 16, LENS_APERTURE_Z - 4, "z", X + 66, Y - 26), M.can);
  // the image stabiliser round piece 5: a plate, two coils of copper wire and their magnets
  const IS = LENS_GLASS[4][0];
  k.inside(ring(52, 88, IS + 6, IS + 14, "z", X, Y, 1.5), M.frame);
  for (const a of [-Math.PI / 4, (-3 * Math.PI) / 4]) {
    const cx = X + 70 * Math.cos(a), cy = Y + 70 * Math.sin(a);
    k.inside(box(cx - 14, cx + 14, cy - 14, cy + 14, IS - 3, IS + 6), M.copper);
    k.inside(box(cx - 16, cx + 16, cy - 16, cy + 16, IS + 14, IS + 20), M.can);
  }
  // the focus motor: a small motor turning a screw, which slides piece 7 along two rods
  const FOCUS = LENS_GLASS[6][0];
  k.inside(cyl(10, -40, -16, "z", X - 68, Y + 68, 1), M.can);
  k.inside(cyl(2.6, FOCUS - 30, -40, "z", X - 68, Y + 68), M.steel);
  k.inside(box(X - 78, X - 58, Y + 58, Y + 78, FOCUS - 6, FOCUS + 6), M.chip);
  k.inside(box(X - 62, X - 40, Y + 40, Y + 62, FOCUS - 3, FOCUS + 3), M.frame);
  k.inside(cyl(2.4, FOCUS - 34, -18, "z", X + 74, Y + 48), M.steel);
  k.inside(cyl(2.4, FOCUS - 34, -18, "z", X + 8, Y - 88), M.steel);
  // the lens's own circuit board (a C-shaped ring near the mount), its chips, and the ribbon cable running forward
  const arc = (r0: number, r1: number, from: number, to: number) => {
    const s = new THREE.Shape();
    s.absarc(X, Y, r1, from, to, false);
    s.absarc(X, Y, r0, to, from, true);
    s.closePath();
    return s;
  };
  k.inside(extrude(arc(90, 124, (120 * Math.PI) / 180, (420 * Math.PI) / 180), -24, -21), M.pcb);
  k.inside(box(X - 22, X + 22, Y - 120, Y - 96, -29, -24), M.chip);
  k.inside(box(X + 70, X + 90, Y - 84, Y - 64, -27, -24), M.chip);
  k.inside(box(X - 96, X - 78, Y - 70, Y - 52, -27, -24), M.chip);
  k.inside(box(X - 106, X - 102, Y - 18, Y + 18, -250, -24), M.flex);
  k.inside(box(146, 150, Y - 30, Y + 30, -100, -48), M.pcb);
  // the gold pins that talk to the camera, at the bottom of the mount
  k.inside(extrude(arc(106, 126, (55 * Math.PI) / 180, (125 * Math.PI) / 180), -20, -12), M.chip);
  for (let i = 0; i < 12; i++) {
    const a = ((62 + i * 5.1) * Math.PI) / 180;
    k.inside(cyl(2.6, -12, -3, "z", X + 116 * Math.cos(a), Y + 116 * Math.sin(a), 0, 12), M.gold);
  }
}

// ---- inside the body (seen in x-ray view) ----
function buildBodyInsides(k: Kit) {
  const { M } = k, Y = LENS_Y;
  // behind the mount: the shutter (its frame, two of its blades part way down, and its motor)...
  const frame = shapeOf(rr(-118, Y - 88, 118, Y + 88, 6));
  frame.holes.push(new THREE.Path(shapeOf(rr(-83, Y - 56, 83, Y + 56, 2)).getPoints(4)));
  k.inside(extrude(frame, 44, 56), M.chip);
  k.inside(box(-83, 83, Y - 56, Y - 34, 47, 48.5), M.frame);
  k.inside(box(-83, 83, Y - 38, Y - 20, 49.5, 51), M.frame);
  k.inside(cyl(12, 44, 72, "z", 140, Y + 70, 1), M.can);
  // ...then the full-frame sensor on its own board
  k.inside(box(-81, 81, Y - 54, Y + 54, 71, 75), M.sensor);
  k.inside(box(-96, 96, Y - 68, Y + 68, 75, 82), M.ceramic);
  k.inside(extrude(rr(-125, Y - 92, 125, Y + 92, 6), 82, 86), M.pcb);
  // the main board behind it, with the processor, memory and the rest (they face the back of the camera)
  k.inside(extrude("M -140 -100 L 205 -100 L 215 -90 L 215 150 L 205 160 L -60 160 L -60 100 L -140 100 Z", 118, 122), M.pcb);
  k.inside(box(30, 95, 5, 70, 122, 128), M.chip);
  k.inside(box(38, 87, 13, 62, 128, 128.7), M.chipTop);
  k.inside(box(115, 160, 0, 60, 122, 127), M.chip);
  k.inside(box(40, 80, 95, 140, 122, 126.5), M.chip);
  k.inside(box(-125, -45, -80, 10, 122, 131), M.can);
  for (const [x, y, s] of [[-20, -70, 18], [20, -60, 14], [120, 90, 20], [165, 100, 14], [-30, 40, 16], [-110, 50, 22], [-20, 110, 16], [175, -40, 16], [100, -70, 24]]) {
    k.inside(box(x - s / 2, x + s / 2, y - s / 2, y + s / 2, 122, 125.5), M.chip);
  }
  for (const y of [-88, -20, 60]) k.inside(box(176, 208, y, y + 14, 122, 129), M.conn);
  for (let i = 0; i < 12; i++) k.inside(cyl(2.4, 122, 123, "z", 118 + (i % 4) * 11, 125 + Math.floor(i / 4) * 10, 0, 10), M.gold);
  for (let i = 0; i < 14; i++) {
    const x = -130 + ((i * 97) % 330), y = -90 + ((i * 61) % 240);
    k.inside(box(x, x + 9, y, y + 5, 122, 125), i % 3 ? M.ceramic : M.brass);
  }
  // the battery in the grip, and the memory card beside it
  k.inside(box(-334, -204, -30, 180, -60, -2), M.battery);
  k.inside(box(-316, -222, 60, 130, -61.2, -60), M.paper);
  k.inside(box(-300, -240, -34, -30, -44, -18), M.gold);
  k.inside(box(-330, -222, 40, 176, 22, 31), M.card);
  k.inside(box(-324, -228, 52, 120, 20.8, 22), M.paper);
  k.inside(box(-334, -218, 30, 180, 31, 33), M.can);
  // the electronic viewfinder in the hump: a tiny screen, and the glass you look at it through
  k.inside(box(-18, 30, -137, -105, 96, 99), M.oled);
  k.inside(box(-26, 38, -145, -97, 92, 96), M.pcb);
  for (const [z, R, k1, th, k2] of [[112, 24, 0.008, 10, -0.008], [138, 26, 0.004, 8, 0.002], [160, 28, 0.006, 12, -0.004]]) {
    k.glass(lathe(lensElement(z, R, k1, th, k2), "z", 6, -121, 40), M.lensGlass);
    k.inside(ring(R, R + 4, z + 2, z + th - 2, "z", 6, -121, 1, 40), M.cell);
  }
  // under the top: the parts the dials and buttons turn or press, and the ribbon cables joining them up
  k.inside(box(-170, -110, -122, -120, 60, 130), M.flex);
  k.inside(cyl(14, -126, -110, "y", -140, 95), M.can);
  k.inside(cyl(14, -126, -112, "y", -272, 124), M.can);
  k.inside(box(-292, -272, -108, -96, -70, -50), M.can);
  k.inside(cyl(8, -34, -18, "z", -298, -122), M.can);
  k.inside(box(-20, 32, -191, -184, 100, 150), M.chip);
  k.inside(box(-6, 18, -186, -100, 148, 150), M.flex);
  k.inside(box(196, 212, 40, 90, 124, 182), M.flex);
  // the metal thread for a tripod, and the sockets on the side (USB, HDMI, microphone, headphones) on their board
  k.inside(cyl(17, 150, 185, "y", 0, 95, 1), M.brass);
  k.inside(box(210, 214, -50, 125, 60, 130), M.pcb);
  k.inside(box(214, 244, -34, -22, 80, 112), M.can);
  k.inside(box(214, 244, 28, 42, 76, 114), M.can);
  k.inside(cyl(8, 214, 244, "x", 78, 95), M.can);
  k.inside(cyl(8, 214, 244, "x", 108, 95), M.can);
}

// everything that makes up the camera. To add another model later (a flash, say), write its function and add it here
const CAMERA_PARTS: ((k: Kit) => void)[] = [buildBody, buildCage, buildLens, buildLensInsides, buildBodyInsides];

// soft studio lighting for the camera to reflect: a pale room with a few bright panels, like softboxes
function studioLight(renderer: THREE.WebGLRenderer) {
  const s = new THREE.Scene();
  const made: { geometry: THREE.BufferGeometry; material: THREE.Material }[] = [];
  const add = (g: THREE.BufferGeometry, power: number, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(power, power, power), side: THREE.DoubleSide }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    s.add(m);
    made.push(m);
  };
  add(new THREE.BoxGeometry(24, 14, 24), 0.45);
  add(new THREE.PlaneGeometry(9, 6), 11, -6, 5, 7);   // the main light: big, up and to the left, in front
  add(new THREE.PlaneGeometry(3, 9), 5, 9, 1, 3);     // a tall strip to the right
  add(new THREE.PlaneGeometry(10, 3), 4, 0, 6, -5);   // one behind, along the top
  add(new THREE.PlaneGeometry(6, 2), 2.5, 0, -6, 4);  // a little bounce from below
  const pm = new THREE.PMREMGenerator(renderer);
  const tex = pm.fromScene(s, 0.04).texture;
  pm.dispose();
  made.forEach((m) => { m.geometry.dispose(); m.material.dispose(); });
  return tex;
}

// Sets the camera up on a canvas. render = draw it in a pose. xray = how far into x-ray view it is (0 to 1).
// paintDots = redraw the dots on its back screen.
function makeCameraStage(canvas: HTMLCanvasElement) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  const env = studioLight(renderer);
  scene.environment = env;
  scene.environmentIntensity = 0.7;
  const cam = new THREE.PerspectiveCamera(30, 1, 100, 10000);

  // build the model
  const root = new THREE.Group(), shell = new THREE.Group(), inside = new THREE.Group(), glass = new THREE.Group(), marks = new THREE.Group(), lines = new THREE.Group();
  root.add(shell, inside, glass, marks, lines);
  root.matrixAutoUpdate = false;
  const M = cameraMaterials();
  const solid = (into: THREE.Group, shadows: boolean) => (g: THREE.BufferGeometry, m: THREE.Material, edges = true) => {
    const mesh = new THREE.Mesh(g, m);
    mesh.castShadow = shadows;
    mesh.receiveShadow = shadows;
    mesh.userData.edges = edges;
    into.add(mesh);
    return mesh;
  };
  const kit: Kit = { M, shell: solid(shell, true), inside: solid(inside, true), glass: solid(glass, false), mark: (mesh) => { marks.add(mesh); } };
  CAMERA_PARTS.forEach((part) => part(kit));
  // aperture blades are solid metal, so they do take part in the shadows
  glass.children.forEach((c) => { if ((c as THREE.Mesh).material === M.blade) c.castShadow = c.receiveShadow = true; });
  inside.visible = false;
  // the attachment points, as named (invisible) points on the model
  for (const [name, at] of Object.entries(CAMERA_ANCHORS)) {
    const o = new THREE.Object3D();
    o.name = name;
    o.position.set(at.x, at.y, at.z);
    root.add(o);
  }
  scene.add(root);

  // the back screen's dots: a picture that's redrawn as they light up
  const DOT_PX = 3;
  const dotCanvas = document.createElement("canvas");
  dotCanvas.width = SCREEN_W * DOT_PX;
  dotCanvas.height = SCREEN_H * DOT_PX;
  const dotCtx = dotCanvas.getContext("2d");
  const dotTex = new THREE.CanvasTexture(dotCanvas);
  dotTex.colorSpace = THREE.SRGBColorSpace;
  const dotMesh = decal(dotTex, SCREEN_W, SCREEN_H, { x: SCREEN_X, y: SCREEN_Y, z: SCREEN_Z - 0.2 }, { x: -1, y: 0, z: 0 }, { x: 0, y: -1, z: 0 });
  (dotMesh.material as THREE.MeshBasicMaterial).toneMapped = false;
  root.add(dotMesh);

  // lights: one main light that casts the shadows, and a soft one from the other side
  const key = new THREE.DirectionalLight(0xffffff, 3.2);
  key.position.set(-1100, 1500, 1700);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  const sc = key.shadow.camera;
  sc.left = sc.bottom = -1000;
  sc.right = sc.top = 1000;
  sc.near = 400;
  sc.far = 4800;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 2.5;
  const fill = new THREE.DirectionalLight(0xffffff, 1.1);
  fill.position.set(1400, 300, 900);
  const rim = new THREE.DirectionalLight(0xffffff, 1.1);
  rim.position.set(900, 900, -1500);
  scene.add(key, key.target, fill, rim);

  // x-ray view: everything on the outside turns to a faint ghost with fine lines round its edges, and the insides show
  const shellMats = Array.from(new Set(shell.children.map((c) => (c as THREE.Mesh).material as THREE.Material)));
  const markMats = marks.children.map((c) => (c as THREE.Mesh).material as THREE.Material);
  const lineMat = new THREE.LineBasicMaterial({ color: new THREE.Color(`rgb(${CAMERA_XRAY_LINES})`), transparent: true, opacity: 0, depthWrite: false });
  const GLASS_DARK = new THREE.Color(0x0a0f14), GLASS_PALE = new THREE.Color(0xa9d6ee);
  let xrayNow = -1, linesBuilt = false;
  const setXray = (a: number) => {
    if (a === xrayNow) return;
    const ghost = a > 0.002, was = xrayNow > 0.002;
    xrayNow = a;
    if (ghost && !linesBuilt) {
      linesBuilt = true;
      shell.children.forEach((c) => {
        const mesh = c as THREE.Mesh;
        if (mesh.userData.edges) lines.add(new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, 28), lineMat));
      });
    }
    for (const m of shellMats) {
      m.opacity = 1 + (CAMERA_XRAY_GHOST - 1) * a;
      m.depthWrite = a < 0.5;
      if (ghost !== was || m.transparent !== ghost) { m.transparent = ghost; m.needsUpdate = true; }
    }
    shell.children.forEach((c) => { c.castShadow = a < 0.5; });
    for (const m of markMats) m.opacity = 1 - a;
    // lens glass: dark with coloured reflections when solid, pale blue so you can see each piece in x-ray
    M.lensGlass.color.lerpColors(GLASS_DARK, GLASS_PALE, a);
    M.lensGlass.opacity = 0.2 + 0.16 * a;
    lineMat.opacity = 0.55 * a;
    lines.visible = ghost;
    inside.visible = ghost;
  };
  setXray(0);

  let dotsKey = "";
  const paintDots = (lit: Float32Array, show: number, version: number) => {
    const k = `${version}|${show.toFixed(3)}|${xrayNow.toFixed(2)}`;
    if (k === dotsKey || !dotCtx) return;
    dotsKey = k;
    const D = CAMERA_SCREEN_DOTS, a = show * (1 - Math.max(0, xrayNow));
    dotCtx.clearRect(0, 0, dotCanvas.width, dotCanvas.height);
    dotMesh.visible = a > 0.003;
    if (!dotMesh.visible) return;
    const x0 = SCREEN_X + SCREEN_W / 2, y0 = SCREEN_Y - SCREEN_H / 2, base = CAMERA_DOT_GAP * 0.3 * DOT_PX;
    dotCtx.fillStyle = `rgba(${CAMERA_DOTS},${(CAMERA_DOT_FAINT * 2.2 * a).toFixed(3)})`;
    for (let i = 0; i < D.length; i++) if (lit[i] <= 0) dotCtx.fillRect((x0 - D[i].x) * DOT_PX - base / 2, (D[i].y - y0) * DOT_PX - base / 2, base, base);
    for (let i = 0; i < D.length; i++) {
      const v = lit[i];
      if (v <= 0) continue;
      const g = base * (1.2 + 0.6 * v);
      dotCtx.fillStyle = `rgba(${CAMERA_DOTS_LIT},${((0.35 + 0.65 * v) * a).toFixed(3)})`;
      dotCtx.fillRect((x0 - D[i].x) * DOT_PX - g / 2, (D[i].y - y0) * DOT_PX - g / 2, g, g);
    }
    dotTex.needsUpdate = true;
  };

  let sizeKey = "";
  const render = (o: CameraPose, w: number, h: number, dpr: number) => {
    const sk = `${w}x${h}@${dpr}`;
    if (sk !== sizeKey) {
      sizeKey = sk;
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
    }
    // the same view as poseProjector, so the page's screen box lines up with the model's screen exactly
    const cY = Math.cos(o.yaw), sY = Math.sin(o.yaw), cT = Math.cos(o.tilt), sT = Math.sin(o.tilt), cR = Math.cos(o.roll), sR = Math.sin(o.roll);
    const r = [
      [cY * cR - sY * sT * sR, -cT * sR, sY * cR + cY * sT * sR],
      [-(cY * sR + sY * sT * cR), -cT * cR, -(sY * sR - cY * sT * cR)],
      [sY * cT, -sT, -cY * cT],
    ];
    const t = r.map((row) => -(row[0] * o.px + row[1] * o.py + row[2] * o.pz));
    root.matrix.set(r[0][0], r[0][1], r[0][2], t[0], r[1][0], r[1][1], r[1][2], t[1], r[2][0], r[2][1], r[2][2], t[2], 0, 0, 0, 1);
    root.updateMatrixWorld(true);
    const F = o.depth;
    cam.position.set(0, 0, F);
    cam.aspect = w / h;
    cam.fov = (2 * Math.atan(h / (2 * o.scale * F)) * 180) / Math.PI;
    cam.near = Math.max(50, F - 1700);
    cam.far = F + 1700;
    cam.setViewOffset(w, h, w / 2 - o.cx, h / 2 - o.cy, w, h);
    cam.updateProjectionMatrix();
    renderer.render(scene, cam);
  };

  const dispose = () => {
    root.traverse((c) => {
      const mesh = c as THREE.Mesh;
      if (mesh.geometry) mesh.geometry.dispose();
    });
    [...Object.values(M), ...markMats, lineMat, dotMesh.material as THREE.Material].forEach((m) => {
      const map = (m as THREE.MeshBasicMaterial).map;
      if (map) map.dispose();
      m.dispose();
    });
    M.rubber.bumpMap?.dispose();
    env.dispose();
    renderer.dispose();
  };
  return { render, setXray, paintDots, dispose };
}

/* ---------- Page ---------- */

export default function Home() {
  const lenisRef = useRef<Lenis | null>(null);
  const camRef = useRef<HTMLElement>(null);
  const camCanvasRef = useRef<HTMLCanvasElement>(null);
  const camHintRef = useRef<HTMLDivElement>(null);
  // the camera's screen: the box laid over it, the strip of pages that slides along, each page, the dots
  const screenRef = useRef<HTMLDivElement>(null);
  const screenTrackRef = useRef<HTMLDivElement>(null);
  const screenPageEls = useRef<(HTMLDivElement | null)[]>([]);
  const screenDotEls = useRef<(HTMLButtonElement | null)[]>([]);
  const goToPageRef = useRef<(i: number) => void>(() => {});
  // x-ray view: the switch, whether it's on (for the page) and the same for the drawing loop
  const xrayBtnRef = useRef<HTMLButtonElement>(null);
  const xrayRef = useRef(false);
  const [xray, setXray] = useState(false);
  // the visitor's real battery, for the bar along the top of the camera's screen: how full (0 to 1) and whether
  // it's charging. Only some browsers share this (Chrome, Edge, Opera, Chrome on Android); in the others
  // (Safari, every iPhone browser, Firefox) it stays null and the battery just shows full with no number.
  const [battery, setBattery] = useState<{ level: number; charging: boolean } | null>(null);
  useEffect(() => {
    type Battery = EventTarget & { level: number; charging: boolean };
    const nav = navigator as Navigator & { getBattery?: () => Promise<Battery> };
    if (!nav.getBattery) return;
    let b: Battery | null = null, gone = false;
    const update = () => { if (b && !gone) setBattery({ level: b.level, charging: b.charging }); };
    nav.getBattery().then((bat) => {
      if (gone) return;
      b = bat;
      update();
      bat.addEventListener("levelchange", update);
      bat.addEventListener("chargingchange", update);
    }).catch(() => {});
    return () => {
      gone = true;
      b?.removeEventListener("levelchange", update);
      b?.removeEventListener("chargingchange", update);
    };
  }, []);
  // your photo albums, for the photos page on the screen (read from public/photos by app/api/albums/route.ts)
  const [albums, setAlbums] = useState<{ id: string; title: string; description: string; cover: string; count: number; taken: string }[]>([]);
  useEffect(() => {
    let gone = false;
    fetch("/api/albums").then((r) => (r.ok ? r.json() : [])).then((a) => { if (!gone) setAlbums(a); }).catch(() => {});
    return () => { gone = true; };
  }, []);
  // the settings of the preview photo you're hovering on the photos page (shown in the bar along the top of the screen)
  const [shotInfo, setShotInfo] = useState<string[] | null>(null);
  const camBtnEls = useRef<(HTMLElement | null)[]>([]); // the hidden camera buttons, moved to sit over the drawn ones
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuPhotoOk, setMenuPhotoOk] = useState(true);
  const shotCache = useRef(new Map<string, string[]>());
  const shotKey = useRef("");
  const leaveShot = () => { shotKey.current = ""; setShotInfo(null); };
  const hoverShot = (album: string, photo: string) => {
    const key = `${album}/${photo}`;
    shotKey.current = key;
    const known = shotCache.current.get(key);
    if (known) { setShotInfo(known); return; }
    setShotInfo(null);
    fetch(`/api/albums?album=${encodeURIComponent(album)}&photo=${encodeURIComponent(photo)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((x: { fstop: string; shutter: string; iso: string; focal: string } | null) => {
        const parts = x ? [x.focal, x.fstop, x.shutter, x.iso].filter(Boolean) : [];
        shotCache.current.set(key, parts);
        if (shotKey.current === key) setShotInfo(parts); // only if you're still on that preview
      })
      .catch(() => {});
  };

  // the albums to show: any named in HOME_ALBUMS first, then the most recently shot, three in all (newest first)
  const byNewest = [...albums].sort((a, b) => (b.taken || "").localeCompare(a.taken || ""));
  const featured = [
    ...HOME_ALBUMS.map((n) => albums.find((a) => a.id === n)).filter((a): a is (typeof albums)[number] => !!a),
    ...byNewest.filter((a) => !HOME_ALBUMS.includes(a.id)),
  ].slice(0, 3);

  // Lenis smooth scrolling (only on this page: it switches itself off when you leave)
  useEffect(() => {
    // (Lenis only reads wheelMultiplier once, when it starts, so changes the camera makes to lenis.options.wheelMultiplier
    // are applied here, to each flick of the wheel or trackpad, as a share of the normal speed)
    const lenis: Lenis = new Lenis({
      lerp: LENIS_LERP, wheelMultiplier: LENIS_WHEEL, smoothWheel: true,
      virtualScroll: (d) => {
        if (d.event.type === "wheel") { const k = lenis.options.wheelMultiplier / LENIS_WHEEL; d.deltaX *= k; d.deltaY *= k; }
        return true;
      },
    });
    lenisRef.current = lenis;
    let raf = 0;
    const loop = (time: number) => {
      lenis.raf(time);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      lenisRef.current = null;
      lenis.destroy();
    };
  }, []);

  // The camera. At the start you can drag it round to look at it from any side (it also leans a little towards
  // the mouse and sways gently). As you scroll, it turns round to show its back and zooms in on the screen there
  // (on phones held upright it also tips on its side, so the screen stands up tall). Then the screen's pages
  // (who am i, photos, videos, projects, contact) slide past one at a time as you keep scrolling. You can also
  // swipe or drag them sideways, press the left and right arrow keys, or tap the dots.
  useEffect(() => {
    const box = camRef.current, cv = camCanvasRef.current, hint = camHintRef.current;
    const scr = screenRef.current, track = screenTrackRef.current;
    const xrayBtn = xrayBtnRef.current;
    if (!box || !cv || !scr || !track) return;
    // the 3D camera (if the browser can't do 3D, the rest of the page still works without it)
    let stage: ReturnType<typeof makeCameraStage> | null = null;
    try { stage = makeCameraStage(cv); } catch { stage = null; }
    let xr = 0; // how far into x-ray view it is (0 = solid, 1 = see-through)
    const T = CAMERA_TURN, n = SCREEN_PAGES.length;
    let raf = 0, last = performance.now(), ps = 0, w = 0, h = 0, dpr = 1, tv = 0, page = -1, boxKey = "";
    // the last pose drawn, and where the screen was: if nothing has moved since, the drawing is left as it is
    let drawnKey = "", drawnBox: ScreenBox | null = null;
    // the dots over the camera: how lit each one is, where each one is on the page, a little wobble in the
    // brush's edge for each (so the lit patch looks hand painted), and a count that goes up whenever any change
    const D = CAMERA_SCREEN_DOTS;
    const dotLit = new Float32Array(D.length), dotXY = new Float32Array(D.length * 2).fill(-1e5);
    const dotJit = Float32Array.from(D, (_, i) => { const r = Math.sin(i * 127.1 + 311.7) * 43758.5453; return 0.7 + 0.5 * (r - Math.floor(r)); });
    // how much the screen on the back faces you (1 = straight at you, 0 = side on, below 0 = you're looking at the front),
    // from the last frame drawn. The dots only light up when you've turned the camera to see its side or back
    let screenFacing = -1, circled = false;
    let dotVer = 0, dotsAny = false, ptrX = -1e5, ptrY = -1e5, brushX = -1e5, brushY = -1e5;
    let mx = 0, my = 0, ex = 0, ey = 0;
    // turning the camera by hand: how far it's turned (ry = round, rx = up and down, in radians), how fast it's
    // still turning after you let go, and when the pointer last moved
    let spinning = false, lastX = 0, lastY = 0, ry = 0, rx = 0, vy = 0, vx = 0, movedAt = 0;
    let turnPrev = NaN; // how far it still has to turn to show its screen, from the last frame (so it never jumps a whole turn)
    const START = CAMERA_TURN * CAMERA_SPIN_UNTIL; // you can turn it until you've scrolled this far (1 = the whole camera part)
    // swiping the screen: where the swipe started, whether it's gone sideways yet, and how far the pages are pulled along
    let swipe: { id: number; x: number; y: number; on: boolean } | null = null, dragPx = 0, justSwiped = false;
    // a page you asked for (by swiping, the dots or the arrow keys) that the scrolling is on its way to (-1 = none)
    let forced = -1;
    let lastScroll = performance.now(), snapping = false, snapAt = 0; // when the page last moved, and whether it is gliding to a stop
    // where the latest scroll started from, to tell which way you were heading when it stopped
    let gestureFrom = window.scrollY, restY = window.scrollY;
    // how fast the page is moving (px a second, + = down), and when the wheel or trackpad was last used
    let scrollVel = 0, prevY = window.scrollY, lastWheel = 0;
    // when you last used the page (moving the mouse, scrolling, touching or typing): the sway pauses once you stop
    let activeAt = performance.now(), swayT = 0;
    const onActive = () => { activeAt = performance.now(); };
    const onScroll = () => {
      if (!snapping) {
        const t = performance.now();
        if (t - lastScroll > 250) gestureFrom = restY; // a new scroll after a pause: it started where the page was resting
        lastScroll = t;
      }
      restY = window.scrollY;
    };
    // scrolling or touching during a glide hands control straight back to you (the glide just stops where it is)
    const onInput = (e: Event) => {
      const t = performance.now();
      if (snapping) { snapping = false; forced = -1; gestureFrom = window.scrollY; lastScroll = t; }
      if (e.type === "wheel") lastWheel = t;
    };
    const size = () => {
      const r = cv.getBoundingClientRect();
      dpr = Math.min(CAMERA_SHARPNESS, window.devicePixelRatio || 1);
      w = r.width;
      h = r.height;
      drawnKey = ""; // draw again at the new size
    };
    // how far down the page to scroll to for screen page i (or part way into it)
    const scrollFor = (i: number) => {
      const br = box.getBoundingClientRect();
      return window.scrollY + br.top + (T + (i / n) * (1 - T)) * (br.height - h);
    };
    // glides pick up at the speed the page is already moving and ease gently to a stop, so there's no jolt
    // where the scrolling hands over to the glide
    const glide = (y: number, secs: number) => {
      const l = lenisRef.current;
      snapping = true;
      snapAt = performance.now();
      const done = () => { snapping = false; forced = -1; lastScroll = performance.now(); };
      if (!l) { window.scrollTo(0, y); done(); return; }
      const dist = y - l.animatedScroll;
      if (Math.abs(dist) < 1) { done(); return; }
      // already heading there fast: a shorter glide, so it doesn't brake and then speed up again
      if (scrollVel * dist > 0) secs = clamp((2 * Math.abs(dist)) / Math.abs(scrollVel), 0.25, secs);
      const m = clamp((scrollVel * secs) / dist, -0.8, 2); // the starting speed, as a share of the glide's average speed
      const easing = (t: number) => m * (t * t * t - 2 * t * t + t) + 3 * t * t - 2 * t * t * t;
      l.scrollTo(y, { duration: secs, easing, onComplete: done });
    };
    const goTo = (i: number) => {
      const j = clamp(i, 0, n - 1);
      forced = j;
      glide(scrollFor(j + 0.3), 0.7);
    };
    goToPageRef.current = goTo;

    const onMove = (e: PointerEvent) => {
      ptrX = e.clientX;
      ptrY = e.clientY;
      if (spinning) {
        // the side of the camera nearest you follows the pointer. Up and down stops at straight above / straight below
        const k = (CAMERA_SPIN * Math.PI) / 180, now = performance.now(), gap = Math.max(0.008, (now - movedAt) / 1000);
        const dy = -(e.clientX - lastX) * k, dx = (e.clientY - lastY) * k;
        ry += dy;
        rx = clamp(rx + dx, -Math.PI / 2, Math.PI / 2);
        vy = dy / gap;
        vx = dx / gap;
        movedAt = now;
        lastX = e.clientX;
        lastY = e.clientY;
        return;
      }
      mx = (e.clientX / window.innerWidth) * 2 - 1;
      my = (e.clientY / window.innerHeight) * 2 - 1;
    };
    const onDown = (e: PointerEvent) => {
      if (e.button !== 0 || ps >= START) return;
      // at the start: dragging turns the camera (on phones: swipe sideways; up and down still scrolls)
      spinning = true;
      lastX = e.clientX;
      lastY = e.clientY;
      vy = vx = 0;
      movedAt = performance.now();
      if (e.pointerType === "mouse") e.preventDefault();
    };
    const onUp = () => {
      if (spinning && performance.now() - movedAt > 90) vy = vx = 0; // held still before letting go: it stays put
      spinning = false;
    };

    // swiping the screen's pages, like on a phone
    const onScrDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      justSwiped = false;
      swipe = { id: e.pointerId, x: e.clientX, y: e.clientY, on: false };
      if (e.pointerType === "mouse") e.preventDefault(); // no selecting text or dragging pictures out
    };
    const onScrMove = (e: PointerEvent) => {
      if (!swipe || e.pointerId !== swipe.id) return;
      const dx = e.clientX - swipe.x, dy = e.clientY - swipe.y;
      if (!swipe.on) {
        if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) { swipe = null; return; } // going up or down: that's scrolling
        if (Math.abs(dx) < 8) return;
        swipe.on = true;
        scr.setPointerCapture(e.pointerId);
      }
      const at = Math.round(tv);
      // past the first or last page it only gives a little, then springs back
      dragPx = (at === 0 && dx > 0) || (at === n - 1 && dx < 0) ? dx * 0.3 : dx;
    };
    const onScrUp = (e: PointerEvent) => {
      if (!swipe || e.pointerId !== swipe.id) return;
      if (swipe.on) {
        const dx = e.clientX - swipe.x, at = Math.round(tv);
        justSwiped = true; // so letting go over a button doesn't also press it
        // carry on from exactly where the pages were pulled to
        tv -= dragPx / Math.max(1, scr.clientWidth);
        dragPx = 0;
        if (dx < -CAMERA_SWIPE && at < n - 1) goTo(at + 1);
        else if (dx > CAMERA_SWIPE && at > 0) goTo(at - 1);
      }
      swipe = null;
    };
    const onScrClick = (e: MouseEvent) => {
      if (!justSwiped) return;
      justSwiped = false;
      e.preventDefault();
      e.stopPropagation();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      if (scr.style.visibility !== "visible" || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      e.preventDefault();
      goTo(Math.round(tv) + (e.key === "ArrowRight" ? 1 : -1));
    };

    size();
    window.addEventListener("resize", size);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("wheel", onInput, { passive: true });
    window.addEventListener("touchstart", onInput, { passive: true });
    const ACTIVE_EVENTS = ["pointermove", "pointerdown", "wheel", "scroll", "keydown", "touchstart"] as const;
    ACTIVE_EVENTS.forEach((ev) => window.addEventListener(ev, onActive, { passive: true }));
    window.addEventListener("keydown", onKey);
    cv.addEventListener("pointerdown", onDown);
    scr.addEventListener("pointerdown", onScrDown);
    scr.addEventListener("pointermove", onScrMove);
    scr.addEventListener("pointerup", onScrUp);
    scr.addEventListener("pointercancel", onScrUp);
    scr.addEventListener("click", onScrClick, true);
    const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
    const deg = Math.PI / 180;

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const br = box.getBoundingClientRect();
      const p = clamp(-br.top / Math.max(1, br.height - h), 0, 1);
      if (dt > 0) {
        const y = window.scrollY;
        scrollVel += ((y - prevY) / dt - scrollVel) * (1 - Math.exp(-dt * 30));
        prevY = y;
      }
      ps += (p - ps) * (1 - Math.exp(-dt * 16)); // smooth out the scrolling a touch (the smooth scrolling already does most of it)
      ex += (mx - ex) * (1 - Math.exp(-dt * 3));
      ey += (my - ey) * (1 - Math.exp(-dt * 3));
      const f = smooth(0, T, ps); // 0 = the whole camera from the front, 1 = zoomed in on its screen

      // Turning it by hand: after you let go it carries on a little and slows down. Once you scroll, it stays where
      // you left it, and the turn towards the screen starts from there (scroll back up and it's where you left it).
      if (ps >= START) {
        spinning = false;
        vy = vx = 0;
      } else if (!spinning) {
        ry += vy * dt;
        rx = clamp(rx + vx * dt, -Math.PI / 2, Math.PI / 2);
        vy *= Math.exp(-dt * 3.5);
        vx *= Math.exp(-dt * 3.5);
      }
      ry = Math.atan2(Math.sin(ry), Math.cos(ry)); // keep it within one turn either way
      // where the turn starts (how you left it) and ends (its back facing you), going whichever way round is shorter
      const yaw0 = CAMERA_YAW * deg + ry, tilt0 = CAMERA_TILT * deg + rx;
      // Scrolling turns it round to face you with its screen, the shorter way round from wherever you've turned it.
      // If its screen is already facing you, it doesn't turn at all and just zooms in. If you drag it while it's
      // part way through the turn, the amount left follows on smoothly from the last frame, so it never jumps.
      const toBack = Math.PI - yaw0;
      let turnBy = Math.atan2(Math.sin(toBack), Math.cos(toBack));
      if (f > 0.001 && Number.isFinite(turnPrev)) turnBy += Math.round((turnPrev - turnBy) / (Math.PI * 2)) * Math.PI * 2;
      turnPrev = turnBy;

      // Lighting up the dots: every dot near the line the pointer moved along since the last frame lights up
      // (so fast moves don't skip any). Once you scroll on towards the screen, they all fade away.
      const dotShow = 1 - smooth(0.12, 0.55, f);
      // x-ray view fades in and out when you flip the switch
      const xrGoal = xrayRef.current ? 1 : 0;
      xr += (xrGoal - xr) * (1 - Math.exp(-dt * 7));
      if (Math.abs(xrGoal - xr) < 0.004) xr = xrGoal;
      const cr = cv.getBoundingClientRect();
      const bx = ptrX - cr.left, by = ptrY - cr.top;
      if (dotShow > 0.6 && screenFacing > CAMERA_DOT_TURN && (bx !== brushX || by !== brushY)) {
        const r = Math.min(w, h) * CAMERA_BRUSH;
        const fromX = brushX < -1e4 ? bx : brushX, fromY = brushY < -1e4 ? by : brushY;
        const sx = bx - fromX, sy = by - fromY, sl = sx * sx + sy * sy;
        const minX = Math.min(fromX, bx) - r * 1.2, maxX = Math.max(fromX, bx) + r * 1.2, minY = Math.min(fromY, by) - r * 1.2, maxY = Math.max(fromY, by) + r * 1.2;
        for (let i = 0; i < D.length; i++) {
          if (dotLit[i] !== 0) continue;
          const x = dotXY[i * 2], y = dotXY[i * 2 + 1];
          if (x < minX || x > maxX || y < minY || y > maxY) continue;
          const u = sl > 0 ? clamp(((x - fromX) * sx + (y - fromY) * sy) / sl, 0, 1) : 0;
          const dx = x - (fromX + sx * u), dy = y - (fromY + sy * u);
          if (dx * dx + dy * dy < (r * dotJit[i]) ** 2) { dotLit[i] = 0.01; dotsAny = true; dotVer++; }
        }
      }
      brushX = bx;
      brushY = by;
      if (dotsAny) {
        if (dotShow <= 0) { dotLit.fill(0); dotsAny = false; dotVer++; } // faded right out: start fresh next time
        else {
          // lit dots brighten quickly, one after another, as the brush passes
          let moving = false;
          for (let i = 0; i < dotLit.length; i++) if (dotLit[i] > 0 && dotLit[i] < 1) { dotLit[i] = Math.min(1, dotLit[i] + dt * 6); moving = true; }
          if (moving) dotVer++;
        }
      }

      // which page of the screen is showing: the scrolling after the turn is split into one share per page
      const u = clamp((ps - T) / (1 - T), 0, 1) * n;
      const k = Math.min(n - 1, Math.floor(u));
      const target = forced >= 0 ? forced : Math.min(n - 1, k + smooth(0.6, 1, u - k));
      tv += (target - tv) * (1 - Math.exp(-dt * 7)); // slides along and settles softly on each page
      if (!swipe?.on) dragPx *= Math.exp(-dt * 14); // a short swipe springs back

      // Snapping: if the scrolling stops part way between two pages, glide on to whichever is closer
      const l = lenisRef.current;
      // scrolling is gentler while you're on the screen, so a normal flick doesn't skip a page
      // and it pushes back a little while the camera turns round to the screen, so the turn doesn't fly past
      if (l) l.options.wheelMultiplier = p > T * 0.95 && p < 1 ? CAMERA_SCREEN_WHEEL : br.top <= 1 && p < 1 ? CAMERA_TURN_WHEEL : LENIS_WHEEL;
      if (snapping && now - snapAt > 1500) { snapping = false; forced = -1; } // in case a new scroll cut the glide short
      if (CAMERA_SNAP > 0 && l && !snapping && !spinning && !swipe && !l.isTouching && !l.isScrolling && now - lastScroll > 200) {
        const pu = clamp((p - T) / (1 - T), 0, 1) * n, pk = Math.floor(pu), pf = pu - pk;
        if (p > T && p < 1 && pk < n - 1 && pf > 0.6) glide(scrollFor(pf < 0.8 ? pk + 0.5 : pk + 1.05), CAMERA_SNAP);
      }
      // the last stretch of the zoom (where the screen fades in) never rests half way: stop scrolling in it and it
      // carries on the way you were going: scrolling in, it finishes onto the full screen view; scrolling out, it backs
      // up to the zoomed-in camera just before it.
      // Everywhere else in the turn, the scrolling is left alone
      // (with a wheel or trackpad it doesn't wait for the scrolling to stop first: once you let go, it takes over
      // from where the scrolling is coasting to, at the speed it's going, so it flows straight on)
      const coasting = l?.isScrolling === "smooth" && lastWheel > 0 && now - lastWheel > 120;
      const still = !l?.isScrolling && now - lastScroll > 160;
      if (CAMERA_SNAP > 0 && l && !snapping && !spinning && !swipe && !l.isTouching && (coasting || still)) {
        const top = window.scrollY + br.top, span = T * (br.height - h); // where the turn starts, and how long it is
        const from = CAMERA_TURN_SNAP_FROM, rest = l.targetScroll, turned = (rest - top) / span;
        if (br.top <= 1 && turned > from + 0.01 && turned < 0.995) {
          const toScreen = Math.abs(scrollVel) > 40 ? scrollVel > 0 : rest >= gestureFrom;
          glide(toScreen ? scrollFor(0.02) : top + from * span, CAMERA_TURN_SNAP);
        }
      }

      // the screen's box: hidden until the camera has turned round and zoomed in
      const on = smooth(0.9, 1, f);
      let sb: ScreenBox | null = null;
      if (br.bottom > 0 && br.top < window.innerHeight) {
        const tall = h > w * 1.05; // a phone held upright: the camera tips on its side so its screen stands up tall
        // at the start: the whole camera, facing you, in the middle of the screen
        const sStart = tall ? Math.min((w * 0.62) / 760, (h * 0.5) / 720) : Math.min((w * 0.8) / 1000, (h * 0.75) / 720) * CAMERA_START_SIZE;
        // at the end: the back screen as big as fits (under the navbar)
        const sEnd = tall
          ? Math.min((w * 0.9) / SCREEN_H, (h * 0.76) / SCREEN_W)
          : Math.min((w * CAMERA_SCREEN_SIZE) / SCREEN_W, (h * 0.74) / SCREEN_H);
        const turn = smooth(0, 0.75, f); // it turns round first...
        const z = smooth(tall ? 0.4 : 0.15, 1, f); // ...while pushing in on the screen (later on phones, so it doesn't spill off the sides while it's side on)
        // the sway only moves while you are using the page in the window you are looking at
        if (document.hasFocus() && now - activeAt < CAMERA_REST * 1000) swayT += dt;
        const t = swayT;
        const wob = 1 - f; // it stops leaning and swaying as it turns, so the screen ends up perfectly still
        const pose: CameraPose = {
          yaw: yaw0 + turnBy * turn + (ex * CAMERA_MOUSE + Math.sin(t * 0.6) * 1.5) * wob * deg,
          tilt: lerp(tilt0, 0, turn) + (ey * CAMERA_MOUSE * 0.5 + Math.sin(t * 0.45)) * wob * deg,
          roll: tall ? (Math.PI / 2) * smooth(0.35, 1, f) : 0,
          cx: w / 2,
          cy: h / 2 + (tall ? 0 : 16 * z),
          scale: sStart * Math.pow(sEnd / sStart, z),
          px: lerp(0, SCREEN_X, z),
          py: lerp(0, SCREEN_Y, z),
          pz: lerp(-150, SCREEN_Z, z),
          depth: lerp(4000, 2400, f),
        };
        // the page behind the camera darkens as it zooms in, so no white shows round its edges
        const bgA = smooth(0.82, 1, f).toFixed(3);
        if (cv.parentElement && cv.parentElement.dataset.bg !== bgA) {
          cv.parentElement.dataset.bg = bgA;
          cv.parentElement.style.backgroundColor = `rgba(${CAMERA_ZOOM_BG},${bgA})`;
        }
        screenFacing = -Math.cos(pose.yaw) * Math.cos(pose.tilt);
        // only draw when something has visibly moved (once zoomed in on the screen, the camera holds still)
        // (angles to a twentieth of a degree: the slow sway at the start then redraws only when it has moved enough to see)
        const key = [pose.yaw, pose.tilt, pose.roll].map((v) => v.toFixed(3)).join(",") + "|" +
          [pose.scale, pose.px, pose.py, pose.pz, pose.depth].map((v) => v.toFixed(4)).join(",") +
          `|${pose.cx.toFixed(1)},${pose.cy.toFixed(1)},${w},${h}|${dotShow.toFixed(3)},${dotVer},${xr.toFixed(3)}`;
        if (key !== drawnKey || !drawnBox) {
          drawnKey = key;
          drawnBox = screenBoxFor(pose);
          // where each of the screen's dots is on the page, for the pointer to find them
          const proj = poseProjector(pose);
          for (let i = 0; i < D.length; i++) {
            const q = proj(D[i]);
            dotXY[i * 2] = q.x;
            dotXY[i * 2 + 1] = q.y;
          }
          if (stage) {
            stage.setXray(xr);
            stage.paintDots(dotLit, dotShow, dotVer);
            stage.render(pose, w, h, dpr);
          }
        }
        sb = drawnBox;
        // the hidden buttons follow the drawn ones; they only work once it's zoomed right in on the screen
        const pb = poseProjector(pose);
        CAMERA_BUTTONS.forEach((b, i) => {
          const el = camBtnEls.current[i];
          if (!el) return;
          const live = on > 0.97;
          const c = pb({ x: b.x, y: b.y, z: 191 }), e = pb({ x: b.x + b.r, y: b.y, z: 191 });
          const d = Math.max(24, Math.abs(e.x - c.x) * 2);
          const style = live ? `translate3d(${(c.x - d / 2).toFixed(1)}px,${(c.y - d / 2).toFixed(1)}px,0)|${d.toFixed(1)}` : "off";
          if (el.dataset.at === style) return;
          el.dataset.at = style;
          el.style.display = live ? "block" : "none";
          if (live) { el.style.transform = style.split("|")[0]; el.style.width = el.style.height = `${d.toFixed(1)}px`; }
        });
      }
      if (sb && on > 0.001) {
        // lay the pages over the screen's four corners. Once the screen sits square on (within half a pixel),
        // drop the stretch so the writing stays perfectly sharp
        const x = Math.round(sb.x), y = Math.round(sb.y), bw = Math.round(sb.w), bh = Math.round(sb.h);
        const square = [[x, y], [x + bw, y], [x + bw, y + bh], [x, y + bh]].every(([cx, cy], i) => Math.abs(sb!.q[i].x - cx) < 0.5 && Math.abs(sb!.q[i].y - cy) < 0.5);
        const tf = square ? "none" : quadTransform(bw, bh, sb.q, x, y);
        const key = `${x},${y},${bw},${bh}|${tf}`;
        if (key !== boxKey) {
          boxKey = key;
          scr.style.left = `${x}px`;
          scr.style.top = `${y}px`;
          scr.style.width = `${bw}px`;
          scr.style.height = `${bh}px`;
          scr.style.transformOrigin = "0 0";
          scr.style.transform = tf;
        }
        scr.style.opacity = String(on);
        scr.style.visibility = "visible";
        scr.style.pointerEvents = on > 0.95 ? "auto" : "none";
      } else if (scr.style.visibility !== "hidden") {
        scr.style.visibility = "hidden";
        scr.style.pointerEvents = "none";
      }
      // slide the pages along
      const slide = `translate3d(calc(${(-tv * 100).toFixed(2)}% + ${dragPx.toFixed(1)}px),0,0)`;
      if (track.style.transform !== slide) track.style.transform = slide;
      const showing = clamp(Math.round(tv), 0, n - 1);
      if (showing !== page) {
        page = showing;
        // only the page that's showing can be clicked or reached with Tab
        screenPageEls.current.forEach((el, i) => {
          if (!el) return;
          el.inert = i !== page;
          el.setAttribute("aria-hidden", String(i !== page));
        });
        screenDotEls.current.forEach((el, i) => {
          if (!el) return;
          el.setAttribute("aria-current", String(i === page));
          el.style.background = i === page ? `rgb(${SCREEN_INK})` : `rgba(${SCREEN_INK},.2)`;
          el.style.width = i === page ? "18px" : "6px";
        });
      }
      // the marker circle on "who am i": drawn while that page is up on the screen, rubbed out when it isn't
      const circleOn = on > 0.95 && page === 0 && Math.abs(tv) < 0.3;
      if (circleOn !== circled) {
        circled = circleOn;
        scr.querySelectorAll(".marker").forEach((el) => el.classList.toggle("drawn", circleOn));
      }
      if (hint) hint.style.opacity = String(1 - smooth(0, 0.03, ps));
      // the x-ray switch is there while you can see the whole camera, and goes as it zooms in on the screen
      if (xrayBtn) {
        const o = 1 - smooth(0.25, 0.5, f);
        xrayBtn.style.opacity = String(o);
        xrayBtn.style.pointerEvents = o > 0.5 ? "auto" : "none";
        xrayBtn.style.visibility = o < 0.01 ? "hidden" : "visible";
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", size);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("wheel", onInput);
      window.removeEventListener("touchstart", onInput);
      ACTIVE_EVENTS.forEach((ev) => window.removeEventListener(ev, onActive));
      window.removeEventListener("keydown", onKey);
      cv.removeEventListener("pointerdown", onDown);
      scr.removeEventListener("pointerdown", onScrDown);
      scr.removeEventListener("pointermove", onScrMove);
      scr.removeEventListener("pointerup", onScrUp);
      scr.removeEventListener("pointercancel", onScrUp);
      scr.removeEventListener("click", onScrClick, true);
      stage?.dispose();
    };
  }, []);

  // sizes for the writing on the camera's screen: they grow with the screen (cqmin = 1% of its shorter side)
  const scrTitle: CSSProperties = { fontSize: "clamp(1.35rem, 7cqmin, 3.75rem)" };
  const scrText: CSSProperties = { fontSize: "clamp(0.8rem, 2.5cqmin, 1.3rem)" };
  const scrSmall: CSSProperties = { fontSize: "clamp(0.7rem, 1.9cqmin, 1rem)" };
  const scrPad: CSSProperties = { padding: "clamp(14px, 5cqmin, 48px)", paddingTop: "clamp(10px, 3cqmin, 28px)" };

  return (
    <main className="relative" style={{ background: `rgb(${PAGE_BG})`, color: `rgb(${PAGE_INK})` }}>

      {/* the page's main heading: screen readers and Google read it, it isn't shown */}
      <h1 className="sr-only">Ethan Wang: photography, and a bit about me</h1>


      <style>{INTRO_CSS + LENIS_CSS + MARKER_CSS + CONTACT_CSS + BG_CSS}</style>

      {/* The camera. Scrolling through this tall block turns it round and zooms in on its back
          screen. Then the screen's pages slide past: who am i, photos, videos, projects and contact
          (edit ABOUT_TITLE, ABOUT_TEXT, ABOUT_SECTIONS, HOME_ALBUMS, HOME_VIDEO, HOME_PROJECTS and CONTACT_TEXT at the top). */}
      <section ref={camRef} className="relative -mt-16" style={{ height: CAMERA_HEIGHT }}>
        <div className="sticky top-0 z-10 h-dvh w-full overflow-hidden">
          {/* your W logo in dots, behind the camera */}
          <LogoDots />
          <canvas key="camera-3d" ref={camCanvasRef} role="img" aria-label="A 3D model of my camera. Drag to turn it." className="absolute inset-0 h-full w-full" style={{ touchAction: "pan-y" }} />

          {/* the hidden camera buttons: invisible until you press one (an easter egg) */}
          {CAMERA_BUTTONS.map((b, i) =>
            b.go ? (
              <Link key={b.name} href={b.go} ref={(el) => { camBtnEls.current[i] = el; }} aria-label={`the camera's ${b.name} button`} draggable={false}
                className="cam-btn absolute left-0 top-0 z-10 rounded-full" style={{ display: "none" }} />
            ) : (
              <button key={b.name} type="button" ref={(el) => { camBtnEls.current[i] = el; }} aria-label={`the camera's ${b.name} button`}
                onClick={() => setMenuOpen(true)} className="cam-btn absolute left-0 top-0 z-10 rounded-full" style={{ display: "none" }} />
            ),
          )}

          {/* the camera's back screen: laid exactly over the screen in the drawing once it's zoomed in */}
          <div
            ref={screenRef}
            role="region"
            aria-roledescription="carousel"
            aria-label="the camera's screen"
            data-camera-screen
            className="scr-light absolute flex select-none flex-col overflow-hidden rounded-[2px] text-white"
            style={{
              left: 0, top: 0, width: 0, height: 0, opacity: 0, visibility: "hidden",
              containerType: "size", touchAction: "pan-y",
              background: SCREEN_BG,
            }}
          >
            {/* the bar along the top, like a camera's screen: the battery, plus the settings of whichever album preview
                you're hovering (focal length, f-number, shutter, ISO, read from that photo) */}
            <div className="flex shrink-0 items-center justify-end font-mono text-neutral-400" style={{ ...scrSmall, padding: "clamp(8px, 2.4cqmin, 20px) clamp(14px, 5cqmin, 48px) 0" }}>
              {/* a fixed height, so the settings fading in never push the page down */}
              <span className="flex h-[1.4em] items-center gap-[1.4em] overflow-hidden leading-none">
                <span className="flex items-center gap-[1.4em] whitespace-nowrap transition-opacity duration-300" style={{ opacity: shotInfo && shotInfo.length ? 1 : 0 }} aria-hidden={!shotInfo?.length}>
                  {(shotInfo || []).map((p, i) => <span key={i}>{p}</span>)}
                </span>
                {/* the visitor's battery: the percentage (if their browser shares it), and the icon filled to match.
                    It turns red at 20% or less, and shows a lightning bolt while charging */}
                <span className="flex items-center gap-[0.5em]" aria-label={battery ? `battery ${Math.round(battery.level * 100)}%${battery.charging ? ", charging" : ""}` : undefined}>
                  {battery && <span aria-hidden="true">{Math.round(battery.level * 100)}%</span>}
                  <svg viewBox="0 0 26 12" className="h-[1em] w-auto" aria-hidden="true">
                    <rect x="0.5" y="0.5" width="22" height="11" rx="2" fill="none" stroke="currentColor" />
                    <rect x="23" y="3.5" width="2.5" height="5" rx="1" fill="currentColor" />
                    <rect
                      x="2.5" y="2.5" height="7" rx="1"
                      width={(18 * clamp(battery ? battery.level : 1, 0.06, 1)).toFixed(2)}
                      fill={battery && battery.level <= 0.2 && !battery.charging ? "rgb(230,70,70)" : "currentColor"}
                    />
                    {battery?.charging && <path d="M12.5 1.8 8.6 6.6h3l-1.2 3.6 4-4.9h-3z" fill={SCREEN_BG} />}
                  </svg>
                </span>
              </span>
            </div>

            {/* the pages, side by side; the strip slides along to show one at a time */}
            <div className="relative min-h-0 flex-1 overflow-hidden">
              <div ref={screenTrackRef} className="flex h-full will-change-transform">
                {/* who am i */}
                <div ref={(el) => { screenPageEls.current[pageNo("who am i")] = el; }} role="group" aria-roledescription="slide" aria-label={`${pageNo("who am i") + 1} of ${SCREEN_PAGES.length}: who am i`} className="flex h-full w-full shrink-0 flex-col overflow-hidden" style={scrPad}>
                  <h2 className="font-bold leading-[1.02] tracking-tight" style={scrTitle}>{ABOUT_TITLE}</h2>
                  <div className="mt-[0.6em] space-y-[0.3em] leading-snug text-neutral-300" style={scrText}>
                    {ABOUT_TEXT.map((paragraph, i) => {
                      // colour ABOUT_CIRCLE (the first time it comes up) blue and circle it in blue, like with a marker
                      const at = ABOUT_CIRCLE ? paragraph.indexOf(ABOUT_CIRCLE) : -1;
                      if (at < 0) return <p key={i}>{paragraph}</p>;
                      return (
                        <p key={i}>
                          {paragraph.slice(0, at)}
                          <span className="marker" style={{ color: `rgb(${MARKER_BLUE})` }}>
                            {ABOUT_CIRCLE}
                            {/* a loop drawn in one stroke that runs a little past where it started, like a real marker */}
                            <svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true">
                              <path
                                d="M 22 7 C 48 -1, 90 1, 96 17 C 101 31, 66 39, 42 37.5 C 16 36, 1 28, 5 16 C 8 7, 28 2.5, 58 4.5"
                                pathLength={1}
                                fill="none"
                                stroke={`rgb(${MARKER_BLUE})`}
                                strokeWidth={2.4}
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                vectorEffect="non-scaling-stroke"
                              />
                            </svg>
                          </span>
                          {paragraph.slice(at + ABOUT_CIRCLE.length)}
                        </p>
                      );
                    })}
                  </div>
                  {/* the sections, in two columns (left one filled first) */}
                  <div className="grid min-h-0 flex-1 grid-cols-2 content-start gap-x-[2.6em] pt-[1.6em]" style={{ fontSize: "clamp(0.7rem, 2.55cqmin, 1.3rem)" }}>
                    {(["left", "right"] as const).map((side) => ABOUT_SECTIONS.filter((row) => row.side === side)).map((rows, c) => (
                      <div key={c} className="flex min-w-0 flex-col gap-[1.3em] sm:gap-[2em]">
                        {rows.map((row, i) => (
                          <section key={i}>
                            <h3 className="border-b border-white/15 pb-[0.3em] font-semibold text-white">{row.title}</h3>
                            <p className="mt-[0.5em] leading-snug text-neutral-400">{row.text}</p>
                            {row.points && (
                              <ul className="mt-[0.4em] list-disc space-y-[0.2em] pl-[1.2em] leading-snug text-neutral-400 marker:text-neutral-400">
                                {row.points.map((pt) => <li key={pt}>{pt}</li>)}
                              </ul>
                            )}
                          </section>
                        ))}
                      </div>
                    ))}
                  </div>
                  {/* the résumé button, bottom left like the other pages */}
                  <div className="flex flex-wrap gap-3 pt-[1em]">
                    <InkLink href="/resume" label="résumé" />
                  </div>
                </div>

                {/* photos */}
                <div ref={(el) => { screenPageEls.current[pageNo("photos")] = el; }} role="group" aria-roledescription="slide" aria-label={`${pageNo("photos") + 1} of ${SCREEN_PAGES.length}: photos`} className="flex h-full w-full shrink-0 flex-col overflow-hidden" style={scrPad}>
                  <h2 className="font-bold leading-[1.02] tracking-tight" style={scrTitle}>photos</h2>
                  <p className="mt-[0.5em] text-neutral-400" style={scrText}>
                    {albums.length > 0 ? `${albums.length} albums so far! the latest few:` : "albums from my camera roll."}
                  </p>
                  {/* three albums side by side on computers; on phones only the first two, so they aren't too thin */}
                  <div className="mt-[1em] grid min-h-0 flex-1 grid-cols-2 gap-[clamp(8px,2cqmin,20px)] sm:grid-cols-3">
                    {featured.map((a, i) => (
                      <Link
                        key={a.id}
                        href={`/photos/${encodeURIComponent(a.id)}`}
                        draggable={false}
                        onMouseEnter={() => hoverShot(a.id, HOME_COVERS[a.id]?.photo ?? decodeURIComponent(a.cover.split("/").pop() || ""))}
                        onMouseLeave={leaveShot}
                        onFocus={() => hoverShot(a.id, HOME_COVERS[a.id]?.photo ?? decodeURIComponent(a.cover.split("/").pop() || ""))}
                        onBlur={leaveShot}
                        className={`group relative min-h-0 ${i === 2 ? "hidden sm:block" : "block"} overflow-hidden rounded-[3px] bg-neutral-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white`}>
                        {(HOME_COVERS[a.id] || a.cover) && (
                          <Image
                            src={HOME_COVERS[a.id] ? `/photos/${encodeURIComponent(a.id)}/${encodeURIComponent(HOME_COVERS[a.id].photo)}` : a.cover}
                            alt={`${a.title}: album cover`}
                            fill
                            sizes="(min-width: 768px) 28vw, 30vw"
                            draggable={false}
                            className="object-cover transition duration-700 group-hover:scale-[1.04]"
                            style={{ objectPosition: HOME_COVERS[a.id]?.focus || "50% 50%" }}
                          />
                        )}
                        <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-[0.7em] pb-[0.5em] pt-[2em] font-semibold" style={{ ...scrSmall, color: "#fff", textShadow: "0 1px 3px rgba(0,0,0,.45)" }}>{a.id}</span>
                      </Link>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-3 pt-[1em]">
                    <InkLink href="/photos" label="see all photos" />
                  </div>
                </div>

                {/* videos (hidden while SHOW_VIDEOS is false) */}
                {SHOW_VIDEOS && <div ref={(el) => { screenPageEls.current[pageNo("videos")] = el; }} role="group" aria-roledescription="slide" aria-label={`${pageNo("videos") + 1} of ${SCREEN_PAGES.length}: videos`} className="flex h-full w-full shrink-0 flex-col overflow-hidden" style={scrPad}>
                  <h2 className="font-bold leading-[1.02] tracking-tight" style={scrTitle}>videos</h2>
                  <p className="mt-[0.5em] text-neutral-400" style={scrText}>{HOME_VIDEO.caption}</p>
                  <div className="relative mt-[1em] min-h-0 flex-1 overflow-hidden rounded-[3px] bg-neutral-900">
                    {HOME_VIDEO.src ? (
                      <video className="h-full w-full object-cover" src={HOME_VIDEO.src} poster={HOME_VIDEO.poster || undefined} controls playsInline preload="metadata" />
                    ) : (
                      <>
                        {/* the play button, until there's a video */}
                        <div className="absolute inset-0 flex items-center justify-center">
                          <span className="flex h-[clamp(40px,12cqmin,80px)] w-[clamp(40px,12cqmin,80px)] items-center justify-center rounded-full border border-white/25 bg-white/5">
                            <svg viewBox="0 0 24 24" className="ml-[8%] h-[40%] w-[40%] text-white/70" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" /></svg>
                          </span>
                        </div>
                        <p className="absolute bottom-[0.8em] left-[1em] font-semibold" style={scrText}>{HOME_VIDEO.title}</p>
                      </>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-3 pt-[1em]">
                    <InkLink href="/videos" label="see videos" />
                  </div>
                </div>}

                {/* projects */}
                <div ref={(el) => { screenPageEls.current[pageNo("projects")] = el; }} role="group" aria-roledescription="slide" aria-label={`${pageNo("projects") + 1} of ${SCREEN_PAGES.length}: projects`} className="flex h-full w-full shrink-0 flex-col overflow-hidden" style={scrPad}>
                  <h2 className="font-bold leading-[1.02] tracking-tight" style={scrTitle}>projects</h2>
                  {HOME_PROJECTS.length === 0 ? (
                    <p className="mt-[0.5em] text-neutral-400" style={scrText}>coming soon</p>
                  ) : (
                    <ul className="mt-[1em] min-h-0 flex-1 divide-y divide-white/10 overflow-hidden border-t border-white/10" style={scrText}>
                      {HOME_PROJECTS.map((pj, i) => (
                        <li key={i}>
                          <Link href={pj.href} draggable={false} className="group flex items-baseline gap-[1em] py-[0.7em]">
                            <span className="w-[5em] shrink-0 font-medium text-neutral-300" style={scrSmall}>{pj.date}</span>
                            <span className="min-w-0 flex-1">
                              <span className="block font-semibold">{pj.title}</span>
                              <span className="mt-[0.1em] block text-neutral-400">{pj.text}</span>
                            </span>
                            <span className="text-neutral-500 transition group-hover:translate-x-1 group-hover:text-white" aria-hidden="true">&rarr;</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                  <div className="mt-auto flex flex-wrap gap-3 pt-[1em]">
                    <InkLink href="/projects" label="see projects" />
                  </div>
                </div>

                {/* contact */}
                <div ref={(el) => { screenPageEls.current[pageNo("contact")] = el; }} role="group" aria-roledescription="slide" aria-label={`${pageNo("contact") + 1} of ${SCREEN_PAGES.length}: contact`} className="flex h-full w-full shrink-0 flex-col overflow-hidden" style={scrPad}>
                  {/* on computers: the title, words and button on the left, the details down the right.
                      On phones it's all one column, with the button at the bottom */}
                  <div className="grid min-h-0 flex-1 grid-cols-1 grid-rows-[auto_1fr_auto] md:grid-cols-[1fr_1fr] md:grid-rows-[1fr_auto] md:gap-x-[4em]">
                    <div className="flex min-h-0 flex-col md:col-start-1 md:row-start-1">
                      <h2 className="font-bold leading-[1.02] tracking-tight" style={scrTitle}>{CONTACT_TITLE}</h2>
                      <p className="mt-[0.6em] text-balance leading-snug text-neutral-300" style={{ fontSize: "clamp(1rem, 4cqmin, 2.15rem)" }}>{CONTACT_TEXT}</p>
                      <LiveStatus />
                      <ShutterPad />
                    </div>
                    {/* each detail: a small grey line saying what it is, with the answer underneath in normal writing.
                        They sit together in the middle of the right side */}
                    <dl className="my-[1.2em] flex min-h-0 flex-col justify-center gap-[1.25em] md:col-start-2 md:row-span-2 md:row-start-1 md:my-0" style={{ fontSize: "clamp(0.95rem, 3.6cqmin, 2rem)" }}>
                      {CONTACT_MORE.map((row, i) => (
                        <div key={i}>
                          <dt className="text-[0.62em]" style={{ color: `rgba(${SCREEN_INK},.6)` }}>{row.title}</dt>
                          <dd className="mt-[0.2em] leading-snug text-white">
                            {row.links
                              ? row.links.map((l, j) => (
                                  <span key={l.href}>
                                    {j > 0 && ", "}
                                    <a href={l.href} target="_blank" rel="noopener noreferrer" draggable={false} className="underline decoration-white/30 underline-offset-4 transition-colors hover:text-white hover:decoration-white">{l.label}</a>
                                  </span>
                                ))
                              : row.text}
                          </dd>
                        </div>
                      ))}
                    </dl>
                    <div className="flex flex-wrap items-end gap-3 md:col-start-1 md:row-start-2">
                      <InkLink href="/contact" label="contact me" />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* the dots: which page you're on; tap one to go there */}
            <div className="flex shrink-0 items-center justify-center gap-2" style={{ padding: "0 0 clamp(8px, 2.4cqmin, 20px)" }}>
              {SCREEN_PAGES.map((name, i) => (
                <button
                  key={name}
                  ref={(el) => { screenDotEls.current[i] = el; }}
                  type="button"
                  aria-label={`show ${name}`}
                  onClick={() => goToPageRef.current(i)}
                  className="relative h-1.5 rounded-full transition-all duration-300 before:absolute before:-inset-3 before:content-['']"
                  style={{ width: 6, background: `rgba(${SCREEN_INK},.2)` }}
                />
              ))}
            </div>
          </div>

          {/* the x-ray switch: see inside the body and the lens */}
          <button
            ref={xrayBtnRef}
            type="button"
            role="switch"
            aria-checked={xray}
            onClick={() => { xrayRef.current = !xrayRef.current; setXray(xrayRef.current); }}
            className="absolute bottom-7 right-5 flex items-center gap-3 rounded-full px-3 py-2 text-sm lowercase text-neutral-800 sm:right-[5%]"
          >
            x-ray
            <span className="relative block h-5 w-9 rounded-full transition-colors duration-300" style={{ background: xray ? `rgb(${BLUE})` : "rgba(0,0,0,.18)" }}>
              <span className="absolute left-0.5 top-0.5 block h-4 w-4 rounded-full bg-white shadow transition-transform duration-300" style={{ transform: xray ? "translateX(16px)" : "none" }} />
            </span>
          </button>

          <div ref={camHintRef} className="pointer-events-none absolute bottom-8 left-1/2 -translate-x-1/2 whitespace-nowrap text-sm lowercase text-neutral-800">
            drag to turn/scroll
          </div>
        </div>
      </section>

      {/* plain one-line footer: grey monospace, lowercase, links with a faint underline */}
      {/* what the camera's menu button pops up: a picture of me. click anywhere or press escape to close it */}
      {menuOpen && (
        <div role="dialog" aria-modal="true" aria-label="a picture of me" className="menu-back fixed inset-0 z-[70] flex items-center justify-center bg-black/40 p-6"
          onClick={() => setMenuOpen(false)} onKeyDown={(e) => { if (e.key === "Escape") setMenuOpen(false); }}>
          <figure className="menu-card w-[min(78vw,320px)]" onClick={(e) => e.stopPropagation()}>
            {/* a plain polaroid: square corners, an even white border with a deeper strip at the bottom for the caption */}
            <div className="bg-white px-3 pb-3 pt-3 shadow-[0_1px_2px_rgba(0,0,0,.25),0_18px_40px_-12px_rgba(0,0,0,.5)]">
              <div className="relative aspect-[4/5] w-full overflow-hidden bg-neutral-200">
                {menuPhotoOk ? (
                  <Image src={MENU_PHOTO} alt="ethan" fill sizes="320px" className="object-cover" onError={() => setMenuPhotoOk(false)} />
                ) : (
                  <p className="absolute inset-0 flex items-center justify-center p-6 text-center text-sm text-neutral-800">add a photo of you at public/ethan.jpg</p>
                )}
              </div>
              <figcaption className="pb-2 pt-4 text-base font-medium text-neutral-900">{MENU_CAPTION}</figcaption>
            </div>
            <button type="button" autoFocus onClick={() => setMenuOpen(false)} className="mx-auto mt-4 block text-sm text-white/90 underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-none">
              close
            </button>
          </figure>
        </div>
      )}

      <footer className="flex flex-wrap items-center justify-center gap-x-8 gap-y-2 px-6 py-6 font-mono text-sm lowercase text-neutral-800">
        <span>© 2026 ethan wang</span>
        <LastUpdated />
        {/* your resume page (app/resume/page.tsx) */}
        <Link href="/resume" className="border-b border-neutral-300 transition-colors hover:border-neutral-500 hover:text-neutral-800">résumé</Link>
        <Link href="/contact" className="border-b border-neutral-300 transition-colors hover:border-neutral-500 hover:text-neutral-800">contact me</Link>
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          className="border-b border-neutral-300 lowercase transition-colors hover:border-neutral-500 hover:text-neutral-800"
        >
          back to top
        </button>
      </footer>
    </main>
  );
}