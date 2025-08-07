module.exports = {
  env: {
    jest: true,
    node: true
  },
  rules: {
    // Allow type assertions for testing
    '@typescript-eslint/no-explicit-any': 'off',
    '@typescript-eslint/no-unused-vars': 'off'
  }
};
