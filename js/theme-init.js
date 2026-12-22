// Runs before the first paint: applies the saved theme and marks the 3D scene as pending.
(function () {
  var root = document.documentElement;
  var saved = null;
  try { saved = localStorage.getItem('mfy-theme'); } catch (e) { /* storage can be blocked */ }
  root.dataset.theme = saved === 'dark' ? 'dark' : 'light';
  root.dataset.scene = 'pending';
  var meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = saved === 'dark' ? '#0f1811' : '#e5e8ce';
  // If the main script never starts, show the designed still image instead of waiting.
  setTimeout(function () {
    if (!window.mfyStarted) root.dataset.scene = 'static';
  }, 6000);
})();
