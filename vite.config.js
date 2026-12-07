import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const rootDirectory = fileURLToPath(new URL(".", import.meta.url));
const { version } = JSON.parse(readFileSync(resolve(rootDirectory, "package.json"), "utf8"));

export default defineConfig({
    base: "./",
    plugins: [{
        name: "html-app-version",
        transformIndexHtml(html) {
            return html.replace(/%APP_VERSION%/g, version);
        },
    }],
    build: {
        rollupOptions: {
            input: {
                main: resolve(rootDirectory, "index.html"),
                plot: resolve(rootDirectory, "plot.html"),
            },
        },
    },
});
