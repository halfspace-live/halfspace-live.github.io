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

I built a live football app that someone who has never watched a match can understand in five seconds. ⚽

It's called Halfspace, it's live, and it's free: https://halfspace-live.github.io

Most sports apps assume you already follow the game. Halfspace tells you what's happening in plain words ("Comeback", "Late drama", "Goal fest"), points you to the match that matters right now, and still gives fans the depth they want: line-ups, ratings and a minute-by-minute momentum chart.

The hardest part wasn't the UI. It was the player photos.
Apps like this feel real because every face matches. Licensed studio photos cost money, so I built my own: a nightly computer-vision pipeline takes free-licence photos from Wikipedia, finds the face, lines up the eyes, removes the background and evens out the colour. It also throws away anything that fails a quality check, from a blurry face to a hand in the way. Over 1,500 players so far, each one credited to its photographer.

What I worked on, end to end:
→ Product and UX: designed for first-time viewers, fans and streamers
→ Frontend: Next.js, React, TypeScript, Tailwind and Motion, working the same on phone, tablet and desktop
→ Real-time data for 220+ competitions, with no backend and no hosting bill
→ Computer vision in Python (face landmarks, person segmentation) running on GitHub Actions
→ Quality: every release runs automated browser tests across every page on three screen sizes before it goes live

Code is open if you'd like to look under the hood: https://github.com/halfspace-live/halfspace-live.github.io

I'd love your feedback, and if your team builds products like this, I'd be glad to talk.

#SoftwareEngineering #FrontendDevelopment #React #TypeScript #ComputerVision #Football

---

## Notes

- **Hashtags:** six, each for a reason. Two broad ones that recruiters search (#SoftwareEngineering, #FrontendDevelopment), two for the core stack (#React, #TypeScript), #ComputerVision for the photo pipeline, and #Football for reach beyond tech. If you're job hunting, you can add #OpenToWork, or turn on the "Open to work" setting on your profile instead.
- **Links:** some people put links in the first comment, believing it helps reach. Both work. If you do, change the second line to "Link in the first comment 👇" and post both links there.
- **Feature it:** add your GitHub and the live site to your LinkedIn Featured section so recruiters find it from your profile after the post scrolls away.
- **Photo credits:** the cutouts come from Wikimedia Commons under CC BY and CC BY-SA licences. The app credits each photographer on the player page and on /credits. The screenshots show the credit line under each player card.
