# Design

Since 2026-11-19 Creative Arts Knowledge uses the shared Reader shell (see `READER.md`): the `--rs-*`
tokens in `app/reader-shell.css` (light and dark, WCAG 2.2 AA), 44px targets, one h1 per page and a
forced-colors fallback. The earlier field-notebook look (Playfair Display + Space Mono with no Thai
glyphs, 10–11px uppercase labels, 16px nav targets, a full-screen hero artwork on phones) is retired.

## Identity (2026-12-11): an artist's studio

**In one line:** a gallery wall (warm plaster in light mode, off-black in dark mode) with large serif headings, a paint swatch of its own on every post and
field, and a brush stroke under the main headings.

- **Fonts** (all via `app/fonts.ts`): DM Serif Display for Latin headings and Noto Serif Thai (600) for Thai headings
  (`--art-serif`; `font-synthesis: none`, so the one-weight display face is never faked bold); Noto Sans Thai sets body
  text in both scripts (`--rs-font`). Geist is gone.
- **Palette** (a gallery wall in both colour schemes, following the reader's system setting; `app/globals.css`
  re-points the shell's `--rs-*` tokens, the shell file stays a byte-for-byte copy). Light: warm plaster wall
  `#f6f1e8` / white canvas cards `#fffdf8`: text `#1c1a18` 15.4 / 17.1; muted `#5e574e` 6.3 / 7.0; links and button
  burnt orange `#a83a12` 5.7 / 6.3, white text on the button 6.4; tags `#4a443d` on `#e9e1d3` 7.4; focus ring
  `#8a4b00` 6.0 / 6.7; control edges `#857c70` 3.6 / 4.0; the paints are deeper (3.8:1 or more on cards).
  Dark: off-black wall `#141312` / card `#1e1c1a`:
  text `#f3efe8` 16.2 / 14.8; muted `#b4ada2` 8.3 / 7.6; links and button cadmium orange `#ff9466` 8.6 / 7.8, with
  `#141312` text on the button 8.6; tags `#ddd6cb` on `#2b2825` 10.2; focus ring yellow ochre `#ffd166` 12.9 / 11.8;
  control edges `#8a8378` 5.0 / 4.5. A soft spotlight at the top of the page lifts the wall to at most `#242220`
  (text 13.8, muted 7.1, links 7.3).
- **Paint swatches:** eight paints (cadmium red, viridian, yellow ochre, ultramarine, burnt sienna, cobalt violet,
  cerulean, rose madder) given to list items in turn: a dab on top of each card and a painted stroke down the left of
  each row. A field with no articles shows only the outline of its swatch. Decorative; each is 3.9:1 or more on cards.
- **Signature:** a dry-brush stroke (an SVG mask, so it takes any colour) under the page title (orange) and under
  section headings (ochre). The newest post on the home page hangs as a framed canvas. Cards are flat canvases: no
  hairline border, no soft shadow. Forced colours hide the decorations and keep plain borders.

- **Language:** the content is Thai, so the site is Thai-first: `<html lang="th">`, Thai headings and
  labels, and the shell's Thai line height.
- `/` — eyebrow, h1 and lede; on desktop the newest post sits beside them as a card (title, date, summary).
  Then the next three posts, and the eight fields as cards with their article count (a post belongs to a field
  when its tag is the field's name). Empty states for both, and no fixed counts.
- `/posts/` — every post, newest first, with tag chips (`?tag=`) and a result count.
- `/posts/<slug>/` and `/arts/<id>/` — article header, the MDX body in `Prose` (a leading `# Title` is
  dropped, later h1s become h2s, tables scroll in `TableScroll`), previous / next.
- `/categories/` — the field cards with their article counts. A field with no articles says "ยังไม่มีบทความ"
  and is not a link. `/about/` — an about page with real contact routes only.
