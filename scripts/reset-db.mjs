// Deletes the local SQLite database and uploaded files, then re-seeds on the
// next request. Intended for development only.
import fs from "node:fs";
import path from "node:path";

const root = path.join(process.cwd(), "storage");
for (const name of ["lamsa.db", "lamsa.db-shm", "lamsa.db-wal"]) {
  const file = path.join(root, name);
  if (fs.existsSync(file)) fs.rmSync(file);
}
for (const dir of ["uploads", "private"]) {
  const full = path.join(root, dir);
  if (fs.existsSync(full)) fs.rmSync(full, { recursive: true, force: true });
}
console.log("Database reset. It will be re-seeded on the next server start.");
