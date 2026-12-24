const { withAndroidManifest } = require('@expo/config-plugins');

const FEATURE = 'android.hardware.screen.portrait';

/**
 * `orientation: portrait` makes Android infer that the app needs a portrait
 * screen, and Play then hides it from devices that report none (Chromebooks,
 * some tablets and cars) and warns about it (L-F7). Moraki still runs portrait;
 * this only says the hardware feature is not required.
 */
function withPortraitNotRequired(config) {
  return withAndroidManifest(config, (cfg) => {
    const manifest = cfg.modResults.manifest;
    const features = (manifest['uses-feature'] ??= []);
    const existing = features.find((f) => f.$['android:name'] === FEATURE);
    if (existing) {
      existing.$['android:required'] = 'false';
    } else {
      features.push({ $: { 'android:name': FEATURE, 'android:required': 'false' } });
    }
    return cfg;
  });
}

module.exports = withPortraitNotRequired;
module.exports.FEATURE = FEATURE;
