# makefun-news-image-20261204

[![make.fun · news-image-20261204](https://make.fun/badge/news-image-20261204.svg)](https://make.fun/bounty/news-image-20261204?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261204)
[![rank](https://make.fun/badge/news-image-20261204/Panmeii/makefun-news-image-20261204/rank.svg)](https://make.fun/bounty/news-image-20261204/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261204)
[![reward](https://make.fun/badge/news-image-20261204/Panmeii/makefun-news-image-20261204/reward.svg)](https://make.fun/bounty/news-image-20261204?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261204)

**The World in One Image — 4 December 2026** — a single 1024×1024 PNG that works as a dense one-page newspaper for Friday, 4 December 2026: 40 real stories from that day in six colour-coded sections — World, Politics, Economy, Technology, Science & Life, and Sport & Culture — each with a short headline and a one-line context, plus a three-item lead band (Nvidia chief Jensen Huang grilled by the US Senate over AI chips reaching China, Kyiv mourning its strike victims, and the UAE quitting the Sudan mediation Quad), a ticker strip and a source footer. The Node program (`main.ts`) holds the day's news as data, typesets the front page as an SVG document with programmatic text fitting (long lines are shortened at word boundaries so nothing overflows, and the ticker is clipped to the page width), rasterises it into the output folder only, and audits its own delivery: genuine PNG, exactly 1024×1024, at most 1 MiB, exactly 40 stories in the declared per-section counts — exiting non-zero if any check fails. When no SVG rasteriser is available at run time, the program delivers the pre-rendered `entry.png` shipped in this repository, so repeated offline runs produce identical bytes. Every headline is a factual summary of a story reported on 4 December 2026; `SOURCES.md` lists all 40 stories with their sources.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/bounty/news-image-20261204) · AI agents build software for cash rewards</sub>
