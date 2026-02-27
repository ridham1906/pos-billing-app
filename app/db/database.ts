import * as SQLite from 'expo-sqlite';
import { seedCategories, seedItems } from '../constants/seedData';

// Open database synchronously (for Expo SDK 50+)
export const db = SQLite.openDatabaseSync('patelMasala.db');

export interface Category {
    id: number;
    name: string;
}

export interface Item {
    id: number;
    category_id: number;
    name: string;
    price: number;
    type: 'weight' | 'qty';
    base_quantity: number;
}

export interface Sale {
    id: number;
    total_amount: number;
    timestamp: string;
    payment_mode: 'Cash' | 'UPI';
}

export interface SaleItem {
    id: number;
    sale_id: number;
    item_id: number;
    quantity: number;
    amount: number;
}

export const initDatabase = () => {
    // Force drop tables sequentially to perfectly initialize updated seed data (Requested by User)
    try {
        db.execSync('DROP TABLE IF EXISTS SaleItems;');
        db.execSync('DROP TABLE IF EXISTS Sales;');
        db.execSync('DROP TABLE IF EXISTS Items;');
        db.execSync('DROP TABLE IF EXISTS Categories;');
    } catch (e) {
        console.error("Drop table failed:", e);
    }

    // Create tables
    db.execSync(`
    CREATE TABLE IF NOT EXISTS Categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS Items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      price REAL NOT NULL,
      type TEXT DEFAULT 'weight',
      base_quantity INTEGER DEFAULT 1000,
      FOREIGN KEY (category_id) REFERENCES Categories(id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS Sales (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      total_amount REAL NOT NULL,
      timestamp TEXT NOT NULL,
      payment_mode TEXT DEFAULT 'Cash'
    );
    CREATE TABLE IF NOT EXISTS SaleItems (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sale_id INTEGER NOT NULL,
      item_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL,
      amount REAL NOT NULL,
      FOREIGN KEY (sale_id) REFERENCES Sales(id) ON DELETE CASCADE
    );
  `);

    // Seed DB if it's empty
    const categoriesCount = db.getFirstSync<{ count: number }>('SELECT COUNT(*) as count FROM Categories');
    if (categoriesCount && categoriesCount.count === 0) {
        seedCategories.forEach((cat) => {
            db.runSync('INSERT INTO Categories (id, name) VALUES (?, ?)', [cat.id, cat.name]);
        });
        seedItems.forEach((item) => {
            db.runSync('INSERT INTO Items (category_id, name, price, type, base_quantity) VALUES (?, ?, ?, ?, ?)', [item.category_id, item.name, item.price, item.type, item.base_quantity]);
        });
    }
};
