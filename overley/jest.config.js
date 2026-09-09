/** @type {import('ts-jest').JestConfigWithTsJest} */
module.exports = {
  preset: "ts-jest",
  testEnvironment: "jsdom",
  setupFilesAfterEnv: ["<rootDir>/jest.setup.js"],
  moduleNameMapper: {
    // Handle CSS imports (with CSS modules)
    // https://jestjs.io/docs/webpack#mocking-css-modules
    "^.+\\.module\\.(css|sass|scss)$": "identity-obj-proxy",

    // Handle CSS imports (without CSS modules)
    "^.+\\.(css|sass|scss)$": "<rootDir>/__mocks__/styleMock.js",

    // Handle image imports
    "^.+\\.(png|jpg|jpeg|gif|webp|avif|ico|bmp|svg)$": "<rootDir>/__mocks__/fileMock.js",

    // Mock ES modules that cause issues
    "^react-markdown$": "<rootDir>/__mocks__/react-markdown.js",
    "^remark-gfm$": "<rootDir>/__mocks__/styleMock.js",

    // For handling module aliases if you have any in your tsconfig
    "^@/(.*)$": "<rootDir>/src/$1",
  },
  transform: {
    "^.+\\.(ts|tsx)$": ["ts-jest", { tsconfig: "./tsconfig.json" }],
  },
  testPathIgnorePatterns: ["<rootDir>/node_modules/"],
  // The nested copy shares the root runner's identical manual mocks.
  modulePathIgnorePatterns: ["<rootDir>/overley/__mocks__/"],
  modulePaths: ["<rootDir>/src/"],
  moduleFileExtensions: ["ts", "tsx", "js", "jsx", "json", "node"],
  testMatch: ["**/__tests__/**/*.test.(ts|tsx|js|jsx)"],
  // Allow Jest to transform ES modules in node_modules that are imported by AnalysisPanel
  transformIgnorePatterns: [
    "/node_modules/(?!react-markdown|remark-gfm|micromark|micromark-.*|unist-.*|unified|bail|is-plain-obj|mdast-.*|decode-named-character-reference|character-entities|property-information|hast-.*|space-separated-tokens|comma-separated-tokens|vfile|escape-string-regexp|markdown-table).+\\.js$"
  ]
};
