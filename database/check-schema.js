import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DB_PATH = path.join(__dirname, 'teh_database.db');

console.log('Database path:', DB_PATH);

const db = new Database(DB_PATH);

// Check users table schema
const columns = db.prepare("PRAGMA table_info(users)").all();
console.log('\nUsers table columns:');
columns.forEach((col) => {
  console.log(`  ${col.name}: ${col.type} ${col.notnull ? 'NOT NULL' : 'NULL'} ${col.dflt_value ? `DEFAULT ${col.dflt_value}` : ''} ${col.pk ? 'PRIMARY KEY' : ''}`);
});

// Check indexes
const indexes = db.prepare("PRAGMA index_list(users)").all();
console.log('\nUsers table indexes:');
indexes.forEach((idx) => {
  console.log(`  ${idx.name}: ${idx.unique ? 'UNIQUE' : 'NON-UNIQUE'}`);
});

db.close();
