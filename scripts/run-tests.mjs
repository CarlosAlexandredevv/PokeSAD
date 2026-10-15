import { spawnSync } from "node:child_process";
import { globSync } from "node:fs";

const files = globSync("src/**/*.test.ts");

if (files.length === 0) {
  console.error("Nenhum teste encontrado em src/**/*.test.ts");
  process.exit(1);
}

const child = spawnSync(process.execPath, ["--test", ...files], { stdio: "inherit" });
process.exit(child.status ?? 1);
