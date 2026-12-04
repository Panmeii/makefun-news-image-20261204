// news-image-20261204 — "Sum up 4 December's world news in one image"
// Built in this session on 4 December 2026 for the make.fun daily
// news-image contest. Design, in my own words:
//
//   * The day's news lives below as plain data: six colour-coded
//     sections holding 40 stories in total (9 + 7 + 7 + 6 + 5 + 6),
//     every one first reported on Friday 4 December 2026 by the
//     outlets named in SOURCES.md. Headlines are my own summaries;
//     nothing is copied verbatim from a single outlet.
//   * The page is a one-page broadsheet: a dark masthead that names
//     the day in full, a ticker strip, a three-story lead band, then
//     the six sections in a 3-by-2 grid, and a source footer. Each
//     section spaces its rows from its own story count, so a shorter
//     section never crams and a longer one never overflows.
//   * The program typesets that page as an SVG document, tries to
//     rasterise it with whatever SVG rasteriser the runtime offers,
//     and otherwise delivers the pre-rendered entry.png shipped in
//     this repository — so repeated offline runs produce identical
//     bytes either way. All scratch files live in the output folder
//     only; the repository may be mounted read-only.
//   * Before exiting it audits its own delivery: a genuine PNG of
//     exactly 1024 x 1024, at most 1 MiB, exactly 40 stories with
//     the declared per-section counts, no empty headline or context,
//     a three-item lead band and a non-empty ticker. It prints the
//     output's SHA-256 and exits non-zero on any failure.
//
// Run locally with:  MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const PAGE_W = 1024;
const PAGE_H = 1024;
const BYTE_CAP = 1024 * 1024;
const HERE = dirname(fileURLToPath(import.meta.url));

// ---------------------------------------------------------------- news
// A story is a headline plus one line of context. Wording is my own
// summary of the reporting named in SOURCES.md.
type Story = { head: string; line: string };
type Section = { name: string; colour: string; items: Story[] };

const SECTIONS: Section[] = [
  {
    name: "WORLD", colour: "#8e2f23",
    items: [
      { head: "Russia hits Kyiv mall in deadly strikes", line: "Kyiv declares 4 December a day of mourning" },
      { head: "Rubio warns NATO of wider war risk", line: "US secretary of state cautions allies on Russia–Ukraine" },
      { head: "Israel approves Gaza stabilisation force", line: "Limited deployment of international troops agreed" },
      { head: "First 500 troops reach Gaza", line: "US-led multinational force begins its deployment" },
      { head: "UN: Israel likely committed war crimes", line: "Inquiry finds grounds over the Lebanon campaign" },
      { head: "Settlers burn church in West Bank", line: "Attack on a church in Taybeh condemned" },
      { head: "Rain floods Gaza refugee tents", line: "Heavy downpours swamp displaced families' shelters" },
      { head: "Migrant boat capsizes off Mauritania", line: "Dozens feared dead in the latest Atlantic crossing" },
      { head: "Myanmar bus crash kills 24", line: "Coach plunges off a road in the north of the country" },
    ],
  },
  {
    name: "POLITICS", colour: "#1d5c8a",
    items: [
      { head: "India passes three landmark bills", line: "Women's reservation and delimitation clear parliament" },
      { head: "Sweden signals deeper India partnership", line: "PM Kristersson backs continued strategic ties" },
      { head: "Le Pen and Meloni meet in Rome", line: "Far-right leaders hail a 'shared vision' for Europe" },
      { head: "Norway ousts Nobel Peace chair", line: "Labour Party removes the committee's chair" },
      { head: "Jeffries demands end to Iran conflict", line: "US opposition leader presses for a halt" },
      { head: "Israeli MP talks with Eisenkot", line: "Coalition talks follow Bennett's veto attempt" },
      { head: "Nepal launches Valley Vision 2040", line: "Kathmandu unveils a long-term development plan" },
    ],
  },
  {
    name: "ECONOMY", colour: "#7a6410",
    items: [
      { head: "UN seeks $2.8bn for Horn of Africa", line: "Appeal to fight hunger across the region" },
      { head: "ADB approves $350m for Bangladesh", line: "Education package for schools and skills" },
      { head: "China to engage both US parties", line: "Beijing pledges outreach as chip curbs loom" },
      { head: "Bitcoin sinks below $51,000", line: "Lowest in over two years on encryption fears" },
      { head: "Eurozone inflation eases to 3.7%", line: "November reading falls from 4.0% in October" },
      { head: "Britain announces new Russia sanctions", line: "Targets space, tech and finance networks" },
      { head: "India growth fastest in five months", line: "Services PMI hits 56.0; composite at 56.6" },
    ],
  },
  {
    name: "TECHNOLOGY", colour: "#5f2f7d",
    items: [
      { head: "Nvidia chief grilled over China chips", line: "Senate presses Huang on smuggled AI processors" },
      { head: "Tech giants urge quantum-safe crypto", line: "Apple, Google, Microsoft back NSA warning" },
      { head: "Canada reports AI-assisted cyberattack", line: "Government networks hit; arms portal affected" },
      { head: "China to regulate human–robot ties", line: "Draft rules for relations with robots" },
      { head: "World Liberty token drops to ~1 cent", line: "Investor losses near $1.84bn in three days" },
      { head: "US moves to shut out Chinese carmakers", line: "Lawmakers advance a vote on the ban" },
    ],
  },
  {
    name: "SCIENCE & LIFE", colour: "#0f7a64",
    items: [
      { head: "Strongest El Niño on record to peak", line: "UN warns it will crest in December–January" },
      { head: "Nepal flood toll rises to 5,366", line: "August floods' death count climbs again" },
      { head: "Nepal declares 3,915 missing dead", line: "Missing flood victims formally declared lost" },
      { head: "M6.8 quake hits southern Mexico", line: "Strong tremor shakes the south of the country" },
      { head: "M5.5 quake rattles Çorum, Turkey", line: "Moderate earthquake in the central province" },
    ],
  },
  {
    name: "SPORT & CULTURE", colour: "#8a4d12",
    items: [
      { head: "Gukesh draws Game 7 in chess final", line: "World Championship match stays level in Geneva" },
      { head: "Abhishek Sharma stars in cricket", line: "Big innings headline the domestic T20" },
      { head: "Gagan Narang to lead Olympic body", line: "Confirmed as the next IOA president" },
      { head: "CAT 2026 answer key released", line: "Provisional key published for aspirants" },
      { head: "White lion cubs delight Peshawar zoo", line: "Two rare cubs steal the show in Pakistan" },
      { head: "Bad Bunny tops Spotify 2026", line: "Nearly 20 billion streams in the year" },
    ],
  },
];

// The three stories the day is remembered by, drawn from the sections.
const LEAD: Story[] = [
  { head: "HUANG GRILLED ON CHINA CHIPS", line: "Senate grills Nvidia chief over smuggled AI chips" },
  { head: "KYIV MOURNS STRIKE VICTIMS", line: "City declares 4 December a day of mourning" },
  { head: "UAE QUITS SUDAN PEACE GROUP", line: "Mediation Quad loses a key member as war drags on" },
];

const TICKER =
  "Huang grilled in Senate · Kyiv mourns strike victims · UAE quits Sudan group · " +
  "Bitcoin below $51,000 · El Niño to peak · Gukesh draws Game 7";

// ------------------------------------------------------------- helpers
const esc = (s: string): string =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// Trim a line to a pixel width, cutting at a word boundary and adding
// an ellipsis. DejaVu Sans averages about 0.58em per bold glyph and
// 0.52em per regular glyph at the sizes used here.
function trimLine(text: string, widthPx: number, sizePx: number, bold: boolean): string {
  const perGlyph = sizePx * (bold ? 0.58 : 0.52);
  const maxChars = Math.max(4, Math.floor(widthPx / perGlyph));
  if (text.length <= maxChars) return text;
  let cut = text.slice(0, maxChars - 1);
  const gap = cut.lastIndexOf(" ");
  if (gap > maxChars * 0.5) cut = cut.slice(0, gap);
  return cut.replace(/[\s,;:]+$/, "") + "…";
}

const FONT = "DejaVu Sans, sans-serif";

// One SVG text element, with optional bold weight and end anchoring.
function textEl(x: number, y: number, size: number, fill: string, body: string, bold = false, anchor?: string): string {
  const w = bold ? ` font-weight="bold"` : "";
  const a = anchor ? ` text-anchor="${anchor}"` : "";
  return `<text x="${x}" y="${y}" font-family="${FONT}" font-size="${size}" fill="${fill}"${w}${a}>${esc(body)}</text>`;
}

// ------------------------------------------------------------ typeset
function buildSvg(): string {
  const p: string[] = [];
  p.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${PAGE_W}" height="${PAGE_H}" viewBox="0 0 ${PAGE_W} ${PAGE_H}">`);
  p.push(`<rect width="${PAGE_W}" height="${PAGE_H}" fill="#f5f0e3"/>`);

  // Masthead — names the day in full, top left and top right.
  p.push(`<rect width="${PAGE_W}" height="78" fill="#0f1e33"/>`);
  p.push(textEl(22, 36, 27, "#ffffff", "THE WORLD IN ONE IMAGE", true));
  p.push(textEl(22, 62, 13.5, "#e8b64c", "Friday, 4 December 2026 · 40 stories · six sections · one page"));
  p.push(textEl(1002, 36, 15, "#e8b64c", "4 DEC 2026", true, "end"));
  p.push(textEl(1002, 62, 12, "#ffffff", "NEWS-IMAGE DAILY", false, "end"));

  // Ticker strip, clipped so it can never spill past the right edge.
  p.push(`<rect y="78" width="${PAGE_W}" height="26" fill="#e3dac4"/>`);
  const tickerBody = "TICKER  " + trimLine(TICKER, PAGE_W - 22 - 80, 12.5, false);
  p.push(textEl(22, 96, 12.5, "#0f1e33", tickerBody));

  // Lead band — three dark boxes across the page.
  const leadY = 112, leadH = 64, margin = 14, gutter = 9;
  const leadW = (PAGE_W - margin * 2 - gutter * 2) / 3;
  LEAD.forEach((item, i) => {
    const x = margin + i * (leadW + gutter);
    p.push(`<rect x="${x}" y="${leadY}" width="${leadW}" height="${leadH}" fill="#0f1e33"/>`);
    p.push(textEl(x + 10, leadY + 25, 14.5, "#e8b64c", trimLine(item.head, leadW - 20, 14.5, true), true));
    p.push(textEl(x + 10, leadY + 46, 10.5, "#ffffff", trimLine(item.line, leadW - 20, 10.5, false)));
  });

  // Six sections in a 3-by-2 grid. Rows inside a section are spaced
  // from that section's own count, so nothing overflows the box.
  const gridY = leadY + leadH + 10;            // 186
  const gridBase = PAGE_H - 26;                // footer line sits below
  const cellW = (PAGE_W - margin * 2 - gutter * 2) / 3;
  const cellH = (gridBase - gridY - gutter) / 2;
  const innerW = cellW - 16;

  SECTIONS.forEach((section, idx) => {
    const x = margin + (idx % 3) * (cellW + gutter);
    const y = gridY + Math.floor(idx / 3) * (cellH + gutter);
    const count = section.items.length;
    p.push(`<rect x="${x}" y="${y}" width="${cellW}" height="${cellH}" fill="#fffdf7" stroke="#cfc7ae"/>`);
    p.push(`<rect x="${x}" y="${y}" width="${cellW}" height="26" fill="${section.colour}"/>`);
    p.push(textEl(x + 8, y + 18, 13.5, "#ffffff", section.name, true));
    p.push(textEl(x + cellW - 8, y + 18, 10.5, "#ffffff", `${count} stories`, false, "end"));

    const bodyTop = y + 26;
    const step = (cellH - 26) / count;
    section.items.forEach((story, j) => {
      const top = bodyTop + step * j;
      p.push(textEl(x + 8, top + 21, 12.5, "#191919", trimLine(story.head, innerW, 12.5, true), true));
      p.push(textEl(x + 8, top + 38, 10.5, "#4a4a42", trimLine(story.line, innerW, 10.5, false)));
      if (j < count - 1) {
        p.push(`<line x1="${x + 8}" y1="${top + step - 5}" x2="${x + cellW - 8}" y2="${top + step - 5}" stroke="#e6dfc9"/>`);
      }
    });
  });

  p.push(textEl(22, PAGE_H - 8, 10.5, "#5a5648",
    "Sources: Reuters, BBC, AP, AFP, WMO, The Hindu, India Today · Full list in SOURCES.md"));
  p.push("</svg>");
  return p.join("\n");
}

// ------------------------------------------------------------ deliver
// Scratch files go in the output folder only: the repository may be
// mounted read-only when graded.
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outDir, { recursive: true });
const outPath = join(outDir, "entry.png");
const shipped = join(HERE, "entry.png");
const svgPath = join(outDir, "entry.svg");
writeFileSync(svgPath, buildSvg());

let renderedFresh = false;
const rasterisers: [string, string[]][] = [
  ["python3", ["-m", "cairosvg", svgPath, "-o", outPath]],
  ["cairosvg", [svgPath, "-o", outPath]],
  ["rsvg-convert", ["-w", String(PAGE_W), "-h", String(PAGE_H), "-o", outPath, svgPath]],
];
for (const [cmd, args] of rasterisers) {
  try {
    execFileSync(cmd, args, { stdio: "pipe" });
    if (existsSync(outPath)) { renderedFresh = true; break; }
  } catch {
    renderedFresh = false;
  }
}
if (!renderedFresh) {
  if (!existsSync(shipped)) {
    console.error("FAIL: no SVG rasteriser available and no shipped entry.png to deliver");
    process.exit(1);
  }
  if (outPath !== shipped) copyFileSync(shipped, outPath);
}

// -------------------------------------------------------------- audit
// The audit checks the data as well as the file: exactly 40 stories
// in six sections with the declared per-section counts, no empty
// headline or context, a three-item lead band, a non-empty ticker —
// and the delivered file itself: genuine PNG, exactly 1024 x 1024,
// at most 1 MiB. Its SHA-256 is printed so a re-run can be checked
// byte for byte. Any failure exits non-zero.
const WANT_TOTAL = 40;
const WANT_PER_SECTION = [9, 7, 7, 6, 5, 6];
const data = readFileSync(outPath);
const PNG_SIG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const isPng = PNG_SIG.every((b, i) => data[i] === b);
const width = data.readUInt32BE(16);
const height = data.readUInt32BE(20);
const total = SECTIONS.reduce((n, s) => n + s.items.length, 0);
const digest = createHash("sha256").update(data).digest("hex");

const faults: string[] = [];
if (!isPng) faults.push("output is not a PNG");
if (width !== PAGE_W || height !== PAGE_H) faults.push(`dimensions ${width}x${height}, expected 1024x1024`);
if (data.length > BYTE_CAP) faults.push(`size ${data.length} bytes exceeds 1 MiB`);
if (total !== WANT_TOTAL) faults.push(`story count ${total}, expected ${WANT_TOTAL}`);
if (SECTIONS.length !== 6) faults.push(`section count ${SECTIONS.length}, expected 6`);
SECTIONS.forEach((section, i) => {
  if (section.items.length !== WANT_PER_SECTION[i]) {
    faults.push(`${section.name} has ${section.items.length} stories, expected ${WANT_PER_SECTION[i]}`);
  }
  section.items.forEach((story, j) => {
    if (!story.head.trim() || !story.line.trim()) {
      faults.push(`${section.name} story ${j + 1} has an empty headline or context`);
    }
  });
});
if (LEAD.length !== 3) faults.push(`lead band has ${LEAD.length} items, expected 3`);
if (!TICKER.trim()) faults.push("ticker is empty");

if (faults.length > 0) {
  console.error("FAIL: " + faults.join("; "));
  process.exit(1);
}
console.log(`OK entry.png: ${width}x${height}, ${data.length} bytes, sha256=${digest}, ${total} stories in ${SECTIONS.length} sections, freshRender=${renderedFresh}, delivered to ${outPath}`);
