import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState, useRef, useCallback } from 'react';
import { Text, View, AppState, AppStateStatus } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import * as NavigationBar from 'expo-navigation-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { initDatabase } from './db/database';
import { useSettingsStore } from './store/useSettingsStore';
import { initPrinterTable, usePrinterStore } from './store/usePrinterStore';
import PrinterConnectionModal from './components/PrinterConnectionModal';

import BillingScreen from './screens/BillingScreen';
import SalesScreen from './screens/SalesScreen';
import SettingsScreen from './screens/SettingsScreen';

export type RootStackParamList = {
  Billing: undefined;
  Sales: undefined;
  Settings: undefined;
};

const Tab = createBottomTabNavigator<RootStackParamList>();

export default function App() {
  const [dbInitialized, setDbInitialized] = useState(false);
  const [showPrinterModal, setShowPrinterModal] = useState(false);
  const loadData = useSettingsStore(state => state.loadData);
  const appStateRef = useRef<AppStateStatus>(AppState.currentState);

  useEffect(() => {
    NavigationBar.setVisibilityAsync("hidden");

    try {
      initDatabase();
      initPrinterTable();
      loadData();
      usePrinterStore.getState().loadConfig();
      setDbInitialized(true);
    } catch (e) {
      console.error("Database initialization failed", e);
    }
  }, [loadData]);

  useEffect(() => {
    if (!dbInitialized) return;
    const config = usePrinterStore.getState().config;
    if (config) {
      const timer = setTimeout(() => setShowPrinterModal(true), 500);
      return () => clearTimeout(timer);
    }
  }, [dbInitialized]);

  const handleAppStateChange = useCallback((nextState: AppStateStatus) => {
    const prev = appStateRef.current;
    appStateRef.current = nextState;

    if ((prev === 'background' || prev === 'inactive') && nextState === 'active') {
      NavigationBar.setVisibilityAsync("hidden");
      const config = usePrinterStore.getState().config;
      if (config) {
        setShowPrinterModal(true);
      }
    }
  }, []);

  useEffect(() => {
    const sub = AppState.addEventListener('change', handleAppStateChange);
    return () => sub.remove();
  }, [handleAppStateChange]);

  if (!dbInitialized) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <Text>Loading Database... (ડેટાબેઝ શરૂ થઈ રહ્યો છે...)</Text>
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <Tab.Navigator
          initialRouteName="Billing"
          screenOptions={{
            headerShown: false,
            tabBarActiveTintColor: '#f4511e',
            tabBarInactiveTintColor: 'gray',
          }}
        >
          <Tab.Screen
            name="Billing"
            component={BillingScreen}
            options={{
              title: 'બિલિંગ',
              tabBarIcon: ({ color, size }) => (
                <MaterialIcons name="point-of-sale" size={size} color={color} />
              ),
            }}
          />
          <Tab.Screen
            name="Sales"
            component={SalesScreen}
            options={{
              title: 'વેચાણ',
              tabBarIcon: ({ color, size }) => (
                <MaterialIcons name="insert-chart" size={size} color={color} />
              ),
            }}
          />
          <Tab.Screen
            name="Settings"
            component={SettingsScreen}
            options={{
              title: 'સેટિંગ્સ',
              tabBarIcon: ({ color, size }) => (
                <MaterialIcons name="settings" size={size} color={color} />
              ),
            }}
          />
        </Tab.Navigator>
        <StatusBar hidden={true} />
      </NavigationContainer>
      <PrinterConnectionModal
        visible={showPrinterModal}
        onDismiss={() => setShowPrinterModal(false)}
      />
    </SafeAreaProvider>
  );
}
