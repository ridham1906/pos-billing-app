import { View, Text, StyleSheet, Modal, ActivityIndicator, TouchableOpacity, Animated } from 'react-native';
import { useState, useEffect, useRef } from 'react';
import { MaterialIcons } from '@expo/vector-icons';
import { usePrinterStore } from '../store/usePrinterStore';

type ModalState = 'connecting' | 'success' | 'error';

interface Props {
    visible: boolean;
    onDismiss: () => void;
}

const TROUBLESHOOTING_STEPS = [
    'ટેબલેટનું WiFi ચાલુ છે કે નહીં તે ચેક કરો',
    'ટેબલેટ WiFi સાથે જોડાયેલું છે કે નહીં તે ચેક કરો',
    'પ્રિન્ટર ચાલુ છે કે નહીં તે ચેક કરો',
    'પ્રિન્ટરનું WiFi ચાલુ છે કે નહીં તે ચેક કરો',
    'WiFi અને પ્રિન્ટર બંધ કરો અને ફરીથી ચાલુ કરો',
];

export default function PrinterConnectionModal({ visible, onDismiss }: Props) {
    const [state, setState] = useState<ModalState>('connecting');
    const autoConnect = usePrinterStore(s => s.autoConnect);
    const scaleAnim = useRef(new Animated.Value(0)).current;
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const connectingRef = useRef(false);
    const dismissTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const animateResult = () => {
        scaleAnim.setValue(0);
        fadeAnim.setValue(0);
        Animated.parallel([
            Animated.spring(scaleAnim, { toValue: 1, friction: 4, tension: 80, useNativeDriver: true }),
            Animated.timing(fadeAnim, { toValue: 1, duration: 300, useNativeDriver: true }),
        ]).start();
    };

    const attemptConnect = async () => {
        if (connectingRef.current) return;
        connectingRef.current = true;

        if (dismissTimerRef.current) {
            clearTimeout(dismissTimerRef.current);
            dismissTimerRef.current = null;
        }

        setState('connecting');
        const result = await autoConnect();
        connectingRef.current = false;

        if (result === 'no_config') {
            onDismiss();
            return;
        }
        if (result === 'connected') {
            setState('success');
            animateResult();
            dismissTimerRef.current = setTimeout(onDismiss, 1200);
        } else {
            setState('error');
            animateResult();
        }
    };

    useEffect(() => {
        if (visible) {
            setState('connecting');
            attemptConnect();
        } else {
            connectingRef.current = false;
            if (dismissTimerRef.current) {
                clearTimeout(dismissTimerRef.current);
                dismissTimerRef.current = null;
            }
        }
    }, [visible]);

    if (!visible) return null;

    return (
        <Modal animationType="fade" transparent visible={visible} statusBarTranslucent>
            <View style={styles.overlay}>
                <View style={styles.card}>
                    {state === 'connecting' && (
                        <View style={styles.center}>
                            <ActivityIndicator size={40} color="#f4511e" />
                            <Text style={styles.connectingText}>પ્રિન્ટર સાથે જોડાઈ રહ્યું છે…</Text>
                        </View>
                    )}

                    {state === 'success' && (
                        <Animated.View style={[styles.center, { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}>
                            <View style={styles.successCircle}>
                                <MaterialIcons name="check" size={40} color="white" />
                            </View>
                            <Text style={styles.successText}>પ્રિન્ટર જોડાયું!</Text>
                        </Animated.View>
                    )}

                    {state === 'error' && (
                        <Animated.View style={[styles.errorContainer, { opacity: fadeAnim }]}>
                            <Animated.View style={[styles.errorCircle, { transform: [{ scale: scaleAnim }] }]}>
                                <MaterialIcons name="close" size={36} color="white" />
                            </Animated.View>
                            <Text style={styles.errorTitle}>પ્રિન્ટર જોડાયું નથી</Text>
                            <Text style={styles.errorSubtitle}>નીચેની બાબતો ચેક કરો:</Text>

                            <View style={styles.stepsList}>
                                {TROUBLESHOOTING_STEPS.map((step, i) => (
                                    <View key={i} style={styles.stepRow}>
                                        <View style={styles.stepNumber}>
                                            <Text style={styles.stepNumberText}>{i + 1}</Text>
                                        </View>
                                        <Text style={styles.stepText}>{step}</Text>
                                    </View>
                                ))}
                            </View>

                            <View style={styles.btnRow}>
                                <TouchableOpacity style={styles.retryBtn} onPress={attemptConnect}>
                                    <MaterialIcons name="refresh" size={22} color="white" />
                                    <Text style={styles.retryBtnText}>ફરીથી પ્રયાસ કરો</Text>
                                </TouchableOpacity>
                                <TouchableOpacity style={styles.skipBtn} onPress={onDismiss}>
                                    <Text style={styles.skipBtnText}>છોડી દો</Text>
                                </TouchableOpacity>
                            </View>
                        </Animated.View>
                    )}
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.4)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    card: {
        backgroundColor: 'white',
        borderRadius: 16,
        padding: 24,
        width: '50%',
        maxWidth: 420,
        elevation: 10,
        alignItems: 'center',
    },
    center: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 14,
    },
    connectingText: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#333',
        marginTop: 16,
        textAlign: 'center',
    },
    successCircle: {
        width: 70,
        height: 70,
        borderRadius: 35,
        backgroundColor: '#4caf50',
        justifyContent: 'center',
        alignItems: 'center',
        elevation: 4,
    },
    successText: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#4caf50',
        marginTop: 14,
    },
    errorContainer: {
        alignItems: 'center',
        width: '100%',
    },
    errorCircle: {
        width: 60,
        height: 60,
        borderRadius: 30,
        backgroundColor: '#f44336',
        justifyContent: 'center',
        alignItems: 'center',
        elevation: 4,
    },
    errorTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#f44336',
        marginTop: 12,
    },
    errorSubtitle: {
        fontSize: 14,
        color: '#666',
        marginTop: 6,
        marginBottom: 12,
    },
    stepsList: {
        width: '100%',
        gap: 8,
    },
    stepRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    stepNumber: {
        width: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: '#f4511e',
        justifyContent: 'center',
        alignItems: 'center',
    },
    stepNumberText: {
        color: 'white',
        fontWeight: 'bold',
        fontSize: 12,
    },
    stepText: {
        flex: 1,
        fontSize: 13,
        color: '#333',
        lineHeight: 20,
    },
    btnRow: {
        flexDirection: 'row',
        gap: 10,
        marginTop: 20,
        width: '100%',
    },
    retryBtn: {
        flex: 2,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        backgroundColor: '#4caf50',
        paddingVertical: 12,
        borderRadius: 10,
        elevation: 2,
    },
    retryBtnText: {
        color: 'white',
        fontSize: 15,
        fontWeight: 'bold',
    },
    skipBtn: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#eee',
        paddingVertical: 12,
        borderRadius: 10,
    },
    skipBtnText: {
        color: '#666',
        fontSize: 15,
        fontWeight: 'bold',
    },
});
