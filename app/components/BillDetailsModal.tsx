import { View, Text, StyleSheet, Modal, TouchableOpacity, FlatList } from 'react-native';
import { useState, useEffect } from 'react';
import { db, Sale } from '../db/database';
import { formatWeight } from '../utils/formatWeight';

interface BillDetailsModalProps {
    visible: boolean;
    sale: Sale | null;
    onClose: () => void;
}

interface BillItem {
    id: number;
    name: string;
    quantity: number;
    amount: number;
    type: 'weight' | 'qty';
}

export default function BillDetailsModal({ visible, sale, onClose }: BillDetailsModalProps) {
    const [items, setItems] = useState<BillItem[]>([]);

    useEffect(() => {
        if (visible && sale) {
            const results = db.getAllSync<BillItem>(
                `SELECT si.id, i.name, si.quantity, si.amount, i.type
                 FROM SaleItems si
                 JOIN Items i ON si.item_id = i.id
                 WHERE si.sale_id = ?`,
                [sale.id]
            );
            setItems(results);
        } else {
            setItems([]);
        }
    }, [visible, sale]);

    if (!sale) return null;

    return (
        <Modal
            animationType="none"
            transparent={true}
            visible={visible}
            onRequestClose={onClose}
        >
            <View style={styles.overlay}>
                <View style={styles.modalView}>

                    <View style={styles.header}>
                        <Text style={styles.title}>બિલ નં: #{sale.id}</Text>
                    </View>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 }}>
                        <Text style={styles.date}>{new Date(sale.timestamp).toLocaleString('en-IN')}</Text>
                        <View style={styles.badge}>
                            <Text style={styles.badgeText}>{sale.payment_mode}</Text>
                        </View>
                    </View>

                    <View style={styles.tableHeader}>
                        <Text style={[styles.th, { flex: 2 }]}>વસ્તુ</Text>
                        <Text style={[styles.th, { flex: 1, textAlign: 'center' }]}>વજન/Qty</Text>
                        <Text style={[styles.th, { flex: 1, textAlign: 'right' }]}>રકમ</Text>
                    </View>

                    <FlatList
                        data={items}
                        keyExtractor={(item) => item.id.toString()}
                        style={styles.list}
                        renderItem={({ item }) => (
                            <View style={styles.row}>
                                <Text style={[styles.td, { flex: 2, fontWeight: 'bold' }]}>{item.name}</Text>
                                <Text style={[styles.td, { flex: 1, textAlign: 'center', color: '#666' }]}>
                                    {item.type === 'qty' ? `${item.quantity} નંગ` : formatWeight(item.quantity)}
                                </Text>
                                <Text style={[styles.td, { flex: 1, textAlign: 'right', color: '#f4511e', fontWeight: 'bold' }]}>
                                    ₹{item.amount.toFixed(2)}
                                </Text>
                            </View>
                        )}
                        ItemSeparatorComponent={() => <View style={styles.separator} />}
                    />

                    <View style={styles.totalSection}>
                        <Text style={styles.totalLabel}>કુલ (Total):</Text>
                        <Text style={styles.totalAmount}>₹{sale.total_amount.toFixed(2)}</Text>
                    </View>

                    <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
                        <Text style={styles.closeBtnText}>બંધ કરો</Text>
                    </TouchableOpacity>

                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
    modalView: { backgroundColor: 'white', borderRadius: 12, padding: 24, width: '50%', maxWidth: 600, maxHeight: '80%', elevation: 10, shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 4 },

    header: { alignItems: 'center', marginBottom: 5, borderBottomWidth: 1, borderColor: '#eee', paddingBottom: 5 },
    title: { fontSize: 24, fontWeight: 'bold', color: '#333' },
    date: { fontSize: 14, color: '#666', marginTop: 4 },
    badge: { marginTop: 5, paddingHorizontal: 12, paddingVertical: 4, backgroundColor: '#e3f2fd', borderRadius: 16 },
    badgeText: { color: '#1976d2', fontWeight: 'bold', fontSize: 14 },

    tableHeader: { flexDirection: 'row', backgroundColor: '#f5f5f5', padding: 10, borderRadius: 6, marginBottom: 10 },
    th: { fontWeight: 'bold', color: '#555', fontSize: 16 },

    list: { flexGrow: 0 },
    row: { flexDirection: 'row', paddingVertical: 12, paddingHorizontal: 10, alignItems: 'center' },
    td: { fontSize: 16, color: '#333' },
    separator: { height: 1, backgroundColor: '#eee' },

    totalSection: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 15, paddingTop: 15, borderTopWidth: 2, borderColor: '#ddd' },
    totalLabel: { fontSize: 20, fontWeight: 'bold', color: '#333' },
    totalAmount: { fontSize: 24, fontWeight: 'bold', color: '#4caf50' },

    closeBtn: { marginTop: 25, backgroundColor: '#e0e0e0', padding: 14, borderRadius: 8, alignItems: 'center' },
    closeBtnText: { fontSize: 16, fontWeight: 'bold', color: '#444' }
});
