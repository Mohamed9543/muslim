module.exports = function (api) {
  api.cache(true);
  return {
    presets: ["babel-preset-expo"],
    plugins: [
      // nativewind@2 ships a Babel *plugin* (not a preset) — see
      // node_modules/nativewind/babel.js. Listing it under `presets` throws
      // "Unknown option: .visitor" because Babel's preset validator expects
      // a preset descriptor shape, not a plugin's `{ visitor }` shape.
      "nativewind/babel",
      [
        "module-resolver",
        {
          root: ["./"],
          alias: { "@": "./" },
          extensions: [".ts", ".tsx", ".js", ".jsx", ".json"],
        },
      ],
      // react-native-reanimated/plugin MUST be listed last.
      "react-native-reanimated/plugin",
    ],
  };
};
