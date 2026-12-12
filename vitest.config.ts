import { readFileSync } from "node:fs";
import { defineConfig, type Plugin } from "vitest/config";

function widgetText(): Plugin {
  return {
    name: "widget-text",
    load(id) {
      const path = id.split("?")[0];
      if (path?.endsWith(".widget.js")) {
        return `export default ${JSON.stringify(readFileSync(path, "utf8"))}`;
      }
      return null;
    },
  };
}

export default defineConfig({
  plugins: [widgetText()],
  test: {
    environment: "node",
    include: ["test/**/*.test.ts"],
  },
});
