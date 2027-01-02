# Engineering portfolio (Svelte + three.js)

A painted power-plant island: 3D scenes shaded to look like 2D paintings. Pulling the lever lights the flame, then the grid.

## Make it yours
1. Edit `src/lib/content.js`: your name, blurb, contact details and projects.
2. Put files in `public/`: `resume.pdf`, and your pictures in `public/images/` (see the list in `public/images/README.txt`).
   Until a picture is there, its project sheet shows a drawn gear with "picture coming soon".

## Run it on your computer
    npm install
    npm run dev

## Put it on GitHub Pages
1. Create a repo and push this folder to the `main` branch.
2. In the repo, open Settings, then Pages, and set **Source** to **GitHub Actions**.
3. Every push to `main` builds and publishes the site (`.github/workflows/deploy.yml`).

## Tuning the painted look
- `src/app.css`: page colours, fonts, panels and buttons.
- `src/lib/three/world.js`: the scene behind every page. `SPOTS` sets the camera for each page, `DUSK` and `GOLD` the sky with the power off and on.
- `src/lib/three/paint.js`: brush shading and ink outlines.
- `src/lib/three/board.js`: puzzle board colours.
- `src/lib/three/stage.js`: renderer and oil-paint filter (`oil` sets the brush size).
