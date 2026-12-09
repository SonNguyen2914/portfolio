import type { Metadata, Viewport } from "next";
// Fonts are bundled npm files (geist, fontsource): no request to a font
// host at build time or in the browser.
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "@fontsource-variable/newsreader/opsz.css";
import "./globals.css";

const TITLE = "Son Nguyen · software projects";
const DESCRIPTION =
  "Software projects by Son Nguyen, computer science at Cal Poly Pomona: Trivela, a football research site, a concurrent ticketing server, GPU simulation and AI agents.";

export const metadata: Metadata = {
  metadataBase: new URL("https://namson.dev"),
  title: TITLE,
  description: DESCRIPTION,
  openGraph: { title: TITLE, description: DESCRIPTION, url: "/", type: "website", images: ["/work/trivela.webp"] },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

export const viewport: Viewport = { themeColor: "#f4f1ea" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body>
        <a className="skip" href="#work">Skip to the projects</a>
        {children}
      </body>
    </html>
  );
}
