import { defineCollection } from "astro:content";
import { z } from "astro/zod";
import { glob } from "astro/loaders";

const link = z.object({ label: z.string(), href: z.string() });
const point = z.object({ text: z.string(), detail: z.string() });

const pages = defineCollection({
    loader: glob({ pattern: "**/*.json", base: "./src/content/pages" }),
    schema: z.object({
        title: z.string(),
        description: z.string(),
        heading: z.string().optional(),
        lead: z.string().optional(),
        cta: link.optional(),
        noindex: z.boolean().default(false),
    }),
});

const landing = defineCollection({
    loader: glob({ pattern: "**/*.json", base: "./src/content/landing" }),
    schema: ({ image }) => {
        const shot = z.object({ src: image(), alt: z.string() });
        return z.object({
            name: z.string(),
            edition: z.string(),
            tagline: z.string(),
            headline: z.array(z.string()).min(1),
            subtitle: z.string(),
            install: z.object({
                label: z.string(),
                commands: z.array(z.string()).length(2),
                usageIntro: z.string(),
                usagePrompt: z.string(),
                requirements: z.string(),
                copyLabel: z.string(),
                copiedAnnouncement: z.string(),
                copyFailedAnnouncement: z.string(),
            }),
            outputs: z.object({ label: z.string(), items: z.array(point).min(1) }),
            features: z.object({ label: z.string(), items: z.array(point).min(1) }),
            showcase: z.object({
                label: z.string(),
                themeLabel: z.string(),
                enlargeLabel: z.string(),
                closeLabel: z.string(),
                themes: z.object({ dark: z.string(), light: z.string() }),
                cards: z
                    .array(
                        z.object({
                            format: z.enum(["vertical", "horizontal", "square"]),
                            label: z.string(),
                            size: z.string(),
                            dark: shot,
                            light: shot,
                        }),
                    )
                    .length(3),
                report: link,
            }),
            linksLabel: z.string(),
            newTabLabel: z.string(),
            links: z.array(link).min(1),
        });
    },
});

export const collections = { pages, landing };
