import { View, Text, StyleSheet, Modal, TouchableOpacity, TextInput, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { useState, useEffect } from 'react';

export interface ItemData {
    name: string;
    price: number;
    type: 'weight' | 'qty';
    baseQuantity: number;
}

interface ItemModalProps {
    visible: boolean;
    onClose: () => void;
    onAdd: (name: string, price: number, type: 'weight' | 'qty', baseQuantity: number) => void;
    initialItem?: ItemData | null;
}

export default function ItemModal({ visible, onClose, onAdd, initialItem }: ItemModalProps) {
    const [name, setName] = useState('');
    const [price, setPrice] = useState('');
    const [baseQuantity, setBaseQuantity] = useState('');
    const [isQtyType, setIsQtyType] = useState(false); // false = weight, true = qty

    useEffect(() => {
        if (visible) {
            if (initialItem) {
                setName(initialItem.name);
                setPrice(initialItem.price.toString());
                const displayQty = initialItem.type === 'weight' ? (initialItem.baseQuantity / 1000) : initialItem.baseQuantity;
                setBaseQuantity(displayQty.toString());
                setIsQtyType(initialItem.type === 'qty');
            } else {
                setName('');
                setPrice('');
                setBaseQuantity('');
                setIsQtyType(false);
            }
        }
    }, [visible, initialItem]);

    const handleAdd = () => {
        if (!name.trim() || !price || !baseQuantity) {
            Alert.alert("ભૂલ", "કૃપા કરીને નામ, ભાવ અને વજન/નંગ દાખલ કરો.");
            return;
        }
        const numericPrice = parseFloat(price);
        const numericQty = parseFloat(baseQuantity);

        if (isNaN(numericPrice) || isNaN(numericQty) || numericQty <= 0) {
            Alert.alert("ભૂલ", "કૃપા કરીને સાચા આંકડા દાખલ કરો.");
            return;
        }

        const finalQty = isQtyType ? Math.round(numericQty) : numericQty * 1000;
        onAdd(name.trim(), numericPrice, isQtyType ? 'qty' : 'weight', finalQty);
        onClose();
    };

    if (!visible) return null;

    return (
        <Modal
            animationType="fade"
            transparent={true}
            visible={visible}
            onRequestClose={onClose}
        >
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={styles.overlay}
            >
                <View style={styles.modalView}>
                    <Text style={styles.title}>{initialItem ? "વસ્તુ અપડેટ કરો" : "નવી વસ્તુ ઉમેરો"}</Text>

                    <TextInput
                        style={styles.input}
                        placeholder="વસ્તુનું નામ..."
                        value={name}
                        onChangeText={setName}
                        autoFocus
                    />

                    <View style={styles.toggleRow}>
                        <TouchableOpacity
                            style={[styles.toggleBtn, !isQtyType && styles.activeToggleBtnLeft]}
                            onPress={() => setIsQtyType(false)}
                        >
                            <Text style={[styles.toggleBtnText, !isQtyType && styles.activeToggleText]}>વજન</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.toggleBtn, isQtyType && styles.activeToggleBtnRight]}
                            onPress={() => setIsQtyType(true)}
                        >
                            <Text style={[styles.toggleBtnText, isQtyType && styles.activeToggleText]}>નંગ</Text>
                        </TouchableOpacity>
                    </View>

                    <View style={styles.inputRow}>
                        <TextInput
                            style={[styles.input, { flex: 1, marginBottom: 0, marginRight: 10 }]}
                            placeholder="ભાવ ₹"
                            value={price}
                            onChangeText={setPrice}
                            keyboardType="numeric"
                        />
                        <TextInput
                            style={[styles.input, { flex: 1, marginBottom: 0 }]}
                            placeholder={isQtyType ? "કેટલા નંગ ?" : "કુલ વજન ? (kg)"}
                            value={baseQuantity}
                            onChangeText={setBaseQuantity}
                            keyboardType="numeric"
                        />
                    </View>

                    <View style={styles.btnRow}>
                        <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
                            <Text style={styles.cancelBtnText}>રદ કરો</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.addBtn} onPress={handleAdd}>
                            <Text style={styles.addBtnText}>{initialItem ? "અપડેટ" : "ઉમેરો"}</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
    modalView: { backgroundColor: 'white', borderRadius: 12, padding: 24, width: '40%', minWidth: 320, elevation: 10 },
    title: { fontSize: 22, fontWeight: 'bold', color: '#333', textAlign: 'center', marginBottom: 20 },

    inputRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 },
    input: { borderWidth: 1, borderColor: '#ddd', borderRadius: 8, padding: 12, fontSize: 16, marginBottom: 20, backgroundColor: '#f9f9f9' },

    toggleRow: { flexDirection: 'row', width: '100%', marginBottom: 20, backgroundColor: '#eee', borderRadius: 8, padding: 4 },
    toggleBtn: { flex: 1, paddingVertical: 12, alignItems: 'center', borderRadius: 6 },
    activeToggleBtnLeft: { backgroundColor: '#4caf50' },
    activeToggleBtnRight: { backgroundColor: '#2196f3' },
    toggleBtnText: { fontSize: 16, fontWeight: 'bold', color: '#666' },
    activeToggleText: { color: 'white' },

    btnRow: { flexDirection: 'row', justifyContent: 'flex-end', gap: 15, marginTop: 5 },
    cancelBtn: { paddingVertical: 10, paddingHorizontal: 20, borderRadius: 8, backgroundColor: '#eee' },
    cancelBtnText: { fontSize: 16, fontWeight: 'bold', color: '#555' },
    addBtn: { paddingVertical: 10, paddingHorizontal: 25, borderRadius: 8, backgroundColor: '#4caf50' },
    addBtnText: { fontSize: 16, fontWeight: 'bold', color: '#fff' }
});
