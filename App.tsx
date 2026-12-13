import { Fredoka_600SemiBold } from '@expo-google-fonts/fredoka/600SemiBold';
import { Fredoka_700Bold } from '@expo-google-fonts/fredoka/700Bold';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNavigationContainerRef, DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useFonts } from 'expo-font';
import * as Notifications from 'expo-notifications';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import { Text } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useWords, WordsProvider } from './src/context/WordsContext';
import { dueWords } from './src/lib/srs';
import type { TabParamList, WordStackParamList } from './src/navigation';
import { ReviewScreen } from './src/screens/ReviewScreen';
import { SearchScreen } from './src/screens/SearchScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { WordDetailScreen } from './src/screens/WordDetailScreen';
import { WordsScreen } from './src/screens/WordsScreen';
import { colors, fonts } from './src/theme';

// Keep the splash screen up until the fonts are ready.
SplashScreen.preventAutoHideAsync().catch(() => {});

const Tab = createBottomTabNavigator<TabParamList>();
const SearchStack = createNativeStackNavigator<WordStackParamList>();
const WordsStack = createNativeStackNavigator<WordStackParamList>();

const navigationRef = createNavigationContainerRef<TabParamList>();

const theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: colors.primary,
    background: colors.background,
    card: colors.card,
    text: colors.text,
    border: colors.border,
  },
};

const headerTitleStyle = { fontFamily: fonts.display, color: colors.text };

function SearchTab() {
  return (
    <SearchStack.Navigator screenOptions={{ headerTitleStyle }}>
      <SearchStack.Screen name="SearchHome" component={SearchScreen} options={{ title: 'Search' }} />
      <SearchStack.Screen name="WordDetail" component={WordDetailScreen} />
    </SearchStack.Navigator>
  );
}

function WordsTab() {
  return (
    <WordsStack.Navigator screenOptions={{ headerTitleStyle }}>
      <WordsStack.Screen name="WordsHome" component={WordsScreen} options={{ title: 'My words' }} />
      <WordsStack.Screen name="WordDetail" component={WordDetailScreen} />
    </WordsStack.Navigator>
  );
}

const icon = (glyph: string) => ({ color }: { color: string }) => (
  <Text style={{ color, fontSize: 20 }}>{glyph}</Text>
);

function Tabs() {
  const { words } = useWords();
  const dueCount = dueWords(words, new Date()).length;
  return (
    <Tab.Navigator
      screenOptions={{
        headerTitleStyle,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: { fontFamily: fonts.displaySemi },
        tabBarBadgeStyle: { backgroundColor: colors.gold, color: colors.onGold, fontWeight: '700' },
      }}
    >
      <Tab.Screen
        name="Search"
        component={SearchTab}
        options={{ headerShown: false, tabBarIcon: icon('⌕') }}
      />
      <Tab.Screen
        name="Words"
        component={WordsTab}
        options={{ headerShown: false, title: 'My words', tabBarIcon: icon('☰') }}
      />
      <Tab.Screen
        name="Review"
        component={ReviewScreen}
        options={{ tabBarIcon: icon('▣'), tabBarBadge: dueCount > 0 ? dueCount : undefined }}
      />
      <Tab.Screen name="Settings" component={SettingsScreen} options={{ tabBarIcon: icon('⚙') }} />
    </Tab.Navigator>
  );
}

/** Tapping a reminder notification opens the Review tab and starts a session. */
function useOpenReviewFromNotifications(navigationReady: boolean) {
  const response = Notifications.useLastNotificationResponse();
  useEffect(() => {
    if (!navigationReady || !response) return;
    if (response.notification.request.content.data?.screen !== 'Review') return;
    navigationRef.navigate('Review', { startAt: Date.now() });
    // Forget it, so it isn't handled again on the next launch.
    Notifications.clearLastNotificationResponse();
  }, [navigationReady, response]);
}

export default function App() {
  const [navigationReady, setNavigationReady] = useState(false);
  useOpenReviewFromNotifications(navigationReady);
  // If the fonts fail to load, carry on with the system font rather than a blank screen.
  const [fontsLoaded, fontError] = useFonts({ Fredoka_600SemiBold, Fredoka_700Bold });
  const fontsSettled = fontsLoaded || fontError !== null;
  useEffect(() => {
    if (fontsSettled) SplashScreen.hideAsync().catch(() => {});
  }, [fontsSettled]);
  if (!fontsSettled) return null;

  return (
    <SafeAreaProvider>
      <WordsProvider>
        <NavigationContainer ref={navigationRef} theme={theme} onReady={() => setNavigationReady(true)}>
          <Tabs />
        </NavigationContainer>
      </WordsProvider>
      <StatusBar style="dark" />
    </SafeAreaProvider>
  );
}
