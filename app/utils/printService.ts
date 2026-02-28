import * as Print from 'expo-print';
import { CartItem } from '../store/useCartStore';
import { buildReceipt } from './escpos';
import { printerManager } from './printerManager';

export type PrintResult = 'printed' | 'fallback' | 'failed';

export const printReceipt = async (
    cart: CartItem[],
    total: number,
    paymentMode: 'Cash' | 'UPI',
    billNo: number
): Promise<PrintResult> => {
    console.log(`[PrintService] Starting print for bill #${billNo}`);

    // Try silent TCP printing
    try {
        const receiptData = buildReceipt(cart, total, paymentMode, billNo);
        console.log(`[PrintService] Receipt built: ${receiptData.length} bytes`);

        const isConnected = printerManager.isConnected();
        console.log(`[PrintService] Printer connected: ${isConnected}`);

        const success = await printerManager.print(receiptData);
        console.log(`[PrintService] Print result: ${success}`);

        if (success) return 'printed';
    } catch (err: any) {
        console.warn('[PrintService] Silent print failed:', err?.message || err);
    }

    // Fallback to system print dialog
    console.log('[PrintService] Falling back to system print...');
    try {
        const html = buildHtmlReceipt(cart, total, paymentMode, billNo);
        await Print.printAsync({ html });
        return 'fallback';
    } catch (err: any) {
        console.error('[PrintService] Fallback print also failed:', err?.message || err);
        return 'failed';
    }
};

function buildHtmlReceipt(
    cart: CartItem[],
    total: number,
    paymentMode: 'Cash' | 'UPI',
    billNo: number
): string {
    const itemsHtml = cart.map(item => {
        const baseQty = item.base_quantity || (item.type === 'qty' ? 1 : 1000);
        const amount = (item.price / baseQty) * item.quantity;
        const qtyLabel = item.type === 'qty' ? `${item.quantity} નંગ` : `${item.quantity / 1000}kg`;
        return `
        <tr>
            <td style="text-align: left; padding: 4px 0;">${item.name}</td>
            <td style="text-align: center; padding: 4px 0;">${qtyLabel}</td>
            <td style="text-align: right; padding: 4px 0;">₹${amount.toFixed(2)}</td>
        </tr>
    `;
    }).join('');

    return `
        <html>
            <head>
                <meta name="viewport" content="width=device-width, initial-scale=1.0" />
                <style>
                    body { font-family: monospace, sans-serif; padding: 10px; font-size: 14px; width: 72mm; margin: 0 auto; color: #000; }
                    h1 { text-align: center; font-size: 24px; margin-bottom: 5px; }
                    .header-info { margin-bottom: 10px; border-bottom: 1px dashed #000; padding-bottom: 10px; }
                    .flex-row { display: flex; justify-content: space-between; font-size: 14px; margin-bottom: 5px; }
                    .date-time { text-align: center; font-size: 14px; margin-top: 5px; }
                    table { width: 100%; border-collapse: collapse; margin-bottom: 10px; }
                    th { text-align: left; border-bottom: 1px dashed #000; padding-bottom: 5px; font-size: 14px; }
                    .totals { border-top: 1px dashed #000; padding-top: 5px; margin-top: 10px; }
                    .total-row { display: flex; justify-content: space-between; font-weight: bold; font-size: 18px; margin-top: 5px; }
                    .footer { text-align: center; font-size: 14px; margin-top: 20px; border-top: 1px dashed #000; padding-top: 10px; font-weight: bold; }
                </style>
            </head>
            <body>
                <h1>પટેલ મસાલા</h1>
                <div class="header-info">
                    <div class="flex-row">
                        <span>બિલ નં: #${billNo}</span>
                        <span>Payment: ${paymentMode}</span>
                    </div>
                    <div class="date-time">${new Date().toLocaleString('en-IN')}</div>
                </div>
                <table>
                    <thead><tr>
                        <th>વસ્તુ</th>
                        <th style="text-align: center;">વજન/qty</th>
                        <th style="text-align: right;">રકમ</th>
                    </tr></thead>
                    <tbody>${itemsHtml}</tbody>
                </table>
                <div class="totals">
                    <div class="total-row">
                        <span>કુલ:</span>
                        <span>₹${total.toFixed(2)}</span>
                    </div>
                </div>
                <div class="footer">આભાર! ફરી પધારશો.</div>
            </body>
        </html>
    `;
}
