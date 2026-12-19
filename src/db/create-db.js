import 'dotenv/config';
import pg from 'pg';

if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL is not set. Copy .env.example to .env first.');
  process.exit(1);
}

const target = new URL(process.env.DATABASE_URL);
const dbName = target.pathname.replace('/', '');
if (!/^[A-Za-z0-9_]+$/.test(dbName)) {
  console.error('Database name may only contain letters, digits and underscore.');
  process.exit(1);
}
// Connect to the default "postgres" database to be able to create ours
target.pathname = '/postgres';
const client = new pg.Client({ connectionString: target.toString() });

async function main() {
  await client.connect();
  try {
    await client.query(`CREATE DATABASE ${dbName};`);
    console.log(`✅ Database "${dbName}" created successfully!`);
  } catch (err) {
    if (err.code === '42P04') {
      console.log(`ℹ️ Database "${dbName}" already exists.`);
    } else {
      console.error('❌ Error creating database:', err.message);
    }
  } finally {
    await client.end();
  }
}

main();
