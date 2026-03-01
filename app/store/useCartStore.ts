import { create } from 'zustand';
import { Item, db } from '../db/database';

export interface CartItem extends Item {
    quantity: number;
}

interface CartState {
    cart: CartItem[];
    currentBillNo: number;
    lastBillAmount: number | null;
    addToCart: (item: Item, quantity?: number) => void;
    removeFromCart: (itemId: number) => void;
    updateQuantity: (itemId: number, quantity: number) => void;
    clearCart: () => void;
    getTotal: () => number;
    checkout: (paymentMode: 'Cash' | 'UPI') => { saleId: number, amount: number } | null;
    fetchCurrentBillNo: () => void;
}

export const useCartStore = create<CartState>((set, get) => ({
    cart: [],
    currentBillNo: 1,
    lastBillAmount: null,
    addToCart: (item, quantity) => {
        const { cart } = get();
        const existing = cart.find(c => c.id === item.id);

        // Default quantity is now the item's base_quantity
        const defaultQty = item.base_quantity || (item.type === 'qty' ? 1 : 1000);
        const finalQuantity = quantity !== undefined ? quantity : defaultQty;

        if (existing) {
            set({
                cart: cart.map(c => c.id === item.id ? { ...c, quantity: c.quantity + finalQuantity } : c)
            });
        } else {
            set({ cart: [...cart, { ...item, quantity: finalQuantity }] });
        }
    },
    removeFromCart: (itemId) => {
        set({ cart: get().cart.filter(c => c.id !== itemId) });
    },
    updateQuantity: (itemId, quantity) => {
        if (quantity <= 0) {
            get().removeFromCart(itemId);
            return;
        }
        set({
            cart: get().cart.map(c => c.id === itemId ? { ...c, quantity } : c)
        });
    },
    clearCart: () => set({ cart: [] }),
    getTotal: () => {
        const { cart } = get();
        return cart.reduce((sum, item) => {
            const baseQty = item.base_quantity || (item.type === 'qty' ? 1 : 1000);
            const itemTotal = (item.price / baseQty) * item.quantity;
            return sum + itemTotal;
        }, 0);
    },
    checkout: (paymentMode) => {
        const { cart, getTotal, clearCart } = get();
        if (cart.length === 0) return null;
        const total = getTotal();
        const timestamp = new Date().toISOString();
        let saleId = 0;

        db.withTransactionSync(() => {
            const result = db.runSync('INSERT INTO Sales (total_amount, timestamp, payment_mode) VALUES (?, ?, ?)', [total, timestamp, paymentMode]);
            saleId = result.lastInsertRowId;
            for (const item of cart) {
                const baseQty = item.base_quantity || (item.type === 'qty' ? 1 : 1000);
                const amount = (item.price / baseQty) * item.quantity;

                db.runSync('INSERT INTO SaleItems (sale_id, item_id, quantity, amount) VALUES (?, ?, ?, ?)', [saleId, item.id, item.quantity, amount]);
            }
        });

        clearCart();
        set({ lastBillAmount: total });
        get().fetchCurrentBillNo();
        return { saleId, amount: total };
    },
    fetchCurrentBillNo: () => {
        try {
            const result = db.getFirstSync<{ id: number | null }>('SELECT MAX(id) as id FROM Sales');
            const nextId = result && result.id ? result.id + 1 : 1;

            const lastSale = db.getFirstSync<{ total_amount: number }>(
                'SELECT total_amount FROM Sales ORDER BY id DESC LIMIT 1'
            );

            set({
                currentBillNo: nextId,
                lastBillAmount: lastSale ? lastSale.total_amount : null
            });
        } catch (e) {
            console.error("Failed to fetch next bill no:", e);
        }
    }
}));
