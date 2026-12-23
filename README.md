# MakeForYou

**The website of MakeForYou, an independent web studio.** Live at [makeforyou.vercel.app](https://makeforyou.vercel.app/).

One page, one continuous 3D scene: a glass seed whose four petals, one for each service, open into small web pages as you scroll.

Plain HTML, CSS and JavaScript modules. There is no framework and no build step: the files here are the site.

## Run it locally

The site uses JavaScript modules, so open it through a small server rather than by double-clicking `index.html`.

```bash
python -m http.server 8000
```

Then visit http://localhost:8000.

## Files

| Path | What it does |
| --- | --- |
| `index.html`, `404.html` | The pages and all their copy |
| `style.css` | All styling. Colours, type, spacing and motion are tokens at the top |
| `script.js` | Starts the modules in `js/` |
| `js/config.js` | Site settings: contact email, 3D centrepiece, idle time |
| `js/theme-init.js`, `js/theme.js` | Light and dark theme, remembered between visits |
| `js/nav.js`, `js/scroll.js`, `js/reveal.js`, `js/form.js`, `js/cursor.js` | Menu, scrolling, reveals, enquiry form, gravity cursor |
| `js/scene/` | The 3D scene, loaded after the page is ready |
| `assets/` | Fonts and images |
| `vendor/` | Third-party code and licences |
| `vercel.json` | Security headers and caching for Vercel |
| `robots.txt`, `sitemap.xml`, `og-image.jpg` | Search and sharing |

Inside `js/scene/`: `boot.js` decides whether 3D can run, `index.js` runs the loop, `story.js` holds the camera position for each section, `seed.js` and `pages.js` build the Seed, `liquid.js` the ribbons, `backdrop.js` the light and shadow, `post.js` the pointer lens and the rising liquid, `palette.js` the colours, and `quality.js` the quality tiers.

## Common changes

- **Text:** edit `index.html`.
- **Colours:** edit the tokens at the top of `style.css`, and `js/scene/palette.js` for the 3D scene.
- **Contact details:** edit the links in `index.html` and `404.html`, and the email address in `js/config.js`.
- **Domain:** replace `makeforyou.vercel.app` in `index.html`, `robots.txt`, `sitemap.xml` and this file.
- **3D model:** write a module with the same interface as `js/scene/seed.js`, then change `centrepiece` in `js/config.js`.

## Checking performance

Add `?debug` to the address to see frames per second, frame time and quality tier. `?tier=high`, `medium`, `low` or `lowest` holds one tier, and `?nowebgl` shows the version for browsers without 3D.

## Good to know

- The enquiry form opens the visitor's email app with a prepared message. Nothing is sent to or stored on a server.
- Nothing loads from another company's servers.
- Slower devices get a lighter scene, and still frames if it stutters. With data saver on, a 2G connection, 1 GB of memory or less, or no graphics chip, the 3D code is never downloaded and designed images are shown. Browsers that hide this information get the lighter scene and are judged by how it runs.
- With reduced motion switched on, the scene shows still frames. Without WebGL or JavaScript, it shows designed images.

## Credits

- [Three.js](https://threejs.org/) 0.188.0, MIT. `three.module.min.js` is the official `three` npm package, minified once with esbuild.
- The headline letter physics are ported from Text Repel by [Componentry](https://github.com/harshjdhv/componentry), MIT.
- [Fraunces](https://github.com/undercasetype/Fraunces) and [Outfit](https://github.com/Outfitio/Outfit-Fonts), SIL Open Font License 1.1, reduced to the characters this site uses.

Built by [Sujal Bhattar](https://github.com/SujalBhattar).
