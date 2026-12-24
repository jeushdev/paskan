# Paskan

[![Tests](https://github.com/jeushdev/paskan/actions/workflows/test.yml/badge.svg)](https://github.com/jeushdev/paskan/actions/workflows/test.yml)

**A 3D tree that turns into a scannable QR when you look at it from above.**

**[Try it live](https://paskan.treeqr.workers.dev)**

![Left: a decorated 3D tree with gift boxes under it. Right: the same tree seen from above, where it reads as a QR code.](docs/tree-to-qr.jpg)

In the Philippines, people send each other cash gifts through e-wallets such as GCash, Maya and GoTyme. Each wallet has its
own number and its own QR, so asking for or sending a gift means passing screenshots around.

Paskan puts all of them on one page with one short link. You dress a tree, add your wallets and an optional wish list, and share
the link or the QR. Whoever opens it picks a gift box and sends from their own wallet app. There are no accounts and no fees, and
Paskan never touches the money.

## Features

- **The tree is the QR.** It is a live 3D scene, not a picture, and the QR opens your page.
- **Outfits.** Eight ready-made looks, or mix tree colors, ornaments, garlands, lights, mats and pets.
- **Wish list.** A visitor can claim a wish, so two people don't buy the same thing.
- **Story cards.** Pictures and short videos for Instagram and Facebook stories, made on the phone.
- **Safe payment QRs.** Only valid QR Ph codes are accepted, so a gift can't open a random website.
- **Works without 3D.** Phones without WebGL get a drawn version with the same screens.

| Pick a gift | Dress the tree |
| --- | --- |
| ![Two phone screens: a page with gift boxes and a wish list, and a claimed wish](docs/gift-page.jpg) | ![Six differently decorated trees](docs/looks.jpg) |

![Three story cards that invite friends to be mentioned](docs/story-cards.jpg)

## How the tree becomes a QR

1. The QR is always version 3, which is 29 by 29 squares. One unit in the 3D world is one square.
2. A camera sits directly above the tree. For any point on a branch, the shader works out which square that camera sees it over,
   allowing for perspective: `xz * D / (D - y)`.
3. That square decides whether the point is dark or light. A branch can have any shape and still land in the right place.
4. From the side you see an ordinary tree. As the camera moves up, the pattern spreads out from the middle until it scans.

The link is stored in capitals, which pack tighter in a QR. That leaves room for the strongest error correction that fits, which is
why it still scans with a star in the middle. The code is in [`public/tree.js`](public/tree.js) and [`public/qr.js`](public/qr.js).

## Built with

- **Frontend:** plain JavaScript modules, three.js and custom shaders. There is no framework and no build step.
- **Backend:** one Cloudflare Worker and a D1 (SQLite) database.
- **Tests:** Node's own test runner against a real local Worker and database.

## Design decisions

- **Editing without accounts.** Making a tree returns a private edit key, kept in the browser and in the edit link. The server
  stores only a SHA-256 hash of it. The trade-off is that a lost edit link can't be recovered.
- **Links that keep working.** Renaming a tree keeps its old links, so QRs already sent still open. A deleted link stays reserved
  for a year, so a stranger can't take over a QR that is already out there.
- **Screenshots stay on the phone.** The browser reads the wallet QR from the screenshot and sends only its text.
- **Little data kept.** There are no cookies or trackers. Rate limits use a hash of the visitor's address, mixed with a random
  code that changes daily. Trees are deleted 180 days after their last change.
- **Protection against abuse.** There is a strict Content Security Policy, names that pose as a wallet or an office are refused,
  and every page has a report button.

## Run it on your computer

You need Node.js 22 or newer.

    npm install
    npm run dev

Open http://localhost:8787. Data stays in `.wrangler/` on your computer.

    npm test           # starts a local Worker with an empty database and checks the API
    npm run format     # tidies the code with Prettier

<details>
<summary>Put your own copy online</summary>

1. Run `npx wrangler login`, then `npx wrangler d1 create paskan`.
2. Copy `wrangler.jsonc` to `wrangler.production.jsonc`. Git ignores that copy.
3. In the copy, set `database_id` to the ID from step 1, and `CONTACT` to the name and email to show on the terms and privacy pages.
4. Change the site address in `public/index.html`, which link previews use.
5. Run `npm run deploy`.

To look after it, `npm run reports` lists reported pages and `npm run takedown -- some-link` removes one for good.

</details>

## Where things are

| File | What it holds |
| --- | --- |
| `public/app.js` | Every screen |
| `public/tree.js` | The 3D tree and its shaders |
| `public/trimmings.js` | Ornaments, garlands, toppers and pets |
| `public/story.js` | Story cards and videos |
| `public/flat.js` | The drawn tree for phones without 3D |
| `public/themes.js`, `public/people.js` | Colors, looks and suggested wording |
| `public/shared.js` | Rules used by both the page and the Worker |
| `src/worker.js` | API, short links and link previews |
| `src/legal.js` | Terms of use and privacy notice |
| `migrations/` | Database tables |
| `tests/` | API tests |

## Credits

Made by [jeushdev](https://github.com/jeushdev).

Libraries and fonts: three.js and qrcode-generator (MIT), jsQR (Apache 2.0), Geist and Plus Jakarta Sans (OFL).

Paskan is independent and is not connected with GCash, Maya, GoTyme or any bank.
