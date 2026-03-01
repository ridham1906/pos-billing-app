import { View, Text, StyleSheet, Modal, TouchableOpacity, ActivityIndicator, Animated } from 'react-native';
import { useState, useEffect, useRef } from 'react';
import { MaterialIcons } from '@expo/vector-icons';
import ViewShot from 'react-native-view-shot';
import { useCartStore } from '../store/useCartStore';
import { usePrinterStore } from '../store/usePrinterStore';
import { printReceipt, PrintResult } from '../utils/printService';
import { ReceiptTemplate } from './ReceiptTemplate';

interface CheckoutModalProps {
    visible: boolean;
    onClose: () => void;
    onSuccess: (mode: 'Cash' | 'UPI', amount: number) => void;
}

type Step = 'PaymentSelection' | 'Printing' | 'Success' | 'PrintError';

export default function CheckoutModal({ visible, onClose, onSuccess }: CheckoutModalProps) {
    const { cart, getTotal, checkout } = useCartStore();
    const { connectionStatus } = usePrinterStore();

    const [step, setStep] = useState<Step>('PaymentSelection');
    const [printResult, setPrintResult] = useState<PrintResult>('printed');
    const [pendingPrintData, setPendingPrintData] = useState<{
        cart: any[]; total: number; mode: 'Cash' | 'UPI'; saleId: number;
    } | null>(null);

    const scaleAnim = useRef(new Animated.Value(0)).current;
    const receiptRef = useRef<ViewShot>(null);

    useEffect(() => {
        if (visible) {
            setStep('PaymentSelection');
            scaleAnim.setValue(0);
            setPendingPrintData(null);
        }
    }, [visible]);

    useEffect(() => {
        if (step === 'Success') {
            Animated.spring(scaleAnim, {
                toValue: 1,
                friction: 4,
                tension: 40,
                useNativeDriver: true
            }).start();
        }
    }, [step]);

    const handlePayment = async (mode: 'Cash' | 'UPI') => {
        const currentCart = [...cart];
        const currentTotal = getTotal();
        setStep('Printing');

        const result = checkout(mode);
        if (result && result.saleId > 0) {
            setPendingPrintData({ cart: currentCart, total: currentTotal, mode, saleId: result.saleId });

            // Wait for React to render the hidden template (even 1x1 size)
            setTimeout(async () => {
                try {
                    const base64Image = await receiptRef.current?.capture?.();
                    if (!base64Image) {
                        throw new Error("Capture returned empty or failed");
                    }

                    const printRes = await printReceipt(currentCart, currentTotal, mode, result.saleId, base64Image);
                    setPrintResult(printRes);

                    if (printRes === 'printed' || printRes === 'fallback') {
                        setStep('Success');
                        setTimeout(() => {
                            onClose();
                            onSuccess(mode, currentTotal);
                        }, 2500);
                    } else {
                        setStep('PrintError');
                    }
                } catch (e) {
                    console.error("Image capture error:", e);
                    setPrintResult('failed');
                    setStep('PrintError');
                }
            }, 500); // 500ms allows Android UI thread to rasterize the 1x1 view
        } else {
            onClose();
        }
    };

    const handleRetryPrint = async () => {
        if (!pendingPrintData) return;
        setStep('Printing');

        setTimeout(async () => {
            try {
                const base64Image = await receiptRef.current?.capture?.();
                const { cart: c, total: t, mode: m, saleId: s } = pendingPrintData;

                const result = await printReceipt(c, t, m, s, base64Image);
                setPrintResult(result);

                if (result === 'printed' || result === 'fallback') {
                    setStep('Success');
                    setTimeout(() => {
                        onClose();
                        onSuccess(m, t);
                    }, 2500);
                } else {
                    setStep('PrintError');
                }
            } catch (e) {
                console.error("Retry capture error:", e);
                setStep('PrintError');
            }
        }, 500);
    };

    const handleSkipPrint = () => {
        setStep('Success');
        setTimeout(() => {
            if (pendingPrintData) {
                onSuccess(pendingPrintData.mode, pendingPrintData.total);
            }
            onClose();
        }, 1500);
    };

    const printerConnected = connectionStatus === 'connected';

    if (!visible) return null;

    return (
        <>
            <View style={StyleSheet.absoluteFill} pointerEvents="none" collapsable={false}>
                <ReceiptTemplate ref={receiptRef} data={pendingPrintData} />
            </View>

            <Modal
                animationType="fade"
                transparent={true}
                visible={visible}
                onRequestClose={step === 'Printing' ? () => { } : onClose}
            >
                <View style={styles.overlay}>
                    <View style={styles.modalView}>

                        {step === 'PaymentSelection' && (
                            <View style={styles.content}>
                                <View style={styles.header}>
                                    <Text style={styles.title}>પેમેન્ટ રીત પસંદ કરો</Text>
                                    <View style={styles.printerStatus}>
                                        <View style={[styles.statusDot, { backgroundColor: printerConnected ? '#4caf50' : '#ff9800' }]} />
                                        <Text style={styles.statusLabel}>
                                            {printerConnected ? 'Printer Ready' : 'Printer Offline (will use system print)'}
                                        </Text>
                                    </View>
                                </View>

                                <Text style={styles.totalDisplay}>કુલ: ₹{getTotal().toFixed(2)}</Text>

                                <View style={styles.btnRow}>
                                    <TouchableOpacity style={[styles.paymentBtn, styles.upiBtn]} onPress={() => handlePayment('UPI')}>
                                        <MaterialIcons name="qr-code-scanner" size={32} color="white" />
                                        <Text style={styles.paymentBtnText}>UPI</Text>
                                    </TouchableOpacity>

                                    <TouchableOpacity style={[styles.paymentBtn, styles.cashBtn]} onPress={() => handlePayment('Cash')}>
                                        <MaterialIcons name="payments" size={32} color="white" />
                                        <Text style={styles.paymentBtnText}>રોકડ</Text>
                                    </TouchableOpacity>
                                </View>

                                <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
                                    <Text style={styles.cancelBtnText}>રદ કરો</Text>
                                </TouchableOpacity>
                            </View>
                        )}

                        {step === 'Printing' && (
                            <View style={styles.centerContent}>
                                <ActivityIndicator size="large" color="#4caf50" />
                                <Text style={styles.statusTitle}>બિલ પ્રિન્ટ થઈ રહ્યું છે...</Text>
                                <Text style={styles.statusSubtitle}>(Printing Receipt...)</Text>
                            </View>
                        )}

                        {step === 'Success' && (
                            <View style={styles.centerContent}>
                                <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
                                    <MaterialIcons name="check-circle" size={80} color="#4caf50" />
                                </Animated.View>
                                <Text style={[styles.statusTitle, { color: '#4caf50', marginTop: 16 }]}>
                                    {printResult === 'fallback' ? 'System Print Used' : 'સફળતાપૂર્વક પ્રિન્ટ થયું!'}
                                </Text>
                                <Text style={styles.statusSubtitle}>
                                    {printResult === 'fallback' ? '(Printed via system dialog)' : '(Successfully Printed)'}
                                </Text>
                            </View>
                        )}

                        {step === 'PrintError' && (
                            <View style={styles.centerContent}>
                                <MaterialIcons name="error-outline" size={64} color="#f44336" />
                                <Text style={[styles.statusTitle, { color: '#f44336', marginTop: 16 }]}>
                                    પ્રિન્ટ નિષ્ફળ
                                </Text>
                                <Text style={styles.statusSubtitle}>
                                    Printer unavailable. Sale is saved.
                                </Text>
                                <View style={styles.errorBtnRow}>
                                    <TouchableOpacity style={[styles.errorBtn, { backgroundColor: '#4caf50' }]} onPress={handleRetryPrint}>
                                        <MaterialIcons name="refresh" size={20} color="white" />
                                        <Text style={styles.errorBtnText}>Retry Print</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity style={[styles.errorBtn, { backgroundColor: '#666' }]} onPress={handleSkipPrint}>
                                        <MaterialIcons name="skip-next" size={20} color="white" />
                                        <Text style={styles.errorBtnText}>Skip Print</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        )}

                    </View>
                </View>
            </Modal>
        </>
    );
}

const styles = StyleSheet.create({
    overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center' },
    modalView: { backgroundColor: 'white', borderRadius: 16, padding: 30, width: '50%', maxWidth: 500, elevation: 10, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, minHeight: 320, justifyContent: 'center' },
    content: { width: '100%' },
    header: { alignItems: 'center', marginBottom: 20 },
    title: { fontSize: 26, fontWeight: 'bold', color: '#333' },
    printerStatus: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 },
    statusDot: { width: 8, height: 8, borderRadius: 4 },
    statusLabel: { fontSize: 12, color: '#888' },
    totalDisplay: { fontSize: 32, fontWeight: 'bold', color: '#f4511e', textAlign: 'center', marginBottom: 30, backgroundColor: '#fbe9e7', padding: 15, borderRadius: 12 },
    btnRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 15, marginBottom: 20 },
    paymentBtn: { flex: 1, paddingVertical: 20, borderRadius: 12, alignItems: 'center', justifyContent: 'center', elevation: 2 },
    upiBtn: { backgroundColor: '#3f51b5' },
    cashBtn: { backgroundColor: '#4caf50' },
    paymentBtnText: { color: 'white', fontSize: 18, fontWeight: 'bold', marginTop: 8 },
    cancelBtn: { padding: 15, alignItems: 'center', borderRadius: 8, backgroundColor: '#eee' },
    cancelBtnText: { fontSize: 16, fontWeight: 'bold', color: '#555' },

    centerContent: { alignItems: 'center', justifyContent: 'center' },
    statusTitle: { fontSize: 22, fontWeight: 'bold', color: '#333', marginTop: 24, textAlign: 'center' },
    statusSubtitle: { fontSize: 16, color: '#666', marginTop: 8, textAlign: 'center' },

    errorBtnRow: { flexDirection: 'row', gap: 12, marginTop: 24 },
    errorBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 20, paddingVertical: 14, borderRadius: 10, elevation: 2 },
    errorBtnText: { color: 'white', fontWeight: 'bold', fontSize: 15 },
});
