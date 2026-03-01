import TcpSocket from 'react-native-tcp-socket';

const DEFAULT_PORT = 9100;
const CONNECT_TIMEOUT = 1500;
const WRITE_TIMEOUT = 2000;
const RECONNECT_ATTEMPTS = 1;
const RECONNECT_DELAY = 100;
const ENSURE_ATTEMPTS = 2;

type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

type StatusListener = (status: ConnectionStatus, error?: string) => void;

class PrinterManager {
    private socket: any = null;
    private ip: string = '';
    private port: number = DEFAULT_PORT;
    private status: ConnectionStatus = 'disconnected';
    private lastError: string | null = null;
    private printQueue: Array<{ data: Uint8Array; resolve: (v: boolean) => void }> = [];
    private isPrinting = false;
    private listeners: Set<StatusListener> = new Set();
    private connectPromiseResolve: ((v: boolean) => void) | null = null;

    onStatusChange(listener: StatusListener): () => void {
        this.listeners.add(listener);
        return () => this.listeners.delete(listener);
    }

    private setStatus(status: ConnectionStatus, error?: string) {
        this.status = status;
        this.lastError = error || null;
        this.listeners.forEach(fn => {
            try { fn(status, error); } catch (_) { }
        });
    }

    getStatus() {
        return { status: this.status, lastError: this.lastError, ip: this.ip, port: this.port };
    }

    isConnected(): boolean {
        return this.status === 'connected' && this.socket !== null;
    }

    healthCheck(): boolean {
        if (!this.socket) {
            if (this.status === 'connected') this.setStatus('disconnected');
            return false;
        }
        try {
            const writable = !this.socket.destroyed;
            if (!writable) {
                this.destroySocket();
                this.setStatus('disconnected');
                return false;
            }
            return this.status === 'connected';
        } catch (_) {
            this.destroySocket();
            this.setStatus('disconnected');
            return false;
        }
    }

    async ensureConnection(ip?: string, port?: number): Promise<boolean> {
        const targetIp = ip || this.ip;
        const targetPort = port || this.port;
        if (!targetIp) return false;

        if (this.healthCheck()) return true;

        this.destroySocket();
        for (let attempt = 1; attempt <= ENSURE_ATTEMPTS; attempt++) {
            console.log(`[Printer] ensureConnection attempt ${attempt}/${ENSURE_ATTEMPTS}`);
            const ok = await this.connect(targetIp, targetPort);
            if (ok) return true;
            if (attempt < ENSURE_ATTEMPTS) await this.delay(300 * attempt);
        }
        return false;
    }

    connect(ip: string, port: number = DEFAULT_PORT): Promise<boolean> {
        this.destroySocket();
        this.ip = ip;
        this.port = port;
        this.setStatus('connecting');

        return new Promise<boolean>((resolve) => {
            let settled = false;

            const timer = setTimeout(() => {
                if (!settled) {
                    settled = true;
                    this.destroySocket();
                    this.setStatus('error', `Connection timeout to ${ip}:${port}`);
                    resolve(false);
                }
            }, CONNECT_TIMEOUT);

            try {
                const sock = TcpSocket.createConnection({ host: ip, port }, () => {
                    if (!settled) {
                        settled = true;
                        clearTimeout(timer);
                        this.socket = sock;
                        this.setStatus('connected');
                        console.log(`[Printer] Connected to ${ip}:${port}`);
                        resolve(true);
                    }
                });

                sock.on('error', (err: Error) => {
                    console.warn(`[Printer] Socket error: ${err.message}`);
                    if (!settled) {
                        settled = true;
                        clearTimeout(timer);
                        this.setStatus('error', err.message);
                        resolve(false);
                    }
                });

                sock.on('close', () => {
                    console.log('[Printer] Socket closed');
                    this.socket = null;
                    if (this.status === 'connected') {
                        this.setStatus('disconnected');
                    }
                });
            } catch (err: any) {
                if (!settled) {
                    settled = true;
                    clearTimeout(timer);
                    this.setStatus('error', err?.message || 'Failed to create socket');
                    resolve(false);
                }
            }
        });
    }

    disconnect() {
        this.destroySocket();
        this.setStatus('disconnected');
    }

    private destroySocket() {
        if (this.socket) {
            try { this.socket.destroy(); } catch (_) { }
            this.socket = null;
        }
    }

    async print(data: Uint8Array): Promise<boolean> {
        return new Promise<boolean>((resolve) => {
            this.printQueue.push({ data, resolve });
            this.processQueue();
        });
    }

    private async processQueue() {
        if (this.isPrinting || this.printQueue.length === 0) return;
        this.isPrinting = true;

        const job = this.printQueue.shift()!;
        try {
            const success = await this.executePrint(job.data);
            job.resolve(success);
        } catch {
            job.resolve(false);
        } finally {
            this.isPrinting = false;
            if (this.printQueue.length > 0) {
                this.processQueue();
            }
        }
    }

    private async executePrint(data: Uint8Array): Promise<boolean> {
        for (let attempt = 1; attempt <= RECONNECT_ATTEMPTS; attempt++) {
            console.log(`[Printer] Print attempt ${attempt}/${RECONNECT_ATTEMPTS}`);

            if (!this.isConnected()) {
                console.log(`[Printer] Not connected, reconnecting to ${this.ip}:${this.port}`);
                const ok = await this.connect(this.ip, this.port);
                if (!ok) {
                    console.warn(`[Printer] Reconnect failed on attempt ${attempt}`);
                    if (attempt < RECONNECT_ATTEMPTS) {
                        await this.delay(RECONNECT_DELAY * attempt);
                    }
                    continue;
                }
            }

            const sent = await this.sendRawData(data);
            if (sent) {
                console.log('[Printer] Data sent successfully');
                return true;
            }

            console.warn(`[Printer] Send failed on attempt ${attempt}`);
            this.destroySocket();
            if (attempt < RECONNECT_ATTEMPTS) {
                await this.delay(RECONNECT_DELAY * attempt);
            }
        }

        console.error('[Printer] All print attempts failed');
        return false;
    }

    private sendRawData(data: Uint8Array): Promise<boolean> {
        return new Promise<boolean>((resolve) => {
            if (!this.socket) {
                console.warn('[Printer] No socket for sendRawData');
                resolve(false);
                return;
            }

            let settled = false;
            const timer = setTimeout(() => {
                if (!settled) {
                    settled = true;
                    console.warn('[Printer] Write timeout');
                    resolve(false);
                }
            }, WRITE_TIMEOUT);

            try {
                const CHUNK_SIZE = 8192;
                let str = '';
                for (let i = 0; i < data.length; i += CHUNK_SIZE) {
                    const chunk = data.subarray(i, i + CHUNK_SIZE);
                    str += String.fromCharCode.apply(null, chunk as unknown as number[]);
                }

                this.socket.write(str, 'binary', (err: any) => {
                    if (!settled) {
                        settled = true;
                        clearTimeout(timer);
                        if (err) {
                            console.warn('[Printer] Write error:', err);
                            resolve(false);
                        } else {
                            resolve(true);
                        }
                    }
                });
            } catch (err: any) {
                if (!settled) {
                    settled = true;
                    clearTimeout(timer);
                    console.error('[Printer] Write exception:', err?.message);
                    resolve(false);
                }
            }
        });
    }

    private delay(ms: number): Promise<void> {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

export const printerManager = new PrinterManager();
export type { ConnectionStatus };
