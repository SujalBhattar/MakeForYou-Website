// Runs before the first paint: marks the 3D scene as pending.
(function () {
  var root = document.documentElement;
  root.dataset.scene = 'pending';
  // If the main script never starts, show the designed still image instead of waiting.
  setTimeout(function () {
    if (!window.mfyStarted) root.dataset.scene = 'static';
  }, 6000);
})();
