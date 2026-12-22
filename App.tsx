import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppProvider } from './src/context/AppContext';
import AppNavigator from './src/navigation/AppNavigator';
import Review from './src/Review';

export default function App() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <Review>
          <AppNavigator />
        </Review>
      </AppProvider>
    </SafeAreaProvider>
  );
}
