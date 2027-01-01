# Engineering portfolio (Svelte + three.js)

## Make it yours
1. Edit `src/lib/content.js`: your name, blurb, contact details and projects.
2. Put files in `public/`: `resume.pdf`, and your pictures in `public/images/` (see the list in `public/images/README.txt`).
   `hero.jpg` shows dimmed behind the 3D tubes on the home page and behind the headers on the other pages.

## Run it on your computer
    npm install
    npm run dev

## Put it on GitHub Pages
1. Create a repo and push this folder to the `main` branch.
2. In the repo, open Settings, then Pages, and set **Source** to **GitHub Actions**.
3. Every push to `main` builds and publishes the site (`.github/workflows/deploy.yml`).

## Tuning the 3D look
- `src/lib/three/home.js`: tube spacing (`P`), glow strength (`bloom` and the `2.7` in the letter color), light intensities.
- `src/lib/three/board.js`: tile colors at the top, camera angle in `fit()`.
- `src/lib/three/stage.js`: shared renderer and bloom settings.
