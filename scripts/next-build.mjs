import { spawnSync } from "node:child_process";

function run(cmd, args, env = {}) {
  const result = spawnSync(cmd, args, {
    stdio: "inherit",
    shell: true,
    env: { ...process.env, ...env },
  });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

run("npx", ["next", "build"], { NEXT_OUTPUT_EXPORT: "1" });
run("node", ["scripts/post-next-export.mjs"]);
