import type { NavigatorScreenParams } from '@react-navigation/native';

export type WordStackParamList = {
  SearchHome: undefined;
  WordsHome: undefined;
  WordDetail: { word: string };
};

export type TabParamList = {
  Search: NavigatorScreenParams<WordStackParamList> | undefined;
  Words: undefined;
  /** `startAt` (a timestamp) starts a new session, e.g. from a notification. */
  Review: { startAt?: number } | undefined;
  Settings: undefined;
};
