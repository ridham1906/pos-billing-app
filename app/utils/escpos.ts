import { CartItem } from '../store/useCartStore';
import { toByteArray } from 'base64-js';
import UPNG from 'upng-js';
import { formatWeight } from './formatWeight';

const ESC = 0x1B;
const GS = 0x1D;
const LF = 0x0A;

export async function buildImageReceipt(base64Image: string): Promise<Uint8Array> {
    // 1. Decode base64 to PNG bytes
    const pngBytes = toByteArray(base64Image);

    // 2. Decode PNG to raw pixels using upng-js (avoids Hermes TextDecoder crashes)
    const img = UPNG.decode(pngBytes.buffer as ArrayBuffer);
    const rgbaBuffer = UPNG.toRGBA8(img)[0];
    const data = new Uint8Array(rgbaBuffer);
    const width = img.width;
    const height = img.height;
    const channels = 4; // UPNG.toRGBA8 always returns 4 channels (RGBA)

    // 3. Prepare GS v 0 parameters
    // Width must be a multiple of 8 bits (1 byte)
    const bytesPerRow = Math.ceil(width / 8);

    // ESC @ (initialize)
    const initCmd = [ESC, 0x40];

    // GS v 0 m xL xH yL yH
    const header = [
        ...initCmd,
        GS, 0x76, 0x30, 0x00,
        bytesPerRow % 256, Math.floor(bytesPerRow / 256),
        height % 256, Math.floor(height / 256)
    ];

    // 4. Convert RGBA to monochrome bitmap
    const bitData = new Uint8Array(bytesPerRow * height);

    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            const idx = (y * width + x) * channels;

            const r = data[idx];
            const g = data[idx + 1];
            const b = data[idx + 2];
            const a = data[idx + 3];

            // Calculate luminance
            const luminance = (r + g + b) / 3;
            // Mark pixels as 1 (black) for the thermal printer if they aren't mostly white.
            // React Native uses anti-aliasing (grey edge pixels). A threshold of 220 catches
            // these lighter grey pixels and makes them solid black, significantly thickening the text.
            const isDark = luminance < 220 && a > 128;

            if (isDark) {
                const byteIndex = y * bytesPerRow + Math.floor(x / 8);
                const bitOffset = 7 - (x % 8);
                bitData[byteIndex] |= (1 << bitOffset);
            }
        }
    }

    // 5. Append Cut Command: GS V 66 0 (partial cut)
    const cutCmd = [GS, 0x56, 0x42, 0x00];

    // Combine everything into a single Uint8Array
    const result = new Uint8Array(header.length + bitData.length + cutCmd.length);
    result.set(header, 0);
    result.set(bitData, header.length);
    result.set(cutCmd, header.length + bitData.length);

    return result;
}

const COLS = 32;

function cmd(...bytes: number[]): number[] {
    return bytes;
}

function utf8Encode(str: string): number[] {
    const bytes: number[] = [];
    for (let i = 0; i < str.length; i++) {
        let code = str.charCodeAt(i);

        if (code >= 0xD800 && code <= 0xDBFF && i + 1 < str.length) {
            const next = str.charCodeAt(i + 1);
            if (next >= 0xDC00 && next <= 0xDFFF) {
                code = ((code - 0xD800) << 10) + (next - 0xDC00) + 0x10000;
                i++;
            }
        }

        if (code <= 0x7F) {
            bytes.push(code);
        } else if (code <= 0x7FF) {
            bytes.push(0xC0 | (code >> 6), 0x80 | (code & 0x3F));
        } else if (code <= 0xFFFF) {
            bytes.push(0xE0 | (code >> 12), 0x80 | ((code >> 6) & 0x3F), 0x80 | (code & 0x3F));
        } else {
            bytes.push(0xF0 | (code >> 18), 0x80 | ((code >> 12) & 0x3F), 0x80 | ((code >> 6) & 0x3F), 0x80 | (code & 0x3F));
        }
    }
    return bytes;
}

function text(s: string): number[] {
    return utf8Encode(s);
}

function toUint8Array(parts: number[][]): Uint8Array {
    const flat: number[] = [];
    for (const part of parts) {
        for (const b of part) flat.push(b);
    }
    return new Uint8Array(flat);
}

function charLen(s: string): number {
    let len = 0;
    for (let i = 0; i < s.length; i++) {
        const code = s.charCodeAt(i);
        if (code > 0x7F) {
            len += 2;
        } else {
            len += 1;
        }
        if (code >= 0xD800 && code <= 0xDBFF) i++;
    }
    return len;
}

function padR(s: string, n: number) {
    const cl = charLen(s);
    if (cl >= n) return s;
    return s + ' '.repeat(n - cl);
}

function padL(s: string, n: number) {
    const cl = charLen(s);
    if (cl >= n) return s;
    return ' '.repeat(n - cl) + s;
}

function truncate(s: string, maxCols: number): string {
    let len = 0;
    for (let i = 0; i < s.length; i++) {
        const code = s.charCodeAt(i);
        len += code > 0x7F ? 2 : 1;
        if (code >= 0xD800 && code <= 0xDBFF) i++;
        if (len > maxCols) return s.substring(0, i);
    }
    return s;
}

const ESC_CMD = {
    init: () => cmd(ESC, 0x40),
    bold: (on: boolean) => cmd(ESC, 0x45, on ? 1 : 0),
    alignLeft: () => cmd(ESC, 0x61, 0),
    alignCenter: () => cmd(ESC, 0x61, 1),
    textSize: (w: number, h: number) => cmd(GS, 0x21, ((w - 1) << 4) | (h - 1)),
    newline: () => cmd(LF),
    feed: (n: number) => cmd(ESC, 0x64, n),
    dashes: () => [...utf8Encode('-'.repeat(COLS)), LF],
    cut: () => cmd(GS, 0x56, 0x42, 0x03),
};

function formatDate(): string {
    const now = new Date();
    const dd = String(now.getDate()).padStart(2, '0');
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const yyyy = now.getFullYear();
    let hh = now.getHours();
    const mins = String(now.getMinutes()).padStart(2, '0');
    const ampm = hh >= 12 ? 'PM' : 'AM';
    hh = hh % 12 || 12;
    return `${dd}/${mm}/${yyyy} ${hh}:${mins} ${ampm}`;
}

export function buildReceipt(
    cart: CartItem[],
    total: number,
    paymentMode: 'Cash' | 'UPI',
    billNo: number
): Uint8Array {
    const p: number[][] = [];

    p.push(ESC_CMD.init());

    // Header
    p.push(ESC_CMD.alignCenter());
    p.push(ESC_CMD.textSize(2, 2));
    p.push(ESC_CMD.bold(true));
    p.push(text('પટેલ મસાલા'));
    p.push(ESC_CMD.newline());
    p.push(ESC_CMD.textSize(1, 1));
    p.push(ESC_CMD.bold(false));
    p.push(ESC_CMD.newline());

    // Bill info
    p.push(ESC_CMD.alignLeft());
    p.push(ESC_CMD.dashes());
    p.push(text(`બિલ નં: #${billNo}\n`));
    p.push(text(`Date: ${formatDate()}\n`));
    p.push(text(`Mode: ${paymentMode}\n`));
    p.push(ESC_CMD.dashes());

    // Column headers
    p.push(ESC_CMD.bold(true));
    p.push(text(`${padR('વસ્તુ', 16)}${padR('જથ્થો', 8)}${padL('રકમ', 8)}\n`));
    p.push(ESC_CMD.bold(false));
    p.push(ESC_CMD.dashes());

    // Items
    for (const item of cart) {
        const baseQty = item.base_quantity || (item.type === 'qty' ? 1 : 1000);
        const amount = (item.price / baseQty) * item.quantity;
        const qtyLabel = item.type === 'qty'
            ? `${item.quantity} નંગ`
            : formatWeight(item.quantity);

        const name = truncate(item.name, 14);
        p.push(text(`${padR(name, 16)}${padR(qtyLabel, 8)}${padL(amount.toFixed(0), 8)}\n`));
    }

    // Total
    p.push(ESC_CMD.dashes());
    p.push(ESC_CMD.bold(true));
    p.push(ESC_CMD.textSize(1, 2));
    p.push(text(`${padR('કુલ:', 16)}${padL('Rs.' + total.toFixed(2), 16)}\n`));
    p.push(ESC_CMD.textSize(1, 1));
    p.push(ESC_CMD.bold(false));
    p.push(ESC_CMD.dashes());

    // Footer
    p.push(ESC_CMD.alignCenter());
    p.push(ESC_CMD.newline());
    p.push(text('આભાર! ફરી પધારશો.\n'));
    p.push(ESC_CMD.newline());

    p.push(ESC_CMD.feed(4));
    p.push(ESC_CMD.cut());

    return toUint8Array(p);
}

export function buildTestReceipt(): Uint8Array {
    const p: number[][] = [];

    p.push(ESC_CMD.init());
    p.push(ESC_CMD.alignCenter());
    p.push(ESC_CMD.textSize(2, 2));
    p.push(ESC_CMD.bold(true));
    p.push(text('TEST PRINT'));
    p.push(ESC_CMD.newline());
    p.push(ESC_CMD.textSize(1, 1));
    p.push(ESC_CMD.bold(false));
    p.push(ESC_CMD.newline());
    p.push(ESC_CMD.dashes());
    p.push(text('Patel Masala POS\n'));
    p.push(text('Printer Working!\n'));
    p.push(text(`Date: ${formatDate()}\n`));
    p.push(ESC_CMD.dashes());
    p.push(ESC_CMD.feed(4));
    p.push(ESC_CMD.cut());

    return toUint8Array(p);
}
