import * as Print from 'expo-print';
import { CartItem } from '../store/useCartStore';

export const printReceipt = async (
    cart: CartItem[],
    total: number,
    paymentMode: 'Cash' | 'UPI',
    billNo: number
): Promise<boolean> => {
    // 72mm is approx 2.83 inches, or roughly 204px at 72dpi. Standard receipt width.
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

    const html = `
        <html>
            <head>
                <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, minimum-scale=1.0, user-scalable=no" />
                <style>
                    body { 
                        font-family: monospace, sans-serif; 
                        padding: 10px; 
                        font-size: 14px; 
                        width: 72mm; 
                        margin: 0 auto; 
                        color: #000; 
                    }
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
                    <div class="date-time">
                        ${new Date().toLocaleString('en-IN')}
                    </div>
                </div>
                
                <table>
                    <thead>
                        <tr>
                            <th>વસ્તુ</th>
                            <th style="text-align: center;">વજન/qty</th>
                            <th style="text-align: right;">રકમ</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${itemsHtml}
                    </tbody>
                </table>
                
                <div class="totals">
                    <div class="total-row">
                        <span>કુલ:</span>
                        <span>₹${total.toFixed(2)}</span>
                    </div>
                </div>
                
                <div class="footer">
                    આભાર! ફરી પધારશો.
                </div>
            </body>
        </html>
    `;

    try {
        await Print.printAsync({
            html,
        });
        return true;
    } catch (error) {
        console.error("Print failed:", error);
        return false;
    }
}
