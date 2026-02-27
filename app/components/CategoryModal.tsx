import { View, Text, StyleSheet, Modal, TouchableOpacity, TextInput } from 'react-native';
import { useState, useEffect } from 'react';

interface CategoryModalProps {
    visible: boolean;
    onClose: () => void;
    onAdd: (name: string) => void;
}

export default function CategoryModal({ visible, onClose, onAdd }: CategoryModalProps) {
    const [name, setName] = useState('');

    useEffect(() => {
        if (visible) {
            setName('');
        }
    }, [visible]);

    const handleAdd = () => {
        if (!name.trim()) return;
        onAdd(name.trim());
        setName('');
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
            <View style={styles.overlay}>
                <View style={styles.modalView}>
                    <Text style={styles.title}>નવી કેટેગરી ઉમેરો</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="કેટેગરીનું નામ..."
                        value={name}
                        onChangeText={setName}
                        autoFocus
                    />

                    <View style={styles.btnRow}>
                        <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
                            <Text style={styles.cancelBtnText}>રદ કરો</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.addBtn} onPress={handleAdd}>
                            <Text style={styles.addBtnText}>ઉમેરો</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
    modalView: { backgroundColor: 'white', borderRadius: 12, padding: 24, width: '40%', minWidth: 300, elevation: 10, shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 4 },
    title: { fontSize: 22, fontWeight: 'bold', color: '#333', textAlign: 'center' },
    input: { borderWidth: 1, borderColor: '#ddd', borderRadius: 8, padding: 12, fontSize: 18, marginBottom: 25, backgroundColor: '#f9f9f9' },
    btnRow: { flexDirection: 'row', justifyContent: 'flex-end', gap: 15 },
    cancelBtn: { paddingVertical: 10, paddingHorizontal: 20, borderRadius: 8, backgroundColor: '#eee' },
    cancelBtnText: { fontSize: 16, fontWeight: 'bold', color: '#555' },
    addBtn: { paddingVertical: 10, paddingHorizontal: 25, borderRadius: 8, backgroundColor: '#4caf50' },
    addBtnText: { fontSize: 16, fontWeight: 'bold', color: '#fff' }
});
