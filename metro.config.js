const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const config = getDefaultConfig(__dirname);

// Set the project root to the mobile directory
const mobileDir = path.resolve(__dirname, 'mobile');
const rootNodeModules = path.resolve(__dirname, 'node_modules');

config.projectRoot = mobileDir;
config.watchFolders = [mobileDir, __dirname];

// Override the resolver to look in the mobile directory
config.resolver.nodeModulesPaths = [
  path.resolve(mobileDir, 'node_modules'),
  rootNodeModules,
];

// Ensure proper asset handling
config.transformer.assetPlugins = ['expo-asset/tools/hashAssetFiles'];

module.exports = config;
