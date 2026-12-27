# MataGnocchi

A tiny virtual gnocchi that lives in your browser. Feed it, wash it, send it to work and keep it happy.

**[Play it here](https://matagnocchiweb.netlify.app/)**

![A pixel-art gnocchi, smiling, between four game screens: a plate of spaghetti in the kitchen, busking, drinks with friends at night and rock paper scissors.](public/og-image.png)

The name combines "Tamagotchi", "gnocchi" and "Mata ne!" (Japanese for "see you later").

## Why I made it

I've always liked the idea of a virtual pet: something cute to care for that doesn't ask for a big commitment. I like Tamagotchi and its concept, but it often felt a bit too basic to me, and sometimes hard or high-maintenance. So I started one in the browser, where it's easy to launch. Ideally it can live either on your phone as an app or in a tab on your second screen.

I've tried to make MataGnocchi cute enough that you want to look after it. It's also been an exercise in pixel art and game balancing: it isn't easy to make a pet that is forgiving and still needs your attention. I've tucked a few hidden mechanics in to give it some depth.

## The game

You raise one pet at a time. It hatches from a bag of gnocchi pasta, and time keeps passing while the game is closed.

- **Look after it.** Health, Hunger, Happiness, Hygiene and Energy change over time, and you train its Fitness, Intelligence and Art.
- **Keep it busy.** It can eat, sleep, bathe, read, play video games, work out, make art, go for a walk, see a doctor or a therapist, and earn coins at a desk job, in manual labor or busking.
- **Watch it grow up.** It celebrates birthdays and changes its look with age.
- **Raise the next one.** When a pet's life ends, a new egg appears. Later generations can be of different types, each with its own trait and rules.

It plays on phones and on desktop, and you can install it from your browser's menu ("Install app" on Android, "Add to Home Screen" on iPhone). After the first visit it also works without internet. Your progress is saved in your browser's `localStorage`. On iPhone and iPad the installed app keeps its own pet, so install it before your egg hatches.

## What's next

I'm still extending the game: new actions, jobs and foods, maybe new stats, more sprites and graphics, and perhaps some sound and music.

## Running it locally

You need [Node.js](https://nodejs.org/) 22.12 or later.

```sh
git clone https://github.com/Kongzilla/MataGnocchiWeb.git
cd MataGnocchiWeb
npm install
npm run dev
```

Then open http://localhost:5173/. In development, a debug panel under the game can speed up or skip time, set stats and force a pet type. A sprite gallery is at http://localhost:5173/gallery.html.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Start the development server |
| `npm test` | Run all tests once |
| `npm run test:watch` | Run the tests in watch mode |
| `npm run typecheck` | Type-check the project |
| `npm run lint` | Check formatting and lint rules |
| `npm run format` | Apply the formatting and safe lint fixes |
| `npm run build` | Type-check, then make the production build in `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run images` | Redraw the icons and the link preview image in `public/` from the sprites |

## How it's built

TypeScript, Vite, Vitest and Biome, with no runtime dependencies. The game is drawn on a plain HTML canvas without a game engine, and every sprite is TypeScript data.

| Folder | Contents |
|---|---|
| `src/sim/` | The simulation: state, rules, actions, lifecycle and saves |
| `src/render/` | Sprites and drawing |
| `src/ui/` | Buttons, menus, stats screen and game loop |
| `src/app/` | Browser glue, such as storage and updates |
| `src/sw/` | The service worker that keeps the game playable offline |
| `tests/` | Tests for each layer |
| `docs/` | The game specification and implementation notes |

The simulation is pure TypeScript with no access to the DOM or the real clock. Time is passed in, and randomness comes from a seeded generator stored in the save, so catching up after an absence gives the same result as leaving the game open.

## Documentation

- [Game specification](docs/spec/README.md): the source of truth for every rule and number (it contains spoilers)
- [File layout](docs/layout.md): what each file holds
- [History](docs/history.md): what each milestone and balance update added

## Contributing

Install the Git hooks once per clone:

```sh
npx lefthook install
```

- Work on a branch created from `origin/main`, and merge it by pull request.
- Keep the branch up to date by rebasing it on `origin/main`, without merge commits.
- Write commit messages as [Conventional Commits](https://www.conventionalcommits.org/).
- Every commit must pass the type-check, the tests and the lint. Every push must also pass the build.
- When a game rule changes, update the specification, the code and the tests together.

[CLAUDE.md](CLAUDE.md) has the full conventions.

## Deployment

Netlify deploys `main` to production. Branch deploys and deploy previews also include the sprite gallery and the debug tools.
