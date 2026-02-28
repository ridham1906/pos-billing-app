import { View, Text, StyleSheet, TouchableOpacity, FlatList, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useState } from 'react';
import { RootStackParamList } from '../App';
import { useSettingsStore } from '../store/useSettingsStore';
import { useCartStore } from '../store/useCartStore';
import QuantityModal from '../components/QuantityModal';
import CheckoutModal from '../components/CheckoutModal';

type Props = NativeStackScreenProps<RootStackParamList, 'Billing'>;

export default function BillingScreen({ navigation }: Props) {
    const { categories, items } = useSettingsStore();
    const { cart, addToCart, removeFromCart, updateQuantity, getTotal, clearCart } = useCartStore();

    // null means all categories are selected
    const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);
    const [selectedCartItemId, setSelectedCartItemId] = useState<number | null>(null);
    const [isQuantityModalVisible, setIsQuantityModalVisible] = useState(false);
    const [isCheckoutModalVisible, setIsCheckoutModalVisible] = useState(false);

    const handleCartItemPress = (itemId: number) => {
        setSelectedCartItemId(itemId);
        setIsQuantityModalVisible(true);
    };

    const createNewBill = () => {
        clearCart();
    }

    const selectedCartItem = cart.find(c => c.id === selectedCartItemId) || null;

    return (
        <SafeAreaView style={styles.container}>
            {/* Left Panel: Items Grid (Flex 2) */}
            <View style={styles.leftPanel}>
                <View style={styles.headerRow}>
                    <Text style={styles.headerTitle}>વસ્તુઓ પસંદ કરો</Text>
                    <TouchableOpacity onPress={createNewBill}>
                        <Text style={styles.newBillBtn}> નવું બિલ </Text>
                    </TouchableOpacity>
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
                    <Text style={styles.cartHeaderText}>બિલ</Text>
                    <Text style={styles.cartHeaderText}> વસ્તુઓ: {cart.length}</Text>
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
                                    {item.type === 'qty' ? `${item.quantity} નંગ` : `${item.quantity / 1000}kg`}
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
                        onPress={() => setIsCheckoutModalVisible(true)}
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
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, flexDirection: 'row', backgroundColor: '#f0f0f0' },
    leftPanel: { flex: 2, backgroundColor: '#fff', borderRightWidth: 1, borderColor: '#ddd' },
    rightPanel: { flex: 1, backgroundColor: '#fafafa', display: 'flex' },

    headerRow: { flexDirection: 'row', justifyContent: 'space-between', padding: 16, backgroundColor: '#fff', borderBottomWidth: 1, borderColor: '#eee' },
    headerTitle: { fontSize: 20, fontWeight: 'bold', color: '#333' },
    navButtons: { flexDirection: 'row', gap: 10 },
    navBtn: { backgroundColor: '#e0e0e0', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 4 },
    navBtnText: { fontSize: 14, fontWeight: '600' },
    newBillBtn: { fontSize: 14, fontWeight: '600', backgroundColor: '#f4511e', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 4, color: '#fff' },

    categorySelect: { borderBottomWidth: 1, borderColor: '#eee', backgroundColor: '#fff' },
    catScrollContent: { paddingHorizontal: 16, paddingVertical: 12 },
    catChip: { paddingHorizontal: 15, paddingVertical: 8, backgroundColor: '#eee', borderRadius: 20, marginRight: 10 },
    activeCatChip: { backgroundColor: '#f4511e' },
    catChipText: { color: '#333', fontSize: 16 },
    activeCatChipText: { color: '#fff', fontWeight: 'bold' },

    scrollContent: { padding: 16 },
    categorySection: { marginBottom: 20 },
    categoryTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 10, color: '#444' },
    itemsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    itemCard: { width: '31%', backgroundColor: '#f8f9fa', padding: 15, borderRadius: 8, borderWidth: 1, borderColor: '#eee', alignItems: 'center' },
    itemName: { fontSize: 20, fontWeight: 'bold',textAlign: 'center', marginBottom: 5, color: '#333' },
    itemPrice: { fontSize: 14, fontWeight: 'bold', color: '#f4511e' },

    cartHeader: { flexDirection: 'row', justifyContent: 'space-between', padding: 16, backgroundColor: '#fff', borderBottomWidth: 1, borderColor: '#eee' },
    cartHeaderText: {fontSize: 20, fontWeight: 'bold'},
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
    checkoutText: { color: '#fff', fontSize: 18, fontWeight: 'bold' }
});
