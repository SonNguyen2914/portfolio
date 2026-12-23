import type { Metadata, Viewport } from "next";
// Fonts are bundled npm files (geist, fontsource): no request to a font
// host at build time or in the browser.
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import localFont from "next/font/local";
import "./globals.css";

/* THE SERIF OF EVERY HEADING, loaded the way the two Geist faces are: fetched
   with the page (a preload) and given a stand-in cut to its measure. As a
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
  variable: "--font-newsreader", adjustFontFallback: "Times New Roman",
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
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable} ${Newsreader.variable}`}>
      <body>
        <a className="skip" href="#main">Skip to the content</a>
        {children}
      </body>
    </html>
  );
}
