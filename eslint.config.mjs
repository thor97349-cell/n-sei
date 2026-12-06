import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // ffmpeg.wasm gerado pelo Emscripten, copiado de node_modules no install/build.
    "public/editor/vendor/**",
    // Jogo Mudança!: projeto Vite à parte, e o build dele em public/mudanca.
    "mudanca/**",
    "public/mudanca/**",
  ]),
]);

export default eslintConfig;
