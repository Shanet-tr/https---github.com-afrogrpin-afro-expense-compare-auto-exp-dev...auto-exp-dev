import React, { useEffect, useState } from 'react'
import { NavigationContainer } from '@react-navigation/native'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import AsyncStorage from '@react-native-async-storage/async-storage'
import Toast from 'react-native-toast-message'
import LoginScreen from './src/screens/LoginScreen'
import OtpVerificationScreen from './src/screens/OtpVerificationScreen'
import HomeScreen from './src/screens/HomeScreen'
import NewExpenseScreen from './src/screens/NewExpenseScreen'
import AdvanceScreen from './src/screens/AdvanceScreen'
import AdminHomeScreen from './src/screens/AdminHomeScreen'
import { connectWebSocket, disconnectWebSocket } from './src/services/websocket'
import { SecureStorage } from './src/services/storage'

const Stack = createNativeStackNavigator()
const Tab   = createBottomTabNavigator()

function EmployeeTabs() {
  useEffect(() => {
    AsyncStorage.getItem('user').then(u => {
      if (!u) return
      const user = JSON.parse(u)
      connectWebSocket(
        () => {},
        upd  => Toast.show({ type: 'success', text1: `Expense ${upd.status}`, text2: upd.title }),
        adv  => Toast.show({ type: 'info',    text1: 'Advance Added', text2: `₹${adv.amount} to your account` }),
        user.role,
      )
    })
    return () => disconnectWebSocket()
  }, [])

  return (
    <Tab.Navigator screenOptions={{ tabBarActiveTintColor: '#2563eb' }}>
      <Tab.Screen name="Home"       component={HomeScreen}       options={{ title: 'Dashboard' }} />
      <Tab.Screen name="NewExpense" component={NewExpenseScreen} options={{ title: 'New Expense' }} />
      <Tab.Screen name="Advances"   component={AdvanceScreen}    options={{ title: 'Cash in Hand' }} />
    </Tab.Navigator>
  )
}

function AdminTabs() {
  useEffect(() => {
    AsyncStorage.getItem('user').then(u => {
      if (!u) return
      const user = JSON.parse(u)
      connectWebSocket(
        exp => Toast.show({ type: 'info', text1: 'New Expense', text2: `${exp.employeeName}: ₹${exp.amount}` }),
        () => {},
        () => {},
        user.role,
      )
    })
    return () => disconnectWebSocket()
  }, [])

  return (
    <Tab.Navigator screenOptions={{ tabBarActiveTintColor: '#2563eb' }}>
      <Tab.Screen name="AdminHome" component={AdminHomeScreen} options={{ title: 'Expenses' }} />
    </Tab.Navigator>
  )
}

export default function App() {
  const [initialRoute, setInitialRoute] = useState<string | null>(null)

  useEffect(() => {
    const checkAuth = async () => {
      // Require BOTH a secure token AND a stored user profile
      const accessToken = await SecureStorage.getAccessToken()
      if (accessToken) {
        const userStr = await AsyncStorage.getItem('user')
        if (userStr) {
          const user = JSON.parse(userStr)
          setInitialRoute(user.role === 'ADMIN' ? 'AdminTabs' : 'EmployeeTabs')
          return
        }
      }
      // No valid token → force login
      setInitialRoute('Login')
    }
    checkAuth()
  }, [])

  if (!initialRoute) return null

  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName={initialRoute} screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Login"           component={LoginScreen} />
        <Stack.Screen name="Register"        component={LoginScreen} />
        <Stack.Screen
          name="OtpVerification"
          component={OtpVerificationScreen}
          options={{ gestureEnabled: false }}   // prevent swipe-back to login mid-OTP
        />
        <Stack.Screen name="EmployeeTabs"    component={EmployeeTabs} />
        <Stack.Screen name="AdminTabs"       component={AdminTabs} />
      </Stack.Navigator>
      <Toast />
    </NavigationContainer>
  )
}
