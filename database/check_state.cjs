const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, 'teh_database.db'));

console.log('=== PRODUCTS ===');
const products = db.prepare('SELECT * FROM products').all();
console.log(JSON.stringify(products, null, 2));

console.log('\n=== CATEGORIES ===');
const categories = db.prepare('SELECT * FROM categories').all();
console.log(JSON.stringify(categories, null, 2));

console.log('\n=== SUBCATEGORIES ===');
const subcategories = db.prepare('SELECT * FROM subcategories').all();
console.log(JSON.stringify(subcategories, null, 2));

console.log('\n=== USERS ===');
const users = db.prepare('SELECT id, name, email, phone, role FROM users').all();
console.log(JSON.stringify(users, null, 2));

console.log('\n=== OFFERS ===');
const offers = db.prepare('SELECT * FROM offers').all();
console.log(JSON.stringify(offers, null, 2));

console.log('\n=== QUOTES ===');
const quotes = db.prepare('SELECT * FROM quotes').all();
console.log(JSON.stringify(quotes, null, 2));

db.close();