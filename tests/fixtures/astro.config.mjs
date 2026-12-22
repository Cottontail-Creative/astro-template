import { fileURLToPath } from "node:url";
import base from "../../astro.config.mjs";

// The site's own config, with tests/fixtures/site.config.ts in place of the
// root site.config.ts. Used by `astro build --config` in the tests only.
export default {
  ...base,
  vite: {
    ...base.vite,
    resolve: {
      alias: [
        {
          find: /^(\.\.\/)+site\.config$/,
          replacement: fileURLToPath(
            new URL("./site.config.ts", import.meta.url),
          ),
        },
      ],
    },
  },
};
