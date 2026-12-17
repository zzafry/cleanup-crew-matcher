# Promo video (30 s)

The landing-page promo film, made with [HyperFrames](https://hyperframes.heygen.com) (HTML rendered to MP4).
`index.html` is the whole film; `lib/fm.js` uses Framer Motion's springs and easing on the HyperFrames timeline.

```bash
cd promo-video
npm install
npx hyperframes preview                      # edit in the browser
npx hyperframes render --fps 30 -o renders/promo.mp4
```

The rendered copy on the site is `web/public/demo/cleanup-crew-promo.mp4`.
Demo village only: sample data and AI-generated photos. Audio credits (music is CC BY 4.0, attribution required): `assets/audio/CREDITS.md`.
