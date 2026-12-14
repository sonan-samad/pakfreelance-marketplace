import pg from 'pg';

const client = new pg.Client({
  host: 'localhost',
  user: 'postgres',
  password: 'admin123',
  port: 5432,
});

async function main() {
  await client.connect();
  try {
    await client.query('CREATE DATABASE pakfreelance;');
    console.log('✅ Database "pakfreelance" created successfully!');
  } catch (err) {
    if (err.code === '42P04') {
      console.log('ℹ️ Database "pakfreelance" already exists.');
    } else {
      console.error('❌ Error creating database:', err.message);
    }
  } finally {
    await client.end();
  }
}

main();
