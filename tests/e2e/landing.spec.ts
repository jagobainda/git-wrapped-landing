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

test("home loads without console errors, with the SEO copy and header links in new tabs", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", message => message.type() === "error" && errors.push(message.text()));
    page.on("pageerror", error => errors.push(error.message));

    await openHome(page);

    await expect(page).toHaveTitle(index.title);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", index.description);
    for (const { label, href } of home.links) {
        const link = page.getByRole("link", { name: `${label} ${home.newTabLabel}` });
        await expect(link).toHaveAttribute("href", href);
        await expect(link).toHaveAttribute("target", "_blank");
        await expect(link).toHaveAttribute("rel", /noopener/);
    }
    expect(errors).toEqual([]);
});

test("fits the viewport without scrolling and the headline clears the subtitle", async ({ page }) => {
    const viewports = [
        [2560, 1440],
        [1920, 1080],
        [1440, 900],
        [1366, 768],
        [1280, 720],
        [1024, 768],
        [768, 1024],
        [390, 844],
        [360, 740],
    ];
    await openHome(page);
    for (const [width, height] of viewports) {
        await test.step(`${width}×${height}`, async () => {
            await page.setViewportSize({ width, height });
            await page.evaluate(() => new Promise(requestAnimationFrame));
            const size = await page.evaluate(() => {
                const h1 = getComputedStyle(document.querySelector("h1")!);
                const lines = document.querySelectorAll("h1 [data-enter='line']");
                const last = lines[lines.length - 1];
                const range = document.createRange();
                range.selectNodeContents(last);
                const box = [...range.getClientRects()].at(-1)!;
                const context = document.createElement("canvas").getContext("2d")!;
                context.font = `${h1.fontWeight} ${h1.fontSize} ${h1.fontFamily}`;
                const metrics = context.measureText(last.textContent!.trim());
                return {
                    scrollWidth: document.documentElement.scrollWidth,
                    scrollHeight: document.documentElement.scrollHeight,
                    innerWidth,
                    innerHeight,
                    // Ink bottom: the line box bottom minus the font descent plus the glyphs' real descent.
                    inkBottom: box.bottom - metrics.fontBoundingBoxDescent + metrics.actualBoundingBoxDescent,
                    leadTop: document.querySelector(".lead")!.getBoundingClientRect().top,
                };
            });
            expect.soft(size.scrollHeight, "scrollHeight").toBeLessThanOrEqual(size.innerHeight);
            expect.soft(size.scrollWidth, "scrollWidth").toBeLessThanOrEqual(size.innerWidth);
            if (width >= 1024 && width > height)
                expect.soft(size.inkBottom, "headline ink bottom vs subtitle top").toBeLessThan(size.leadTop);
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
    const trigger = page.getByRole("button", { name: `${showcase.enlargeLabel}: ${card.label}` });
    const dark = trigger.getByAltText(card.dark.alt, { exact: true });
    const light = trigger.getByAltText(card.light.alt, { exact: true });

    await expect(shots).toHaveAttribute("data-shots-theme", "dark");
    await expect(dark).toBeVisible();
    await expect(light).toBeHidden();
    await expect(trigger).toHaveAccessibleName(`${showcase.enlargeLabel}: ${card.dark.alt}`);

    await page.getByRole("radio", { name: showcase.themes.dark }).focus();
    await page.keyboard.press("ArrowRight");

    const lightRadio = page.getByRole("radio", { name: showcase.themes.light });
    await expect(lightRadio).toBeChecked();
    await expect(lightRadio).toBeFocused();
    await expect(shots).toHaveAttribute("data-shots-theme", "light");
    await expect(light).toBeVisible();
    await expect(dark).toBeHidden();
    await expect(trigger).toHaveAccessibleName(`${showcase.enlargeLabel}: ${card.light.alt}`);
});

test("a card opens larger in a dialog and closes back to its trigger", async ({ page }) => {
    await openHome(page);
    const [card] = showcase.cards;
    const trigger = page.getByRole("button", { name: `${showcase.enlargeLabel}: ${card.label}` });
    const dialog = page.getByRole("dialog", { name: `${card.label} ${card.size}` });
    const closeButton = dialog.getByRole("button", { name: showcase.closeLabel });

    await page.getByRole("radio", { name: showcase.themes.light }).check({ force: true });
    const thumbnail = (await trigger.getByAltText(card.light.alt, { exact: true }).boundingBox())!;
    await trigger.click();

    const image = dialog.getByAltText(card.light.alt, { exact: true });
    await expect(dialog).toBeVisible();
    await expect(image).toBeVisible();
    await expect(closeButton).toBeFocused();
    await expect.poll(async () => (await image.boundingBox())!.height).toBeGreaterThan(thumbnail.height);

    await image.click();
    await expect(dialog).not.toHaveAttribute("data-closing");
    await expect(dialog).toBeVisible();

    const viewport = page.viewportSize()!;
    await page.mouse.click(viewport.width - 8, viewport.height - 8);
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();

    await page.keyboard.press("Enter");
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();

    await page.keyboard.press("Enter");
    await expect(dialog).toBeVisible();
    await closeButton.click();
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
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
