import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState, useEffect } from 'react';
import { useSettingsStore } from '../store/useSettingsStore';
import { usePrinterStore } from '../store/usePrinterStore';
import CategoryModal from '../components/CategoryModal';
import ItemModal, { ItemData } from '../components/ItemModal';
import ConfirmModal from '../components/ConfirmModal';
import PrinterSettingsModal from '../components/PrinterSettingsModal';
import { MaterialIcons } from '@expo/vector-icons';
import { formatWeight } from '../utils/formatWeight';

export default function SettingsScreen() {
    const { categories, items, addCategory, deleteCategory, addItem, updateItem, deleteItem } = useSettingsStore();
    const { connectionStatus } = usePrinterStore();

    const [isPrinterModalVisible, setIsPrinterModalVisible] = useState(false);

    const [isCategoryModalVisible, setIsCategoryModalVisible] = useState(false);
    const [isItemModalVisible, setIsItemModalVisible] = useState(false);

    // Edit item tracking
    const [editingItemId, setEditingItemId] = useState<number | null>(null);
    const [editingItemData, setEditingItemData] = useState<ItemData | null>(null);

    // Confirm Modals State
    const [confirmModalVisible, setConfirmModalVisible] = useState(false);
    const [confirmTitle, setConfirmTitle] = useState('');
    const [confirmMessage, setConfirmMessage] = useState('');
    const [confirmAction, setConfirmAction] = useState<() => void>(() => { });

    // Default to first category if available
    const [selectedCatId, setSelectedCatId] = useState<number | null>(null);
    useEffect(() => {
        if (categories.length > 0 && selectedCatId === null) {
            setSelectedCatId(categories[0].id);
        } else if (categories.length === 0) {
            setSelectedCatId(null);
        }
    }, [categories]);

    const handleAddCategory = (name: string) => {
        addCategory(name);
    };

    const handleSaveItem = (name: string, price: number, type: 'weight' | 'qty', baseQuantity: number) => {
        if (!selectedCatId) return;
        if (editingItemId) {
            updateItem(editingItemId, name, price, type, baseQuantity);
        } else {
            addItem(selectedCatId, name, price, type, baseQuantity);
        }
        setEditingItemId(null);
        setEditingItemData(null);
        setIsItemModalVisible(false); // Close manually if needed, ItemModal closes self too but good practice
    };

    const openAddItemModal = () => {
        setEditingItemId(null);
        setEditingItemData(null);
        setIsItemModalVisible(true);
    };

    const openEditItemModal = (item: any) => {
        setEditingItemId(item.id);
        setEditingItemData({
            name: item.name,
            price: item.price,
            type: item.type,
            baseQuantity: item.base_quantity
        });
        setIsItemModalVisible(true);
    };

    const confirmDeleteItem = (id: number, name: string) => {
        setConfirmTitle("વસ્તુ કાઢી નાખો");
        setConfirmMessage(`શું તમે ખરેખર "${name}" કાઢી નાખવા માંગો છો?`);
        setConfirmAction(() => () => deleteItem(id));
        setConfirmModalVisible(true);
    };

    const confirmDeleteCategory = (id: number, name: string) => {
        setConfirmTitle("કેટેગરી કાઢી નાખો");
        setConfirmMessage(`શું તમે ખરેખર "${name}" કેટેગરી કાઢી નાખવા માંગો છો?\n(ચેતવણી: આની અંદર રહેલી બધી વસ્તુઓ પણ હટાવી દેવામાં આવશે)`);
        setConfirmAction(() => () => {
            deleteCategory(id);
            if (selectedCatId === id) setSelectedCatId(null);
        });
        setConfirmModalVisible(true);
    };

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.mainContainer}>

                {/* Header: Add Buttons */}
                <View style={styles.headerRow}>
                    <Text style={styles.screenTitle}>સેટિંગ્સ</Text>
                    <View style={styles.headerActions}>
                        <TouchableOpacity style={styles.actionBtn} onPress={() => setIsCategoryModalVisible(true)}>
                            <MaterialIcons name="add" size={20} color="white" />
                            <Text style={styles.actionBtnText}>કેટેગરી ઉમેરો</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.actionBtn, styles.addItemBtn, !selectedCatId && { opacity: 0.5 }]}
                            onPress={openAddItemModal}
                            disabled={!selectedCatId}
                        >
                            <MaterialIcons name="add-circle" size={20} color="white" />
                            <Text style={styles.actionBtnText}>વસ્તુ ઉમેરો</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.actionBtn, { backgroundColor: '#607d8b' }]}
                            onPress={() => setIsPrinterModalVisible(true)}
                        >
                            <MaterialIcons name="print" size={20} color="white" />
                            <View style={[styles.printerDot, { backgroundColor: connectionStatus === 'connected' ? '#4caf50' : '#ff9800' }]} />
                            <Text style={styles.actionBtnText}>પ્રિન્ટર</Text>
                        </TouchableOpacity>
                    </View>
                </View>

                {/* Categories Row */}
                <View style={styles.categoriesWrapper}>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoriesScroll}>
                        {categories.map(cat => (
                            <View key={cat.id} style={styles.categoryPillContainer}>
                                <TouchableOpacity
                                    style={[styles.categoryPill, selectedCatId === cat.id && styles.activeCategoryPill]}
                                    onPress={() => setSelectedCatId(cat.id)}
                                >
                                    <Text style={[styles.categoryPillText, selectedCatId === cat.id && styles.activeCategoryPillText]}>
                                        {cat.name}
                                    </Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={styles.categoryDeleteBadge}
                                    onPress={() => confirmDeleteCategory(cat.id, cat.name)}
                                >
                                    <MaterialIcons name="close" size={14} color="#fff" />
                                </TouchableOpacity>
                            </View>
                        ))}
                    </ScrollView>
                </View>

                {/* Item List */}
                <ScrollView style={styles.itemList} contentContainerStyle={{ paddingBottom: 20 }}>
                    {items.filter(item => selectedCatId ? item.category_id === selectedCatId : false).map(item => (
                        <View key={item.id} style={styles.listItem}>
                            <View style={styles.listItemLeft}>
                                <Text style={styles.listText}>{item.name}</Text>
                                <Text style={styles.listSubText}>
                                    ₹{item.price} {item.type === 'qty' ? `/ ${item.base_quantity} નંગ (Qty)` : `/ ${formatWeight(item.base_quantity)}`}
                                </Text>
                            </View>
                            <View style={styles.actionBtnsContainer}>
                                <TouchableOpacity style={styles.editBtn} onPress={() => openEditItemModal(item)}>
                                    <MaterialIcons name="edit" size={22} color="#2196f3" />
                                </TouchableOpacity>
                                <TouchableOpacity style={styles.deleteBtn} onPress={() => confirmDeleteItem(item.id, item.name)}>
                                    <MaterialIcons name="delete" size={24} color="#f44336" />
                                </TouchableOpacity>
                            </View>
                        </View>
                    ))}
                    {(!selectedCatId || items.filter(item => item.category_id === selectedCatId).length === 0) && (
                        <Text style={styles.emptyText}>આ કેટેગરીમાં કોઈ વસ્તુ નથી (No items in this category).</Text>
                    )}
                </ScrollView>
            </View>

            <CategoryModal
                visible={isCategoryModalVisible}
                onClose={() => setIsCategoryModalVisible(false)}
                onAdd={handleAddCategory}
            />

            <ItemModal
                visible={isItemModalVisible}
                onClose={() => setIsItemModalVisible(false)}
                onAdd={handleSaveItem}
                initialItem={editingItemData}
            />

            <ConfirmModal
                visible={confirmModalVisible}
                title={confirmTitle}
                message={confirmMessage}
                onCancel={() => setConfirmModalVisible(false)}
                onConfirm={confirmAction}
            />

            <PrinterSettingsModal
                visible={isPrinterModalVisible}
                onClose={() => setIsPrinterModalVisible(false)}
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#fcfcfc' },
    mainContainer: { flex: 1, padding: 10 },

    headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, paddingHorizontal: 10 },
    screenTitle: { fontSize: 24, fontWeight: 'bold', color: '#333' },

    headerActions: { flexDirection: 'row', gap: 10 },
    actionBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#3f51b5', paddingVertical: 8, paddingHorizontal: 15, borderRadius: 8 },
    addItemBtn: { backgroundColor: '#4caf50' },
    actionBtnText: { color: 'white', fontWeight: 'bold', fontSize: 14, marginLeft: 5 },
    printerDot: { width: 8, height: 8, borderRadius: 4, marginLeft: 4 },

    categoriesWrapper: { marginBottom: 10, paddingHorizontal: 10 },
    categoriesScroll: { paddingVertical: 10 },
    categoryPillContainer: { marginRight: 15, position: 'relative' },
    categoryPill: { paddingVertical: 10, paddingHorizontal: 20, backgroundColor: '#e0e0e0', borderRadius: 20 },
    activeCategoryPill: { backgroundColor: '#f4511e' },
    categoryPillText: { fontSize: 15, color: '#333', fontWeight: 'bold' },
    activeCategoryPillText: { color: '#fff' },
    categoryDeleteBadge: { position: 'absolute', top: -6, right: -6, backgroundColor: '#f44336', borderRadius: 12, width: 22, height: 22, justifyContent: 'center', alignItems: 'center', elevation: 2, borderWidth: 2, borderColor: '#fff' },

    itemList: { flex: 1, backgroundColor: 'white', borderRadius: 8, paddingHorizontal: 10, elevation: 1, marginHorizontal: 10 },
    listItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderColor: '#eee' },
    listItemLeft: { flex: 1 },
    listText: { fontSize: 16, fontWeight: 'bold', color: '#333' },
    listSubText: { fontSize: 13, color: '#666', marginTop: 2 },
    actionBtnsContainer: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    editBtn: { padding: 8 },
    deleteBtn: { padding: 8 },
    emptyText: { textAlign: 'center', color: '#999', fontSize: 16, marginTop: 40 }
});
