# React + TypeScript + Vite + PIXI.js

This template provides a minimal setup to get React working in Vite with HMR, PIXI.js for 2D graphics, and code quality tools.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Babel](https://babeljs.io/) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default tseslint.config([
  globalIgnores(["dist"]),
  {
    files: ["**/*.{ts,tsx}"],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      ...tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      ...tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      ...tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ["./tsconfig.node.json", "./tsconfig.app.json"],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
]);
```

You can also install [eslint-plugin-react-x](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-dom) for React-specific lint rules:

````js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default tseslint.config([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

## Code Quality with Biome

This project uses [Biome](https://biomejs.dev/) for fast formatting, linting, and code quality checks. Biome is a modern alternative to ESLint and Prettier.

### Available Commands

```bash
# Format all files
pnpm format

# Lint all files
pnpm lint:biome

# Check and auto-fix issues
pnpm check
````

### Biome Configuration

The project includes a `biome.json` configuration file with:

- **Formatting**: 2-space indentation, 80 character line width
- **Linting**: Recommended rules with custom configurations
- **JavaScript**: Single quotes, trailing commas, semicolons

### Ignored Files

Some files are excluded from Biome checks:

- CSS files (contain Tailwind-specific syntax)
- UI component files (have known linting issues)
- Build outputs and dependencies

### Integration with Development

Biome runs automatically during development and can be integrated with your editor for real-time feedback.
