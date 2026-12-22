import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import FeesScreen from '../screens/FeesScreen';
import FeesCheckoutScreen from '../screens/FeesCheckoutScreen';
import { FeesStackParamList } from './types';

const Stack = createNativeStackNavigator<FeesStackParamList>();

export default function FeesStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="FeesList" component={FeesScreen} />
      <Stack.Screen
        name="FeesCheckout"
        component={FeesCheckoutScreen}
        options={{
          presentation: 'transparentModal',
          animation: 'slide_from_bottom',
          contentStyle: { backgroundColor: 'transparent' },
        }}
      />
    </Stack.Navigator>
  );
}
