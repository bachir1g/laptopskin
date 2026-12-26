import fs from "node:fs";

const sql = fs.readFileSync("src/lib/schema.sql", "utf8").replace(/\r\n/g, "\n");
if (sql.includes("`")) throw new Error("schema.sql must not contain backticks");
const out =
  "// Generated from schema.sql - single source of truth for the SQLite schema.\n" +
  "export const SCHEMA_SQL = String.raw`\n" +
  sql +
  "`;\n";
fs.writeFileSync("src/lib/schema.ts", out);
console.log("schema.ts regenerated,", out.length, "bytes");
