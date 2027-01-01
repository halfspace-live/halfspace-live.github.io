# LinkedIn launch post

Paste the text between the lines. LinkedIn doesn't render markdown, so it's plain text with line breaks. The first two lines are what people see before "…see more", so they carry the hook.

## Images (attach in this order)

All are 1080 × 1350 (4:5), the size LinkedIn shows largest in the feed. They're in `docs/linkedin/`.

1. `li-1-hero.png`: iPhone and Android side by side (the full line-up with faces, a player card)
2. `li-2-lineups.png`: the full line-up on Android, with a strip of player cutouts up close
3. `li-3-match.png`: the match story on iPhone (score, scorers, "Goal fest")
4. `li-4-player.png`: a player card with this season's numbers, on Android
5. `li-5-home.png`: the Today screen on iPhone ("Nothing live this minute. Next up: …")

The phone screenshots without frames are in `docs/linkedin/raw/` (3 iPhone, 3 Android) if you'd rather post those, or use one as a standalone image.

---

Most football apps are built for people who already follow football. I built one for everyone else. ⚽

Meet Halfspace: https://halfspace-live.github.io

It tells you what's happening in one sentence, picks the match worth watching, and explains each game in plain words like "Comeback" or "Goal fest". Fans still get line-ups, ratings and a momentum chart.

The hardest part: player photos. Licensed headshots cost money, so I built a computer-vision pipeline that turns free Wikipedia photos into one matching set. When it once approved a player in a face mask, I added a sharpness check and a human-reviewed blocklist. 1,500+ players now, every photographer credited.

→ Next.js, React, TypeScript
→ Python computer vision on GitHub Actions
→ Live data for 220 competitions, $0 running cost
→ Every release tested on every page at three screen sizes

Built with an AI coding agent as my pair-programmer; the product calls, reviews and testing were mine.

Code: https://github.com/halfspace-live/halfspace-live.github.io
Feedback welcome, and I'd love to talk to teams building products like this.

#SoftwareEngineering #FrontendDevelopment #React #TypeScript #ComputerVision #Football

---

## Notes

- **Prep notes:** likely questions, the FotMob comparison, challenges and learnings are in the "Halfspace: LinkedIn and interview prep notes" doc.
- **Hashtags:** six, each for a reason. Two broad ones that recruiters search (#SoftwareEngineering, #FrontendDevelopment), two for the core stack (#React, #TypeScript), #ComputerVision for the photo pipeline, and #Football for reach beyond tech. If you're job hunting, you can add #OpenToWork, or turn on the "Open to work" setting on your profile instead.
- **Links:** some people put links in the first comment, believing it helps reach. Both work. If you do, change the second line to "Link in the first comment 👇" and post both links there.
- **Feature it:** add your GitHub and the live site to your LinkedIn Featured section so recruiters find it from your profile after the post scrolls away.
- **Photo credits:** the cutouts come from Wikimedia Commons under CC BY and CC BY-SA licences. The app credits each photographer on the player page and on /credits. The screenshots show the credit line under each player card.
