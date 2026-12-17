# jordanbautistalazo.com

Personal site for Jordan Bautista-Lazo, Technology Solutions Analyst at Arellano Associates. Live at [jordanbautistalazo.com](https://jordanbautistalazo.com).

## Stack

- **Next.js 14** (pages router) with static export (`output: 'export'`). No server, so the site can be hosted anywhere as plain files.
- **React 18** and **Framer Motion** for section transitions and the photo viewer.
- **CSS Modules** with theme tokens in `src/styles/globals.css`.
- **next-themes** for the theme attribute (dark by default).

## Structure

```
src/
  pages/
    index.js          Single-page site: Home, About, Work, Contact sections
    home.module.css   Styles for the main page
    _app.js           Theme provider, font, reduced-motion config
    dev/              Small experiments (not linked from the main nav)
  components/
    PhotoStack.js     About-section photo viewer
  images/             Photos and project images
  styles/globals.css  Theme tokens, reset, focus and reduced-motion rules
public/               CNAME, robots.txt, sitemap.xml
```

## Design decisions

- **One page, four sections.** Sections swap in place instead of scrolling, navigated by the bottom bar, arrow keys, or swipe. The Résumé link lives in that bar so it's always one click away.
- **Images are unoptimized at build time.** Static export can't use Next's on-demand image optimizer, so images should be resized and compressed before they're added to `src/images`.
- **Accessibility.** Keyboard focus is always visible (`:focus-visible`), photo controls have labels, and animations are skipped for visitors with "reduce motion" turned on.

## Local development

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # static site written to /out
```

## Deployment

Hosted on Vercel, which redeploys on push to `main`. DNS for the custom domain points to Vercel.
