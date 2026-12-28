# CharForge

CharForge is a writing desk for SillyTavern character cards. You start with a premise and a tone. It drafts a person who can actually be imported: separate fields, a lorebook, an opening line, and a PNG that already carries the card.

It is not a chatbot, and it is not a prompt you paste into a tavern by hand.

## What it is for

SillyTavern does not read one blob of text. It reads a name, a description, a personality, a scenario, a first message, example dialogue, a system prompt, and lore that only appears when the scene calls for it. CharForge writes those pieces apart, so the card plays instead of dumping its whole biography into every reply.

The local forge is the specialized part. A premise is not a tag list. You pick a tone — dry, warm, mythic, tender, or sharp — and the draft takes its habits from that tone: how they answer, what they want, and what they do when they care. Detail can stay short or go full. The first draft does not need an API key.

An optional rewrite sends the premise to an OpenAI-compatible chat endpoint. Nothing is selected until you pick a model. Custom API is the first row: you type the base URL and the model id. The other rows fill those in for OpenAI, xAI, Google, DeepSeek, Mistral, Meta on Groq, and Qwen. The API key stays in this browser and is sent only to the URL for the model you picked.

Before export, a check looks for the things that make a card fail quietly: no name, no opening message, a card so long it crowds out the chat, and example dialogue that never uses `{{char}}`.

## What is different

- **Premise in, tavern card out.** Most generators hand back a character sketch. CharForge fills the V2 fields a frontend already knows how to load.
- **Tone changes the prose, not the labels.** Dry is not a tag next to the name. It changes sentence length, affection, and what the character refuses to explain.
- **The picture is the card.** Export a PNG and the `chara` text chunk holds the same JSON as the file. Drop the image into SillyTavern. JSON export is there when you want the text alone.
- **Import is not precious.** V1, V2, and V3 JSON all come in, including a bare `data` object, and so does a PNG that already has a card embedded.
- **You can work without a model.** The forge, the editor, undo, and export run in the browser. A hosted model is only the optional second pass.

SillyTavern's own editor assumes the card already exists and you are mid-chat. CharForge is the desk before that: premise, tone, a live card, then a file you can import.

## Run it

You need [Node.js 22](https://nodejs.org/).

```bash
git clone https://github.com/reverie88xyz/CharForge.git
cd CharForge
npm install
npm run dev
```

Open http://localhost:8080 and leave that terminal running.

`npm run typecheck` checks the code. `npm run build` makes a production build.

## Card format

Exports follow SillyTavern `chara_card_v2`. The JSON and the PNG carry the same card.
