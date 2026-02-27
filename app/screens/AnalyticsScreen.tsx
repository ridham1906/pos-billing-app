import { View, Text, StyleSheet, TouchableOpacity, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState, useEffect } from 'react';
import { db, Sale } from '../db/database';
import BillDetailsModal from '../components/BillDetailsModal';

export default function AnalyticsScreen() {
    const [filter, setFilter] = useState<'today' | 'all'>('today');
    const [sales, setSales] = useState<Sale[]>([]);
    const [stats, setStats] = useState({ total: 0, cash: 0, upi: 0 });
    const [selectedSale, setSelectedSale] = useState<Sale | null>(null);
    const [isModalVisible, setIsModalVisible] = useState(false);

    useEffect(() => {
        loadSales();
    }, [filter]);

    const loadSales = () => {
        let query = 'SELECT * FROM Sales ORDER BY timestamp DESC';
        let params: any[] = [];

        // For SQLite date filtering, since timestamp is ISO "2023-10-25T14:30:00Z"
        // we can filter using LIKE for today's date if using simple strings
        if (filter === 'today') {
            const todayString = new Date().toISOString().split('T')[0];
            query = "SELECT * FROM Sales WHERE timestamp LIKE ? ORDER BY timestamp DESC";
            params = [`${todayString}%`];
        }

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

            <Text style={styles.listHeader}>વેચાણની યાદી</Text>
            <FlatList
                data={sales}
                keyExtractor={item => item.id.toString()}
                contentContainerStyle={styles.listContent}
                renderItem={({ item }) => (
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
                )}
                ListEmptyComponent={<Text style={styles.emptyText}>કોઈ વેચાણ મળ્યું નથી (No sales found)</Text>}
            />

            <BillDetailsModal
                visible={isModalVisible}
                sale={selectedSale}
                onClose={() => setIsModalVisible(false)}
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#fff' },
    tabs: { flexDirection: 'row', borderBottomWidth: 1, borderColor: '#eee' },
    tab: { flex: 1, padding: 20, alignItems: 'center' },
    activeTab: { borderBottomWidth: 3, borderColor: '#f4511e' },
    tabText: { fontSize: 16, color: '#666' },
    activeTabText: { color: '#f4511e', fontWeight: 'bold' },
    statsContainer: { flexDirection: 'row', padding: 20, gap: 15 },
    statCard: { backgroundColor: '#f4f4f4', borderRadius: 12, padding: 20, alignItems: 'center', justifyContent: 'center', elevation: 2 },
    statLabel: { fontSize: 16, color: '#555', marginBottom: 8, fontWeight: 'bold' },
    statValue: { fontSize: 24, fontWeight: 'bold' },
    totalText: { color: '#1976d2', fontSize: 32 },
    cashText: { color: '#4caf50' },
    upiText: { color: '#fb8c00' },

    listHeader: { fontSize: 18, fontWeight: 'bold', marginHorizontal: 20, marginBottom: 10, color: '#333' },
    listContent: { paddingHorizontal: 20, paddingBottom: 20 },
    saleItem: { flexDirection: 'row', justifyContent: 'space-between', padding: 15, borderBottomWidth: 1, borderColor: '#eee', alignItems: 'center' },
    saleInfo: { width: '25%' },
    saleId: { fontSize: 16, fontWeight: 'bold', color: '#333' },
    saleMode: { fontSize: 12, color: '#888', marginTop: 4, fontWeight: 'bold' },
    saleTime: { fontSize: 14, color: '#666', flex: 1, textAlign: 'center' },
    saleAmount: { fontSize: 18, fontWeight: 'bold', color: '#f4511e', width: '25%', textAlign: 'right' },
    emptyText: { textAlign: 'center', marginTop: 30, color: '#999', fontSize: 16 }
});
