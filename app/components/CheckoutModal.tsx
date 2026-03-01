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

    const [step, setStep] = useState<Step>('PaymentSelection');
    const [pendingMode, setPendingMode] = useState<'Cash' | 'UPI'>('Cash');

    const scaleAnim = useRef(new Animated.Value(0)).current;
    const receiptRef = useRef<ViewShot>(null);

    const [receiptData, setReceiptData] = useState<{
        cart: any[]; total: number; mode: 'Cash' | 'UPI'; saleId: number;
    } | null>(null);

    useEffect(() => {
        if (visible) {
            setStep('PaymentSelection');
            scaleAnim.setValue(0);
            setReceiptData(null);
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
        setPendingMode(mode);
        setStep('Printing');

        setReceiptData({ cart: currentCart, total: currentTotal, mode, saleId: 0 });

        setTimeout(async () => {
            try {
                const base64Image = await receiptRef.current?.capture?.();
                if (!base64Image) {
                    throw new Error("Capture returned empty or failed");
                }

                const printRes = await printReceipt(currentCart, currentTotal, mode, 0, base64Image);

                if (printRes === 'printed') {
                    const result = checkout(mode);
                    if (result && result.saleId > 0) {
                        setStep('Success');
                        setTimeout(() => {
                            onClose();
                            onSuccess(mode, currentTotal);
                        }, 2500);
                    } else {
                        onClose();
                    }
                } else {
                    setStep('PrintError');
                }
            } catch (e) {
                console.error("Print error:", e);
                setStep('PrintError');
            }
        }, 500);
    };

    if (!visible) return null;

    return (
        <>
            <View style={StyleSheet.absoluteFill} pointerEvents="none" collapsable={false}>
                <ReceiptTemplate ref={receiptRef} data={receiptData} />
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
                                    સફળતાપૂર્વક પ્રિન્ટ થયું!
                                </Text>
                                <Text style={styles.statusSubtitle}>
                                    (Successfully Printed)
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
                                    પ્રિન્ટર જોડાયેલ નથી. ટેસ્ટ બટન દબાવી પ્રિન્ટર જોડો.
                                </Text>
                                <TouchableOpacity style={styles.closeErrorBtn} onPress={onClose}>
                                    <Text style={styles.closeErrorBtnText}>બંધ કરો</Text>
                                </TouchableOpacity>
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

    closeErrorBtn: { marginTop: 24, backgroundColor: '#e0e0e0', paddingVertical: 14, paddingHorizontal: 40, borderRadius: 10 },
    closeErrorBtnText: { fontSize: 16, fontWeight: 'bold', color: '#444' },
});
