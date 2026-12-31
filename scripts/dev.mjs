import { spawn } from "node:child_process";
const jobs = ["backend", "frontend"].map((cwd) =>
  spawn("npm", ["run", "dev"], { cwd, stdio: "inherit", detached: true }),
);
let exiting = false;
function stop(code) {
  if (exiting) return;
  exiting = true;
  process.exitCode = code;
  for (const child of jobs)
    if (child.pid)
      try {
        process.kill(-child.pid, "SIGTERM");
      } catch {}
}
for (const child of jobs) child.on("exit", (code) => stop(code ?? 1));
process.on("SIGINT", () => stop(0));
process.on("SIGTERM", () => stop(0));
