// Every ui label the code asks for by name exists in English. A missing one shows its raw key on the page.
import { readdirSync, readFileSync } from "node:fs";
import { expect, it } from "vitest";
import en from "./en.json";

it("every label key in the code exists in en.json", () => {
  const src = new URL("../", import.meta.url);
  const missing = (readdirSync(src, { recursive: true }) as string[])
    .filter((f) => f.endsWith(".ts") && !f.endsWith(".test.ts"))
    .flatMap((f) => [...readFileSync(new URL(f.replaceAll("\\", "/"), src), "utf8").matchAll(/"(ui\.[A-Za-z0-9.-]+[A-Za-z0-9])"/g)].map((m) => m[1]))
    .filter((k) => !(k in en));
  expect(missing).toEqual([]);
});
