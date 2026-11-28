import { defineConfig, fontProviders } from "astro/config";
import tailwindcss from "@tailwindcss/vite";
import node from "@astrojs/node";
import sitemap from "@astrojs/sitemap";
import icon from "astro-icon";

// Astro rendering model (Astro 5+, no more `hybrid`):
//   - `output: "static"` (default): every route is prerendered at build time.
//     Opt a single route INTO on-demand/SSR with `export const prerender = false`.
//   - `output: "server"`: every route is server-rendered; opt a route OUT with
//     `export const prerender = true`.
// We keep "static" so the site is fast by default and only the routes that need
// it become dynamic. The node adapter is what makes those on-demand routes work.
export default defineConfig({
    site: "https://git-wrapped.jagoba.dev",
    output: "static",
    adapter: node({
        mode: "standalone",
    }),
    integrations: [
        icon(),
        sitemap({
            filter: page => !page.endsWith("/404/"),
        }),
    ],
    fonts: [
        {
            provider: fontProviders.google(),
            name: "Inter Tight",
            cssVariable: "--font-inter-tight",
            weights: [400, 500, 600, 700],
            styles: ["normal"],
            subsets: ["latin"],
            fallbacks: ["Helvetica Neue", "Helvetica", "Arial", "sans-serif"],
        },
    ],
    vite: {
        plugins: [tailwindcss()],
    },
});
