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
  ]),
  {
    // react-hooks/set-state-in-effect (dari eslint-plugin-react-hooks v7,
    // bagian React Compiler rules) sering false-positive untuk pola fetch
    // data saat mount (useEffect(() => { load(); }, [load])) yang memang
    // pola sah, bukan "derived state" yang jadi target asli rule ini.
    // Dimatikan di sini; boleh diaktifkan lagi kalau nanti hook-hook
    // fetch-on-mount ini direfactor satu per satu.
    rules: {
      "react-hooks/set-state-in-effect": "off",
    },
  },
]);

export default eslintConfig;