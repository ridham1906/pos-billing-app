import { CartItem } from '../store/useCartStore';
import { buildImageReceipt } from './escpos';
import { printerManager } from './printerManager';

export type PrintResult = 'printed' | 'failed';

export const printReceipt = async (
    cart: CartItem[],
    total: number,
    paymentMode: 'Cash' | 'UPI',
    billNo: number,
    base64Image?: string
): Promise<PrintResult> => {
    console.log(`[PrintService] Starting print for bill #${billNo}`);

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

        if (!isConnected) {
            console.warn('[PrintService] Printer not available');
            return 'failed';
        }

        const receiptData = await buildImageReceipt(base64Image);
        console.log(`[PrintService] Receipt image built: ${receiptData.length} bytes`);

        const success = await printerManager.print(receiptData);
        console.log(`[PrintService] Print result: ${success}`);

        return success ? 'printed' : 'failed';
    } catch (err: any) {
        console.warn('[PrintService] Print failed:', err?.message || err);
        return 'failed';
    }
};
