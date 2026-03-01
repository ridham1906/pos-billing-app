import { View, Text, StyleSheet, TouchableOpacity, FlatList, ScrollView, Modal, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useState, useEffect } from 'react';
import { RootStackParamList } from '../App';
import { useSettingsStore } from '../store/useSettingsStore';
import { useCartStore } from '../store/useCartStore';
import { usePrinterStore } from '../store/usePrinterStore';
import QuantityModal from '../components/QuantityModal';
import CheckoutModal from '../components/CheckoutModal';
import CashCalculatorModal from '../components/CashCalculatorModal';
import ConfirmModal from '../components/ConfirmModal';
import { formatWeight } from '../utils/formatWeight';

type Props = NativeStackScreenProps<RootStackParamList, 'Billing'>;

export default function BillingScreen({ navigation }: Props) {
    const { categories, items } = useSettingsStore();
    const { cart, addToCart, removeFromCart, updateQuantity, getTotal, clearCart, currentBillNo, fetchCurrentBillNo, lastBillAmount } = useCartStore();
    const { connectionStatus, testPrint } = usePrinterStore();

    // null means all categories are selected
    const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);
    const [selectedCartItemId, setSelectedCartItemId] = useState<number | null>(null);
    const [isQuantityModalVisible, setIsQuantityModalVisible] = useState(false);
    const [isCheckoutModalVisible, setIsCheckoutModalVisible] = useState(false);
    const [isTesting, setIsTesting] = useState(false);
    const [isCalcVisible, setIsCalcVisible] = useState(false);
    const [checkoutCompletedTotal, setCheckoutCompletedTotal] = useState(0);
    const [isClearConfirmVisible, setIsClearConfirmVisible] = useState(false);
    const [isPrinterAlertVisible, setIsPrinterAlertVisible] = useState(false);

    useEffect(() => {
        fetchCurrentBillNo();
    }, []);

    const handleCartItemPress = (itemId: number) => {
        setSelectedCartItemId(itemId);
        setIsQuantityModalVisible(true);
    };

    const handleCheckoutSuccess = (mode: 'Cash' | 'UPI', amount: number) => {
        if (mode === 'Cash') {
            setCheckoutCompletedTotal(amount);
            setIsCalcVisible(true);
        }
    };

    const handleTestPrint = async () => {
        setIsTesting(true);
        await testPrint();
        setIsTesting(false);
    };

    const selectedCartItem = cart.find(c => c.id === selectedCartItemId) || null;

    return (
        <SafeAreaView style={styles.container}>
            {/* Left Panel: Items Grid (Flex 2) */}
            <View style={styles.leftPanel}>
                <View style={styles.headerRow}>
                    <View style={styles.actionButtonsContainer}>
                        <TouchableOpacity style={[styles.navBtn, styles.testBtn]} onPress={handleTestPrint} disabled={isTesting}>
                            {isTesting ? (
                                <ActivityIndicator size="small" color="#fff" />
                            ) : (
                                <>
                                    <View style={[styles.printerDot, { backgroundColor: connectionStatus === 'connected' ? '#4caf50' : '#ff9800' }]} />
                                    <Text style={styles.navBtnTextWhite}>ટેસ્ટ</Text>
                                </>
                            )}
                        </TouchableOpacity>
                        <TouchableOpacity style={[styles.navBtn, styles.clearBtn]} onPress={() => setIsClearConfirmVisible(true)}>
                            <Text style={styles.navBtnTextWhite}>ક્લિયર</Text>
                        </TouchableOpacity>
                    </View>
                    <Text style={styles.headerTitle}>વસ્તુઓ પસંદ કરો</Text>
                </View>

                {/* Categories Filter Strip */}
                <View style={styles.categorySelect}>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.catScrollContent}>
                        <TouchableOpacity
                            style={[styles.catChip, selectedCategoryId === null && styles.activeCatChip]}
                            onPress={() => setSelectedCategoryId(null)}
                        >
                            <Text style={[styles.catChipText, selectedCategoryId === null && styles.activeCatChipText]}>
                                બધી વસ્તુઓ
                            </Text>
                        </TouchableOpacity>
                        {categories.map(cat => (
                            <TouchableOpacity
                                key={cat.id}
                                style={[styles.catChip, selectedCategoryId === cat.id && styles.activeCatChip]}
                                onPress={() => setSelectedCategoryId(cat.id)}
                            >
                                <Text style={[styles.catChipText, selectedCategoryId === cat.id && styles.activeCatChipText]}>
                                    {cat.name}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </ScrollView>
                </View>

                <ScrollView contentContainerStyle={styles.scrollContent}>
                    {categories
                        .filter(cat => selectedCategoryId === null || cat.id === selectedCategoryId)
                        .map(category => (
                            <View key={category.id} style={styles.categorySection}>
                                <Text style={styles.categoryTitle}>{category.name}</Text>
                                <View style={styles.itemsGrid}>
                                    {items.filter(item => item.category_id === category.id).map(item => (
                                        <TouchableOpacity
                                            key={item.id}
                                            style={styles.itemCard}
                                            onPress={() => addToCart(item)}
                                        >
                                            <Text style={styles.itemName}>{item.name}</Text>
                                            <Text style={styles.itemPrice}>
                                                ₹{item.price}
                                            </Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            </View>
                        ))}
                </ScrollView>
            </View>

            {/* Right Panel: Cart (Flex 1) */}
            <View style={styles.rightPanel}>
                <View style={styles.cartHeader}>
                    <Text style={styles.cartHeaderText}>બિલ: #{currentBillNo}</Text>
                    {lastBillAmount !== null && (
                        <Text style={styles.lastBillText}>₹{lastBillAmount.toFixed(2)}</Text>
                    )}
                    <Text style={styles.cartHeaderText}>વસ્તુઓ: {cart.length}</Text>
                </View>

                <FlatList
                    data={cart}
                    keyExtractor={(item) => item.id.toString()}
                    renderItem={({ item }) => {
                        const baseQty = item.base_quantity || (item.type === 'qty' ? 1 : 1000);
                        const amount = (item.price / baseQty) * item.quantity;
                        return (
                            <TouchableOpacity style={styles.cartItem} onPress={() => handleCartItemPress(item.id)}>
                                <Text style={styles.cartItemName}>{item.name}</Text>
                                <Text style={styles.cartItemQty}>
                                    {item.type === 'qty' ? `${item.quantity} નંગ` : formatWeight(item.quantity)}
                                </Text>
                                <Text style={styles.cartItemTotal}>₹{amount.toFixed(2)}</Text>
                            </TouchableOpacity>
                        );
                    }}
                    ListEmptyComponent={() => <Text style={styles.emptyCart}>કોઈ વસ્તુ પસંદ નથી કરી</Text>}
                />

                <View style={styles.cartFooter}>
                    <View style={styles.totalRow}>
                        <Text style={styles.totalLabel}>કુલ:</Text>
                        <Text style={styles.totalValue}>₹{getTotal().toFixed(2)}</Text>
                    </View>
                    <TouchableOpacity
                        style={[styles.checkoutBtn, cart.length === 0 && styles.disabledBtn]}
                        onPress={() => {
                            if (connectionStatus !== 'connected') {
                                setIsPrinterAlertVisible(true);
                                return;
                            }
                            setIsCheckoutModalVisible(true);
                        }}
                        disabled={cart.length === 0}
                    >
                        <Text style={styles.checkoutText}>બિલ બનાવો</Text>
                    </TouchableOpacity>
                </View>
            </View>

            <QuantityModal
                visible={isQuantityModalVisible}
                item={selectedCartItem}
                onClose={() => setIsQuantityModalVisible(false)}
                onUpdateQuantity={updateQuantity}
                onRemoveItem={removeFromCart}
            />

            <CheckoutModal
                visible={isCheckoutModalVisible}
                onClose={() => setIsCheckoutModalVisible(false)}
                onSuccess={handleCheckoutSuccess}
            />

            <CashCalculatorModal
                visible={isCalcVisible}
                onClose={() => setIsCalcVisible(false)}
                billAmount={checkoutCompletedTotal}
            />

            <ConfirmModal
                visible={isClearConfirmVisible}
                title="કાર્ટ ક્લિયર કરો"
                message="શું તમે ખરેખર બધી વસ્તુઓ કાર્ટમાંથી કાઢી નાખવા માંગો છો?"
                onCancel={() => setIsClearConfirmVisible(false)}
                onConfirm={() => {
                    clearCart();
                    setIsClearConfirmVisible(false);
                }}
            />

            <Modal animationType="fade" transparent visible={isPrinterAlertVisible} onRequestClose={() => setIsPrinterAlertVisible(false)}>
                <View style={styles.alertOverlay}>
                    <View style={styles.alertBox}>
                        <Text style={styles.alertTitle}>પ્રિન્ટર જોડાયેલ નથી</Text>
                        <Text style={styles.alertMsg}>ટેસ્ટ બટન દબાવી પ્રિન્ટર જોડો.</Text>
                        <TouchableOpacity style={styles.alertOkBtn} onPress={() => setIsPrinterAlertVisible(false)}>
                            <Text style={styles.alertOkText}>ઠીક છે</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, flexDirection: 'row', backgroundColor: '#f0f0f0' },
    leftPanel: { flex: 2, backgroundColor: '#fff', borderRightWidth: 1, borderColor: '#ddd' },
    rightPanel: { flex: 1, backgroundColor: '#fafafa', display: 'flex' },

    headerRow: { flexDirection: 'row', justifyContent: 'space-between', padding: 16, backgroundColor: '#fff', borderBottomWidth: 1, borderColor: '#eee', alignItems: 'center' },
    headerTitle: { fontSize: 20, fontWeight: 'bold', color: '#333' },
    actionButtonsContainer: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    navButtons: { flexDirection: 'row', gap: 10 },
    navBtn: { backgroundColor: '#e0e0e0', paddingHorizontal: 12, paddingVertical: 2, borderRadius: 4, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
    navBtnText: { fontSize: 14, fontWeight: '600' },
    navBtnTextWhite: { fontSize: 14, fontWeight: '600', color: '#fff', paddingTop: 2 },
    testBtn: { backgroundColor: '#3f51b5' },
    clearBtn: { backgroundColor: '#f44336' },
    printerDot: { width: 8, height: 8, borderRadius: 4, marginRight: 6 },

    categorySelect: { borderBottomWidth: 1, borderColor: '#eee', backgroundColor: '#fff' },
    catScrollContent: { paddingHorizontal: 16, paddingVertical: 12 },
    catChip: { paddingHorizontal: 15, paddingVertical: 8, backgroundColor: '#eee', borderRadius: 20, marginRight: 10 },
    activeCatChip: { backgroundColor: '#f4511e' },
    catChipText: { color: '#333', fontSize: 20 },
    activeCatChipText: { color: '#fff', fontWeight: 'bold' },

    scrollContent: { padding: 16 },
    categorySection: { marginBottom: 20 },
    categoryTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 10, color: '#444' },
    itemsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    itemCard: { width: '31%', backgroundColor: '#f8f9fa', padding: 15, borderRadius: 8, borderWidth: 1, borderColor: '#eee', alignItems: 'center' },
    itemName: { fontSize: 20, fontWeight: 'bold', textAlign: 'center', marginBottom: 5, color: '#333' },
    itemPrice: { fontSize: 14, fontWeight: 'bold', color: '#f4511e' },

    cartHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, backgroundColor: '#fff', borderBottomWidth: 1, borderColor: '#eee' },
    calcIconBtn: { paddingHorizontal: 10 },
    cartHeaderText: { fontSize: 20, fontWeight: 'bold' },
    lastBillText: { fontSize: 18, fontWeight: 'bold', color: '#f44336' },
    cartItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 12, borderBottomWidth: 1, borderColor: '#eee' },
    cartItemName: { flex: 1, fontSize: 16, fontWeight: '600' },
    cartItemQty: { flex: 1, fontSize: 16, fontWeight: 'bold', color: '#333', textAlign: 'center' },
    cartItemTotal: { flex: 1, fontSize: 16, fontWeight: 'bold', textAlign: 'right' },
    emptyCart: { padding: 20, textAlign: 'center', color: '#888' },

    cartFooter: { padding: 16, backgroundColor: '#fff', borderTopWidth: 1, borderColor: '#ddd' },
    totalRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 15 },
    totalLabel: { fontSize: 20, fontWeight: 'bold' },
    totalValue: { fontSize: 24, fontWeight: 'bold', color: '#f4511e' },
    checkoutBtn: { backgroundColor: '#4caf50', padding: 15, borderRadius: 8, alignItems: 'center' },
    disabledBtn: { backgroundColor: '#a5d6a7' },
    checkoutText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },

    alertOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
    alertBox: { backgroundColor: '#fff', borderRadius: 16, padding: 30, width: '40%', maxWidth: 400, alignItems: 'center', elevation: 10 },
    alertTitle: { fontSize: 22, fontWeight: 'bold', color: '#f44336', marginBottom: 8, textAlign: 'center' },
    alertMsg: { fontSize: 16, color: '#555', textAlign: 'center', marginBottom: 24, lineHeight: 24 },
    alertOkBtn: { backgroundColor: '#f4511e', paddingVertical: 12, paddingHorizontal: 50, borderRadius: 8 },
    alertOkText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
});
