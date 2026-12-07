import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import Database from 'better-sqlite3';
import { DataType, newDb } from 'pg-mem';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const originalDbPath = process.env.DB_PATH;
const originalDatabaseUrl = process.env.DATABASE_URL;
const originalDatabaseUrlUnpooled = process.env.DATABASE_URL_UNPOOLED;
const testDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'teh-db-test-'));
const targetPath = path.join(testDirectory, 'target.db');
const sourcePath = path.join(testDirectory, 'source.db');
process.env.DB_PATH = targetPath;
delete process.env.DATABASE_URL;

const database = await import('./db.js');

after(async () => {
  await database.closeDatabase();
  if (originalDbPath === undefined) {
    delete process.env.DB_PATH;
  } else {
    process.env.DB_PATH = originalDbPath;
  }
  if (originalDatabaseUrl === undefined) {
    delete process.env.DATABASE_URL;
  } else {
    process.env.DATABASE_URL = originalDatabaseUrl;
  }
  if (originalDatabaseUrlUnpooled === undefined) {
    delete process.env.DATABASE_URL_UNPOOLED;
  } else {
    process.env.DATABASE_URL_UNPOOLED = originalDatabaseUrlUnpooled;
  }
  fs.rmSync(testDirectory, { recursive: true, force: true });
});

test('imports the complete SQLite backup and hashes legacy user passwords', async () => {
  await database.initializeDatabase();
  const source = new Database(sourcePath);
  source.exec(fs.readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'));
  source.prepare('INSERT INTO users (id, name, email, password, role) VALUES (?, ?, ?, ?, ?)')
    .run(1, 'Test Admin', 'admin@example.test', 'legacy-password', 'admin');
  source.prepare('INSERT INTO categories (id, name, image) VALUES (?, ?, ?)')
    .run(1, 'Test Category', 'data:image/png;base64,Y2F0');
  source.prepare('INSERT INTO subcategories (id, name, category_name) VALUES (?, ?, ?)')
    .run(1, 'Test Subcategory', 'Test Category');
  source.prepare(`
    INSERT INTO products (id, name, code, category, sub_category, image, price)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run('test-product', 'Test Product', 'TE-TEST', 'Test Category', 'Test Subcategory', 'data:image/png;base64,cHJvZHVjdA==', '£125.50');
  source.prepare('INSERT INTO offers (id, product_id, discount_percentage, image) VALUES (?, ?, ?, ?)')
    .run(1, 'test-product', 10, 'data:image/png;base64,b2ZmZXI=');
  source.prepare('INSERT INTO quotes (id, company_name, email) VALUES (?, ?, ?)')
    .run('TEST-RFQ', 'Test Company', 'contact@example.test');
  source.close();

  const counts = await database.importDatabaseFromPath(sourcePath);
  const importedUser = await database.getUserByEmail('admin@example.test');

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
  assert.equal((await database.getAllUsers())[0].password, undefined);
  assert.equal((await database.getProductById('test-product'))?.image, 'data:image/png;base64,cHJvZHVjdA==');
  assert.equal((await database.getProductsByPriceRange(100, 150)).length, 1);
  assert.equal((await database.getAllOffers()).length, 1);
  assert.equal(await database.hasDatabaseBeenImported(), true);
  assert.equal(await database.updateCategory('Test Category', 'Renamed Category'), true);
  assert.equal((await database.getProductById('test-product'))?.category, 'Renamed Category');
  assert.deepEqual(await database.getSubcategoriesByCategory('Renamed Category'), ['Test Subcategory']);
  assert.equal(await database.createUser('New Member', 'new@example.test', undefined, 'new-password-123'), true);
  const newUser = await database.getUserByEmail('new@example.test');
  assert.ok(newUser);
  assert.notEqual(newUser.password, 'new-password-123');
  assert.equal(database.verifyUserPassword('new-password-123', newUser.password), true);
  await assert.rejects(database.importDatabaseFromPath(sourcePath), /not empty/i);
});

test('imports SQLite data into the PostgreSQL adapter', async () => {
  await database.closeDatabase();

  const memoryDatabase = newDb();
  memoryDatabase.public.registerFunction({
    name: 'pg_get_serial_sequence',
    args: [DataType.text, DataType.text],
    returns: DataType.text,
    implementation: (table: string, column: string) => `${table}_${column}_seq`,
  });
  memoryDatabase.public.registerFunction({
    name: 'setval',
    args: [DataType.text, DataType.integer, DataType.bool],
    returns: DataType.integer,
    implementation: (_sequence: string, value: number) => value,
  });
  const MemoryPool = memoryDatabase.adapters.createPg().Pool;
  await database.initializeDatabase(new MemoryPool());

  const counts = await database.importDatabaseFromPath(sourcePath);
  const importedUser = await database.getUserByEmail('admin@example.test');

  assert.deepEqual(counts, {
    users: 1,
    categories: 1,
    subcategories: 1,
    products: 1,
    offers: 1,
    quotes: 1
  });
  assert.ok(importedUser);
  assert.equal(database.verifyUserPassword('legacy-password', importedUser.password), true);
  assert.equal((await database.getProductById('test-product'))?.image, 'data:image/png;base64,cHJvZHVjdA==');
  assert.deepEqual(await database.getSubcategoriesByCategory('Test Category'), ['Test Subcategory']);
  assert.equal((await database.getAllOffers()).length, 1);
  assert.equal((await database.getAllQuotes()).length, 1);
  assert.equal(await database.hasDatabaseBeenImported(), true);
  await assert.rejects(database.importDatabaseFromPath(sourcePath), /not empty/i);
});

test('requires a TLS PostgreSQL URL instead of ephemeral production storage', async () => {
  await database.closeDatabase();
  const originalNodeEnv = process.env.NODE_ENV;
  const originalDatabaseUrlUnpooled = process.env.DATABASE_URL_UNPOOLED;
  process.env.NODE_ENV = 'production';
  delete process.env.DATABASE_URL;
  delete process.env.DATABASE_URL_UNPOOLED;

  await assert.rejects(database.initializeDatabase(), /DATABASE_URL or DATABASE_URL_UNPOOLED must be configured for production/i);

  process.env.DATABASE_URL = 'postgresql://user:password@localhost/database?sslmode=disable';
  await assert.rejects(database.initializeDatabase(), /DATABASE_URL must require TLS/i);

  delete process.env.DATABASE_URL;
  process.env.DATABASE_URL_UNPOOLED = 'postgresql://user:password@localhost/database?sslmode=disable';
  await assert.rejects(database.initializeDatabase(), /DATABASE_URL_UNPOOLED must require TLS/i);

  if (originalDatabaseUrlUnpooled === undefined) {
    delete process.env.DATABASE_URL_UNPOOLED;
  } else {
    process.env.DATABASE_URL_UNPOOLED = originalDatabaseUrlUnpooled;
  }
  if (originalNodeEnv === undefined) {
    delete process.env.NODE_ENV;
  } else {
    process.env.NODE_ENV = originalNodeEnv;
  }
});
