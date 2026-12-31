import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
if (!existsSync("backend/.env")) {
  const template = readFileSync("backend/.env.example", "utf8");
  writeFileSync(
    "backend/.env",
    template.replace(
      /^(DB_PASSWORD|ADMIN_PASSWORD|\w+_TOKEN_SECRET)=$/gm,
      (_, k) =>
        k +
        "=" +
        (k === "ADMIN_PASSWORD"
          ? "Io!9" + randomBytes(10).toString("hex")
          : randomBytes(32).toString("hex")),
    ),
    { flag: "wx", mode: 0o600 },
  );
}
console.log(
  "InstituteOS • Local login details are in backend/.env under ADMIN_EMAIL and ADMIN_PASSWORD.",
);
