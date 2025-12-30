import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { PaperProvider } from 'react-native-paper';
import { View, Text, Button } from 'react-native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import GameScreen from './app/screens/GameScreen';
import LeaderboardScreen from './app/screens/LeaderboardScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function HomeScreen({ navigation }: any) {
  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 }}>
      <Text style={{ fontSize: 24, fontWeight: 'bold', marginBottom: 30 }}>
        Chess Learning App
      </Text>
      <Button
        title="New Game"
        onPress={() => navigation.navigate('Game')}
      />
      <View style={{ marginTop: 10 }} />
      <Button
        title="Leaderboard"
        onPress={() => navigation.navigate('Leaderboard')}
      />
    </View>
  );
}

function HomeStackNavigator() {
  return (
    <Stack.Navigator>
      <Stack.Screen 
        name="HomeScreen" 
        component={HomeScreen}
        options={{ title: 'Home' }}
      />
      <Stack.Screen 
        name="Game" 
        component={GameScreen}
        options={{ title: 'Game' }}
      />
    </Stack.Navigator>
  );
}

function LeaderboardStackNavigator() {
  return (
    <Stack.Navigator>
      <Stack.Screen 
        name="LeaderboardScreen" 
        component={LeaderboardScreen}
        options={{ title: 'Leaderboard' }}
      />
    </Stack.Navigator>
  );
}

export default function App() {
  return (
    <PaperProvider>
      <NavigationContainer>
        <Tab.Navigator
          screenOptions={({ route }) => ({
            tabBarIcon: ({ color, size }) => {
              let iconName;
              if (route.name === 'Home') {
                iconName = 'chess-king';
              } else if (route.name === 'Leaderboard') {
                iconName = 'trophy';
              }
              return <MaterialCommunityIcons name={iconName} size={size} color={color} />;
            },
            headerShown: false,
          })}
        >
          <Tab.Screen 
            name="Home" 
            component={HomeStackNavigator}
            options={{ title: 'Home' }}
          />
          <Tab.Screen 
            name="Leaderboard" 
            component={LeaderboardStackNavigator}
            options={{ title: 'Leaderboard' }}
          />
        </Tab.Navigator>
      </NavigationContainer>
    </PaperProvider>
  );
}