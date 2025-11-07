const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const config = getDefaultConfig(__dirname);

// Set the project root to the mobile directory
config.projectRoot = path.resolve(__dirname, 'mobile');
config.watchFolders = [path.resolve(__dirname, 'mobile')];

// Override the resolver to look in the mobile directory
config.resolver.nodeModulesPaths = [
  path.resolve(__dirname, 'mobile', 'node_modules'),
];

// Ensure proper asset handling
config.transformer.assetPlugins = ['expo-asset/tools/hashAssetFiles'];

module.exports = config;
