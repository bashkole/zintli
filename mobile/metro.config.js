const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const config = getDefaultConfig(__dirname);
const workspaceRoot = path.resolve(__dirname, '..');
const rootNodeModules = path.join(workspaceRoot, 'node_modules');

config.watchFolders = [...(config.watchFolders || []), workspaceRoot];
config.resolver.nodeModulesPaths = [
  path.resolve(__dirname, 'node_modules'),
  rootNodeModules,
];
config.transformer.assetPlugins = [
  require.resolve('expo-asset/tools/hashAssetFiles'),
];

module.exports = config;