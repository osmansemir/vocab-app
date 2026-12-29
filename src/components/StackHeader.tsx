import { getHeaderTitle, Header } from '@react-navigation/elements';
import type { NativeStackHeaderProps } from '@react-navigation/native-stack';
import React from 'react';

/** The header the tabs use, for stacks too: Android's native one is shorter, so screens wouldn't match. */
export function StackHeader({ options, route, back }: NativeStackHeaderProps) {
  const { headerTitle, headerTitleAlign, headerTitleStyle } = options;
  return (
    <Header
      title={getHeaderTitle(options, route.name)}
      headerTitle={headerTitle}
      headerTitleAlign={headerTitleAlign}
      headerTitleStyle={headerTitleStyle}
      back={back}
    />
  );
}
