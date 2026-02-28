import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import * as NavigationBar from 'expo-navigation-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { initDatabase } from './db/database';
import { useSettingsStore } from './store/useSettingsStore';
import { initPrinterTable, usePrinterStore } from './store/usePrinterStore';

import BillingScreen from './screens/BillingScreen';
import AnalyticsScreen from './screens/AnalyticsScreen';
import SettingsScreen from './screens/SettingsScreen';

export type RootStackParamList = {
  Billing: undefined;
  Analytics: undefined;
  Settings: undefined;
};

const Tab = createBottomTabNavigator<RootStackParamList>();

export default function App() {
  const [dbInitialized, setDbInitialized] = useState(false);
  const loadData = useSettingsStore(state => state.loadData);

  useEffect(() => {
    // Hide system navigation bar for full screen mode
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
            name="Analytics"
            component={AnalyticsScreen}
            options={{
              title: 'એનાલિટિક્સ',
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
    </SafeAreaProvider>
  );
}
