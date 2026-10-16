# MakeForYou — Organic Future (Updated)

A responsive creative-studio website with an earthy editorial visual identity, a full-page ambient Three.js background, and real project cards.

## What's included
- `index.html` — landing page, live project links, and enquiry form
- `style.css` — responsive styling, new Outfit + Fraunces typography, floating portfolio mockups, and ambient background layer
- `script.js` — animated Three.js forms across the page, pointer-reactive camera, scroll reveals, mobile navigation, and email-draft form behavior

## What changed in this update
- Removed the isolated 3D sculpture from the hero and replaced it with layered, editorial website mockups.
- Added a subtle full-viewport 3D background with floating organic forms and pointer-responsive movement.
- Switched typography from Manrope / Playfair Display to Outfit / Fraunces.
- Replaced the BuzzRush and Forma concepts with Sujal Academy (live link) and MakeForYou itself.
- Kept the existing page sections and contact form behavior.

## Run locally
The JavaScript imports Three.js as an ES module. Serve the folder over HTTP instead of opening the HTML directly:

```bash
python -m http.server 8000
```

Then open http://localhost:8000, or use VS Code Live Server.

## Before launch
1. In `script.js`, replace `hello@makeforyou.studio` with the email address that should receive enquiries.
2. The contact form opens the visitor's email app; it does not send or store data by itself.
3. The Sujal Academy portfolio card links to https://sujal-academy.vercel.app/.
4. Three.js and Google Fonts are loaded from CDNs, so the 3D scene and fonts need an internet connection.
