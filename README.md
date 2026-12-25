# Jordan Bautista-Lazo

[Personal site](https://jordanbautistalazo.com/) for my work in software, mapping, and public engagement, plus a photo album and ways to stay in touch.

## Accessibility Checker

[Scan a live page](https://jordanbautistalazo.com/accessibility-checker/#url) · [Check HTML](https://jordanbautistalazo.com/accessibility-checker/) · [Install in VS Code](tools/accessibility-checker#vs-code) · [Source and CLI](tools/accessibility-checker)

The URL scanner runs axe-core in a fresh Cloudflare browser at desktop or mobile size. Pasted HTML stays on your device. This site runs the same 30 HTML checks before every deploy. An early scan found an unlabeled search field in my guessing game. The checker now brings those warnings into the editor as you type.

## Run locally

Use Node 22 or 24 and npm. The lockfile pins the versions used in CI.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). Stop the dev server before using the same port for the production preview.

```sh
npm test
npm start
```

`npm test` builds the static export and runs the checker, editor and site tests in `tests/`. Use `npm run build` to generate just the site in `out/`. The preview serves that folder. No API keys or environment files are needed.

## Update the site

| Change | File |
| --- | --- |
| Checker page and editor integration | [Browser](src/pages/accessibility-checker.js), [rules](tools/accessibility-checker/check.mjs) and [VS Code](tools/accessibility-checker/vscode) |
| Intro, contact, resume link, sharing metadata | [Home page](src/pages/index.js) |
| Roles, highlights, project links and descriptions | [Work data](src/data/projects.js) |
| Photo order, captions and alt text | [Photo data](src/data/photos.js) |
| Type, color and motion preferences | [Global styles](src/styles/globals.css) |
| Layout and portrait | [Home styles](src/pages/home.module.css) |
| Work columns and phone switch | [Work](src/components/Work.js) and [styles](src/components/Work.module.css) |
| About photo story | [PhotoStory](src/components/PhotoStory.js) and [styles](src/components/PhotoStory.module.css) |

Keep highlights short and public. Add a project with a full description, a short mobile version, an image, and a working link or a status. Use a status alongside a link when its destination is an early build or waitlist. The first project spans both columns on phones. Keep the subject of each [project illustration](public/projects) centered for the desktop and mobile crops. The coplanla artwork simplifies LA County Enterprise GIS statistical areas and the I-405 corridor from [coplanla](https://github.com/thejordanbautista/civicLA/tree/main/site/data).

About uses square photo windows by default. In the photo data, set `wide: true` for groups and use `focus` to adjust the CSS crop without modifying the source file.

Compress images before committing them. The export serves the original files without an image server. Keep local resume files private and update the shared link in the page instead.

## How it works

Next.js Pages Router exports static HTML. Fonts ship with the site. Links to [Work](https://jordanbautistalazo.com/#work), [Projects](https://jordanbautistalazo.com/#projects), [About](https://jordanbautistalazo.com/#about), and [Contact](https://jordanbautistalazo.com/#contact) use browser fragments. The bottom navigation opens one section at a time. Browser Back and direct links work on desktop and mobile. Printing includes all sections. Above 760px, experience and projects sit side by side. At 760px and below, CSS selects a view from the URL. About uses native vertical scrolling. CSS scroll timelines gently rotate the prints and reveal captions where supported. Reduced motion keeps the full story static. The main content and section links work without JavaScript.

The separate experiments under `src/pages/dev/` export to `/dev/`. The PostCSS override in `package.json` keeps the build on a patched release. Recheck it with `npm audit` when upgrading Next.js.

## Before publishing

- Run `npm test` and `npm audit`. The [Accessibility Checker](tools/accessibility-checker) scans the export as part of the test run. The export tests cover internal destinations, local assets, image alt attributes, contact details, and sharing metadata.
- Check a narrow phone and a laptop. Follow See projects, switch back to Experience, and use browser Back. Check keyboard focus, photo scrolling, reduced motion, and both system color schemes.
- Open external project links and verify the public resume manually. Automated checks do not authenticate to outside services.

[GitHub Actions](.github/workflows/deploy.yml) builds and tests the export on pushes to `main` or a manual run, then publishes `out/` to GitHub Pages. Keep `public/CNAME`, `public/robots.txt`, `public/sitemap.xml` and the canonical URL in sync if the domain changes.
