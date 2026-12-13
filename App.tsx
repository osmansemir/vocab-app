import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { Text } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useWords, WordsProvider } from './src/context/WordsContext';
import { dueWords } from './src/lib/srs';
import type { TabParamList, WordStackParamList } from './src/navigation';
import { ReviewScreen } from './src/screens/ReviewScreen';
import { SearchScreen } from './src/screens/SearchScreen';
import { WordDetailScreen } from './src/screens/WordDetailScreen';
import { WordsScreen } from './src/screens/WordsScreen';
import { colors } from './src/theme';

const Tab = createBottomTabNavigator<TabParamList>();
const SearchStack = createNativeStackNavigator<WordStackParamList>();
const WordsStack = createNativeStackNavigator<WordStackParamList>();

const theme = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, primary: colors.primary, background: colors.background },
};

function SearchTab() {
  return (
    <SearchStack.Navigator>
      <SearchStack.Screen name="SearchHome" component={SearchScreen} options={{ title: 'Search' }} />
      <SearchStack.Screen name="WordDetail" component={WordDetailScreen} />
    </SearchStack.Navigator>
  );
}

function WordsTab() {
  return (
    <WordsStack.Navigator>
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
    <Tab.Navigator screenOptions={{ tabBarActiveTintColor: colors.primary }}>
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
    </Tab.Navigator>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <WordsProvider>
        <NavigationContainer theme={theme}>
          <Tabs />
        </NavigationContainer>
      </WordsProvider>
      <StatusBar style="dark" />
    </SafeAreaProvider>
  );
}
