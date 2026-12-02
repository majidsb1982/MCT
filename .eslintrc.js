module.exports = {
  root: true,
  env: {
    browser: true,
    es2022: true,
  },
  plugins: [],
  languageOptions: {
    ecmaVersion: 2022,
  },
  overrides: [
    {
      files: ["js/modules/**/*.js"],
      languageOptions: {
        sourceType: "module",
      },
      rules: {
        "no-undef": "off",
        "no-unused-vars": ["warn", { args: "none", varsIgnorePattern: "^_", caughtErrors: "none" }],
      },
    },
    {
      files: ["js/core.js", "js/pages.js", "js/features.js", "js/app.js", "sw.js"],
      languageOptions: {
        sourceType: "script",
      },
      rules: {
        "no-undef": "off",
        "no-redeclare": "error",
        "no-dupe-keys": "error",
        "no-dupe-args": "error",
        "no-unreachable": "error",
        "no-unreachable-loop": "error",
        "no-fallthrough": "error",
        "no-constant-condition": "error",
        "no-constant-binary-expression": "error",
        "no-cond-assign": "error",
        "no-loss-of-precision": "error",
        "no-unsafe-optional-chaining": "error",
        "no-unsafe-negation": "error",
        "no-useless-backreference": "error",
        "no-async-promise-executor": "error",
        "no-misleading-character-class": "error",
        "no-empty-character-class": "error",
        "valid-typeof": "error",
        "use-isnan": "error",
        "require-atomic-updates": "off",
        "no-unused-vars": ["warn", { args: "none", varsIgnorePattern: "^_", caughtErrors: "none" }],
        "no-empty": ["warn", { allowEmptyCatch: true }],
        "no-console": "off",
        "no-eval": "error",
        "no-implied-eval": "error",
        "no-new-func": "error",
        "no-with": "error",
      },
    },
    {
      files: ["tests/**/*.js"],
      languageOptions: {
        sourceType: "module",
      },
      rules: {
        "no-undef": "off",
        "no-unused-vars": ["warn", { args: "none", varsIgnorePattern: "^_" }],
        "no-empty": ["warn", { allowEmptyCatch: true }],
      },
    },
  ],
};
