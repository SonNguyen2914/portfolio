# The site's font files

Each file is its makers' own variable font with the part the pages never use
cut away (`tools/cut-fonts.py`, fonttools). All four faces are under the SIL
Open Font License 1.1; the licence texts are beside the files.

| File | Cut from | What was cut | What the pages set |
|---|---|---|---|
| `geist-latin-400-600.woff2` | `geist` 1.9.2, Geist-Variable | weight 100-900 to 400-600; Cyrillic and box-drawing left out | text at 400, 500, 600 |
| `geist-mono-latin-400-600.woff2` | `geist` 1.9.2, GeistMono-Variable | the same | labels at 400, 500, 600 |
| `newsreader-latin-opsz-400-420.woff2` | `@fontsource-variable/newsreader` 5.3.1, latin, optical-size file | weight 200-800 to 400-420; the optical-size axis kept whole | headings at 400 and 420 |
| `public/fonts/archivo-*-w700-800-wd72-90.woff2` | `@fontsource-variable/archivo` 5.3.1, latin and latin-ext, width files | weight 100-900 to 700-800, width 62-125 to 72-90 | Trivela's first screen: 700 at width 90, 800 at width 72 |

A piece of text set at a weight or width outside its file's range is drawn in
a false bold, a false light or the wrong width. Widen the range in the script
and cut again before using a new weight.

The two faces loaded through `next/font` have stand-in faces of our own in
`app/globals.css` (`Newsreader Standin`, `Geist Standin`), sized by measuring
the pages' headings and text, so a first screen keeps its lines when the
real faces arrive.
