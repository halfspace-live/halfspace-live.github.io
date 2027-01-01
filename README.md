<p align="center">
  <img src="docs/screenshots/social-card.png" alt="Halfspace: live football, made for everyone" width="100%">
</p>

<h1 align="center">Halfspace</h1>

<p align="center">
  <b>Live football, made for everyone.</b><br>
  Real-time scores from 220+ competitions, the story of every match in plain words, line-ups, player ratings and free stream overlays.
</p>

<p align="center">
  <a href="https://halfspace-live.github.io/"><b>Open the live site →</b></a>
  &nbsp;·&nbsp;
  <a href="https://github.com/halfspace-live/halfspace-live.github.io/actions/workflows/pages.yml"><img alt="Build, test and deploy" src="https://github.com/halfspace-live/halfspace-live.github.io/actions/workflows/pages.yml/badge.svg"></a>
</p>

---

## Why it exists

Most football apps are built for people who already follow football: dense tables, jargon, twenty numbers per match. Halfspace is designed so that someone who has never watched a game can open it and understand what is happening right now, while still giving fans and streamers the depth they expect.

- **One sentence first.** The home page opens with "3 matches are live right now. The big one: …", animated counters and a single hero match.
- **Match stories, not just scores.** Every game gets plain-language tags such as *Comeback*, *Late drama*, *Goal fest*, *Upset*, *Red card* or *Final*, computed by replaying the goal sequence.
- **A real-time feed.** Goals, red cards and results appear as they happen, across the day's biggest matches.
- **Depth on tap.** A match centre with key events, a minute-by-minute momentum chart, team stats, line-ups on a pitch with ratings, commentary, table and form.
- **Made for streamers.** Free transparent OBS overlays (scorebug, ticker, table) that update by themselves.

## Highlights

| | |
| --- | --- |
| ![Home: what's happening, top matches with story tags and a live feed](docs/screenshots/home.png) | ![Match centre: hero with story tags, key events, momentum, ratings and table](docs/screenshots/match-centre.png) |
| <p align="center"><img src="docs/screenshots/home-phone.png" width="300" alt="Home on a phone with the floating dock"></p> | <p align="center"><img src="docs/screenshots/match-phone.png" width="300" alt="Match centre on a phone"></p> |

## What I built

- **Real-time with no backend.** A static site (Next.js static export on GitHub Pages) that polls ESPN's public, CORS-enabled API straight from the browser. Polling adapts to match state (20 s live, 60 s near kick-off, 5 min otherwise), pauses in hidden tabs, backs off exponentially and shares one cache between components.
- **Ranking what matters.** An importance score (competition tier, round, big clubs, followed teams, live drama, kick-off timing) picks the hero and the top 8 from up to 500 matches a day. Stale fixtures that never updated are left out.
- **Interaction design.**
  - A floating dock on phones that hides while you scroll.
  - Tabs that respond on pointer-down and keep their URL in sync with `history.replaceState`.
  - Keyboard control throughout (`⌘K`, arrows, `1`–`9`).
  - Motion on every chart and score, all of it respecting `prefers-reduced-motion`.
- **Momentum chart.** Built from live commentary: one bar per minute on a fixed 0–90' axis, an event lane for goals and red cards, a "now" marker, and scrubbing to read any minute. A sentence underneath says who is on top.
- **Readable team colours.** Kits are compared in the OKLab colour space; when two clash, the away side falls back to its second kit, then to a neutral colour, and every colour is clamped for legibility in both themes.
- **Even player photos.** Freely licensed photos from Wikipedia and Wikimedia Commons.
  - **Matching:** a page must describe a footballer and the birth year must match when known, so a namesake is never shown.
  - **Consistency:** only upright portrait images are used, with one face-anchored crop and colour grade everywhere.
  - **Fallback:** each list decides once whether it has enough photos; below that, every avatar in the list is the same silhouette instead of a patchwork.
- **Quality gate on every deploy.** Each push and each hourly rebuild runs the data checks, both builds and a Playwright bug bash (40+ interaction checks plus a crawl of every page at desktop, tablet and phone sizes) before anything is published.

## Tech stack

**Next.js 16** (App Router, static export) · **React 19** · **TypeScript** · **Tailwind CSS v4** · **Motion** · **cmdk** · **lucide** · **Playwright** · **GitHub Actions + Pages** · data from the **ESPN public API**, **openfootball** and **Wikimedia Commons**

```mermaid
flowchart LR
  subgraph Browser
    UI[Next.js app<br/>React 19 + Motion] --> Cache[Shared fetch cache<br/>adaptive polling]
  end
  Cache -->|scores, line-ups, commentary| ESPN[(ESPN public API)]
  UI -->|player photos| WM[(Wikipedia / Wikimedia)]
  subgraph CI[GitHub Actions, every push + hourly]
    Cat[Competition catalogue] --> Build[Static export]
    OF[(openfootball)] --> Build
    Build --> E2E[Playwright bug bash] --> Pages[GitHub Pages]
  end
  Pages --> UI
```

Coverage includes the top leagues, European cups, the World Cup and qualifiers, the Nations League, the Euros, Copa América, friendlies, MLS, the Saudi Pro League, the Indian Super League and more.

## Screens

| Route | What it shows |
| --- | --- |
| `/` | Home. A header that says what's happening in one sentence with live counters; one hero card (the live match that matters most, else the next big kick-off or the result of the day); the top 8 matches grouped Live / Upcoming / Results with story tags; a real-time feed of goals, red cards and results. |
| `/matches` | Every match on a day across all competitions, with a date strip, Live/Upcoming/Finished filters and competition groups |
| `/match?id=` | Match centre: hero with story tags, key events, momentum, line-ups on a pitch with ratings, team stats, live commentary, table, form |
| `/competition?lg=` | Monthly fixtures and results, table (all groups), top scorers and assists |
| `/team?id=` | Fixtures, results in every competition, squad (age, nationality, appearances, goals, assists, cards), table position |
| `/player?id=` | Bio (age, height, nationality), season stats per competition, recent match log |
| `/competitions` | Directory of all 220 competitions by region, with search |
| `/studio`, `/overlay` | Streamer overlay builder and the chromeless overlays |
| `/glance` | Boss mode |
| `/league/{epl,laliga,…}` | Season insights for the top five leagues, built from openfootball: position race, results matrix, game state, scoreline grid |

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm run build && npm start
npm run verify     # data-layer checks against the real data
npm run snapshot   # refresh the bundled openfootball snapshot (season insights)
npm run catalog    # refresh src/data/competitions.json from ESPN (220 competitions)
BASE_PATH=/dashboard npm run build:static   # static export to ./out (what GitHub Pages serves)
BASE_PATH=/dashboard npm run e2e            # bug-bash suite against ./out, served like Pages
```

## Tests

`npm run e2e` serves the static export under its base path, exactly as GitHub Pages does, and runs two suites:

- **Interactions** (`e2e/interact.cjs`):
  - live home with day navigation and filters;
  - match centre: 22 players on the pitch, the rating sheet, stats and commentary;
  - competition table and top scorers;
  - team squad, following a team, and opening a player from the squad;
  - player profile;
  - streamer studio, the scorebug and table overlays;
  - glance mode (`B`), ⌘K search;
  - archive analytics, theme persistence, the 404 page and the mobile drawer.

  Tests check structure and behaviour, not particular scores, so they pass on any matchday. Set `E2E_ROUTE_ESPN=1` where the test browser can't reach ESPN directly.
- **Crawl** (`e2e/crawl.cjs`): loads every exported page at desktop, mobile and tablet sizes. A page fails on a runtime error, a console error, a failed request, horizontal overflow, an empty page, a page still loading, or `NaN`/`undefined` in visible text.

The Pages workflow runs `verify`, both builds and the e2e suite on every push and every hourly rebuild. A failing check blocks the deploy.

## Deploy: GitHub Pages and a custom domain

`.github/workflows/pages.yml` builds and deploys the site on every push to the default branch, and again **every hour**, so new results and live scores keep arriving without a commit. The runner has open internet access, so each build includes openfootball's latest data and the ESPN live overlay. The URL is shown on the workflow run and under *Deployments*. A repository named `<owner>.github.io` is served from the root; this one lives in the free `halfspace-live` GitHub organization as `halfspace-live.github.io`, so the site is at **https://halfspace-live.github.io**. Any other name is served under `https://<owner>.github.io/<repo>/`. The workflow works out which case applies by itself.

The same code runs in two modes:

| | Node server (`npm start`) | Static (`STATIC_EXPORT=1`) |
| --- | --- | --- |
| Pages | Pre-rendered and refreshed in the background (ISR) | Pre-rendered at build time |
| Data API | `/data/{season}/{league}.json` plus the request-time `/api/*` routes | `/data/{season}/{league}.json` as plain files |
| Live scores | Browser polls ESPN directly (15–20 s while live) | Same: browser polls ESPN directly |

**Custom domain.** Set a repository variable `PAGES_DOMAIN` (Settings → Secrets and variables → Actions → Variables), for example `halfspace.live`. The workflow then builds for the domain root, writes `CNAME` into the export and sets the canonical and social-preview URLs to the domain. Point DNS at GitHub Pages (`A` records to GitHub's Pages IPs, or a `CNAME` for a `www` subdomain to `<owner>.github.io`) and add the domain under Settings → Pages.

**URLs:**
- The current season is unprefixed: `/league/epl`, `/team/arsenal`.
- Past seasons are prefixed: `/2025-26/league/epl`.
- Matches render from data on the client: `/match?id=…`.

## How the home page decides what matters

`src/lib/espn/importance.ts` scores every match:
- **Competition tier:** top-five leagues, the Champions League and major tournaments score highest.
- **Round:** finals and semi-finals score more, and early cup rounds sink.
- **Big clubs:** a bonus for clubs from the top-five leagues (from `src/data/bigTeams.json`) and the strongest national teams.
- **Followed teams:** always rank first.
- **Live drama:** live matches score more, especially close ones late on.
- **Kick-off timing:** matches starting soon score more.

The hero is **sticky**. It only switches when its match ends, or when another live match beats it by a clear margin. Live games from lower leagues show as a slim "Live now" bar instead of taking the hero.

## Data pipeline

**Live (in the browser):** ESPN's public soccer API.
- **Requests:** `all/scoreboard?dates=…&limit=500` is one request per day covering every competition. Each match uses `all/summary?event=`, and standings, team schedules, rosters, athletes and league statistics each have their own endpoint.
- **Caching and polling:** every response is cached in memory per URL and de-duplicated, and the cache is shared between components. Polling adapts to match state, pauses in background tabs and backs off on errors.
- **Crests:** served through ESPN's image resizer, with dark-theme variants.
- **Catalogue:** `scripts/espn-catalog.mjs` builds the map from competition ID to slug, name and logo. Scoreboard events carry only a numeric league ID.

**Season insights (at build time):** the openfootball layers below power the top-five-league analytics pages.


| Layer | Source | Role |
| --- | --- | --- |
| Base | [openfootball/football.json](https://github.com/openfootball/football.json) | Full fixture list with half-time and full-time scores. Fetched at runtime and revalidated every 30 minutes. |
| Overlay | ESPN public scoreboard API (`site.api.espn.com`) | Live scores, the match clock, finals newer than openfootball, and club crests. Current season only. Best-effort: 3.5 s timeout, all fields validated. |
| Fallback | `data/snapshot/*.json` | A committed copy of openfootball, used so the app never renders empty. |

How the layers combine (`src/lib/data/repo.ts`):
- Both providers are normalized into a single `Match` model.
- Kick-off times are converted from each league's local timezone to UTC.
- Some 0-0 results arrive as a bare `[0, 0]` array; these are normalized too.
- ESPN team names are resolved onto a curated registry of 110 clubs (`teams.ts`).
- ESPN results are merged onto openfootball fixtures by a deterministic match id.
- Every page shows a provenance badge: which sources were used, the latest result, and when the data was last synced.

If a kick-off has passed but no feed has a result yet, the match shows as **awaiting** rather than a guessed score.

## Player cutouts (`scripts/photos/`)

Sites like this look convincing because every headshot matches: same framing, same eye line, no background. Licensed studio photos cost money, so Halfspace builds its own set from free-licence Wikipedia and Wikimedia Commons photos:

```mermaid
flowchart LR
  R[ESPN rosters<br/>10 leagues] --> W[Wikipedia match<br/>footballer + birth year<br/>lead photo, then up to 3 others]
  W --> F[Face + landmarks<br/>reject profiles, groups, tiny faces]
  F --> A[Align<br/>eyes level, same size and height]
  A --> M[Person segmentation<br/>keep only the subject]
  M --> C[Colour normalise]
  C --> O[256px WebP<br/>+ author and licence]
```

- Runs in GitHub Actions (`.github/workflows/player-photos.yml`) every night and on demand. It is incremental: results live in the Actions cache, so each run only handles new players, within a time budget. Misses are retried after three weeks.
- Quality gates drop anything that would break the set: no face, more than one face, turned or tilted heads, tight crops, background left beside the head, and soft or smeared faces (a sharpness check on the finished cutout). When the article's lead photo fails, up to three other free-licence photos of the player from the same article are tried. `scripts/photos/blocked.txt` lists source files rejected after a visual review of the contact sheet; existing cutouts are re-checked against both on every run.
- The Pages build restores the latest cutouts into `public/players/`. In the app, each list of players picks one style: cutouts when at least half have one, otherwise graded photos or silhouettes. In a cutout list, a player without a cutout shows their graded photo, and a silhouette only when there is none.
- Every image is credited (author, licence, source) on the player page and on `/credits`. Edited CC BY-SA photos are shared under the same licence.

## Analytics (`src/lib/derive.ts`, pure functions)

- **Standings:** tie-breaks are points, then goal difference, then goals scored. Filters for home, away and last 5.
- **Position and points race:** standings recomputed after every matchday.
- **Half-time to full-time game state:** comebacks, leads held or blown, points won from behind and points dropped from ahead.
- **Goals by half.**
- **Results matrix:** every home team against every away team.
- **Scoreline frequency:** how often each final score occurred.
- **Season splits and streaks:** home/away splits, streaks, and head-to-head across both seasons.

## Season insights screens (archive analytics)

- **Matches (`/`):** a 21-day date strip, matches grouped by league, followed teams pinned to the top, and live auto-refresh. The right rail shows the day in numbers and the league leaders.
- **League (`/league/[id]`):**
  - Overview: an animated standings table where rows re-rank with a spring when you filter, plus the season race chart.
  - Fixtures: a matchday browser.
  - Insights: the results matrix, goals by half, game state, scoreline grid and biggest wins.
- **Team (`/team/[slug]`):** a hero in the club's colours, position history, a match-by-match goals chart, home/away splits and streaks.
- **Match (`/match?id=…`):** the score, half-time to full-time, the table before and after, form going in, and head-to-head.
- **Compare (`/compare`):** two teams' profiles as mirrored bars, their position lines overlaid, and their meetings.
- **JSON API:**
  - `/data/{season}/{league}.json` (static)
  - `/api/matches?date=&tz=` (server mode only)
  - `/api/leagues/[id]/standings?season=&venue=`
  - `/api/teams/[slug]`
  - `/api/health`

## Design system

- **Tokens:** defined in `src/app/globals.css`, with a dark theme by default and a light theme. Surfaces are layered from app to panel to elevated, with a 1px inner highlight. The accent is indigo `#5E6AD2`.
- **Type:** Inter Variable with tabular numbers for scores and tables.
- **Chart palette:** six categorical series colours, checked with a palette validator for colour-blind separation and contrast in both themes. A chart's colour follows the team selected, never its rank.
- **Motion:**
  - Lines draw in.
  - In the season race, switching between position and points morphs every line in place.
  - Bars grow, numbers count up, and table rows re-rank on a spring.
  - Tooltips follow the pointer on a spring, and pages fade in on navigation.
  - All of this respects `prefers-reduced-motion`.
- **Keyboard:** `⌘K` or `/` opens the command menu. `G` then `M`, `C` or `1`–`5` navigates. `←` and `→` move between days or matchdays, and `T` jumps to today.

Branding (name, logo, league marks) is original. Club colours are used only as identity accents.

## More screenshots

| | |
| --- | --- |
| ![Live matches](docs/screenshots/live-home.png) | ![Match centre](docs/screenshots/match.png) |
| ![Line-ups on the pitch](docs/screenshots/lineups-pitch.png) | ![Team](docs/screenshots/club.png) |
| ![Player](docs/screenshots/player.png) | ![Streamer studio](docs/screenshots/studio.png) |
| ![League overview](docs/screenshots/league.png) | ![Season race](docs/screenshots/league-race.png) |
| ![Insights](docs/screenshots/stats2.png) | ![Team](docs/screenshots/team.png) |
| ![Compare](docs/screenshots/compare.png) | ![Light theme](docs/screenshots/light.png) |
