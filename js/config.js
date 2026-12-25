// Settings used by the JavaScript modules. Contact details shown on the page live in index.html (links and JSON-LD) and 404.html.
export const config = {
  contactEmail: 'sbhattar688@gmail.com',

  // The 3D centrepiece. To use another model, write a module that exports
  // create(context) returning { object, radius, update(state), setTier(tier), dispose() }
  // and point this at it. js/scene/seed.js is the reference. The path is relative to js/scene/.
  centrepiece: './seed.js',

  // Seconds without scrolling before the scene settles and stops rendering.
  idleAfter: 14,
};
