/** Waits until the database answers, so the app does not start too early. */
require('dotenv').config({ quiet: true });
const { Client } = require('pg');

const LIMIT = 60; // seconds

async function main() {
  process.stdout.write('  Waiting for the database');
  for (let second = 0; second < LIMIT; second += 1) {
    const client = new Client({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 1000 });
    try {
      await client.connect();
      await client.query('SELECT 1');
      await client.end();
      console.log(' ready');
      return;
    } catch {
      client.end().catch(() => {});
      process.stdout.write('.');
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  }
  console.error(`\n  The database did not answer in ${LIMIT} seconds. Check DATABASE_URL in .env.`);
  process.exit(1);
}

main();
