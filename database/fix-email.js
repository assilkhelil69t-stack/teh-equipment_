import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DB_PATH = path.join(__dirname, 'teh_database.db');

console.log('Database path:', DB_PATH);

const db = new Database(DB_PATH);

try {
  console.log('Making email column nullable...');
  
  // Create new users table with nullable email
  db.exec(`
    CREATE TABLE users_new (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT,
      phone TEXT,
      password TEXT NOT NULL,
      role TEXT DEFAULT 'member',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      CHECK (email IS NOT NULL OR phone IS NOT NULL)
    )
  `);
  
  // Copy existing data
  db.exec(`
    INSERT INTO users_new (id, name, email, password, role, created_at)
    SELECT id, name, email, password, role, created_at FROM users
  `);
  
  // Drop old table
  db.exec('DROP TABLE users');
  
  // Rename new table
  db.exec('ALTER TABLE users_new RENAME TO users');
  
  // Create unique indexes
  db.exec('CREATE UNIQUE INDEX IF NOT EXISTS users_email_unique ON users(email)');
  db.exec('CREATE UNIQUE INDEX IF NOT EXISTS users_phone_unique ON users(phone)');
  
  console.log('Email column made nullable successfully');
  
  // Verify the change
  const columns = db.prepare("PRAGMA table_info(users)").all();
  console.log('\nUpdated users table columns:');
  columns.forEach((col) => {
    console.log(`  ${col.name}: ${col.type} ${col.notnull ? 'NOT NULL' : 'NULL'}`);
  });
  
} catch (error) {
  console.error('Error making email column nullable:', error);
}

db.close();
console.log('Migration completed');
