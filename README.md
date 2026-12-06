# FALCON Brandcraft

A responsive, single-page portfolio and studio landing page for FALCON Brandcraft, an independent creative studio. It introduces the studio, showcases selected branding, packaging and illustration projects, explains its design approach, and invites prospective clients to get in touch.

The site is built with React and Vite. It is static: it has no backend, routing, or external data service.

## Requirements

- Node.js (current LTS recommended)
- npm (included with Node.js)

## Run locally

1. Open a terminal in this project directory.
2. Install the dependencies:

   ```sh
   npm install
   ```

3. Start the development server:

   ```sh
   npm run dev
   ```

4. Open the local URL printed by Vite in your browser. The development server supports hot reloading as you edit files.

## Available commands

```sh
npm run dev      # Start the local development server
npm run build    # Create an optimized production build in dist/
npm run preview  # Preview the production build locally
npm run lint     # Check the project with ESLint
```

To check a production build locally, run `npm run build` first, then `npm run preview`.

## Project structure

- `src/content.js` — site text, navigation, services, portfolio entries, and other page content.
- `src/components/` — React components and styles for the page sections.
- `src/assets/` — images used by the site, including portfolio work.
- `public/` — public static files such as the favicon and logo assets.
- `scripts/extract_brand_assets.py` — script for regenerating image and logo assets from the supplied brand profile PDF.

To update page copy, start with `src/content.js`. To regenerate assets, run:

```sh
python scripts/extract_brand_assets.py path\to\brand-profile.pdf
```

The asset extraction script requires Python and its dependencies (Poppler, Pillow, NumPy, and OpenCV). The existing assets are already included, so Python is not needed to install or run the site.

For project decisions, status, and follow-up work, see [PROJECT_STATUS.md](./PROJECT_STATUS.md).

The hero's 3D falcon (Three.js) is modelled in Blender: `scripts/blender/prepare_user_falcon.py` rigs the studio's falcon model and regenerates `public/models/falcon.glb`. See [FALCON_3D_PLAN.md](./FALCON_3D_PLAN.md) for the plan, status tracker and tunables.
