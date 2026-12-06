// The app shares pure TypeScript logic with the web app: ../lib (spaced repetition,
// quizzes, grammar, streak, duel rules). Metro only watches this project by default,
// so the shared folder is added here. Nothing else from the parent is bundled.
const path = require("path");
const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);
config.watchFolders = [...(config.watchFolders ?? []), path.resolve(__dirname, "../lib")];

module.exports = config;
