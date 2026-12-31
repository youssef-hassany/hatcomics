// An Arabic comic, right to left, typed with Arabic keys.
import { arabicKey, drawer, newComic, press, settled, start } from "./lib.mjs";
const { page, ctx, shot, end } = await start();
const cdp = await ctx.newCDPSession(page);
await newComic(page, { title: "كوميكس عربي", rtl: true });
await page.waitForTimeout(700);
await page.getByRole("button", { name: /^Two people talking/ }).click(); await page.waitForTimeout(1000);
await shot("rtl-1");
await page.mouse.click(720, 370); await page.waitForTimeout(200);
await drawer(page, "People"); await press(page, "Nour"); await page.waitForTimeout(600);
await drawer(page, "Bubbles"); await page.getByRole("button", { name: "Speech", exact: true }).first().click(); await page.waitForTimeout(500);
// "Just start typing", beginning with the key that writes two letters.
await arabicKey(page, cdp, "لا", "KeyB");
await page.keyboard.type("زم *القبعة* ترجع يا جماعة؟", { delay: 5 }); await page.waitForTimeout(500);
await shot("rtl-2");
await page.keyboard.press("Escape"); await page.waitForTimeout(300);
let c = await settled(page); console.log("bubble says:", c.pages[0].elements.filter((e) => e.type === "balloon").map((e) => e.text).join(" / "));
await drawer(page, "Sounds");
await page.mouse.click(620, 570); await page.waitForTimeout(300);
await page.getByRole("button", { name: "Crash", exact: true }).first().click(); await page.waitForTimeout(900);
await press(page, "Words in English"); await page.waitForTimeout(700);
await shot("rtl-3");
await drawer(page, "Bubbles"); await page.waitForTimeout(500); await shot("rtl-4");
await end();
