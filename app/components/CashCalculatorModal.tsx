import { View, Text, StyleSheet, Modal, TouchableOpacity } from 'react-native';
import { useState, useEffect } from 'react';
import { MaterialIcons } from '@expo/vector-icons';

interface Props {
    visible: boolean;
    onClose: () => void;
    billAmount: number;
}

export default function CashCalculatorModal({ visible, onClose, billAmount }: Props) {
    const [received, setReceived] = useState('');

    useEffect(() => {
        if (visible) setReceived('');
    }, [visible]);

    const handlePress = (val: string) => {
        if (val === 'erase') {
            setReceived(prev => prev.slice(0, -1));
        } else {
            setReceived(prev => prev + val);
        }
    };

    const receivedAmt = parseInt(received) || 0;
    const returnAmt = receivedAmt > billAmount ? receivedAmt - billAmount : 0;

    if (!visible) return null;

    return (
        <Modal animationType="fade" transparent visible={visible} onRequestClose={onClose}>
            <View style={styles.overlay}>
                <View style={styles.modal}>
                    <View style={styles.header}>
                        <Text style={styles.title}>કેલ્ક્યુલેટર</Text>
                        <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                            <MaterialIcons name="close" size={24} color="#333" />
                        </TouchableOpacity>
                    </View>

                    <View style={styles.amountsContainer}>
                        <View style={styles.amountRow}>
                            <Text style={styles.amountLabel}>બિલની રકમ:</Text>
                            <Text style={styles.billAmount}>₹{billAmount.toFixed(2)}</Text>
                        </View>
                        <View style={styles.amountRow}>
                            <Text style={styles.amountLabel}>આપેલ રકમ:</Text>
                            <Text style={styles.receivedAmount}>₹{received || '0'}</Text>
                        </View>
                        <View style={[styles.amountRow, styles.returnRow]}>
                            <Text style={styles.returnLabel}>પરત આપવાની રકમ:</Text>
                            <Text style={styles.returnAmount}>₹{returnAmt.toFixed(2)}</Text>
                        </View>
                    </View>

                    <View style={styles.keyboard}>
                        {['1', '2', '3', '4', '5', '6', '7', '8', '9', '00', '0', 'erase'].map((key) => (
                            <TouchableOpacity
                                key={key}
                                style={styles.keyBtn}
                                onPress={() => handlePress(key)}
                            >
                                {key === 'erase' ? (
                                    <MaterialIcons name="backspace" size={28} color="#f44336" />
                                ) : (
                                    <Text style={styles.keyText}>{key}</Text>
                                )}
                            </TouchableOpacity>
                        ))}
                    </View>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center' },
    modal: { backgroundColor: 'white', borderRadius: 16, width: 350, maxWidth: '90%', elevation: 10, overflow: 'hidden' },
    header: { flexDirection: 'row', justifyContent: 'space-between', padding: 16, borderBottomWidth: 1, borderBottomColor: '#eee', alignItems: 'center' },
    title: { fontSize: 20, fontWeight: 'bold', color: '#333' },
    closeBtn: { padding: 4 },

    amountsContainer: { padding: 20, backgroundColor: '#f9f9f9' },
    amountRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
    amountLabel: { fontSize: 18, color: '#555', fontWeight: 'bold' },
    billAmount: { fontSize: 22, fontWeight: 'bold', color: '#333' },
    receivedAmount: { fontSize: 22, fontWeight: 'bold', color: '#1976d2' },

    returnRow: { borderTopWidth: 1, borderTopColor: '#ddd', paddingTop: 12, marginTop: 4 },
    returnLabel: { fontSize: 18, color: '#333', fontWeight: 'bold' },
    returnAmount: { fontSize: 26, fontWeight: 'bold', color: '#4caf50' },

    keyboard: { flexDirection: 'row', flexWrap: 'wrap', padding: 10, backgroundColor: '#fff' },
    keyBtn: { width: '33.33%', padding: 15, alignItems: 'center', justifyContent: 'center', borderRightWidth: 1, borderBottomWidth: 1, borderColor: '#eee' },
    keyText: { fontSize: 28, fontWeight: 'bold', color: '#333' }
});
