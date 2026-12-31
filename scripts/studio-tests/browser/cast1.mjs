// The same person in several panels: one entry in the list, and "Match" reaches every copy.
import { drawer, newComic, press, settled, start } from "./lib.mjs";
const { page, shot, end } = await start();
await newComic(page, { title: "Cast" });
await drawer(page, "Ready-made"); await page.getByRole("button", { name: /^Two people talking/ }).click(); await page.waitForTimeout(600);
await page.mouse.click(830, 180); await drawer(page, "Ready-made"); await page.getByRole("button", { name: /^Two people talking/ }).click(); await page.waitForTimeout(600);
await page.mouse.click(720, 370); await drawer(page, "People"); await page.waitForTimeout(500); await page.getByRole("button", { name: /^Laila/ }).first().click(); await page.waitForTimeout(600);
const people = async () => (await settled(page)).pages[0].elements.filter((e) => e.type === "character").map((e) => `${e.castId.slice(0, 4)} ${e.parts.hair ?? "-"} ${e.parts.face} ${e.colors.top ?? ""}`).join(" | ");
console.log(await people()); console.log("listed:", await page.getByRole("button", { name: /^Person \d/ }).count()); await shot("cast-1");
console.log("offered before changing anything:", await page.getByRole("button", { name: /to match$/ }).count());
const side = page.getByRole("complementary", { name: /Change/ });
await side.getByRole("group", { name: "What to change" }).getByRole("button", { name: "Hair", exact: true }).click(); await page.waitForTimeout(500);
await side.getByRole("button", { name: /bun/i }).first().click(); await page.waitForTimeout(400); console.log(await people()); console.log("listed:", await page.getByRole("button", { name: /^Person \d/ }).count());
const match = page.getByRole("button", { name: /to match$/ }); console.log(await match.innerText()); await match.click(); await page.waitForTimeout(400); console.log(await people()); console.log("listed:", await page.getByRole("button", { name: /^Person \d/ }).count(), "offered:", await match.count()); await shot("cast-2");
await end();
