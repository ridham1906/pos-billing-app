import { create } from 'zustand';
import { Alert } from 'react-native';
import { db } from '../db/database';
import { printerManager, ConnectionStatus } from '../utils/printerManager';
import { buildTestReceipt } from '../utils/escpos';

interface PrinterConfig {
    id: number;
    ip: string;
    port: number;
    name: string;
}

interface PrinterState {
    config: PrinterConfig | null;
    connectionStatus: ConnectionStatus;
    lastError: string | null;

    loadConfig: () => void;
    saveConfig: (ip: string, port: number, name: string) => Promise<boolean>;
    connect: () => Promise<boolean>;
    disconnect: () => void;
    testPrint: () => Promise<boolean>;
    autoConnect: () => Promise<'connected' | 'no_config' | 'failed'>;
}

export const initPrinterTable = () => {
    db.execSync(`
        CREATE TABLE IF NOT EXISTS PrinterConfig (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            ip TEXT NOT NULL,
            port INTEGER NOT NULL DEFAULT 9100,
            name TEXT DEFAULT 'Thermal Printer'
        );
    `);
};

export const usePrinterStore = create<PrinterState>((set, get) => {
    printerManager.onStatusChange((status, error) => {
        set({ connectionStatus: status, lastError: error || null });
    });

    return {
        config: null,
        connectionStatus: 'disconnected',
        lastError: null,

        loadConfig: () => {
            try {
                const row = db.getFirstSync<PrinterConfig>(
                    'SELECT * FROM PrinterConfig ORDER BY id DESC LIMIT 1'
                );
                if (row) {
                    set({ config: row });
                }
            } catch (e) {
                console.warn('[PrinterStore] Failed to load config:', e);
            }
        },

        saveConfig: async (ip, port, name) => {
            try {
                db.runSync('DELETE FROM PrinterConfig');
                db.runSync('INSERT INTO PrinterConfig (ip, port, name) VALUES (?, ?, ?)', [ip, port, name]);
                const row = db.getFirstSync<PrinterConfig>(
                    'SELECT * FROM PrinterConfig ORDER BY id DESC LIMIT 1'
                );
                set({ config: row, lastError: null });

                const connected = await printerManager.connect(ip, port);
                if (connected) {
                    Alert.alert('Connected!', `Printer at ${ip}:${port} connected successfully.`);
                } else {
                    const status = printerManager.getStatus();
                    Alert.alert(
                        'Connection Failed',
                        `Saved printer config but could not connect to ${ip}:${port}\n\nError: ${status.lastError || 'Timeout'}\n\nMake sure printer is ON and on the same network.`
                    );
                }
                return connected;
            } catch (e: any) {
                console.error('[PrinterStore] Save config error:', e);
                Alert.alert('Error', `Failed to save: ${e?.message}`);
                set({ lastError: e?.message || 'Failed to save config' });
                return false;
            }
        },

        connect: async () => {
            const { config } = get();
            if (!config) {
                Alert.alert('Printer Error', 'No printer configured. Add printer IP first.');
                return false;
            }
            const result = await printerManager.connect(config.ip, config.port);
            if (result) {
                Alert.alert('Connected!', `${config.ip}:${config.port}`);
            } else {
                const status = printerManager.getStatus();
                Alert.alert('Connection Failed', `${config.ip}:${config.port}\n\n${status.lastError || 'Timeout'}`);
            }
            return result;
        },

        disconnect: () => {
            printerManager.disconnect();
        },

        testPrint: async () => {
            const { config } = get();
            if (!config) {
                Alert.alert('પ્રિન્ટર ભૂલ', 'પ્રિન્ટર સેટ નથી. સેટિંગ્સમાં પ્રિન્ટર ઉમેરો.');
                return false;
            }

            const troubleshootMsg = '1. ટેબલેટનું WiFi ચાલુ છે કે નહીં તે ચેક કરો\n2. ટેબલેટ WiFi સાથે જોડાયેલું છે કે નહીં તે ચેક કરો\n3. પ્રિન્ટર ચાલુ છે કે નહીં તે ચેક કરો\n4. પ્રિન્ટરનું WiFi ચાલુ છે કે નહીં તે ચેક કરો\n5. WiFi અને પ્રિન્ટર બંધ કરો અને ફરીથી ચાલુ કરો';

            if (!printerManager.isConnected()) {
                const connected = await printerManager.connect(config.ip, config.port);
                if (!connected) {
                    Alert.alert('પ્રિન્ટર જોડાયું નથી', troubleshootMsg);
                    return false;
                }
            }

            const receipt = buildTestReceipt();
            const success = await printerManager.print(receipt);
            if (success) {
                Alert.alert('સફળ', 'ટેસ્ટ પ્રિન્ટ પ્રિન્ટર પર મોકલવામાં આવી છે!');
            } else {
                Alert.alert('પ્રિન્ટ નિષ્ફળ', troubleshootMsg);
            }
            return success;
        },

        autoConnect: async () => {
            let { config } = get();
            if (!config) {
                try {
                    const row = db.getFirstSync<PrinterConfig>(
                        'SELECT * FROM PrinterConfig ORDER BY id DESC LIMIT 1'
                    );
                    if (row) {
                        set({ config: row });
                        config = row;
                    }
                } catch (_) { }
            }
            if (!config) return 'no_config';
            const ok = await printerManager.ensureConnection(config.ip, config.port);
            return ok ? 'connected' : 'failed';
        },
    };
});
