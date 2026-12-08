import Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';
import { Pool, type PoolClient } from 'pg';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = process.env.DB_PATH
  ? path.resolve(process.env.DB_PATH)
  : path.join(__dirname, 'teh_database.db');
const SQLITE_SCHEMA_PATH = path.join(__dirname, 'schema.sql');
const POSTGRES_SCHEMA_PATH = path.join(__dirname, 'schema.postgres.sql');
const tableNames = ['users', 'categories', 'subcategories', 'products', 'offers', 'quotes'] as const;
type TableName = (typeof tableNames)[number];
type Row = Record<string, any>;

let sqliteDatabase: Database.Database | null = null;
let postgresPool: Pool | null = null;

function isPasswordHash(password: string): boolean {
  return /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/.test(password);
}

function getSqliteDatabase(): Database.Database {
  if (!sqliteDatabase) {
    throw new Error('SQLite database has not been initialized.');
  }
  return sqliteDatabase;
}

function getPostgresPool(): Pool {
  if (!postgresPool) {
    throw new Error('PostgreSQL database has not been initialized.');
  }
  return postgresPool;
}

function toPostgresPlaceholders(sql: string): string {
  let index = 0;
  return sql.replace(/\?/g, () => `$${++index}`);
}

async function queryRows<T extends Row = Row>(
  sql: string,
  parameters: unknown[] = [],
  client?: PoolClient,
): Promise<T[]> {
  if (postgresPool) {
    const result = await (client ?? postgresPool).query(toPostgresPlaceholders(sql), parameters);
    return result.rows as T[];
  }
  return getSqliteDatabase().prepare(sql).all(...parameters) as T[];
}

async function queryOne<T extends Row = Row>(
  sql: string,
  parameters: unknown[] = [],
  client?: PoolClient,
): Promise<T | undefined> {
  return (await queryRows<T>(sql, parameters, client))[0];
}

async function execute(
  sql: string,
  parameters: unknown[] = [],
  client?: PoolClient,
): Promise<number> {
  if (postgresPool) {
    const result = await (client ?? postgresPool).query(toPostgresPlaceholders(sql), parameters);
    return result.rowCount ?? 0;
  }
  return getSqliteDatabase().prepare(sql).run(...parameters).changes;
}

async function hashLegacyPasswords(): Promise<void> {
  const users = await queryRows<{ id: number; password: string }>('SELECT id, password FROM users');
  for (const user of users) {
    if (!isPasswordHash(user.password)) {
      await execute('UPDATE users SET password = ? WHERE id = ?', [bcrypt.hashSync(user.password, 12), user.id]);
    }
  }
}

function initializeSqliteDatabase(): void {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  console.log('Database path:', DB_PATH);
  console.log('Database file exists:', fs.existsSync(DB_PATH));
  sqliteDatabase = new Database(DB_PATH);
  sqliteDatabase.pragma('foreign_keys = ON');
  sqliteDatabase.pragma('journal_mode = WAL');

  const database = sqliteDatabase;
  const tableExists = database.prepare(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'products'",
  ).get();

  if (!tableExists) {
    database.exec(fs.readFileSync(SQLITE_SCHEMA_PATH, 'utf8'));
  } else {
    const addColumnIfMissing = (table: string, column: string, definition: string): void => {
      const columns = database.pragma(`table_info(${table})`) as Array<{ name: string }>;
      if (!columns.some((entry) => entry.name === column)) {
        database.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
      }
    };

    addColumnIfMissing('users', 'phone', 'TEXT');
    addColumnIfMissing('products', 'is_offer', 'INTEGER DEFAULT 0');
    addColumnIfMissing('offers', 'image', 'TEXT');
    addColumnIfMissing('quotes', 'user_id', 'INTEGER');
    database.exec(`CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY, user_id INTEGER NOT NULL, product_id TEXT NOT NULL,
      payment_ref TEXT UNIQUE, amount INTEGER NOT NULL, currency TEXT NOT NULL DEFAULT 'TND',
      status TEXT NOT NULL DEFAULT 'pending', details TEXT NOT NULL DEFAULT '{}',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`);

    const quotesTableExists = database.prepare(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'quotes'",
    ).get();
    if (!quotesTableExists) {
      database.exec(`
        CREATE TABLE quotes (
          id TEXT PRIMARY KEY,
          company_name TEXT NOT NULL,
          contact_person TEXT DEFAULT '',
          email TEXT NOT NULL,
          phone TEXT DEFAULT '',
          project_type TEXT DEFAULT '',
          timeline TEXT DEFAULT '',
          notes TEXT DEFAULT '',
          items TEXT DEFAULT '[]',
          status TEXT DEFAULT 'Received & Assigned to Specialist',
          submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          custom_engineering_support INTEGER DEFAULT 0,
          estimated_pricing_range TEXT DEFAULT '',
          specialist_notes TEXT DEFAULT ''
        )
      `);
    }
  }

  database.exec('CREATE TABLE IF NOT EXISTS migration_metadata (key TEXT PRIMARY KEY, value TEXT NOT NULL)');
}

export async function initializeDatabase(poolOverride?: Pool): Promise<void> {
  if (sqliteDatabase || postgresPool) {
    return;
  }

  if (poolOverride) {
    postgresPool = poolOverride;
  } else {
    const configuredDatabaseUrl = process.env.DATABASE_URL?.trim();
    const databaseUrl = configuredDatabaseUrl
      || (process.env.NODE_ENV === 'production' ? process.env.DATABASE_URL_UNPOOLED?.trim() : undefined);
    const databaseUrlVariable = configuredDatabaseUrl ? 'DATABASE_URL' : 'DATABASE_URL_UNPOOLED';
    if (!databaseUrl) {
      if (process.env.NODE_ENV === 'production') {
        throw new Error('DATABASE_URL or DATABASE_URL_UNPOOLED must be configured for production; refusing to use ephemeral local SQLite storage.');
      }
      initializeSqliteDatabase();
      await hashLegacyPasswords();
      return;
    }

    const parsedUrl = new URL(databaseUrl);
    if (!['postgres:', 'postgresql:'].includes(parsedUrl.protocol)) {
      throw new Error(`${databaseUrlVariable} must use PostgreSQL.`);
    }
    const sslMode = parsedUrl.searchParams.get('sslmode')?.toLowerCase();
    if (!sslMode) {
      parsedUrl.searchParams.set('sslmode', 'require');
    } else if (!['require', 'verify-ca', 'verify-full'].includes(sslMode)) {
      throw new Error(`${databaseUrlVariable} must require TLS.`);
    }

    postgresPool = new Pool({
      connectionString: parsedUrl.toString(),
      max: 4,
      idleTimeoutMillis: 10000,
      connectionTimeoutMillis: 15000,
    });
  }

  await getPostgresPool().query(fs.readFileSync(POSTGRES_SCHEMA_PATH, 'utf8'));
  await getPostgresPool().query('ALTER TABLE quotes ADD COLUMN IF NOT EXISTS user_id INTEGER REFERENCES users(id)');
  await getPostgresPool().query(`CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id), product_id TEXT NOT NULL REFERENCES products(id),
    payment_ref TEXT UNIQUE, amount INTEGER NOT NULL, currency TEXT NOT NULL DEFAULT 'TND',
    status TEXT NOT NULL DEFAULT 'pending', details TEXT NOT NULL DEFAULT '{}',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`);
  await hashLegacyPasswords();
  console.log('Connected to PostgreSQL database.');
}

export async function closeDatabase(): Promise<void> {
  if (postgresPool) {
    await postgresPool.end();
    postgresPool = null;
  }
  if (sqliteDatabase) {
    sqliteDatabase.close();
    sqliteDatabase = null;
  }
}

interface SourceTable {
  name: TableName;
  columns: string[];
  rows: Row[];
}

function loadSourceTables(sourcePath: string): { source: Database.Database; tables: SourceTable[] } {
  const source = new Database(sourcePath, { readonly: true, fileMustExist: true });
  try {
    const sourceNames = new Set(
      (source.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all() as Array<{ name: string }>)
        .map((table) => table.name),
    );
    const missingTables = tableNames.filter((table) => !sourceNames.has(table));
    if (missingTables.length > 0) {
      throw new Error(`Database backup is missing required tables: ${missingTables.join(', ')}`);
    }

    const tables = tableNames.map((name) => {
      const columns = (source.pragma(`table_info(${name})`) as Array<{ name: string }>).map((column) => column.name);
      const rows = source.prepare(`SELECT * FROM "${name}"`).all() as Row[];
      return { name, columns, rows };
    });
    return { source, tables };
  } catch (error) {
    source.close();
    throw error;
  }
}

function hashImportedUser(row: Row): Row {
  if (typeof row.password === 'string' && !isPasswordHash(row.password)) {
    return { ...row, password: bcrypt.hashSync(row.password, 12) };
  }
  return row;
}

async function importTablesToPostgres(tables: SourceTable[]): Promise<Record<string, number>> {
  const pool = getPostgresPool();
  const client = await pool.connect();
  const importedCounts: Record<string, number> = {};

  try {
    await client.query('BEGIN');
    for (const table of tableNames) {
      const result = await client.query(`SELECT COUNT(*) AS count FROM "${table}"`);
      if (Number(result.rows[0].count) > 0) {
        throw new Error('Remote database is not empty; refusing to overwrite existing records.');
      }
    }

    await client.query(`
      DELETE FROM offers;
      DELETE FROM products;
      DELETE FROM subcategories;
      DELETE FROM categories;
      DELETE FROM users;
      DELETE FROM quotes;
    `);

    for (const sourceTable of tables) {
      const columnResult = await client.query(
        'SELECT column_name FROM information_schema.columns WHERE table_schema = current_schema() AND table_name = $1 ORDER BY ordinal_position',
        [sourceTable.name],
      );
      const targetColumns = new Set(columnResult.rows.map((column: { column_name: string }) => column.column_name));
      const columns = sourceTable.columns.filter((column) => targetColumns.has(column));
      if (columns.length === 0) {
        throw new Error(`Database backup has no compatible columns for ${sourceTable.name}`);
      }

      const quotedColumns = columns.map((column) => `"${column}"`).join(', ');
      for (let offset = 0; offset < sourceTable.rows.length; offset += 100) {
        const batch = sourceTable.rows.slice(offset, offset + 100).map((row) =>
          sourceTable.name === 'users' ? hashImportedUser(row) : row,
        );
        if (batch.length === 0) {
          continue;
        }

        const parameters: unknown[] = [];
        const values = batch.map((row, rowIndex) => {
          const placeholders = columns.map((column, columnIndex) => {
            parameters.push(row[column] ?? null);
            return `$${rowIndex * columns.length + columnIndex + 1}`;
          });
          return `(${placeholders.join(', ')})`;
        });
        await client.query(
          `INSERT INTO "${sourceTable.name}" (${quotedColumns}) VALUES ${values.join(', ')}`,
          parameters,
        );
      }
      importedCounts[sourceTable.name] = sourceTable.rows.length;
    }

    for (const table of ['users', 'categories', 'subcategories', 'offers']) {
      await client.query(
        `SELECT setval(pg_get_serial_sequence('${table}', 'id'), COALESCE(MAX(id), 1), COUNT(*) > 0) FROM "${table}"`,
      );
    }
    await client.query(
      "INSERT INTO migration_metadata (key, value) VALUES ('database_imported_at', $1)",
      [new Date().toISOString()],
    );
    await client.query('COMMIT');
    return importedCounts;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export async function importDatabaseFromPath(sourcePath: string): Promise<Record<string, number>> {
  const { source, tables } = loadSourceTables(sourcePath);
  try {
    if (postgresPool) {
      return await importTablesToPostgres(tables);
    }

    const database = getSqliteDatabase();
    const alreadyPopulated = tableNames.some((table) =>
      Number((database.prepare(`SELECT COUNT(*) AS count FROM "${table}"`).get() as { count: number }).count) > 0,
    );
    if (alreadyPopulated) {
      throw new Error('Remote database is not empty; refusing to overwrite existing records.');
    }

    const targetColumns = new Map(
      tableNames.map((table) => [
        table,
        new Set((database.pragma(`table_info(${table})`) as Array<{ name: string }>).map((column) => column.name)),
      ]),
    );
    const importedCounts: Record<string, number> = {};
    const importTables = database.transaction(() => {
      database.exec(`
        DELETE FROM offers;
        DELETE FROM products;
        DELETE FROM subcategories;
        DELETE FROM categories;
        DELETE FROM users;
        DELETE FROM quotes;
      `);

      for (const table of tables) {
        const columns = table.columns.filter((column) => targetColumns.get(table.name)?.has(column));
        if (columns.length === 0) {
          throw new Error(`Database backup has no compatible columns for ${table.name}`);
        }
        const names = columns.map((column) => `"${column}"`).join(', ');
        const placeholders = columns.map(() => '?').join(', ');
        const insert = database.prepare(`INSERT INTO "${table.name}" (${names}) VALUES (${placeholders})`);

        for (const row of table.rows) {
          const values = columns.map((column) =>
            table.name === 'users' && column === 'password'
              ? hashImportedUser(row).password
              : row[column] ?? null,
          );
          insert.run(...values);
        }
        importedCounts[table.name] = table.rows.length;
      }

      database.prepare(
        "INSERT INTO migration_metadata (key, value) VALUES ('database_imported_at', ?)",
      ).run(new Date().toISOString());
    });

    importTables();
    return importedCounts;
  } finally {
    source.close();
  }
}

export async function hasDatabaseBeenImported(): Promise<boolean> {
  return Boolean(await queryOne("SELECT 1 FROM migration_metadata WHERE key = 'database_imported_at'"));
}

export async function getAllProducts(): Promise<any[]> {
  return queryRows('SELECT * FROM products ORDER BY created_at DESC');
}

export async function getProductById(id: string): Promise<any | undefined> {
  return queryOne('SELECT * FROM products WHERE id = ?', [id]);
}

export async function getProductsByCategory(category: string): Promise<any[]> {
  return queryRows('SELECT * FROM products WHERE category = ? ORDER BY created_at DESC', [category]);
}

export async function getProductsByPriceRange(minPrice: number, maxPrice: number): Promise<any[]> {
  return queryRows(`
    SELECT * FROM products
    WHERE CAST(REPLACE(price, '£', '') AS DOUBLE PRECISION) BETWEEN ? AND ?
    ORDER BY CAST(REPLACE(price, '£', '') AS DOUBLE PRECISION) ASC
  `, [minPrice, maxPrice]);
}

export async function getFilteredProducts(
  category?: string,
  minPrice?: number,
  maxPrice?: number,
  searchTerm?: string,
): Promise<any[]> {
  let query = 'SELECT * FROM products WHERE 1=1';
  const parameters: unknown[] = [];

  if (category && category !== 'All') {
    query += ' AND category = ?';
    parameters.push(category);
  }

  if (minPrice !== undefined && maxPrice !== undefined) {
    query += " AND CAST(REPLACE(price, '£', '') AS DOUBLE PRECISION) BETWEEN ? AND ?";
    parameters.push(minPrice, maxPrice);
  }

  if (searchTerm) {
    query += ' AND (name LIKE ? OR code LIKE ? OR description LIKE ?)';
    const pattern = `%${searchTerm}%`;
    parameters.push(pattern, pattern, pattern);
  }

  query += ' ORDER BY created_at DESC';
  return queryRows(query, parameters);
}

export async function createProduct(product: any): Promise<boolean> {
  const category = await queryOne('SELECT name FROM categories WHERE name = ?', [product.category]);
  if (!category) {
    console.error('Category does not exist:', product.category);
    return false;
  }

  try {
    await execute(`
      INSERT INTO products (
        id, name, code, category, sub_category, description, long_description, image, price,
        specs, features, applications, certifications, warranty
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      product.id,
      product.name,
      product.code,
      product.category,
      product.subCategory,
      product.description,
      product.longDescription,
      product.image,
      product.price,
      JSON.stringify(product.specs || {}),
      JSON.stringify(product.features || []),
      JSON.stringify(product.applications || []),
      JSON.stringify(product.certifications || []),
      product.warranty,
    ]);
    return true;
  } catch (error) {
    console.error('Error creating product:', error);
    return false;
  }
}

export async function updateProduct(id: string, updates: any): Promise<boolean> {
  const allowedFields = new Set([
    'name', 'code', 'category', 'sub_category', 'description', 'long_description', 'image', 'price',
    'specs', 'features', 'applications', 'certifications', 'warranty', 'is_offer',
  ]);
  const fields: string[] = [];
  const parameters: unknown[] = [];

  for (const [key, value] of Object.entries(updates)) {
    if (!allowedFields.has(key)) {
      continue;
    }
    fields.push(`${key} = ?`);
    if (['specs', 'features', 'applications', 'certifications'].includes(key)) {
      parameters.push(JSON.stringify(value));
    } else if (key === 'is_offer' && typeof value === 'boolean') {
      parameters.push(value ? 1 : 0);
    } else {
      parameters.push(value);
    }
  }

  if (fields.length === 0) {
    return false;
  }
  fields.push('updated_at = CURRENT_TIMESTAMP');
  parameters.push(id);

  try {
    await execute(`UPDATE products SET ${fields.join(', ')} WHERE id = ?`, parameters);
    return true;
  } catch (error) {
    console.error('Error updating product:', error);
    return false;
  }
}

export async function deleteProduct(id: string): Promise<boolean> {
  try {
    await execute('DELETE FROM products WHERE id = ?', [id]);
    return true;
  } catch (error) {
    console.error('Error deleting product:', error);
    return false;
  }
}

export async function getAllCategories(): Promise<any[]> {
  return queryRows('SELECT * FROM categories ORDER BY name');
}

export async function getCategoryByName(name: string): Promise<any | undefined> {
  return queryOne('SELECT * FROM categories WHERE name = ?', [name]);
}

export async function createCategory(name: string, image?: string): Promise<boolean> {
  try {
    await execute('INSERT INTO categories (name, image) VALUES (?, ?)', [name, image || null]);
    return true;
  } catch (error) {
    console.error('Error creating category:', error);
    return false;
  }
}

export async function updateCategory(oldName: string, newName: string, image?: string): Promise<boolean> {
  const oldCategory = await getCategoryByName(oldName);
  if (!oldCategory) {
    return false;
  }
  if (oldName !== newName && await getCategoryByName(newName)) {
    return false;
  }

  try {
    if (oldName === newName) {
      if (image !== undefined) {
        await execute('UPDATE categories SET image = ? WHERE name = ?', [image, oldName]);
      }
      return true;
    }

    const database = getSqliteDatabaseOrNull();
    if (database && !postgresPool) {
      const update = database.transaction(() => {
        database.prepare('INSERT INTO categories (name, image) VALUES (?, ?)').run(newName, image ?? oldCategory.image);
        database.prepare('UPDATE products SET category = ? WHERE category = ?').run(newName, oldName);
        database.prepare('UPDATE subcategories SET category_name = ? WHERE category_name = ?').run(newName, oldName);
        database.prepare('DELETE FROM categories WHERE name = ?').run(oldName);
      });
      update();
    } else {
      const client = await getPostgresPool().connect();
      try {
        await client.query('BEGIN');
        await client.query('INSERT INTO categories (name, image) VALUES ($1, $2)', [newName, image ?? oldCategory.image]);
        await client.query('UPDATE products SET category = $1 WHERE category = $2', [newName, oldName]);
        await client.query('UPDATE subcategories SET category_name = $1 WHERE category_name = $2', [newName, oldName]);
        await client.query('DELETE FROM categories WHERE name = $1', [oldName]);
        await client.query('COMMIT');
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      } finally {
        client.release();
      }
    }
    return true;
  } catch (error) {
    console.error('Error updating category:', error);
    return false;
  }
}

function getSqliteDatabaseOrNull(): Database.Database | null {
  return sqliteDatabase;
}

export async function updateCategoryImage(name: string, image: string): Promise<boolean> {
  try {
    await execute('UPDATE categories SET image = ? WHERE name = ?', [image, name]);
    return true;
  } catch (error) {
    console.error('Error updating category image:', error);
    return false;
  }
}

export async function deleteCategory(name: string): Promise<boolean> {
  try {
    if (!await getCategoryByName('Other')) {
      await execute('INSERT INTO categories (name) VALUES (?)', ['Other']);
    }
    await execute('UPDATE products SET category = ? WHERE category = ?', ['Other', name]);
    await execute('DELETE FROM categories WHERE name = ?', [name]);
    return true;
  } catch (error) {
    console.error('Error deleting category:', error);
    return false;
  }
}

export async function createUser(
  name: string,
  email: string | undefined,
  phone: string | undefined,
  password: string,
  role = 'member',
): Promise<boolean> {
  try {
    await execute(
      'INSERT INTO users (name, email, phone, password, role) VALUES (?, ?, ?, ?, ?)',
      [name, email ?? null, phone ?? null, bcrypt.hashSync(password, 12), role],
    );
    return true;
  } catch (error) {
    console.error('Error creating user:', error);
    return false;
  }
}

export async function getUserByEmail(email: string): Promise<any | undefined> {
  return queryOne('SELECT * FROM users WHERE email = ?', [email]);
}

export async function getUserByPhone(phone: string): Promise<any | undefined> {
  return queryOne('SELECT * FROM users WHERE phone = ?', [phone]);
}

export async function getUserById(id: number): Promise<any | undefined> {
  return queryOne('SELECT * FROM users WHERE id = ?', [id]);
}

export function verifyUserPassword(password: string, passwordHash: string): boolean {
  return bcrypt.compareSync(password, passwordHash);
}

export async function getAllUsers(): Promise<any[]> {
  return queryRows('SELECT id, name, email, phone, role, created_at FROM users');
}

export async function createOffer(
  productId: string,
  discountPercentage: number,
  image?: string,
  validUntil?: string,
): Promise<boolean> {
  try {
    await execute(
      'INSERT INTO offers (product_id, discount_percentage, image, valid_until) VALUES (?, ?, ?, ?)',
      [productId, discountPercentage, image || null, validUntil || null],
    );
    await execute('UPDATE products SET is_offer = 1 WHERE id = ?', [productId]);
    return true;
  } catch (error) {
    console.error('Error creating offer:', error);
    return false;
  }
}

export async function getAllOffers(): Promise<any[]> {
  const timeCondition = postgresPool
    ? 'valid_until > CURRENT_TIMESTAMP'
    : "datetime(valid_until) > datetime('now')";
  return queryRows(`
    SELECT o.*, p.name, p.image, p.price, p.category
    FROM offers o
    JOIN products p ON o.product_id = p.id
    WHERE o.valid_until IS NULL OR ${timeCondition}
  `);
}

export async function deleteOffer(id: number): Promise<boolean> {
  try {
    const offer = await queryOne<{ product_id: string }>('SELECT product_id FROM offers WHERE id = ?', [id]);
    if (offer) {
      await execute('UPDATE products SET is_offer = 0 WHERE id = ?', [offer.product_id]);
    }
    await execute('DELETE FROM offers WHERE id = ?', [id]);
    return true;
  } catch (error) {
    console.error('Error deleting offer:', error);
    return false;
  }
}

export async function getSubcategoriesByCategory(categoryName: string): Promise<string[]> {
  const rows = await queryRows<{ name: string }>(
    'SELECT name FROM subcategories WHERE category_name = ? ORDER BY name',
    [categoryName],
  );
  return rows.map((row) => row.name);
}

export async function getAllSubcategories(): Promise<any[]> {
  return queryRows('SELECT * FROM subcategories ORDER BY category_name, name');
}

export async function createSubcategory(name: string, categoryName: string): Promise<boolean> {
  if (!await getCategoryByName(categoryName)) {
    console.error('Category does not exist:', categoryName);
    return false;
  }
  try {
    await execute('INSERT INTO subcategories (name, category_name) VALUES (?, ?)', [name, categoryName]);
    return true;
  } catch (error) {
    console.error('Error creating subcategory:', error);
    return false;
  }
}

export async function deleteSubcategory(id: number): Promise<boolean> {
  try {
    await execute('DELETE FROM subcategories WHERE id = ?', [id]);
    return true;
  } catch (error) {
    console.error('Error deleting subcategory:', error);
    return false;
  }
}

export async function createOrder(order: { id: string; userId: number; productId: string; amount: number; details: Record<string, unknown> }): Promise<boolean> {
  try {
    await execute('INSERT INTO orders (id, user_id, product_id, amount, details) VALUES (?, ?, ?, ?, ?)', [order.id, order.userId, order.productId, order.amount, JSON.stringify(order.details)]);
    return true;
  } catch (error) { console.error('Error creating order:', error); return false; }
}

export async function updateOrderPayment(id: string, paymentRef: string): Promise<boolean> {
  try { return (await execute("UPDATE orders SET payment_ref = ?, status = 'payment_pending', updated_at = CURRENT_TIMESTAMP WHERE id = ?", [paymentRef, id])) > 0; }
  catch (error) { console.error('Error updating order payment:', error); return false; }
}

export async function updateOrderStatusByPaymentRef(paymentRef: string, status: string): Promise<boolean> {
  try { return (await execute('UPDATE orders SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE payment_ref = ?', [status, paymentRef])) > 0; }
  catch (error) { console.error('Error updating payment status:', error); return false; }
}

export async function getOrderById(id: string, userId?: number): Promise<any | undefined> {
  const row = userId === undefined ? await queryOne('SELECT * FROM orders WHERE id = ?', [id]) : await queryOne('SELECT * FROM orders WHERE id = ? AND user_id = ?', [id, userId]);
  return row ? { ...row, details: JSON.parse(row.details || '{}') } : undefined;
}

export async function getAllOrders(): Promise<any[]> {
  const rows = await queryRows('SELECT orders.*, users.name AS customer_name, users.email AS customer_email FROM orders LEFT JOIN users ON orders.user_id = users.id ORDER BY orders.created_at DESC');
  return rows.map(row => ({ ...row, details: JSON.parse(row.details || '{}') }));
}

export async function updateOrderStatus(id: string, status: string): Promise<boolean> {
  try { return (await execute('UPDATE orders SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [status, id])) > 0; }
  catch (error) { console.error('Error updating order status:', error); return false; }
}

export async function getAllQuotes(userId?: number): Promise<any[]> {
  const rows = userId === undefined
    ? await queryRows('SELECT * FROM quotes ORDER BY submitted_at DESC')
    : await queryRows('SELECT * FROM quotes WHERE user_id = ? ORDER BY submitted_at DESC', [userId]);
  return rows.map((row) => ({
    id: row.id,
    companyName: row.company_name,
    contactPerson: row.contact_person,
    email: row.email,
    phone: row.phone,
    projectType: row.project_type,
    timeline: row.timeline,
    notes: row.notes,
    items: JSON.parse(row.items || '[]'),
    status: row.status,
    submittedAt: row.submitted_at,
    customEngineeringSupport: !!row.custom_engineering_support,
    estimatedPricingRange: row.estimated_pricing_range,
    specialistNotes: row.specialist_notes,
  }));
}

export async function updateQuoteStatus(id: string, status: string): Promise<boolean> {
  try { return (await execute('UPDATE quotes SET status = ? WHERE id = ?', [status, id])) > 0; }
  catch (error) { console.error('Error updating RFQ status:', error); return false; }
}

export async function createQuote(quote: {
  id: string;
  companyName: string;
  contactPerson: string;
  email: string;
  phone: string;
  projectType: string;
  timeline: string;
  notes: string;
  items: any[];
  status: string;
  submittedAt: string;
  customEngineeringSupport: boolean;
  estimatedPricingRange: string;
  specialistNotes?: string;
}): Promise<boolean> {
  try {
    await execute(`
      INSERT INTO quotes (
        id, company_name, contact_person, email, phone, project_type, timeline, notes, items,
        status, submitted_at, custom_engineering_support, estimated_pricing_range, specialist_notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      quote.id,
      quote.companyName,
      quote.contactPerson || '',
      quote.email,
      quote.phone || '',
      quote.projectType || '',
      quote.timeline || '',
      quote.notes || '',
      JSON.stringify(quote.items || []),
      quote.status || 'Received & Assigned to Specialist',
      quote.submittedAt || new Date().toISOString(),
      quote.customEngineeringSupport ? 1 : 0,
      quote.estimatedPricingRange || '',
      quote.specialistNotes || '',
    ]);
    return true;
  } catch (error) {
    console.error('Error creating quote:', error);
    return false;
  }
}

export async function deleteQuote(id: string): Promise<boolean> {
  try {
    await execute('DELETE FROM quotes WHERE id = ?', [id]);
    return true;
  } catch (error) {
    console.error('Error deleting quote:', error);
    return false;
  }
}
