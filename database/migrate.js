import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DB_PATH = path.join(__dirname, 'teh_database.db');

console.log('Database path:', DB_PATH);
console.log('Database file exists:', fs.existsSync(DB_PATH));

const db = new Database(DB_PATH);

// Check if users table has phone column
const columns = db.prepare("PRAGMA table_info(users)").all();
const hasPhoneColumn = columns.some((col) => col.name === 'phone');

console.log('Has phone column:', hasPhoneColumn);

if (!hasPhoneColumn) {
  console.log('Adding phone column to users table...');
  try {
    db.exec('ALTER TABLE users ADD COLUMN phone TEXT');
    console.log('Phone column added successfully');
  } catch (error) {
    console.error('Error adding phone column:', error);
  }
} else {
  console.log('Phone column already exists');
}

db.close();
console.log('Migration completed');
