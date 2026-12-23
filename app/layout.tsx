import type { Metadata, Viewport } from "next";
// Fonts are files in this repository (app/fonts, public/fonts), cut from the
// geist and fontsource packages' files: no request to a font host at build
// time or in the browser.
import localFont from "next/font/local";
import "./globals.css";
import HashHistory from "./HashHistory";

/* THE TEXT FACE AND THE MONO, Geist and Geist Mono, loaded as the `geist`
   package loads them (same options, same CSS variable names) but from files
   cut to what the pages use (12-23): the weight axis 100-900 down to 400-600
   (text here is set at 400, 500 and 600), and the alphabets this site never
   sets left out (Cyrillic, box-drawing and a few symbol blocks; Latin with
   its accents, Greek, arrows, maths and punctuation all kept, with every
   OpenType feature). 69 KB + 71 KB became 39 KB + 38 KB. Ascent, descent
   and average width are unchanged.
   A weight outside 400-600 would be drawn in a false bold or false light:
   run fontuse.mjs after a type change and widen the cut first. */
// its stand-in is ours too ("Geist Standin", globals.css): next's ran 3.5% wide of the running text
const GeistSans = localFont({ src: "./fonts/geist-latin-400-600.woff2", variable: "--font-geist-sans", weight: "400 600", adjustFontFallback: false, fallback: ["Geist Standin"] });
const GeistMono = localFont({
  src: "./fonts/geist-mono-latin-400-600.woff2", variable: "--font-geist-mono", weight: "400 600", adjustFontFallback: false,
  fallback: ["ui-monospace", "SFMono-Regular", "Roboto Mono", "Menlo", "Monaco", "Liberation Mono", "DejaVu Sans Mono", "Courier New", "monospace"],
});

/* THE SERIF OF EVERY HEADING, loaded the way the two Geist faces are: fetched
   with the page (a preload) and given a stand-in cut to its measure. THE
   STAND-IN IS OURS ("Newsreader Standin", globals.css), not the one next
   makes: next sizes it from the font's text cut, and this site sets the
   face only large, at its display cut, where it runs 10% wider; with next's
   stand-in the first heading of a project page changed its number of lines
   when the type arrived (measured 12-23). As a
   plain style-sheet import it was only asked for once the page had been
   laid out, so on a slow line the first heading stood in Times for a second
   and a half and then changed size under the reader, moving the list below
   it (measured 12-22). Same file as before: the Latin cut of the variable
   face with its optical-size axis.

   CUT TO THE WEIGHTS THE PAGES USE (12-23). Every heading is set at 400 or
   420, so the file here is the package's file with its weight axis cut
   from 200-800 down to 400-420 (fonttools' instancer; every glyph and the
   whole optical-size axis kept): 132 KB became 78 KB. Laid over the
   original the letters coincide; a whole heading's width differs by about
   a tenth of a pixel (rounding in the cut), text at 400 not at all. A
   heading set at any other weight would be drawn in a false bold: widen
   the cut first (tools/notes: design-phase0/portfolio ledger, 12-23). */
const Newsreader = localFont({
  src: "./fonts/newsreader-latin-opsz-400-420.woff2",
  weight: "400 420", style: "normal", display: "swap",
  variable: "--font-newsreader", adjustFontFallback: false, fallback: ["Newsreader Standin"],
});

const TITLE = "Son Nguyen · software projects";
const DESCRIPTION =
  "Software projects by Son Nguyen, computer science at Cal Poly Pomona: Trivela, a football research site, a concurrent ticketing server and a GPU simulation.";

export const metadata: Metadata = {
  metadataBase: new URL("https://namson.dev"),
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/" },
  // the share picture is app/opengraph-image.png
  openGraph: { title: TITLE, description: DESCRIPTION, url: "/", type: "website", siteName: "Son Nguyen" },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

// the page has one colour way; say so, or some phones darken it themselves
export const viewport: Viewport = { themeColor: "#f3f6f1", colorScheme: "light" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    /* data-scroll-behavior: the page scrolls smoothly to a #link (globals.css), and this tells Next to jump, not glide,
       when it opens another page at its top. Without it the glide ran the length of the page left behind, and iPhone
       Safari gave up part-way: the footer's link to /asteroid opened that page near its foot (12-23). */
    <html lang="en" data-scroll-behavior="smooth" className={`${GeistSans.variable} ${GeistMono.variable} ${Newsreader.variable}`}>
      <body>
        <a className="skip" href="#main">Skip to the content</a>
        {children}
        <HashHistory />
      </body>
    </html>
  );
}
