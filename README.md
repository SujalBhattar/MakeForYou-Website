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
1. Enquiries go to `sbhattar688@gmail.com` (the `CONTACT_EMAIL` constant in `script.js`). Change it there if needed.
2. The contact form opens the visitor's email app; it does not send or store data by itself.
3. The Sujal Academy portfolio card links to https://sujal-academy.vercel.app/.
4. Three.js and Google Fonts are loaded from CDNs, so the 3D scene and fonts need an internet connection.

## Added in the latest pass
- `404.html` custom error page (uses absolute paths, so host the site at the domain root, e.g. Vercel).
- Favicons: `favicon.svg`, `favicon.ico`, `favicon-32.png`, `apple-touch-icon.png`.
- Dark mode: follows the system setting, with a toggle in the header (choice is remembered).
- Form validation with inline error messages, and success/failure messages with a copy-message fallback.
- Mobile menu fixes (sits above the page, hidden links are not focusable, closes on outside click or Esc), skip link, clickable phone/email/logo.
- Three.js now loads defensively, so the menu, form and theme toggle work even if the CDN is blocked.
