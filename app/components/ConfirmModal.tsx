import { View, Text, StyleSheet, Modal, TouchableOpacity } from 'react-native';

interface ConfirmModalProps {
    visible: boolean;
    title: string;
    message: string;
    onCancel: () => void;
    onConfirm: () => void;
    confirmText?: string;
}

export default function ConfirmModal({ visible, title, message, onCancel, onConfirm, confirmText = "હા, કાઢી નાખો" }: ConfirmModalProps) {
    return (
        <Modal
            animationType="fade"
            transparent={true}
            visible={visible}
            onRequestClose={onCancel}
        >
            <View style={styles.overlay}>
                <View style={styles.modalView}>
                    <Text style={styles.title}>{title}</Text>
                    <Text style={styles.message}>{message}</Text>

                    <View style={styles.btnRow}>
                        <TouchableOpacity style={styles.cancelBtn} onPress={onCancel}>
                            <Text style={styles.cancelBtnText}>ના, રદ કરો</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.confirmBtn} onPress={() => { onConfirm(); onCancel(); }}>
                            <Text style={styles.confirmBtnText}>{confirmText}</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
    modalView: { backgroundColor: 'white', borderRadius: 12, padding: 24, width: '40%', minWidth: 320, elevation: 10 },
    title: { fontSize: 20, fontWeight: 'bold', color: '#333', marginBottom: 10 },
    message: { fontSize: 16, color: '#555', marginBottom: 25, lineHeight: 22 },

    btnRow: { flexDirection: 'row', justifyContent: 'flex-end', gap: 15 },
    cancelBtn: { paddingVertical: 10, paddingHorizontal: 20, borderRadius: 8, backgroundColor: '#eee' },
    cancelBtnText: { fontSize: 16, fontWeight: 'bold', color: '#555' },
    confirmBtn: { paddingVertical: 10, paddingHorizontal: 20, borderRadius: 8, backgroundColor: '#f44336' },
    confirmBtnText: { fontSize: 16, fontWeight: 'bold', color: 'white' },
});
