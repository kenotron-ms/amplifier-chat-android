const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);

// Stub out React Native's experimental virtual view component.
// @react-native/babel-plugin-codegen fails to parse its onModeChange event
// type at build time. The feature flag defaults to false so it's never used.
config.resolver.resolveRequest = (context, moduleName, _platform) => {
  if (moduleName.includes("VirtualViewExperimentalNativeComponent")) {
    return { type: "empty" };
  }
  return context.resolveRequest(context, moduleName, _platform);
};

module.exports = config;
