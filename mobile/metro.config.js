const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const config = getDefaultConfig(__dirname);

// Force Metro to use the mobile directory as the project root
config.projectRoot = __dirname;
config.watchFolders = [__dirname];

// Override the resolver to completely isolate from root node_modules
config.resolver.nodeModulesPaths = [
  path.resolve(__dirname, 'node_modules'),
];

// Ensure Metro resolves modules from the mobile directory, not the root
config.resolver.platforms = ['ios', 'android', 'native', 'web'];

// Override the resolver to force it to look in the mobile directory
config.resolver.resolverMainFields = ['react-native', 'browser', 'main'];
config.resolver.sourceExts = ['js', 'jsx', 'json', 'ts', 'tsx'];

// Ensure proper asset handling
config.transformer.assetPlugins = ['expo-asset/tools/hashAssetFiles'];

// Add support for additional file extensions
config.resolver.assetExts.push(
  // Add any additional asset extensions here
);

// Force Metro to only resolve from the mobile directory
config.resolver.resolverMainFields = ['react-native', 'browser', 'main'];
config.resolver.sourceExts = ['js', 'jsx', 'json', 'ts', 'tsx'];

// Override the resolver to prevent looking in parent directories
const originalResolveRequest = config.resolver.resolverMainFields;
config.resolver.resolverMainFields = ['react-native', 'browser', 'main'];

module.exports = config;