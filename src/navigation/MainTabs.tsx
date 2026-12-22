import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import BottomTabBar from '../components/BottomTabBar';
import HomeStack from './HomeStack';
import FeesStack from './FeesStack';
import AttendanceStack from './AttendanceStack';
import { getUser } from '../api/session';
import NoticeScreen from '../screens/NoticeScreen';
import ProfileScreen from '../screens/ProfileScreen';
import { MainTabParamList } from './types';

const Tab = createBottomTabNavigator<MainTabParamList>();

export default function MainTabs() {
  return (
    <Tab.Navigator
      tabBar={props => <BottomTabBar {...props} />}
      screenOptions={{ headerShown: false }}>
      <Tab.Screen name="Home" component={HomeStack} />
      {getUser()?.user_type === 1 ? (
        <Tab.Screen name="AttendanceTab" component={AttendanceStack} />
      ) : (
        <Tab.Screen name="Fees" component={FeesStack} />
      )}
      <Tab.Screen name="Notice" component={NoticeScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}
