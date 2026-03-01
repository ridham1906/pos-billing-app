import * as Print from 'expo-print';
import { CartItem } from '../store/useCartStore';
import { buildImageReceipt } from './escpos';
import { printerManager } from './printerManager';
import { formatWeight } from './formatWeight';

export type PrintResult = 'printed' | 'fallback' | 'failed';

export const printReceipt = async (
    cart: CartItem[],
    total: number,
    paymentMode: 'Cash' | 'UPI',
    billNo: number,
    base64Image?: string
): Promise<PrintResult> => {
    console.log(`[PrintService] Starting print for bill #${billNo}`);

    // Generate HTML for the receipt using the captured image if available
    const html = buildHtmlReceipt(cart, total, paymentMode, billNo, base64Image);

    // Try silent TCP printing with provided image
    try {
        if (!base64Image) {
            throw new Error("No image data provided from capture");
        }

        let isConnected = printerManager.isConnected();
        if (!isConnected) {
            console.log('[PrintService] Printer disconnected, attempting reconnect...');
            isConnected = await printerManager.ensureConnection();
        }
        console.log(`[PrintService] Printer connected: ${isConnected}`);

        if (isConnected) {
            const receiptData = await buildImageReceipt(base64Image);
            console.log(`[PrintService] Receipt image built: ${receiptData.length} bytes`);

            const success = await printerManager.print(receiptData);
            console.log(`[PrintService] Print result: ${success}`);

            if (success) return 'printed';
        }
    } catch (err: any) {
        console.warn('[PrintService] Silent print failed:', err?.message || err);
    }

    // Fallback to system print dialog
    console.log('[PrintService] Falling back to system print...');
    try {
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
    billNo: number,
    base64Image?: string
): string {
    // If we have the perfectly rendered React Native image, just embed it directly!
    if (base64Image) {
        return `
            <html>
                <head>
                    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
                    <style>
                        body { margin: 0; padding: 0; width: 72mm; margin: 0 auto; text-align: center; }
                        img { width: 100%; height: auto; display: block; }
                    </style>
                </head>
                <body>
                    <img src="data:image/png;base64,${base64Image}" />
                    <!-- Android spooler ignores CSS padding, so we must insert physical spaces to feed paper out for a tear -->
                    <p>&nbsp;</p>
                    <p>&nbsp;</p>
                    <p>&nbsp;</p>
                    <p>&nbsp;</p>
                    <!-- Driver hints for auto-cut -->
                    <div style="page-break-after: always;"></div>
                    <script>window.print();</script>
                </body>
            </html>
        `;
    }

    const itemsHtml = cart.map(item => {
        const baseQty = item.base_quantity || (item.type === 'qty' ? 1 : 1000);
        const amount = (item.price / baseQty) * item.quantity;
        const qtyLabel = item.type === 'qty' ? `${item.quantity} નંગ` : formatWeight(item.quantity);
        return `
        <tr>
            <td style="text-align: left; padding: 4px 0;">${item.name}</td>
            <td style="text-align: right; padding: 4px 0;">${qtyLabel}</td>
            <td style="text-align: right; padding: 4px 0;">₹${item.price.toFixed(0)}</td>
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
                <h1>પટેલ મસાલા 🌶️</h1>
                <div style="text-align: center; margin-bottom: 10px; font-size: 14px;">
                    +919824291847 | +919265034615
                </div>
                <div class="header-info">
                    <div class="flex-row">
                        <span>બિલ નં: #${billNo}</span>
                        <span>Payment: ${paymentMode}</span>
                    </div>
                    <div class="date-time">${new Date().toLocaleString('en-IN')}</div>
                </div>
                <table>
                    <thead><tr>
                        <th style="width: 40%; text-align: left;">વસ્તુ</th>
                        <th style="width: 20%; text-align: right;">વજન/qty</th>
                        <th style="width: 20%; text-align: right;">ભાવ</th>
                        <th style="width: 20%; text-align: right;">રકમ</th>
                    </tr></thead>
                    <tbody>${itemsHtml}</tbody>
                </table>
                <div class="totals">
                    <div class="total-row">
                        <span>કુલ:</span>
                        <span>₹${total.toFixed(2)}</span>
                    </div>
                </div>
                <div class="footer">
                    આભાર! ફરી પધારશો.<br/>
                </div>
                
                <!-- Android spooler ignores CSS padding, so we must insert physical spaces to feed paper out for a tear -->
                <p>&nbsp;</p>
                <p>&nbsp;</p>
                <p>&nbsp;</p>
                <p>&nbsp;</p>
                <!-- Driver hints for auto-cut -->
                <div style="page-break-after: always;"></div>
                <script>window.print();</script>
            </body>
        </html>
    `;
}
