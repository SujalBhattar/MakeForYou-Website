// The one place for site-wide settings.
export const config = {
  contactEmail: 'sbhattar688@gmail.com',

  // The 3D centrepiece. To use another model, write a module that exports
  // create(context) returning { object, radius, update(state), setTheme(name), setTier(tier), dispose() }
  // and point this at it. js/scene/seed.js is the reference. The path is relative to js/scene/.
  centrepiece: './seed.js',

  // Seconds without scrolling or pointer movement before the scene settles and stops rendering.
  idleAfter: 14,
};
