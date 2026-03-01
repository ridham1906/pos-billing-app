import { View, Text, StyleSheet, TouchableOpacity, Modal, useWindowDimensions } from 'react-native';
import { useState } from 'react';
import { MaterialIcons } from '@expo/vector-icons';
import { CartItem } from '../store/useCartStore';
import { formatWeight } from '../utils/formatWeight';

interface QuantityModalProps {
    visible: boolean;
    item: CartItem | null;
    onClose: () => void;
    onUpdateQuantity: (id: number, newQuantity: number) => void;
    onRemoveItem?: (id: number) => void;
}

export default function QuantityModal({ visible, item, onClose, onUpdateQuantity, onRemoveItem }: QuantityModalProps) {
    const [isDecreaseMode, setIsDecreaseMode] = useState(false);
    const { width } = useWindowDimensions();
    const isSmall = width < 600;

    if (!item) return null;

    const handleUpdate = (amount: number) => {
        const delta = isDecreaseMode ? -amount : amount;
        const newQty = Math.max(0, item.quantity + delta);
        onUpdateQuantity(item.id, newQty);
    };

    const closeModal = () => {
        setIsDecreaseMode(false);
        onClose();
    }

    const isQty = item.type === 'qty';
    const baseQty = item.base_quantity || (isQty ? 1 : 1000);
    const currentPrice = (item.price / baseQty) * item.quantity;

    return (
        <Modal
            animationType="fade"
            transparent={true}
            visible={visible}
            onRequestClose={closeModal}
        >
            <View style={styles.overlay}>
                <View style={[styles.modalView, isSmall && { width: '90%', padding: 16 }]}>
                    {onRemoveItem && (
                        <TouchableOpacity
                            style={styles.deleteBtn}
                            onPress={() => {
                                onRemoveItem(item.id);
                                closeModal();
                            }}
                        >
                            <MaterialIcons name="delete" size={28} color="#f44336" />
                        </TouchableOpacity>
                    )}

                    <Text style={[styles.title, isSmall && { fontSize: 20 }]}>{item.name}</Text>
                    <Text style={[styles.basePrice, isSmall && { fontSize: 14 }]}>
                        ભાવ: ₹{item.price} {isQty ? `/ ${baseQty} નંગ (Qty)` : `/ ${formatWeight(baseQty)}`}
                    </Text>

                    <View style={[styles.infoBox, isSmall && { padding: 10, marginBottom: 16 }]}>
                        <Text style={styles.currentQtyText}>
                            {isQty ? 'નંગ:' : 'વજન:'} <Text style={styles.boldText}>{isQty ? item.quantity : formatWeight(item.quantity)}</Text>
                        </Text>
                        <Text style={styles.currentPriceText}>
                            કુલ: <Text style={styles.boldText}>₹{currentPrice.toFixed(2)}</Text>
                        </Text>
                    </View>

                    <View style={[styles.modeToggle, isSmall && { marginBottom: 12 }]}>
                        <TouchableOpacity
                            style={[styles.modeBtn, !isDecreaseMode && styles.activeModeAdd]}
                            onPress={() => setIsDecreaseMode(false)}
                        >
                            <Text style={[styles.modeBtnText, !isDecreaseMode && styles.activeModeText, isSmall && { fontSize: 14 }]}>ઉમેરો (+)</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.modeBtn, isDecreaseMode && styles.activeModeSub]}
                            onPress={() => setIsDecreaseMode(true)}
                        >
                            <Text style={[styles.modeBtnText, isDecreaseMode && styles.activeModeText, isSmall && { fontSize: 14 }]}>ઘટાડો (-)</Text>
                        </TouchableOpacity>
                    </View>

                    <View style={[styles.actionGrid, isSmall && { gap: 8, marginBottom: 16 }]}>
                        {isQty ? (
                            <>
                                <TouchableOpacity style={[styles.actionBtn, isDecreaseMode ? styles.btnSub : styles.btnAdd]} onPress={() => handleUpdate(1)}>
                                    <Text style={styles.actionBtnText}>{isDecreaseMode ? '- 1' : '+ 1'}</Text>
                                </TouchableOpacity>
                                <TouchableOpacity style={[styles.actionBtn, isDecreaseMode ? styles.btnSub : styles.btnAdd]} onPress={() => handleUpdate(2)}>
                                    <Text style={styles.actionBtnText}>{isDecreaseMode ? '- 2' : '+ 2'}</Text>
                                </TouchableOpacity>
                                <TouchableOpacity style={[styles.actionBtn, isDecreaseMode ? styles.btnSub : styles.btnAdd]} onPress={() => handleUpdate(5)}>
                                    <Text style={styles.actionBtnText}>{isDecreaseMode ? '- 5' : '+ 5'}</Text>
                                </TouchableOpacity>
                            </>
                        ) : (
                            <View style={[styles.weightGrid, isSmall && { gap: 8, marginBottom: 16 }]}>
                                <View style={styles.weightRow}>
                                    <TouchableOpacity style={[styles.actionBtn, isDecreaseMode ? styles.btnSub : styles.btnAdd]} onPress={() => handleUpdate(100)}>
                                        <Text style={styles.actionBtnText}>{isDecreaseMode ? '- 100g' : '+ 100g'}</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity style={[styles.actionBtn, isDecreaseMode ? styles.btnSub : styles.btnAdd]} onPress={() => handleUpdate(250)}>
                                        <Text style={styles.actionBtnText}>{isDecreaseMode ? '- 250g' : '+ 250g'}</Text>
                                    </TouchableOpacity>
                                </View>
                                <View style={styles.weightRow}>
                                    <TouchableOpacity style={[styles.actionBtn, isDecreaseMode ? styles.btnSub : styles.btnAdd]} onPress={() => handleUpdate(500)}>
                                        <Text style={styles.actionBtnText}>{isDecreaseMode ? '- 500g' : '+ 500g'}</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity style={[styles.actionBtn, isDecreaseMode ? styles.btnSub : styles.btnAdd]} onPress={() => handleUpdate(1000)}>
                                        <Text style={styles.actionBtnText}>{isDecreaseMode ? '- 1kg' : '+ 1kg'}</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        )}
                    </View>

                    <TouchableOpacity style={[styles.closeBtn, isSmall && { paddingVertical: 10 }]} onPress={closeModal}>
                        <Text style={styles.closeBtnText}>બંધ કરો</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center'
    },
    modalView: {
        backgroundColor: 'white',
        borderRadius: 16,
        padding: 24,
        width: '60%',
        maxWidth: 500,
        alignItems: 'center',
        elevation: 5,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 4,
    },
    deleteBtn: { position: 'absolute', top: 16, right: 16, padding: 4 },
    title: { fontSize: 24, fontWeight: 'bold', color: '#333', marginBottom: 4, marginTop: 10 },
    basePrice: { fontSize: 16, color: '#666', marginBottom: 20 },

    infoBox: {
        backgroundColor: '#f8f9fa',
        padding: 16,
        borderRadius: 8,
        width: '100%',
        flexDirection: 'row',
        justifyContent: 'space-around',
        marginBottom: 24,
        borderWidth: 1,
        borderColor: '#eee'
    },
    currentQtyText: { fontSize: 18, color: '#444' },
    currentPriceText: { fontSize: 18, color: '#444' },
    boldText: { fontWeight: 'bold', color: '#f4511e', fontSize: 20 },

    modeToggle: {
        flexDirection: 'row',
        width: '100%',
        marginBottom: 20,
        backgroundColor: '#eee',
        borderRadius: 8,
        padding: 4
    },
    modeBtn: {
        flex: 1,
        paddingVertical: 12,
        alignItems: 'center',
        borderRadius: 6
    },
    activeModeAdd: { backgroundColor: '#4caf50' },
    activeModeSub: { backgroundColor: '#f44336' },
    modeBtnText: { fontSize: 16, fontWeight: 'bold', color: '#666' },
    activeModeText: { color: 'white' },

    actionGrid: {
        flexDirection: 'row',
        gap: 12,
        width: '100%',
        justifyContent: 'space-between',
        marginBottom: 24
    },
    actionBtn: {
        flex: 1,
        paddingVertical: 16,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center'
    },
    btnAdd: { backgroundColor: '#e8f5e9', borderWidth: 1, borderColor: '#4caf50' },
    btnSub: { backgroundColor: '#ffebee', borderWidth: 1, borderColor: '#f44336' },
    actionBtnText: { fontSize: 18, fontWeight: 'bold', color: '#333' },
    weightGrid: { width: '100%', gap: 12, marginBottom: 24 },
    weightRow: { flexDirection: 'row', gap: 12 },

    closeBtn: {
        width: '100%',
        paddingVertical: 14,
        backgroundColor: '#e0e0e0',
        borderRadius: 8,
        alignItems: 'center'
    },
    closeBtnText: { fontSize: 16, fontWeight: 'bold', color: '#333' }
});
