import type { Metadata, Viewport } from "next";
// Fonts are bundled npm files (geist, fontsource): no request to a font
// host at build time or in the browser.
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "@fontsource-variable/newsreader/opsz.css";
import "./globals.css";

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
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body>
        <a className="skip" href="#main">Skip to the content</a>
        {children}
      </body>
    </html>
  );
}
