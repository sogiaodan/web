import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // TODO: eslint-plugin-react-hooks 7.1 (pulled in by eslint-config-next
      // 16.4) made this rule stricter and it flags ~14 pre-existing effects.
      // Kept as a warning so the Next.js security upgrade stays minimal;
      // refactor those effects and restore "error" in a follow-up.
      "react-hooks/set-state-in-effect": "warn",
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
