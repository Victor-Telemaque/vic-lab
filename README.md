# Vic Lab - Tokyo Signal Portfolio

Creative front-end portfolio built to showcase product thinking, visual craft, and scalable engineering.

## Elevator Pitch

I design and build interactive web products that balance:

- strong front-end architecture
- visual identity and motion details
- performance and maintainability

This project is the public lab behind that approach.

## Live Goals

- Attract freelance and full-time front-end opportunities
- Demonstrate product-oriented case studies
- Highlight creative execution without sacrificing code quality
- Prepare a multilingual profile for international hiring

## Tech Stack

- Next.js (App Router)
- React 19 + TypeScript
- SCSS Modules
- GSAP ScrollTrigger + OGL (chapter morph reel)
- Lenis (smooth scroll, synced with ScrollTrigger)
- Framer Motion (UI chrome)
- react-intl (`fr` / `en`)

## Key Features (V1)

- 5 full-viewport chapter universes with bidirectional scroll morph
- OGL video-plane transitions (Cloudflare R2 / CDN ready)
- Case-study oriented projects chapter (impact-driven content)
- Reduced-motion fallback (stacked posters, no WebGL)
- Internationalization-ready architecture with locale files in `src/locales`

## Project Structure

```text
src/
  app/
  components/
    i18n/
    media/
    sections/
  data/
  i18n/
  locales/
public/
  assets/
    story/
```

## Run Locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Scripts

- `npm run dev`: start development server
- `npm run lint`: run ESLint
- `npm run build`: build production bundle
- `npm run start`: run production server

## Media CDN

Copy `.env.example` → `.env.local` and set:

```bash
NEXT_PUBLIC_MEDIA_CDN_BASE=https://media.your-domain.com
```

R2 videos (bucket root): `splashscreen.mp4` (boot) + `creativity`, `development`, `gamification`, `fast`, `connectivity` → Signal → Contact. Without CDN, Signal/Impact fall back to local videos; splash runs without video.

## Next Iterations

- Add `ja` locale and JP-focused copy adaptation
- Upload 5 chapter loops to Cloudflare R2
- Publish v1 screenshots and deploy URL

## Contact

- Email: `foure.v@live.fr`
- GitHub: [Victor-Telemaque/vic-lab](https://github.com/Victor-Telemaque/vic-lab)
