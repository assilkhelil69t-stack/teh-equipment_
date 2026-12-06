import Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Allow overriding database file location via environment variable for flexibility
const DB_PATH = process.env.DB_PATH && process.env.DB_PATH.length > 0
  ? path.resolve(process.env.DB_PATH)
  : path.join(__dirname, 'teh_database.db');
const SCHEMA_PATH = path.join(__dirname, 'schema.sql');

function isPasswordHash(password: string): boolean {
  return /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/.test(password);
}

function hashLegacyPasswords(db: Database.Database): void {
  const rows = db.prepare('SELECT id, password FROM users').all() as Array<{ id: number; password: string }>;
  const updatePassword = db.prepare('UPDATE users SET password = ? WHERE id = ?');

  const migrate = db.transaction(() => {
    for (const row of rows) {
      if (!isPasswordHash(row.password)) {
        updatePassword.run(bcrypt.hashSync(row.password, 12), row.id);
      }
    }
  });

  migrate();
}

// Initialize database
export function initializeDatabase(): Database.Database {
  console.log('Database path:', DB_PATH);
  console.log('Database file exists:', fs.existsSync(DB_PATH));

  const db = new Database(DB_PATH);

  // Enable foreign keys and WAL mode for better performance
  db.pragma('foreign_keys = ON');
  db.pragma('journal_mode = WAL');

  // Check if database needs initialization
  const tableExists = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='products'").get();

  if (!tableExists) {
    console.log('Initializing database with schema...');
    const schema = fs.readFileSync(SCHEMA_PATH, 'utf-8');
    db.exec(schema);
    console.log('Database initialized successfully');
  } else {
    console.log('Database already exists, checking schema...');

    // Check if users table has phone column
    const columns = db.prepare("PRAGMA table_info(users)").all() as any[];
    const hasPhoneColumn = columns.some((col: any) => col.name === 'phone');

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

    const productCount = db.prepare('SELECT COUNT(*) as count FROM products').get() as any;
    console.log('Current product count:', productCount.count);

    // Check if products table has is_offer column
    const productColumns = db.prepare("PRAGMA table_info(products)").all() as any[];
    const hasIsOfferColumn = productColumns.some((col: any) => col.name === 'is_offer');

    if (!hasIsOfferColumn) {
      console.log('Adding is_offer column to products table...');
      try {
        db.exec('ALTER TABLE products ADD COLUMN is_offer INTEGER DEFAULT 0');
        console.log('is_offer column added successfully');
      } catch (error) {
        console.error('Error adding is_offer column:', error);
      }
    } else {
      console.log('is_offer column already exists');
    }

    // Check if offers table has image column
    const offersColumns = db.prepare("PRAGMA table_info(offers)").all() as any[];
    const hasImageColumn = offersColumns.some((col: any) => col.name === 'image');

    if (!hasImageColumn) {
      console.log('Adding image column to offers table...');
      try {
        db.exec('ALTER TABLE offers ADD COLUMN image TEXT');
        console.log('image column added successfully');
      } catch (error) {
        console.error('Error adding image column:', error);
      }
    } else {
      console.log('image column already exists');
    }

    // Check if quotes table exists, if not create it and seed sample data
    const quotesTableExists = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='quotes'").get();
    if (!quotesTableExists) {
      console.log('Creating quotes table...');
      db.exec(`
        CREATE TABLE IF NOT EXISTS quotes (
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
      console.log('Quotes table created successfully');
      
      // Seed sample quotes
      const seedStmt = db.prepare(`
        INSERT INTO quotes (id, company_name, contact_person, email, phone, project_type, timeline, notes, items, status, submitted_at, custom_engineering_support, estimated_pricing_range, specialist_notes)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      try {
        seedStmt.run('RFQ-5892', 'Grand Arch Millwork', 'Marcus Alistair', 'm.alistair@grandarch.co', '+44 20 7946 0958', 'Fine Interior Carpentry', '2-4 Weeks', 'Requires ultra-fine brushless drills and low-vibration jigsaw systems for highly detailed oak cabinet installations.', JSON.stringify([{ productId: "teh-dd20", quantity: 6, productName: "ApexBrush 20V Cordless Brushless Drill Driver", productCode: "TE-DD20-PRO" }, { productId: "teh-js750", quantity: 4, productName: "VibeControl 750W Orbital Jig Saw", productCode: "TE-JS750-VIBE" }]), 'Formal Proposal Sent', new Date(Date.now() - 36 * 60 * 60 * 1000).toISOString(), 1, '4,500.00 - 5,600.00 TND', 'Verified inventory availability for both ApexBrush and VibeControl units. Recommended 4.0Ah battery packs for maximum run-time.');
        seedStmt.run('RFQ-6120', 'Helios Climate Systems', 'Sarah Vance', 's.vance@heliosclimate.org', '+44 161 496 0234', 'Industrial HVAC Installation', 'Immediate', 'Urgent need for clean-air low-noise compressors and heavy-duty drilling units for commercial project near Edinburgh.', JSON.stringify([{ productId: "teh-ac50", quantity: 2, productName: "SilentForce 50L Oil-Free Air Compressor", productCode: "TE-AC50-SILENT" }, { productId: "teh-rh40", quantity: 3, productName: "Vulkan 1600W Heavy SDS-Max Rotary Hammer", productCode: "TE-RH40-MAX" }]), 'Under Technical Review', new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(), 1, '9,800.00 - 12,100.00 TND', 'Our pneumatics team is reviewing the Clean Air Class-0 configuration for the SilentForce tank. Heavy Concrete routing tests pass.');
        console.log('Sample quotes seeded successfully');
      } catch (seedError) {
        console.log('Sample quotes already exist or error seeding:', seedError);
      }
    } else {
      console.log('Quotes table already exists');
    }
  }

  db.exec('CREATE TABLE IF NOT EXISTS migration_metadata (key TEXT PRIMARY KEY, value TEXT NOT NULL)');
  hashLegacyPasswords(db);

  return db;
}

// Get database instance
let dbInstance: Database.Database | null = null;

export function getDatabase(): Database.Database {
  if (!dbInstance) {
    dbInstance = initializeDatabase();
  }
  return dbInstance;
}

export function closeDatabase(): void {
  dbInstance?.close();
  dbInstance = null;
}

export function importDatabaseFromPath(sourcePath: string): Record<string, number> {
  const db = getDatabase();
  const source = new Database(sourcePath, { readonly: true, fileMustExist: true });
  const tableNames = ['users', 'categories', 'subcategories', 'products', 'offers', 'quotes'];

  try {
    const alreadyPopulated = tableNames.some((table) =>
      (db.prepare(`SELECT COUNT(*) AS count FROM "${table}"`).get() as { count: number }).count > 0,
    );
    if (alreadyPopulated) {
      throw new Error('Remote database is not empty; refusing to overwrite existing records.');
    }

    const sourceTables = new Set(
      (source.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all() as Array<{ name: string }>)
        .map((table) => table.name),
    );
    const missingTables = tableNames.filter((table) => !sourceTables.has(table));
    if (missingTables.length > 0) {
      throw new Error(`Database backup is missing required tables: ${missingTables.join(', ')}`);
    }

    db.prepare('ATTACH DATABASE ? AS import_source').run(sourcePath);
    try {
      const importedCounts: Record<string, number> = {};
      const importTables = db.transaction(() => {
        db.exec(`
          DELETE FROM offers;
          DELETE FROM products;
          DELETE FROM subcategories;
          DELETE FROM categories;
          DELETE FROM users;
          DELETE FROM quotes;
        `);

        for (const table of ['categories', 'users', 'subcategories', 'products', 'offers', 'quotes']) {
          const sourceColumns = new Set(
            (source.prepare(`PRAGMA table_info("${table}")`).all() as Array<{ name: string }>)
              .map((column) => column.name),
          );
          const targetColumns = (db.prepare(`PRAGMA table_info("${table}")`).all() as Array<{ name: string }>)
            .map((column) => column.name)
            .filter((name) => sourceColumns.has(name));

          if (targetColumns.length === 0) {
            throw new Error(`Database backup has no compatible columns for ${table}`);
          }

          const columns = targetColumns.map((column) => `"${column}"`).join(', ');
          db.exec(`INSERT INTO main."${table}" (${columns}) SELECT ${columns} FROM import_source."${table}"`);
          importedCounts[table] = (db.prepare(`SELECT COUNT(*) AS count FROM "${table}"`).get() as { count: number }).count;
        }

        hashLegacyPasswords(db);
        db.prepare("INSERT INTO migration_metadata (key, value) VALUES ('database_imported_at', ?)").run(new Date().toISOString());
      });

      importTables();
      return importedCounts;
    } finally {
      db.prepare('DETACH DATABASE import_source').run();
    }
  } finally {
    source.close();
  }
}

export function hasDatabaseBeenImported(): boolean {
  const db = getDatabase();
  return Boolean(db.prepare("SELECT 1 FROM migration_metadata WHERE key = 'database_imported_at'").get());
}

// Product operations
export function getAllProducts(): any[] {
  const db = getDatabase();
  const stmt = db.prepare('SELECT * FROM products ORDER BY created_at DESC');
  return stmt.all();
}

export function getProductById(id: string): any | undefined {
  const db = getDatabase();
  const stmt = db.prepare('SELECT * FROM products WHERE id = ?');
  return stmt.get(id);
}

export function getProductsByCategory(category: string): any[] {
  const db = getDatabase();
  const stmt = db.prepare('SELECT * FROM products WHERE category = ? ORDER BY created_at DESC');
  return stmt.all(category);
}

export function getProductsByPriceRange(minPrice: number, maxPrice: number): any[] {
  const db = getDatabase();
  const stmt = db.prepare(`
    SELECT * FROM products 
    WHERE CAST(REPLACE(price, '£', '') AS REAL) BETWEEN ? AND ?
    ORDER BY CAST(REPLACE(price, '£', '') AS REAL) ASC
  `);
  return stmt.all(minPrice, maxPrice);
}

export function getFilteredProducts(category?: string, minPrice?: number, maxPrice?: number, searchTerm?: string): any[] {
  const db = getDatabase();
  
  let query = 'SELECT * FROM products WHERE 1=1';
  const params: any[] = [];
  
  if (category && category !== 'All') {
    query += ' AND category = ?';
    params.push(category);
  }
  
  if (minPrice !== undefined && maxPrice !== undefined) {
    query += ' AND CAST(REPLACE(price, "£", "") AS REAL) BETWEEN ? AND ?';
    params.push(minPrice, maxPrice);
  }
  
  if (searchTerm) {
    query += ' AND (name LIKE ? OR code LIKE ? OR description LIKE ?)';
    const searchPattern = `%${searchTerm}%`;
    params.push(searchPattern, searchPattern, searchPattern);
  }
  
  query += ' ORDER BY created_at DESC';
  
  const stmt = db.prepare(query);
  return stmt.all(...params);
}

export function createProduct(product: any): boolean {
  const db = getDatabase();
  
  // Check if category exists
  const categoryExists = db.prepare('SELECT * FROM categories WHERE name = ?').get(product.category);
  if (!categoryExists) {
    console.error('Category does not exist:', product.category);
    return false;
  }
  
  const stmt = db.prepare(`
    INSERT INTO products (id, name, code, category, sub_category, description, long_description, image, price, specs, features, applications, certifications, warranty)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  
  try {
    stmt.run(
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
      product.warranty
    );
    return true;
  } catch (error) {
    console.error('Error creating product:', error);
    return false;
  }
}

export function updateProduct(id: string, updates: any): boolean {
  const db = getDatabase();
  const fields: string[] = [];
  const params: any[] = [];
  
  Object.keys(updates).forEach(key => {
    if (key === 'specs' || key === 'features' || key === 'applications' || key === 'certifications') {
      fields.push(`${key} = ?`);
      params.push(JSON.stringify(updates[key]));
    } else {
      fields.push(`${key} = ?`);
      params.push(updates[key]);
    }
  });
  
  params.push(id);
  
  const stmt = db.prepare(`UPDATE products SET ${fields.join(', ')} WHERE id = ?`);
  
  try {
    stmt.run(...params);
    return true;
  } catch (error) {
    console.error('Error updating product:', error);
    return false;
  }
}

export function deleteProduct(id: string): boolean {
  const db = getDatabase();
  const stmt = db.prepare('DELETE FROM products WHERE id = ?');
  
  try {
    stmt.run(id);
    return true;
  } catch (error) {
    console.error('Error deleting product:', error);
    return false;
  }
}

// Category operations
export function getAllCategories(): any[] {
  const db = getDatabase();
  const stmt = db.prepare('SELECT * FROM categories ORDER BY name');
  return stmt.all();
}

export function getCategoryByName(name: string): any | undefined {
  const db = getDatabase();
  const stmt = db.prepare('SELECT * FROM categories WHERE name = ?');
  return stmt.get(name);
}

export function createCategory(name: string, image?: string): boolean {
  const db = getDatabase();
  const stmt = db.prepare('INSERT INTO categories (name, image) VALUES (?, ?)');
  
  try {
    stmt.run(name, image || null);
    return true;
  } catch (error) {
    console.error('Error creating category:', error);
    return false;
  }
}

export function updateCategory(oldName: string, newName: string, image?: string): boolean {
  const db = getDatabase();
  
  try {
    if (image !== undefined) {
      // Update category name and image
      db.prepare('UPDATE categories SET name = ?, image = ? WHERE name = ?').run(newName, image, oldName);
    } else {
      // Update only category name
      db.prepare('UPDATE categories SET name = ? WHERE name = ?').run(newName, oldName);
    }
    // Update all products with this category
    db.prepare('UPDATE products SET category = ? WHERE category = ?').run(newName, oldName);
    return true;
  } catch (error) {
    console.error('Error updating category:', error);
    return false;
  }
}

export function updateCategoryImage(name: string, image: string): boolean {
  const db = getDatabase();
  
  try {
    db.prepare('UPDATE categories SET image = ? WHERE name = ?').run(image, name);
    return true;
  } catch (error) {
    console.error('Error updating category image:', error);
    return false;
  }
}

export function deleteCategory(name: string): boolean {
  const db = getDatabase();
  
  try {
    // Check if 'Other' category exists, if not create it
    const otherCategory = db.prepare('SELECT * FROM categories WHERE name = ?').get('Other');
    if (!otherCategory) {
      db.prepare('INSERT INTO categories (name) VALUES (?)').run('Other');
    }
    
    // Update products to 'Other' category
    db.prepare('UPDATE products SET category = ? WHERE category = ?').run('Other', name);
    // Delete category
    db.prepare('DELETE FROM categories WHERE name = ?').run(name);
    return true;
  } catch (error) {
    console.error('Error deleting category:', error);
    return false;
  }
}

// User operations
export function createUser(name: string, email: string | undefined, phone: string | undefined, password: string, role: string = 'member'): boolean {
  const db = getDatabase();
  const stmt = db.prepare('INSERT INTO users (name, email, phone, password, role) VALUES (?, ?, ?, ?, ?)');

  try {
    stmt.run(name, email, phone, bcrypt.hashSync(password, 12), role);
    return true;
  } catch (error) {
    console.error('Error creating user:', error);
    return false;
  }
}

export function getUserByEmail(email: string): any | undefined {
  const db = getDatabase();
  const stmt = db.prepare('SELECT * FROM users WHERE email = ?');
  return stmt.get(email);
}

export function getUserByPhone(phone: string): any | undefined {
  const db = getDatabase();
  const stmt = db.prepare('SELECT * FROM users WHERE phone = ?');
  return stmt.get(phone);
}

export function getUserById(id: number): any | undefined {
  const db = getDatabase();
  return db.prepare('SELECT * FROM users WHERE id = ?').get(id);
}

export function verifyUserPassword(password: string, passwordHash: string): boolean {
  return bcrypt.compareSync(password, passwordHash);
}

export function getAllUsers(): any[] {
  const db = getDatabase();
  const stmt = db.prepare('SELECT id, name, email, phone, role, created_at FROM users');
  return stmt.all();
}

// Offer operations
export function createOffer(productId: string, discountPercentage: number, image?: string, validUntil?: string): boolean {
  const db = getDatabase();
  const stmt = db.prepare('INSERT INTO offers (product_id, discount_percentage, image, valid_until) VALUES (?, ?, ?, ?)');
  
  try {
    stmt.run(productId, discountPercentage, image || null, validUntil || null);
    // Mark product as offer
    db.prepare('UPDATE products SET is_offer = 1 WHERE id = ?').run(productId);
    return true;
  } catch (error) {
    console.error('Error creating offer:', error);
    return false;
  }
}

export function getAllOffers(): any[] {
  const db = getDatabase();
  const stmt = db.prepare(`
    SELECT o.*, p.name, p.image, p.price, p.category
    FROM offers o
    JOIN products p ON o.product_id = p.id
    WHERE o.valid_until IS NULL OR o.valid_until > datetime('now')
  `);
  return stmt.all();
}

export function deleteOffer(id: number): boolean {
  const db = getDatabase();
  
  try {
    const offer = db.prepare('SELECT product_id FROM offers WHERE id = ?').get(id);
    if (offer) {
      db.prepare('UPDATE products SET is_offer = 0 WHERE id = ?').run((offer as any).product_id);
    }
    db.prepare('DELETE FROM offers WHERE id = ?').run(id);
    return true;
  } catch (error) {
    console.error('Error deleting offer:', error);
    return false;
  }
}

// Subcategory operations
export function getSubcategoriesByCategory(categoryName: string): string[] {
  const db = getDatabase();
  const stmt = db.prepare('SELECT name FROM subcategories WHERE category_name = ? ORDER BY name');
  const rows = stmt.all(categoryName) as { name: string }[];
  return rows.map(row => row.name);
}

export function getAllSubcategories(): any[] {
  const db = getDatabase();
  const stmt = db.prepare('SELECT * FROM subcategories ORDER BY category_name, name');
  return stmt.all();
}

export function createSubcategory(name: string, categoryName: string): boolean {
  const db = getDatabase();
  
  // Check if category exists
  const categoryExists = db.prepare('SELECT * FROM categories WHERE name = ?').get(categoryName);
  if (!categoryExists) {
    console.error('Category does not exist:', categoryName);
    return false;
  }
  
  const stmt = db.prepare('INSERT INTO subcategories (name, category_name) VALUES (?, ?)');
  
  try {
    stmt.run(name, categoryName);
    return true;
  } catch (error) {
    console.error('Error creating subcategory:', error);
    return false;
  }
}

export function deleteSubcategory(id: number): boolean {
  const db = getDatabase();
  
  try {
    db.prepare('DELETE FROM subcategories WHERE id = ?').run(id);
    return true;
  } catch (error) {
    console.error('Error deleting subcategory:', error);
    return false;
  }
}

// Quote operations
export function getAllQuotes(): any[] {
  const db = getDatabase();
  const stmt = db.prepare('SELECT * FROM quotes ORDER BY submitted_at DESC');
  const rows = stmt.all() as any[];
  // Map snake_case DB columns to camelCase for frontend compatibility
  return rows.map(row => ({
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
    specialistNotes: row.specialist_notes
  }));
}

export function createQuote(quote: {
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
}): boolean {
  const db = getDatabase();
  const stmt = db.prepare(`
    INSERT INTO quotes (id, company_name, contact_person, email, phone, project_type, timeline, notes, items, status, submitted_at, custom_engineering_support, estimated_pricing_range, specialist_notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  
  try {
    stmt.run(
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
      quote.specialistNotes || ''
    );
    return true;
  } catch (error) {
    console.error('Error creating quote:', error);
    return false;
  }
}

export function deleteQuote(id: string): boolean {
  const db = getDatabase();
  
  try {
    db.prepare('DELETE FROM quotes WHERE id = ?').run(id);
    return true;
  } catch (error) {
    console.error('Error deleting quote:', error);
    return false;
  }
}
