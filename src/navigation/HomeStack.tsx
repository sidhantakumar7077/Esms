import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import TeacherDashboardScreen from '../screens/TeacherDashboardScreen';
import AttendanceScreen from '../screens/AttendanceScreen';
import AttendanceMonthScreen from '../screens/AttendanceMonthScreen';
import HolidaysScreen from '../screens/HolidaysScreen';
import ExaminationsScreen from '../screens/ExaminationsScreen';
import ChapterListScreen from '../screens/ChapterListScreen';
import LessonListScreen from '../screens/LessonListScreen';
import HomeworkListScreen from '../screens/HomeworkListScreen';
import HomeworkDetailsScreen from '../screens/HomeworkDetailsScreen';
import CreateHomeworkScreen from '../screens/CreateHomeworkScreen';
import NotificationScreen from '../screens/NotificationScreen';
import { HomeStackParamList } from './types';

const Stack = createNativeStackNavigator<HomeStackParamList>();

export default function HomeStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Dashboard" component={TeacherDashboardScreen} />
      <Stack.Screen name="Attendance" component={AttendanceScreen} />
      <Stack.Screen name="AttendanceMonth" component={AttendanceMonthScreen} />
      <Stack.Screen name="Holidays" component={HolidaysScreen} />
      <Stack.Screen name="Examinations" component={ExaminationsScreen} />
      <Stack.Screen name="ChapterList" component={ChapterListScreen} />
      <Stack.Screen name="LessonList" component={LessonListScreen} />
      <Stack.Screen name="HomeworkList" component={HomeworkListScreen} />
      <Stack.Screen name="HomeworkDetails" component={HomeworkDetailsScreen} />
      <Stack.Screen name="CreateHomework" component={CreateHomeworkScreen} />
      <Stack.Screen name="Notifications" component={NotificationScreen} />
    </Stack.Navigator>
  );
}
