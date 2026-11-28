import { expect, test, type Page } from "@playwright/test";
import home from "../../src/content/landing/home.json" with { type: "json" };
import index from "../../src/content/pages/index.json" with { type: "json" };
import notFound from "../../src/content/pages/404.json" with { type: "json" };

const COMMANDS = ["/plugin marketplace add jagobainda/git-wrapped", "/plugin install git-wrapped@jagobainda"];
const { install, showcase } = home;

async function openHome(page: Page) {
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-entered", "true");
    await page.evaluate(() => document.fonts.ready);
}

test("home loads without console errors and with the SEO copy", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", message => message.type() === "error" && errors.push(message.text()));
    page.on("pageerror", error => errors.push(error.message));

    await openHome(page);

    await expect(page).toHaveTitle(index.title);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", index.description);
    expect(errors).toEqual([]);
});

test("fits the viewport without scrolling", async ({ page }) => {
    const viewports = [
        { name: "desktop", width: 1280, height: 720 },
        { name: "tablet", width: 768, height: 1024 },
        { name: "mobile", width: 360, height: 740 },
    ];
    for (const { name, width, height } of viewports) {
        await test.step(`${name} ${width}×${height}`, async () => {
            await page.setViewportSize({ width, height });
            await openHome(page);
            const size = await page.evaluate(() => ({
                scrollWidth: document.documentElement.scrollWidth,
                scrollHeight: document.documentElement.scrollHeight,
                innerWidth,
                innerHeight,
            }));
            expect.soft(size.scrollHeight, `${name} scrollHeight`).toBeLessThanOrEqual(size.innerHeight);
            expect.soft(size.scrollWidth, `${name} scrollWidth`).toBeLessThanOrEqual(size.innerWidth);
        });
    }
});

test("shows exactly the install commands", async ({ page }) => {
    expect(install.commands).toEqual(COMMANDS);

    await page.goto("/");

    await expect(page.locator("[data-copy] code")).toHaveText(COMMANDS);
});

test("copy button writes the command to the clipboard and announces it", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/");
    const [command] = COMMANDS;

    await page.getByRole("button", { name: `${install.copyLabel}: ${command}` }).click();

    const status = page.locator(`[data-copy][data-command="${command}"]`).getByRole("status");
    await expect(status).toHaveText(install.copiedAnnouncement);
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(command);
});

test("theme switch swaps the cards to light from the keyboard", async ({ page }) => {
    await page.goto("/");
    const shots = page.locator("#shots");
    const [card] = showcase.cards;
    const dark = page.getByAltText(card.dark.alt, { exact: true });
    const light = page.getByAltText(card.light.alt, { exact: true });

    await expect(shots).toHaveAttribute("data-shots-theme", "dark");
    await expect(dark).toBeVisible();
    await expect(light).toBeHidden();

    await page.getByRole("radio", { name: showcase.themes.dark }).focus();
    await page.keyboard.press("ArrowRight");

    const lightRadio = page.getByRole("radio", { name: showcase.themes.light });
    await expect(lightRadio).toBeChecked();
    await expect(lightRadio).toBeFocused();
    await expect(shots).toHaveAttribute("data-shots-theme", "light");
    await expect(light).toBeVisible();
    await expect(dark).toBeHidden();
});

test.describe("with reduced motion", () => {
    test.use({ reducedMotion: "reduce" });

    test("content is visible immediately", async ({ page }) => {
        await page.goto("/", { waitUntil: "domcontentloaded" });

        await expect(page.locator("html")).not.toHaveAttribute("data-motion", "on");
        const states = await page.locator("[data-enter]").evaluateAll(elements =>
            elements.map(element => {
                const { opacity, transform } = getComputedStyle(element);
                return { opacity, transform: transform === "none" ? "matrix(1, 0, 0, 1, 0, 0)" : transform };
            }),
        );
        expect(states.length).toBeGreaterThan(0);
        expect(states).toEqual(states.map(() => ({ opacity: "1", transform: "matrix(1, 0, 0, 1, 0, 0)" })));
    });
});

test("unknown route returns the styled 404 page", async ({ page }) => {
    const response = await page.goto("/this-page-does-not-exist");

    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1, name: notFound.heading })).toBeVisible();
    const body = page.locator("body");
    await expect(body).toHaveCSS("background-color", "rgb(230, 230, 227)");
    await expect(body).toHaveCSS("font-family", /Inter Tight/);
});
