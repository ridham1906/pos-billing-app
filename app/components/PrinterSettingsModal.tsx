import { View, Text, StyleSheet, Modal, TouchableOpacity, TextInput, ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { useState, useEffect } from 'react';
import { MaterialIcons } from '@expo/vector-icons';
import { usePrinterStore } from '../store/usePrinterStore';

interface Props {
    visible: boolean;
    onClose: () => void;
}

export default function PrinterSettingsModal({ visible, onClose }: Props) {
    const {
        config, connectionStatus, lastError,
        saveConfig, connect, disconnect, testPrint
    } = usePrinterStore();

    const [showManualEntry, setShowManualEntry] = useState(false);
    const [manualIp, setManualIp] = useState('');
    const [manualPort, setManualPort] = useState('9100');
    const [isTesting, setIsTesting] = useState(false);
    const [testResult, setTestResult] = useState<string | null>(null);

    useEffect(() => {
        if (visible) {
            setShowManualEntry(!config);
            setTestResult(null);
            if (config) {
                setManualIp(config.ip);
                setManualPort(String(config.port));
            }
        }
    }, [visible]);

    const handleManualSave = async () => {
        const ip = manualIp.trim();
        if (!ip) return;
        const port = parseInt(manualPort) || 9100;
        await saveConfig(ip, port, `Printer @ ${ip}`);
        setShowManualEntry(false);
    };

    const handleTestPrint = async () => {
        setIsTesting(true);
        setTestResult(null);
        const success = await testPrint();
        setTestResult(success ? 'success' : 'failed');
        setIsTesting(false);
    };

    const statusColor = connectionStatus === 'connected' ? '#4caf50'
        : connectionStatus === 'connecting' ? '#ff9800'
            : connectionStatus === 'error' ? '#f44336' : '#9e9e9e';

    const statusLabel = connectionStatus === 'connected' ? 'Connected'
        : connectionStatus === 'connecting' ? 'Connecting...'
            : connectionStatus === 'error' ? 'Error' : 'Disconnected';

    if (!visible) return null;

    return (
        <Modal animationType="fade" transparent visible={visible} onRequestClose={onClose}>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={styles.overlay}
            >
                <View style={styles.modal}>
                    <View style={styles.topBar}>
                        <Text style={styles.modalTitle}>પ્રિન્ટર સેટિંગ</Text>
                        <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                            <MaterialIcons name="close" size={24} color="#333" />
                        </TouchableOpacity>
                    </View>

                    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
                        {config && !showManualEntry && (
                            <View style={styles.currentPrinter}>
                                <View style={styles.printerInfoRow}>
                                    <MaterialIcons name="print" size={28} color="#333" />
                                    <View style={styles.printerDetails}>
                                        <Text style={styles.printerName}>{config.name}</Text>
                                        <Text style={styles.printerIp}>{config.ip}:{config.port}</Text>
                                    </View>
                                    <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
                                    <Text style={[styles.statusText, { color: statusColor }]}>{statusLabel}</Text>
                                </View>

                                {lastError && (
                                    <Text style={styles.errorText}>{lastError}</Text>
                                )}

                                <View style={styles.actionRow}>
                                    {connectionStatus === 'connected' ? (
                                        <TouchableOpacity style={[styles.actionBtn, styles.disconnectBtn]} onPress={disconnect}>
                                            <MaterialIcons name="link-off" size={18} color="white" />
                                            <Text style={styles.actionBtnText}>Disconnect</Text>
                                        </TouchableOpacity>
                                    ) : (
                                        <TouchableOpacity style={[styles.actionBtn, styles.connectBtn]} onPress={connect}>
                                            <MaterialIcons name="link" size={18} color="white" />
                                            <Text style={styles.actionBtnText}>Connect</Text>
                                        </TouchableOpacity>
                                    )}

                                    <TouchableOpacity
                                        style={[styles.actionBtn, styles.testBtn]}
                                        onPress={handleTestPrint}
                                        disabled={isTesting}
                                    >
                                        {isTesting ? (
                                            <ActivityIndicator size="small" color="white" />
                                        ) : (
                                            <MaterialIcons name="receipt" size={18} color="white" />
                                        )}
                                        <Text style={styles.actionBtnText}>Test Print</Text>
                                    </TouchableOpacity>

                                    <TouchableOpacity
                                        style={[styles.actionBtn, { backgroundColor: '#ff9800' }]}
                                        onPress={() => setShowManualEntry(true)}
                                    >
                                        <MaterialIcons name="edit" size={18} color="white" />
                                        <Text style={styles.actionBtnText}>Change IP</Text>
                                    </TouchableOpacity>
                                </View>

                                {testResult && (
                                    <View style={[styles.testResultBadge, testResult === 'success' ? styles.testSuccess : styles.testFailed]}>
                                        <MaterialIcons
                                            name={testResult === 'success' ? 'check-circle' : 'error'}
                                            size={18}
                                            color="white"
                                        />
                                        <Text style={styles.testResultText}>
                                            {testResult === 'success' ? 'Test print sent!' : 'Print failed - check IP & port'}
                                        </Text>
                                    </View>
                                )}
                            </View>
                        )}

                        {(showManualEntry || !config) && (
                            <View>
                                <Text style={styles.sectionTitle}>
                                    {config ? 'Change Printer IP' : 'Add Printer'}
                                </Text>

                                <Text style={styles.inputLabel}>IP Address</Text>
                                <TextInput
                                    style={styles.input}
                                    value={manualIp}
                                    onChangeText={setManualIp}
                                    placeholder="192.168.1.100"
                                    keyboardType="numeric"
                                    autoFocus
                                />

                                <Text style={styles.inputLabel}>Port</Text>
                                <TextInput
                                    style={styles.input}
                                    value={manualPort}
                                    onChangeText={setManualPort}
                                    placeholder="9100"
                                    keyboardType="numeric"
                                />

                                <View style={styles.manualBtnRow}>
                                    {config && (
                                        <TouchableOpacity
                                            style={styles.cancelManualBtn}
                                            onPress={() => setShowManualEntry(false)}
                                        >
                                            <Text style={styles.cancelManualText}>Cancel</Text>
                                        </TouchableOpacity>
                                    )}

                                    <TouchableOpacity
                                        style={[styles.saveBtn, !manualIp.trim() && styles.saveBtnDisabled]}
                                        onPress={handleManualSave}
                                        disabled={!manualIp.trim()}
                                    >
                                        <MaterialIcons name="save" size={22} color="white" />
                                        <Text style={styles.saveBtnText}>Save & Connect</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        )}
                    </ScrollView>
                </View>
            </KeyboardAvoidingView>
        </Modal >
    );
}

const styles = StyleSheet.create({
    overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center' },
    modal: { backgroundColor: 'white', borderRadius: 16, width: '55%', maxWidth: 550, maxHeight: '85%', elevation: 10, overflow: 'hidden' },
    topBar: { flexDirection: 'row', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: '#eee' },
    modalTitle: { flex: 1, fontSize: 20, fontWeight: 'bold', color: '#333' },
    closeBtn: { padding: 4 },

    content: { padding: 20 },

    currentPrinter: { backgroundColor: '#f8f9fa', borderRadius: 12, padding: 16 },
    printerInfoRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    printerDetails: { flex: 1 },
    printerName: { fontSize: 16, fontWeight: 'bold', color: '#333' },
    printerIp: { fontSize: 14, color: '#666', marginTop: 2, fontFamily: 'monospace' },
    statusDot: { width: 10, height: 10, borderRadius: 5 },
    statusText: { fontSize: 12, fontWeight: '600' },
    errorText: { color: '#f44336', fontSize: 12, marginTop: 8 },

    actionRow: { flexDirection: 'row', gap: 10, marginTop: 14, flexWrap: 'wrap' },
    actionBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 8, elevation: 1 },
    connectBtn: { backgroundColor: '#4caf50' },
    disconnectBtn: { backgroundColor: '#f44336' },
    testBtn: { backgroundColor: '#3f51b5' },
    actionBtnText: { color: 'white', fontWeight: 'bold', fontSize: 13 },

    testResultBadge: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12, padding: 10, borderRadius: 8 },
    testSuccess: { backgroundColor: '#4caf50' },
    testFailed: { backgroundColor: '#f44336' },
    testResultText: { color: 'white', fontWeight: 'bold', fontSize: 13 },

    sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#333', marginBottom: 16 },

    inputLabel: { fontSize: 14, fontWeight: 'bold', color: '#555', marginBottom: 6, marginTop: 12 },
    input: { backgroundColor: '#f5f5f5', borderRadius: 10, padding: 14, fontSize: 18, borderWidth: 1, borderColor: '#ddd', fontFamily: 'monospace' },

    manualBtnRow: { flexDirection: 'row', gap: 12, marginTop: 24 },
    cancelManualBtn: { flex: 1, padding: 16, borderRadius: 12, backgroundColor: '#eee', alignItems: 'center', justifyContent: 'center' },
    cancelManualText: { fontSize: 16, fontWeight: 'bold', color: '#666' },

    saveBtn: { flex: 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#4caf50', padding: 16, borderRadius: 12, elevation: 2 },
    saveBtnDisabled: { backgroundColor: '#ccc' },
    saveBtnText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
});
