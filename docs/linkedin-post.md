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

Meet Halfspace, a free live football app: https://halfspace-live.github.io

Open it and it tells you what's going on in one sentence, picks the match worth watching out of hundreds a day, and explains each game in plain words: "Comeback", "Late drama", "Goal fest". Fans still get line-ups, ratings and a minute-by-minute momentum chart.

The hardest part was the player photos.
Apps like this feel real because every face matches, and licensed headshots cost money. So I built a computer-vision pipeline that turns free Wikipedia photos into one consistent set: it finds the face, lines up the eyes, removes the background and evens out the colour.

At one point it approved a photo of a player wearing a face mask. Automated checks weren't enough, so I added a sharpness test, a reviewed blocklist, and a fallback to other photos of the same player. The set is now 1,500+ players, every photographer credited.

What I'd point a hiring team to:
→ Product: designed for first-time viewers, fans and live streamers
→ Front end: Next.js, React, TypeScript, Tailwind and Motion, on phone, tablet and desktop
→ Live data for 220 competitions with no servers and a $0 running cost
→ Computer vision in Python on GitHub Actions
→ Quality: every release is blocked unless browser tests pass on every page at three screen sizes

I built it with an AI coding agent as my pair-programmer. I owned the product and design decisions, reviewed everything, and tested on real screens before anything shipped.

The code is open: https://github.com/halfspace-live/halfspace-live.github.io

Feedback very welcome. And if your team builds products like this, I'd love to talk.

#SoftwareEngineering #FrontendDevelopment #React #TypeScript #ComputerVision #Football

---

## Notes

- **Prep notes:** likely questions, the FotMob comparison, challenges and learnings are in the "Halfspace: LinkedIn and interview prep notes" doc.
- **Hashtags:** six, each for a reason. Two broad ones that recruiters search (#SoftwareEngineering, #FrontendDevelopment), two for the core stack (#React, #TypeScript), #ComputerVision for the photo pipeline, and #Football for reach beyond tech. If you're job hunting, you can add #OpenToWork, or turn on the "Open to work" setting on your profile instead.
- **Links:** some people put links in the first comment, believing it helps reach. Both work. If you do, change the second line to "Link in the first comment 👇" and post both links there.
- **Feature it:** add your GitHub and the live site to your LinkedIn Featured section so recruiters find it from your profile after the post scrolls away.
- **Photo credits:** the cutouts come from Wikimedia Commons under CC BY and CC BY-SA licences. The app credits each photographer on the player page and on /credits. The screenshots show the credit line under each player card.
