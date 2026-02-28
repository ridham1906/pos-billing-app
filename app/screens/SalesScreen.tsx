import { View, Text, StyleSheet, TouchableOpacity, FlatList, RefreshControl, Alert, TextInput, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState, useCallback, useRef } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import ViewShot from 'react-native-view-shot';
import { db, Sale } from '../db/database';
import BillDetailsModal from '../components/BillDetailsModal';
import ConfirmModal from '../components/ConfirmModal';
import { ReceiptTemplate, ReceiptData } from '../components/ReceiptTemplate';
import { printReceipt } from '../utils/printService';
import { MaterialIcons } from '@expo/vector-icons';

export default function SalesScreen() {
    const [filter, setFilter] = useState<'today' | 'all'>('today');
    const [sales, setSales] = useState<Sale[]>([]);
    const [stats, setStats] = useState({ total: 0, cash: 0, upi: 0 });
    const [selectedSale, setSelectedSale] = useState<Sale | null>(null);
    const [isModalVisible, setIsModalVisible] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [deleteModalVisible, setDeleteModalVisible] = useState(false);
    const [saleToDelete, setSaleToDelete] = useState<Sale | null>(null);

    const [searchQuery, setSearchQuery] = useState('');
    const [isPrinting, setIsPrinting] = useState<number | null>(null);
    const [pendingPrintData, setPendingPrintData] = useState<ReceiptData | null>(null);
    const receiptRef = useRef<ViewShot>(null);

    useFocusEffect(
        useCallback(() => {
            loadSales();
        }, [filter, searchQuery])
    );

    const onRefresh = useCallback(() => {
        setRefreshing(true);
        loadSales();
        setInterval(() => setRefreshing(false), 500);
    }, [filter]);

    const confirmDeleteSale = (sale: Sale) => {
        setSaleToDelete(sale);
        setDeleteModalVisible(true);
    };

    const handlePrintSale = async (sale: Sale) => {
        setIsPrinting(sale.id);
        try {
            // Fetch items for this sale, including price and base_quantity for ReceiptTemplate
            const items = db.getAllSync<any>(
                `SELECT i.name, si.quantity, si.amount, i.type, i.price, i.base_quantity 
                 FROM SaleItems si 
                 JOIN Items i ON si.item_id = i.id 
                 WHERE si.sale_id = ?`,
                [sale.id]
            );

            const receiptData: ReceiptData = {
                cart: items,
                total: sale.total_amount,
                mode: sale.payment_mode as 'Cash' | 'UPI',
                saleId: sale.id,
                date: new Date(sale.timestamp).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })
            };

            setPendingPrintData(receiptData);

            setTimeout(async () => {
                try {
                    const base64Image = await receiptRef.current?.capture?.();
                    if (base64Image) {
                        const result = await printReceipt(items, sale.total_amount, sale.payment_mode as 'Cash' | 'UPI', sale.id, base64Image);
                        if (result === 'printed' || result === 'fallback') {
                            Alert.alert('પ્રિન્ટ સફળ', 'પ્રિન્ટ સફળતાપૂર્વક થઈ ગઈ છે.');
                        } else {
                            Alert.alert('પ્રિન્ટ નિષ્ફળ', 'પ્રિન્ટર સાથે કનેક્ટ કરી શકાયું નથી.');
                        }
                    }
                } catch (e) {
                    console.error("Print capture error:", e);
                    Alert.alert('પ્રિન્ટ નિષ્ફળ', 'રસીદ બનાવી શકાઈ નથી.');
                } finally {
                    setIsPrinting(null);
                    setPendingPrintData(null);
                }
            }, 600); // give time for the hidden view to render
        } catch (error) {
            console.error("Failed to load sale items for print", error);
            setIsPrinting(null);
        }
    };

    const deleteSale = (id: number) => {
        try {
            db.withTransactionSync(() => {
                db.runSync('DELETE FROM SaleItems WHERE sale_id = ?', [id]);
                db.runSync('DELETE FROM Sales WHERE id = ?', [id]);
            });
            loadSales();
        } catch (error) {
            console.error("Failed to delete sale", error);
        }
    };

    const loadSales = () => {
        let query = 'SELECT * FROM Sales ';
        let conditions = [];
        let params: any[] = [];

        if (filter === 'today') {
            const todayString = new Date().toISOString().split('T')[0];
            conditions.push("timestamp LIKE ?");
            params.push(`${todayString}%`);
        }

        if (searchQuery.trim() !== '') {
            conditions.push("id = ?");
            params.push(parseInt(searchQuery.trim()) || 0);
        }

        if (conditions.length > 0) {
            query += 'WHERE ' + conditions.join(' AND ');
        }

        query += ' ORDER BY timestamp DESC';

        const results = db.getAllSync<Sale>(query, params);
        setSales(results);

        const total = results.reduce((sum, sale) => sum + sale.total_amount, 0);
        const cash = results.filter(s => s.payment_mode === 'Cash').reduce((sum, sale) => sum + sale.total_amount, 0);
        const upi = results.filter(s => s.payment_mode === 'UPI').reduce((sum, sale) => sum + sale.total_amount, 0);

        setStats({ total, cash, upi });
    };

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.tabs}>
                <TouchableOpacity
                    style={[styles.tab, filter === 'today' && styles.activeTab]}
                    onPress={() => setFilter('today')}
                >
                    <Text style={[styles.tabText, filter === 'today' && styles.activeTabText]}>આજનું વેચાણ</Text>
                </TouchableOpacity>
                <TouchableOpacity
                    style={[styles.tab, filter === 'all' && styles.activeTab]}
                    onPress={() => setFilter('all')}
                >
                    <Text style={[styles.tabText, filter === 'all' && styles.activeTabText]}>કુલ વેચાણ</Text>
                </TouchableOpacity>
            </View>

            <View style={styles.statsContainer}>
                <View style={[styles.statCard, { flex: 1.2 }]}>
                    <Text style={styles.statLabel}>કુલ આવક</Text>
                    <Text style={[styles.statValue, styles.totalText]}>₹{stats.total.toFixed(2)}</Text>
                </View>
                <View style={[styles.statCard, { flex: 1 }]}>
                    <Text style={styles.statLabel}>રોકડ</Text>
                    <Text style={[styles.statValue, styles.cashText]}>₹{stats.cash.toFixed(2)}</Text>
                </View>
                <View style={[styles.statCard, { flex: 1 }]}>
                    <Text style={styles.statLabel}>UPI</Text>
                    <Text style={[styles.statValue, styles.upiText]}>₹{stats.upi.toFixed(2)}</Text>
                </View>
            </View>

            <View style={StyleSheet.absoluteFill} pointerEvents="none" collapsable={false}>
                <ReceiptTemplate ref={receiptRef} data={pendingPrintData} />
            </View>

            <View style={styles.listHeaderRow}>
                <Text style={styles.listHeader}>વેચાણની યાદી</Text>
                <View style={styles.searchContainer}>
                    <TextInput
                        style={styles.searchInput}
                        placeholder="બિલ નં શોધો..."
                        value={searchQuery}
                        onChangeText={setSearchQuery}
                        keyboardType="numeric"
                    />
                    {searchQuery.length > 0 && (
                        <TouchableOpacity style={styles.clearSearchBtn} onPress={() => setSearchQuery('')}>
                            <MaterialIcons name="close" size={20} color="#666" />
                        </TouchableOpacity>
                    )}
                </View>
            </View>

            <FlatList
                data={sales}
                keyExtractor={item => item.id.toString()}
                contentContainerStyle={styles.listContent}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
                renderItem={({ item }) => (
                    <View style={styles.saleItemContainer}>
                        <TouchableOpacity
                            style={styles.saleItem}
                            onPress={() => {
                                setSelectedSale(item);
                                setIsModalVisible(true);
                            }}
                        >
                            <View style={styles.saleInfo}>
                                <Text style={styles.saleId}>બિલ #{item.id}</Text>
                                <Text style={styles.saleMode}>{item.payment_mode === 'Cash' ? 'રોકડ' : 'UPI'}</Text>
                            </View>
                            <Text style={styles.saleTime}>{new Date(item.timestamp).toLocaleString('en-IN')}</Text>
                            <Text style={styles.saleAmount}>₹{item.total_amount.toFixed(2)}</Text>
                        </TouchableOpacity>
                        <View style={styles.actionButtons}>
                            <TouchableOpacity style={styles.printBtn} onPress={() => handlePrintSale(item)} disabled={isPrinting === item.id}>
                                {isPrinting === item.id ? (
                                    <ActivityIndicator size="small" color="#fff" />
                                ) : (
                                    <MaterialIcons name="print" size={22} color="#fff" />
                                )}
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.deleteBtn} onPress={() => confirmDeleteSale(item)}>
                                <MaterialIcons name="delete" size={22} color="#fff" />
                            </TouchableOpacity>
                        </View>
                    </View>
                )}
                ListEmptyComponent={<Text style={styles.emptyText}>કોઈ વેચાણ મળ્યું નથી (No sales found)</Text>}
            />

            <BillDetailsModal
                visible={isModalVisible}
                sale={selectedSale}
                onClose={() => setIsModalVisible(false)}
            />

            <ConfirmModal
                visible={deleteModalVisible}
                title="વેચાણ કાઢી નાખો"
                message={`શું તમે ખરેખર બિલ #${saleToDelete?.id} કાઢી નાખવા માંગો છો? આ ક્રિયા રદ કરી શકાતી નથી.`}
                onCancel={() => setDeleteModalVisible(false)}
                onConfirm={() => {
                    if (saleToDelete) {
                        deleteSale(saleToDelete.id);
                        setDeleteModalVisible(false);
                    }
                }}
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#fff' },
    tabs: { flexDirection: 'row', borderBottomWidth: 1, borderColor: '#eee' },
    tab: { flex: 1, padding: 20, alignItems: 'center' },
    activeTab: { borderBottomWidth: 3, borderColor: '#f4511e' },
    tabText: { fontSize: 16, color: '#666', paddingTop: 10 },
    activeTabText: { color: '#f4511e', fontWeight: 'bold' },
    statsContainer: { flexDirection: 'row', padding: 20, gap: 15 },
    statCard: { backgroundColor: '#f4f4f4', borderRadius: 12, padding: 20, alignItems: 'center', justifyContent: 'center', elevation: 2 },
    statLabel: { fontSize: 16, color: '#555', marginBottom: 8, fontWeight: 'bold' },
    statValue: { fontSize: 24, fontWeight: 'bold' },
    totalText: { color: '#1976d2', fontSize: 32 },
    cashText: { color: '#4caf50' },
    upiText: { color: '#fb8c00' },

    listHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginHorizontal: 20, marginBottom: 10, flexWrap: 'wrap', gap: 10 },
    listHeader: { fontSize: 18, fontWeight: 'bold', color: '#333', flexShrink: 1 },
    searchContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f5f5f5', borderRadius: 8, paddingHorizontal: 10 },
    searchInput: { width: 100, paddingVertical: 8, fontSize: 16 },
    clearSearchBtn: { padding: 4 },
    listContent: { paddingHorizontal: 20, paddingBottom: 20 },
    saleItemContainer: { flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderColor: '#eee' },
    saleItem: { flex: 1, flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 15, alignItems: 'center' },
    saleInfo: { width: '25%' },
    saleId: { fontSize: 16, fontWeight: 'bold', color: '#333' },
    saleMode: { fontSize: 12, color: '#888', marginTop: 4, fontWeight: 'bold' },
    saleTime: { fontSize: 14, color: '#666', flex: 1, textAlign: 'center' },
    saleAmount: { fontSize: 18, fontWeight: 'bold', color: '#f4511e', width: '25%', textAlign: 'right', paddingRight: 50 },
    actionButtons: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    deleteBtn: { padding: 10, backgroundColor: '#f44336', borderRadius: 8, justifyContent: 'center', alignItems: 'center', minWidth: 44, minHeight: 44 },
    printBtn: { padding: 10, backgroundColor: '#4caf50', borderRadius: 8, justifyContent: 'center', alignItems: 'center', minWidth: 44, minHeight: 44 },
    emptyText: { textAlign: 'center', marginTop: 30, color: '#999', fontSize: 16 }
});
