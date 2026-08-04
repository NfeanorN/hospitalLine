const fs = require("fs");
const path = require("path");

const envPath = path.join(
  "C:/Users/Feanor/OneDrive/Рабочий стол/Prog🦾/Assistenza",
  ".env.local",
);
const env = fs.readFileSync(envPath, "utf8");
const m = env.match(/^DATABASE_URL=(.+)$/m);
if (!m) {
  console.error("no DATABASE_URL");
  process.exit(1);
}
const url = m[1].trim().replace(/^["']|["']$/g, "");
const sql = fs.readFileSync(
  path.join(__dirname, "schema.sql"),
  "utf8",
);

async function main() {
  let Client;
  try {
    ({ Client } = require("pg"));
  } catch {
    console.error("pg not found — installing...");
    require("child_process").execSync("npm install pg --no-save", {
      stdio: "inherit",
      cwd: path.join(__dirname, ".."),
    });
    ({ Client } = require("pg"));
  }

  const client = new Client({
    connectionString: url,
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: 30000,
  });
  await client.connect();
  console.log("connected");
  await client.query(sql);
  console.log("schema applied ok");
  const r = await client.query(
    `SELECT tablename FROM pg_tables
     WHERE schemaname='public'
       AND tablename IN ('clinics','tickets','windows','rooms','categories')
     ORDER BY 1`,
  );
  console.log(r.rows.map((x) => x.tablename).join(","));
  await client.end();
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
