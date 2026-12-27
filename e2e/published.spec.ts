import { readFile, readdir } from "node:fs/promises";
import { expect, test } from "@playwright/test";

test("test games are only in the test build", async () => {
  const code = async (dir: string) =>
    (await Promise.all((await readdir(`${dir}/assets`)).filter((f) => f.endsWith(".js")).map((f) => readFile(`${dir}/assets/${f}`, "utf8")))).join();
  expect(await code("dist-e2e")).toContain("Test Game One");
  expect(await code("dist")).not.toContain("Test Game One");
  expect(await code("dist")).not.toContain("Example Game");
});
