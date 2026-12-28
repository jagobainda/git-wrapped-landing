# git-wrapped — website

The landing page of git-wrapped, a Claude Code plugin that turns your local Git repos into a GitHub-style Wrapped of
your coding year.

**Website:** [git-wrapped.jagoba.dev](https://git-wrapped.jagoba.dev) · **Plugin:**
[jagobainda/git-wrapped](https://github.com/jagobainda/git-wrapped)

<p>
    <img src="docs/screenshots/desktop.png" alt="git-wrapped landing page on a 1440×900 desktop" width="73%" />
    <img src="docs/screenshots/mobile.png" alt="git-wrapped landing page on a 390×844 phone" width="24%" />
</p>

## Stack

Astro, Tailwind CSS, animejs and Playwright. The page follows Swiss Design — one screen, one grid, one accent — with
Apple-style motion: interruptible springs that respect reduced motion.

## Development

Use Node.js 26 with npm.

```bash
npm install
npm run dev
npm run build
npx playwright install chromium  # once
npm run test:e2e                 # runs against the build
```

In production the Node build runs under PM2 with `ecosystem.config.cjs`, which the server's deploy script fills in.

---

Want your own Wrapped? Install the plugin from [jagobainda/git-wrapped](https://github.com/jagobainda/git-wrapped).
