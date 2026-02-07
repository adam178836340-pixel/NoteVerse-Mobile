const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const projectRoot = __dirname;
const workspaceRoot = path.resolve(projectRoot, '../..');

const config = getDefaultConfig(projectRoot);

// 1. Optimize watcher to include workspace root but exclude irrelevant folders
config.watchFolders = [workspaceRoot];

// 2. Resolve modules from project node_modules first, then workspace
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(workspaceRoot, 'node_modules'),
];

// 3. Exclude heavy folders from watcher if not needed
config.resolver.blockList = [
  /^\.git\/.*/,
  /node_modules\/.*\/node_modules\/.*/,
];

config.transformer.getTransformOptions = async () => ({
  transform: {
    experimentalImportSupport: true,
    inlineRequires: true,
  },
});

config.resolver.sourceExts = [...config.resolver.sourceExts, 'mjs', 'cjs'];

module.exports = config;
