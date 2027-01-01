# Development

[Español](../es/DESARROLLO.md) · English

How to run Pounce!, publish it, how it is made and what each file does. To get to know the game, see the [README](README.md); its pieces and prizes, in [Mechanics](MECHANICS.md). The comments in the code are in English.

## Running it

There is nothing to install or build. Download the project and serve it with any local server from its folder:

```sh
python3 -m http.server 5180
```

Open http://localhost:5180. Opening `index.html` directly doesn't work: browsers won't load modules from a loose file.

To try it on a phone, connect it to the same Wi-Fi and go to your computer's address, for example `http://192.168.1.20:5180`.

## Publishing it

It is published as is on GitHub Pages: every push to `main` updates it by itself. In your copy of the repo, turn it on once in Settings › Pages › Deploy from a branch › `main`, folder `/ (root)`.

## How it is designed

- **Plain JavaScript, with modules.** The browser reads the same files you see here.
- **Every game comes from a seed.** It decides which piece comes next, which way, how far and what size. The same seed with the same progress gives the same course.
- **The cat has no recorded animations.** On every frame it is posed with a few numbers: how crouched, the arms, the tail. The feet plant themselves on the floor.
- **Pieces are an object with measurements:** how tall, where you can land and how much room it takes. Living ones add what they do when you land and on every frame.
- **Detail is painted, not modelled.** Each piece carries its labels, scratches and seams in a single picture painted by code. You see more without drawing more.
- **Everything is modelled with code.** There are no third-party models or images.
- **If the phone can't keep up, quality drops by itself:** first the shadows, then the sharpness.

## Adding a piece

1. Write its function in `js/nuevas.js`: it returns the model (`g`), its height (`h`), where you can land (`hit`) and what it sounds like (`mat`). If it does something when you land, that goes in `land()`; if it moves, in `tick(dt)`.
2. Add it to the `NUEVAS` list, at the end of that file.
3. Name it in `js/vivas.js`: in `NEW_PLAIN` if it keeps still, in `NEW_LIVE` if it is a living one.
4. Write its line for the Álbum in `ABOUT`, in `js/album.js`.

## The Lab

When a game ends, tap the score 8 times. A corner for testing appears: start further on, try one piece, repeat a seed, see every prize or let the bot play. It keeps its own progress, apart from yours.

## Offline

`sw.js` saves the whole game the first time it is opened. After that it looks for the new version first; if there is no network, or it takes more than 4 seconds, it opens the saved one. **If you add a file the game loads, put it in the `CORE` list in `sw.js`.**

It is not turned on at `localhost` or at `192.168.*` addresses, so that you always see your latest changes.

## What is saved

Everything lives in the browser's `localStorage`, with no server or accounts, under keys that start with `jump-` (the game's first name).

| Key | What it keeps |
|---|---|
| `jump-best`, `jump-best-x` | The normal record and the Expert one |
| `jump-centres` | The centres of all your games |
| `jump-seen`, `jump-pieces` | The pieces you have seen and those in your album |
| `jump-coat`, `jump-acc` | What the cat is wearing |
| `jump-mode`, `jump-muted` | The mode and the sound |
| `jump-log` | The last 20 games, jump by jump, for the Lab |
| `jump-test:*`, `jump-lab*`, `jump-dev` | The Lab and its separate progress |

## The files

### The game

| File | What it does |
|---|---|
| `index.html`, `css/game.css` | The page and all the styling |
| `js/game.js` | The game: scene, camera, jump, points, which piece comes next and the end card |
| `js/cover.js` | The cat’s poses, on the cover and after a long wait |
| `js/sound.js` | The sounds, made with Web Audio |

### The cat and the objects

| File | What it does |
|---|---|
| `js/cat.js` | The cat: its own skeleton, posed with numbers on every frame, and its coats |
| `js/wardrobe.js` | The accessories, where each goes and how it is won |
| `js/props.js` | The first pieces, their reactions and the order they come in |
| `js/vivas.js` | The first eight living pieces and the list of them all |
| `js/nuevas.js` | The 19 pieces that came later: armchair, cake, train, hammock... |
| `js/skin.js` | The painted detail on each piece: labels, scratches, seams |
| `js/look.js` | The cartoon shading and the outline |

### What you can win

| File | What it does |
|---|---|
| `js/unlock.js` | The rules for winning each prize |
| `js/album.js` | The Álbum and Tu gato screens |
| `js/thumbs.js` | Their thumbnails, drawn with the game’s own models |

### Testing

| File | What it does |
|---|---|
| `js/lab.js`, `css/lab.css` | The Lab. It only loads if you turn it on |
| `js/bot.js` | The bot that plays hundreds of games to measure the difficulty |

### Everything else

| File | What it does |
|---|---|
| `sw.js`, `manifest.webmanifest`, `icons/` | So that it installs and opens offline |
| `vendor/`, `fonts/` | Three.js r170 and the Baloo 2 typeface, inside the project |
| `.nojekyll` | So that GitHub publishes the files untouched |
