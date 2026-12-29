import { existsSync, writeFileSync } from "node:fs";

if (!existsSync(".env")) {
  writeFileSync(
    ".env",
    'DATABASE_URL="file:./dev.db"\n'
  );

  console.log("Environment file created.");
} else {
  console.log("Existing environment file preserved.");
}