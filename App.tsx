import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import RootNavigator from './src/navigation/RootNavigator';
import { ToastProvider } from './src/components/Toast';
import { ThemeProvider } from './src/theme/ThemeContext';
import NotificationListener from './src/components/NotificationListener';

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <ToastProvider>
          <NotificationListener />
          <RootNavigator />
        </ToastProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
