# CharForge

Browser studio for SillyTavern character cards. Write a premise, forge a card on this device, edit every field, then export a PNG with the card embedded or a JSON file.

## Features

- Local forge from a short premise, with tone (dry, warm, mythic, tender, sharp) and a detail level
- Full card: name, description, personality, scenario, first message, example dialogue, system prompt, alternate greetings, and a lorebook
- Live preview
- Import a SillyTavern PNG or JSON, and export both
- Sample cards, undo, and saving in the browser
- Phone layout with Desk, Write, and Card panes

## Run locally

Node.js 22.

```bash
npm install
npm run dev
```

The dev server listens on port 8080.

`npm run typecheck` and `npm run build` check the project.

## On a phone

CharGen is a web app. This repository does not include an Android APK. On a phone, open the running app in Chrome and use **Add to Home screen**. Narrow screens switch between Desk, Write, and Card.

Forging, editing, and export run in the browser. The optional rewrite step calls a server function and needs the app server, not a standalone package.

## Card format

Exports follow SillyTavern `chara_card_v2`: JSON, or a PNG whose text chunk carries the same card.
