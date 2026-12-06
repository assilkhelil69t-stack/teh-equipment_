import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import Database from 'better-sqlite3';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const originalDbPath = process.env.DB_PATH;
const testDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'teh-db-test-'));
const targetPath = path.join(testDirectory, 'target.db');
const sourcePath = path.join(testDirectory, 'source.db');
process.env.DB_PATH = targetPath;

const database = await import('./db.js');

after(() => {
  database.closeDatabase();
  if (originalDbPath === undefined) {
    delete process.env.DB_PATH;
  } else {
    process.env.DB_PATH = originalDbPath;
  }
  fs.rmSync(testDirectory, { recursive: true, force: true });
});

test('imports the complete SQLite backup and hashes legacy user passwords', () => {
  const source = new Database(sourcePath);
  source.exec(fs.readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'));
  source.prepare('INSERT INTO users (id, name, email, password, role) VALUES (?, ?, ?, ?, ?)')
    .run(1, 'Test Admin', 'admin@example.test', 'legacy-password', 'admin');
  source.prepare('INSERT INTO categories (id, name, image) VALUES (?, ?, ?)')
    .run(1, 'Test Category', 'data:image/png;base64,Y2F0');
  source.prepare('INSERT INTO subcategories (id, name, category_name) VALUES (?, ?, ?)')
    .run(1, 'Test Subcategory', 'Test Category');
  source.prepare(`
    INSERT INTO products (id, name, code, category, sub_category, image)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run('test-product', 'Test Product', 'TE-TEST', 'Test Category', 'Test Subcategory', 'data:image/png;base64,cHJvZHVjdA==');
  source.prepare('INSERT INTO offers (id, product_id, discount_percentage, image) VALUES (?, ?, ?, ?)')
    .run(1, 'test-product', 10, 'data:image/png;base64,b2ZmZXI=');
  source.prepare('INSERT INTO quotes (id, company_name, email) VALUES (?, ?, ?)')
    .run('TEST-RFQ', 'Test Company', 'contact@example.test');
  source.close();

  const counts = database.importDatabaseFromPath(sourcePath);
  const importedUser = database.getUserByEmail('admin@example.test');

  assert.deepEqual(counts, {
    categories: 1,
    users: 1,
    subcategories: 1,
    products: 1,
    offers: 1,
    quotes: 1
  });
  assert.ok(importedUser);
  assert.notEqual(importedUser.password, 'legacy-password');
  assert.equal(database.verifyUserPassword('legacy-password', importedUser.password), true);
  assert.equal(database.getAllUsers()[0].password, undefined);
  assert.equal(database.getProductById('test-product').image, 'data:image/png;base64,cHJvZHVjdA==');
  assert.equal(database.hasDatabaseBeenImported(), true);
  assert.equal(database.createUser('New Member', 'new@example.test', undefined, 'new-password-123'), true);
  const newUser = database.getUserByEmail('new@example.test');
  assert.ok(newUser);
  assert.notEqual(newUser.password, 'new-password-123');
  assert.equal(database.verifyUserPassword('new-password-123', newUser.password), true);
  assert.throws(() => database.importDatabaseFromPath(sourcePath), /not empty/i);
});
