import React, { forwardRef } from 'react';
import { View, Text, StyleSheet, PixelRatio } from 'react-native';
import ViewShot from 'react-native-view-shot';

export interface ReceiptData {
    cart: any[];
    total: number;
    mode: 'Cash' | 'UPI';
    saleId: number | string;
    date?: string;
}

interface ReceiptTemplateProps {
    data: ReceiptData | null;
}

// 576 dots is standard printable physical width for 80mm ESC/POS printers.
// divide it by PixelRatio so that React Native generates exactly 576 physical pixels.
const PR = PixelRatio.get();
const PRINT_WIDTH = 576 / PR;

export const ReceiptTemplate = forwardRef<ViewShot, ReceiptTemplateProps>(({ data }, ref) => {
    //  always render the ViewShot container, even when data is null.
    // Otherwise, when data is set, the native view might not mount fast enough to be captured.
    const isReady = !!data;
    const { cart = [], total = 0, mode: paymentMode = '', saleId: billNo = '' } = data || {};
    const dateStr = data?.date || new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });

    return (
        <View style={styles.hiddenContainer} pointerEvents="none" collapsable={false}>
            <ViewShot ref={ref} options={{ format: 'png', quality: 1.0, result: 'base64' }}>
                <View style={styles.receiptBody} collapsable={false}>
                    {isReady && (
                        <>
                            <Text style={styles.header}>પટેલ મસાલા 🌶️</Text>
                            <Text style={styles.subHeader}>+919824291847 | +919265034615</Text>

                            <View style={styles.divider} />

                            <View style={styles.row}>
                                <Text style={styles.metaText}>બીલ નં: #{billNo}</Text>
                                <Text style={styles.metaText}>{dateStr}</Text>
                            </View>
                            <Text style={styles.metaText}>ચુકવણી: {paymentMode}</Text>

                            <View style={styles.divider} />

                            <View style={styles.tableHeader}>
                                <Text style={[styles.colName, styles.bold]}>વસ્તુ</Text>
                                <Text style={[styles.colQty, styles.bold]}>વજન/qty</Text>
                                <Text style={[styles.colRate, styles.bold]}>ભાવ</Text>
                                <Text style={[styles.colPrice, styles.bold]}>રકમ</Text>
                            </View>

                            <View style={styles.divider} />

                            {cart.map((item, idx) => {
                                const baseQty = item.base_quantity || (item.type === 'qty' ? 1 : 1000);
                                const amount = (item.price / baseQty) * item.quantity;
                                const qtyLabel = item.type === 'qty' ? `${item.quantity} નંગ` : `${(item.quantity / 1000).toFixed(2)}kg`;

                                const rate = baseQty === 1000 ? (item.price * 10).toFixed(0) : item.price.toFixed(0);

                                return (
                                    <View key={idx} style={styles.itemRow}>
                                        <Text style={styles.colName} numberOfLines={2}>{item.name}</Text>
                                        <Text style={styles.colQty}>{qtyLabel}</Text>
                                        <Text style={styles.colRate}>{rate}</Text>
                                        <Text style={styles.colPrice}>{amount.toFixed(2)}</Text>
                                    </View>
                                );
                            })}

                            <View style={styles.divider} />

                            <View style={styles.totalRow}>
                                <Text style={styles.totalText}>કુલ રકમ:</Text>
                                <Text style={styles.totalAmount}>Rs. {total.toFixed(2)}</Text>
                            </View>

                            <View style={styles.divider} />

                            <Text style={styles.footer}>આભાર! ફરી પધારશો.</Text>

                            <View style={styles.bottomPadding} />
                        </>
                    )}
                </View>
            </ViewShot>
        </View>
    );
});

const styles = StyleSheet.create({
    hiddenContainer: {
        position: 'absolute',
        top: 0,
        left: 0,
        zIndex: -1,
    },
    receiptBody: {
        width: PRINT_WIDTH,
        backgroundColor: 'white',
        padding: 16 / PR,
        paddingBottom: 40 / PR,
    },
    header: {
        fontSize: 42 / PR,
        fontWeight: 'bold',
        textAlign: 'center',
        color: 'black',
        marginBottom: 8 / PR,
    },
    subHeader: {
        fontSize: 24 / PR,
        textAlign: 'center',
        color: 'black',
        marginBottom: 16 / PR,
    },
    divider: {
        borderBottomWidth: 2 / PR,
        borderBottomColor: 'black',
        borderStyle: 'dashed',
        marginVertical: 12 / PR,
    },
    row: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 4 / PR,
    },
    metaText: {
        fontSize: 20 / PR,
        color: 'black',
    },
    tableHeader: {
        flexDirection: 'row',
        paddingVertical: 4 / PR,
    },
    itemRow: {
        flexDirection: 'row',
        paddingVertical: 6 / PR,
    },
    colName: {
        flex: 2.5,
        fontSize: 22 / PR,
        color: 'black',
        paddingRight: 4 / PR,
    },
    colQty: {
        flex: 1.2,
        fontSize: 22 / PR,
        color: 'black',
        textAlign: 'center',
        paddingRight: 4 / PR,
    },
    colRate: {
        flex: 1,
        fontSize: 22 / PR,
        color: 'black',
        textAlign: 'center',
        paddingRight: 4 / PR,
    },
    colPrice: {
        flex: 1.3,
        fontSize: 22 / PR,
        color: 'black',
        textAlign: 'right',
    },
    bold: {
        fontWeight: 'bold',
    },
    totalRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 8 / PR,
    },
    totalText: {
        fontSize: 28 / PR,
        fontWeight: 'bold',
        color: 'black',
    },
    totalAmount: {
        fontSize: 32 / PR,
        fontWeight: 'bold',
        color: 'black',
    },
    footer: {
        fontSize: 24 / PR,
        fontWeight: 'bold',
        textAlign: 'center',
        color: 'black',
        marginTop: 16 / PR,
    },
    bottomPadding: {
        height: 80 / PR, // Extra space for paper feed/cut
    }
});
