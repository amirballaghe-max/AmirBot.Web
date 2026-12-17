const cartridgeId = location.hash.slice(1);
if (Object.hasOwn(cartridges, cartridgeId)) {
  cartridges[cartridgeId]();
  // Use the built-in Canvas renderer on all devices.
  window.options.theme = "dark";
  window.options.isPlayingBgm = false;
  window.options.isCapturing = false;
  window.options.isReplayEnabled = false;
  window.onLoad();
  window.focus();
}
