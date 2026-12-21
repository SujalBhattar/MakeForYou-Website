# MakeForYou

**A creative-studio website with an editorial visual identity.**

MakeForYou is a responsive website project built around an earthy visual direction, layered portfolio mockups, and an ambient interactive 3D background.

## Highlights

- Responsive landing page with project showcases and an enquiry section.
- Editorial typography using Outfit and Fraunces.
- Ambient Three.js forms with pointer-responsive movement.
- Scroll-reveal effects and mobile navigation.
- Light/dark theme support with a remembered user preference.
- Custom 404 page and favicon assets.
- Form validation with inline feedback and an email-draft fallback.

## Project files

| File | Purpose |
| --- | --- |
| `index.html` | Main landing page and content |
| `style.css` | Layout, responsive styling, themes, and visual effects |
| `script.js` | Navigation, Three.js scene, interactions, and enquiry form |
| `404.html` | Custom not-found page |
| `favicon.svg`, `favicon.ico` | Site icons |

## Run locally

The project uses browser ES modules, so serve it over HTTP rather than opening `index.html` directly.

```bash
python -m http.server 8000
```

Then visit http://localhost:8000. VS Code Live Server also works.

## Notes

- The enquiry form opens the visitor's email application. It does not send or store submissions on a server.
- Three.js and Google Fonts are loaded from CDNs, so those features require an internet connection.
- The portfolio includes a link to [Sujal Academy](https://sujal-academy.vercel.app/).

---

Built by [Sujal Bhattar](https://github.com/SujalBhattar).
