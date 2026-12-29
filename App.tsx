import { Fredoka_600SemiBold } from '@expo-google-fonts/fredoka/600SemiBold';
import { Fredoka_700Bold } from '@expo-google-fonts/fredoka/700Bold';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNavigationContainerRef, DarkTheme, DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator, type NativeStackNavigationOptions } from '@react-navigation/native-stack';
import { useFonts } from 'expo-font';
import * as Notifications from 'expo-notifications';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useMemo, useState } from 'react';
import { Text } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { LogoTitle } from './src/components/LogoTitle';
import { StackHeader } from './src/components/StackHeader';
import { ThemeProvider, useTheme } from './src/context/ThemeContext';
import { useWords, WordsProvider } from './src/context/WordsContext';
import { dueWords } from './src/lib/srs';
import type { TabParamList, WordStackParamList } from './src/navigation';
import { ReviewScreen } from './src/screens/ReviewScreen';
import { SearchScreen } from './src/screens/SearchScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { WordDetailScreen } from './src/screens/WordDetailScreen';
import { WordsScreen } from './src/screens/WordsScreen';
import { fonts } from './src/theme';

// Keep the splash screen up until the fonts and the chosen theme are ready.
SplashScreen.preventAutoHideAsync().catch(() => {});

const Tab = createBottomTabNavigator<TabParamList>();
const SearchStack = createNativeStackNavigator<WordStackParamList>();
const WordsStack = createNativeStackNavigator<WordStackParamList>();

const navigationRef = createNavigationContainerRef<TabParamList>();

const headerTitleStyle = { fontFamily: fonts.display };
const stackOptions: NativeStackNavigationOptions = {
  headerTitleStyle,
  header: (props) => <StackHeader {...props} />,
};

function SearchTab() {
  return (
    <SearchStack.Navigator screenOptions={stackOptions}>
      <SearchStack.Screen
        name="SearchHome"
        component={SearchScreen}
        options={{ title: 'Search', headerTitle: () => <LogoTitle />, headerTitleAlign: 'center' }}
      />
      {/* One screen per word, so a notification never reuses a page open on another word. */}
      <SearchStack.Screen name="WordDetail" component={WordDetailScreen} getId={({ params }) => params.word} />
    </SearchStack.Navigator>
  );
}

function WordsTab() {
  return (
    <WordsStack.Navigator screenOptions={stackOptions}>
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
  const { colors } = useTheme();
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

/** Tapping a notification starts a review session, or opens the word of the day. */
function useOpenFromNotifications(navigationReady: boolean) {
  const response = Notifications.useLastNotificationResponse();
  useEffect(() => {
    if (!navigationReady || !response) return;
    const data = response.notification.request.content.data;
    if (data?.screen === 'Review') {
      navigationRef.navigate('Review', { startAt: Date.now() });
    } else if (data?.screen === 'WordDetail' && typeof data.word === 'string') {
      // `initial: false` keeps the Search screen underneath, so Back works.
      navigationRef.navigate('Search', { screen: 'WordDetail', params: { word: data.word }, initial: false });
    } else {
      return;
    }
    // Forget it, so it isn't handled again on the next launch.
    Notifications.clearLastNotificationResponse();
  }, [navigationReady, response]);
}

function useNavigationTheme() {
  const { scheme, colors } = useTheme();
  return useMemo(() => {
    const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
    const { primary, background, card, text, border } = colors;
    return { ...base, colors: { ...base.colors, primary, background, card, text, border } };
  }, [scheme, colors]);
}

function Root() {
  const [navigationReady, setNavigationReady] = useState(false);
  useOpenFromNotifications(navigationReady);
  const { settingsLoaded } = useWords();
  const { scheme } = useTheme();
  const navigationTheme = useNavigationTheme();
  // If the fonts fail to load, carry on with the system font rather than a blank screen.
  const [fontsLoaded, fontError] = useFonts({ Fredoka_600SemiBold, Fredoka_700Bold });
  // Waiting for the settings too avoids a flash of the wrong theme.
  const canShow = (fontsLoaded || fontError !== null) && settingsLoaded;
  useEffect(() => {
    if (canShow) SplashScreen.hideAsync().catch(() => {});
  }, [canShow]);
  if (!canShow) return null;

  return (
    <>
      <NavigationContainer ref={navigationRef} theme={navigationTheme} onReady={() => setNavigationReady(true)}>
        <Tabs />
      </NavigationContainer>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
    </>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <WordsProvider>
        <ThemeProvider>
          <Root />
        </ThemeProvider>
      </WordsProvider>
    </SafeAreaProvider>
  );
}
