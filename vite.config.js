import { defineConfig } from "vite";
import { fileURLToPath } from "node:url";

// The wallpaper's shaders are text to the minifier; this drops their comments and indentation.
const smallShaders = {
  name: "small-shaders",
  apply: "build",
  transform: {
    filter: { id: /wallpaper\.js$/ },
    handler: (code) =>
      code.replace(/`(#version 300 es)\n([^`]*)`/g, (_, version, source) => {
        const small = source
          .replace(/\/\/.*$/gm, "")
          .replace(/\s+/g, " ")
          .replace(/ ?([-+*/=<>?:;,(){}]) ?/g, "$1");
        return `\`${version}\n${small}\``;
      }),
  },
};

export default defineConfig({
  plugins: [smallShaders],
  build: {
    // Fonts stay files: the CSP in public/_headers has no `data:` for them.
    assetsInlineLimit: (file) => (file.endsWith(".woff2") ? false : undefined),
    rolldownOptions: {
      input: {
        main: fileURLToPath(new URL("./index.html", import.meta.url)),
        notFound: fileURLToPath(new URL("./404.html", import.meta.url)),
      },
    },
  },
});
