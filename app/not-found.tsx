// app/not-found.tsx  (the page people see when a link is broken or mistyped: Next.js finds it by this file name)
import type { Metadata } from "next";
import Link from "next/link";

// ---- edit these ----
const NOT_FOUND_TITLE = "out of focus";
const NOT_FOUND_TEXT = "this page doesn't exist, or it moved. try one of these instead:";
const NOT_FOUND_LINKS = [
  { href: "/", label: "home" },
  { href: "/photos", label: "photos" },
  { href: "/contact", label: "contact" },
];
const BLUE = "#2f6fde"; // the links (same blue as the rest of the site)

export const metadata: Metadata = { title: "page not found", robots: { index: false } };

const CSS = `
html, body { background-color: #ffffff !important; }
/* the title starts blurry and sharpens, like a lens finding focus */
@keyframes nf-focus { from { filter: blur(10px); opacity: .4; } }
.nf-title { animation: nf-focus 1.1s cubic-bezier(.22,1,.36,1) .15s backwards; }
.nf-link { color: ${BLUE}; position: relative; text-decoration: none; }
.nf-link svg { position: absolute; left: 0; bottom: -.4em; width: 100%; height: .5em; overflow: visible; }
.nf-link path { stroke-dasharray: 1; stroke-dashoffset: 0; }
.nf-link:hover path, .nf-link:focus-visible path { animation: nf-draw .6s cubic-bezier(.65,0,.35,1); }
@keyframes nf-draw { from { stroke-dashoffset: 1; } }
@media (prefers-reduced-motion: reduce) { .nf-title, .nf-link path { animation: none !important; } }
`;

export default function NotFound() {
  return (
    <main className="flex min-h-[calc(100dvh-4rem)] items-center bg-white px-6 text-neutral-900">
      <style>{CSS}</style>
      <div className="mx-auto w-full max-w-2xl pb-16">
        <p className="font-mono text-sm text-neutral-500">404</p>
        <h1 className="nf-title mt-2 text-5xl font-bold tracking-tight sm:text-7xl">{NOT_FOUND_TITLE}</h1>
        <p className="mt-5 text-lg text-neutral-600 sm:text-xl">{NOT_FOUND_TEXT}</p>
        <ul className="mt-8 flex flex-wrap gap-x-8 gap-y-4 text-lg font-medium sm:text-xl">
          {NOT_FOUND_LINKS.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className="nf-link inline-block py-2">
                <span className="relative">
                  {l.label}
                  <svg viewBox="0 0 100 12" preserveAspectRatio="none" aria-hidden="true">
                    <path d="M1 7 C 18 4, 34 9, 52 6 S 86 4, 99 6.5" pathLength={1} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                  </svg>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
