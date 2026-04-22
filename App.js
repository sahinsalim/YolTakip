import React, { useEffect } from 'react';
import { Text } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Notifications from 'expo-notifications';
import { COLORS } from './src/constants/theme';
import TrackScreen from './src/screens/TrackScreen';
import HistoryScreen from './src/screens/HistoryScreen';
import AnalysisScreen from './src/screens/AnalysisScreen';
import {
  setupNotifications,
  scheduleMorningReminders,
  updateLiveNotification,
} from './src/services/notifications';
import { setStageTime, skipStage } from './src/storage/tripStorage';

const Tab = createBottomTabNavigator();

const navTheme = {
  ...DefaultTheme,
  dark: true,
  colors: {
    ...DefaultTheme.colors,
    background: COLORS.bg,
    card: COLORS.bgElev,
    text: COLORS.text,
    border: COLORS.border,
    primary: COLORS.accent,
  },
};

function TabIcon({ emoji, focused }) {
  return <Text style={{ fontSize: 22, opacity: focused ? 1 : 0.5 }}>{emoji}</Text>;
}

function AppContent() {
  const insets = useSafeAreaInsets();
  const tabBarBottomPadding = Math.max(insets.bottom, 8);

  useEffect(() => {
    setupNotifications().then((granted) => {
      if (granted) scheduleMorningReminders();
    });

    const sub = Notifications.addNotificationResponseReceivedListener(async (response) => {
      const { actionIdentifier, notification } = response;
      const data = notification.request.content.data;
      if (!data?.stageId || !data?.dateKey) return;

      if (actionIdentifier === 'RECORD') {
        await setStageTime(data.dateKey, data.stageId, new Date().toISOString());
      } else if (actionIdentifier === 'SKIP') {
        await skipStage(data.dateKey, data.stageId);
      }

      await updateLiveNotification();
    });

    return () => sub.remove();
  }, []);

  return (
    <NavigationContainer theme={navTheme}>
      <StatusBar style="light" />
      <Tab.Navigator
        screenOptions={{
          headerShown: false,
          tabBarStyle: {
            backgroundColor: COLORS.bgElev,
            borderTopColor: COLORS.border,
            borderTopWidth: 1,
            height: 60 + tabBarBottomPadding,
            paddingBottom: tabBarBottomPadding,
            paddingTop: 8,
          },
          tabBarActiveTintColor: COLORS.accent,
          tabBarInactiveTintColor: COLORS.textDim,
          tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        }}
      >
        <Tab.Screen
          name="Takip"
          component={TrackScreen}
          options={{
            tabBarIcon: ({ focused }) => <TabIcon emoji="🚌" focused={focused} />,
          }}
        />
        <Tab.Screen
          name="Geçmiş"
          component={HistoryScreen}
          options={{
            tabBarIcon: ({ focused }) => <TabIcon emoji="📅" focused={focused} />,
          }}
        />
        <Tab.Screen
          name="Analiz"
          component={AnalysisScreen}
          options={{
            tabBarIcon: ({ focused }) => <TabIcon emoji="📊" focused={focused} />,
          }}
        />
      </Tab.Navigator>
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AppContent />
    </SafeAreaProvider>
  );
}
