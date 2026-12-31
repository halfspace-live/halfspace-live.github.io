# LinkedIn launch post

Paste the text between the lines. LinkedIn doesn't render markdown, so it's plain text with line breaks.

Attach `docs/screenshots/social-card.png` (the card with the logo) or the two phone screenshots (`home-phone.png`, `match-phone.png`). The link preview with the logo appears on its own when you paste the link.

---

⚽ I built Halfspace: live football, made for everyone.

Most football apps assume you already follow the game. I wanted one that someone who's never watched a match can open and instantly get what's happening, and that fans and streamers still love.

What it does:
• Real-time scores from 220+ competitions, from the World Cup and Champions League to leagues worldwide
• The story of every match in plain words: Comeback, Late drama, Upset, Goal fest
• A live ticker and feed of goals, red cards and results as they happen
• Match centre with a minute-by-minute momentum chart, line-ups on a pitch and player ratings
• Free overlays for streamers

The part I'm proudest of: the player photos.
Apps like this look convincing because every headshot matches. Licensed studio photos cost money, so I built my own set. A nightly pipeline takes free-licence photos from Wikipedia, detects each face, lines up the eyes, cuts out the background and evens the colour. 1,397 players so far, every photo credited to its author.

Under the hood:
• Next.js 16, React 19, TypeScript, Tailwind v4 and Motion
• Real-time with no backend: the browser polls a public sports API with adaptive refresh and backoff
• An importance score picks the matches that matter from up to 500 a day
• Python + computer vision (face landmarks, person segmentation) on GitHub Actions for the photos
• Every deploy runs a Playwright bug bash: 40+ interaction checks plus a crawl of every page on desktop, tablet and phone
• Hosted free on GitHub Pages

🔗 Live: https://halfspace-live.github.io
💻 Code: https://github.com/halfspace-live/halfspace-live.github.io

Feedback welcome!

#WebDevelopment #NextJS #React #TypeScript #ComputerVision #Football #DataVisualization #FrontendEngineering

---
