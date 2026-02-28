import { create } from 'zustand';
import { db, Category, Item } from '../db/database';

interface SettingsState {
    categories: Category[];
    items: Item[];
    loadData: () => void;
    addCategory: (name: string) => void;
    deleteCategory: (id: number) => void;
    addItem: (categoryId: number, name: string, price: number, type: 'weight' | 'qty', baseQuantity: number) => void;
    updateItem: (id: number, name: string, price: number, type: 'weight' | 'qty', baseQuantity: number) => void;
    deleteItem: (id: number) => void;
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
    categories: [],
    items: [],
    loadData: () => {
        const categories = db.getAllSync<Category>('SELECT * FROM Categories');
        const items = db.getAllSync<Item>('SELECT * FROM Items');
        // Retrieve printer IP from SQLite or persistent store if added later, for now memory. 
        set({ categories, items });
    },
    addCategory: (name) => {
        db.runSync('INSERT INTO Categories (name) VALUES (?)', [name]);
        get().loadData();
    },
    deleteCategory: (id) => {
        db.runSync('DELETE FROM Categories WHERE id = ?', [id]);
        get().loadData();
    },
    addItem: (categoryId, name, price, type, baseQuantity) => {
        db.runSync('INSERT INTO Items (category_id, name, price, type, base_quantity) VALUES (?, ?, ?, ?, ?)', [categoryId, name, price, type, baseQuantity]);
        get().loadData();
    },
    updateItem: (id, name, price, type, baseQuantity) => {
        db.runSync('UPDATE Items SET name = ?, price = ?, type = ?, base_quantity = ? WHERE id = ?', [name, price, type, baseQuantity, id]);
        get().loadData();
    },
    deleteItem: (id) => {
        db.runSync('DELETE FROM Items WHERE id = ?', [id]);
        get().loadData();
    }
}));
