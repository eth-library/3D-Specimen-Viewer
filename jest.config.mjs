const compilerOptions = {
  // web components need native classes
  target: "ES2022",
  // jest needs CommonJS
  module: "CommonJS",
  moduleResolution: "node",
  esModuleInterop: true,
};

export default {
  // "dist" may contain compiled copies of the tests, only run the originals
  roots: ["<rootDir>/src"],
  testEnvironment: "jsdom",
  setupFiles: ["<rootDir>/test/setup.js"],
  moduleNameMapper: {
    "^@ulb-darmstadt/photogrammetry-viewer$":
      "<rootDir>/test/photogrammetry-viewer.mock.js",
  },
  transform: {
    "^.+\\.tsx?$": [
      "ts-jest",
      {
        tsconfig: {
          ...compilerOptions,
          jsx: "react",
          strict: true,
          skipLibCheck: true,
          types: ["jest"],
          ignoreDeprecations: "6.0",
        },
      },
    ],
    // many of the dependencies are only published as ES modules
    "^.+\\.m?js$": [
      "ts-jest",
      {
        diagnostics: false,
        tsconfig: { ...compilerOptions, allowJs: true, isolatedModules: true },
      },
    ],
  },
  transformIgnorePatterns: [],
};
