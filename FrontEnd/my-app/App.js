import React, { useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useColorScheme } from 'nativewind';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import "./global.css";

import Login from './Pages/Login';
import Register from './Pages/Register';
import Preferences from './Pages/Preferences';
import Festivals from './Pages/Festivals';
import Home from './Pages/Home';
import Explore from './Pages/Explore';
import Sheduler from './Pages/Sheduler';
import Profile from './Pages/Profile';
import Search from './Pages/Search';
import Hotel from './Pages/Hotels';
import HotelDetails from './Pages/HotelDetails';
import Attraction from './Pages/Attraction';
import Resturants from './Pages/Resturants';
import PhotoSpots from './Pages/PhotoSpots';
import AttractionDetails from './Pages/AttractionDetails';
import EditProfile from './Pages/EditProfile';
import AppSettings from './Pages/AppSettings';

import ContactSupport from './Pages/ContactSupport';
import TermsPrivacy from './Pages/TermsPrivacy';
import SavedPlaces from './Pages/SavedPlaces';
import ReviewsModalContainer from './components/ReviewsModalContainer';
import RoutePlanner from './Pages/RoutePlanner';
import Guides from './Pages/Guides';
import GuideDetails from './Pages/GuideDetails';
import RequestBooking from './Pages/RequestBooking';
import ChatList from './Pages/ChatList';
import Chat from './Pages/Chat';
import BusDestinationAlert from './Pages/BusDestinationAlert';
import NearbyATMs from './Pages/NearbyATMs';
const Stack = createNativeStackNavigator();

export default function App() {
  const { colorScheme, setColorScheme } = useColorScheme();

  useEffect(() => {
    const loadTheme = async () => {
      try {
        const savedSettings = await AsyncStorage.getItem('appSettings');
        if (savedSettings) {
          const parsed = JSON.parse(savedSettings);
          if (parsed.isDarkMode !== undefined) {
            setColorScheme(parsed.isDarkMode ? 'dark' : 'light');
          }
        }
      } catch (error) {
        console.error("Failed to load theme setting", error);
      }
    };
    loadTheme();
  }, []); // Remove setColorScheme from dependency array to prevent flickering

  const isDark = colorScheme === 'dark';

  return (
    <NavigationContainer>
      <Stack.Navigator 
        initialRouteName="Login"
        screenOptions={{
          headerStyle: { backgroundColor: isDark ? '#111827' : '#FFFFFF' },
          headerTintColor: isDark ? '#FFFFFF' : '#111827',
          headerShadowVisible: !isDark,
        }}
      >
        <Stack.Screen name="Login" component={Login} options={{ headerShown: false }} />
        <Stack.Screen name="Register" component={Register} options={{ headerShown: false }} />
        <Stack.Screen name="Preferences" component={Preferences} options={{ headerShown: false }} />
        <Stack.Screen name="Festivals" component={Festivals} options={{ headerShown: false }} />
        <Stack.Screen name="Home" component={Home} options={{ headerShown: false }} />
        <Stack.Screen name="Explore" component={Explore} options={{ headerShown: false }} />
        <Stack.Screen name="Tour Planing" component={Sheduler} options={{ headerShown: false }} />
        <Stack.Screen name="Profile" component={Profile} options={{ headerShown: false }} />
        <Stack.Screen name="Search" component={Search} options={{ headerShown: false }} />
        <Stack.Screen name="Hotels" component={Hotel} options={{ headerShown: false }} />
        <Stack.Screen name="HotelDetails" component={HotelDetails} options={{ headerShown: false }} />
        <Stack.Screen name="Attraction" component={Attraction} options={{ headerShown: false }} />
        <Stack.Screen name="AttractionDetails" component={AttractionDetails} options={{ headerShown: false }} />
        <Stack.Screen name="Resturants" component={Resturants} options={{ headerShown: false }} />
        <Stack.Screen name="PhotoSpots" component={PhotoSpots} options={{ headerShown: false }} />
        <Stack.Screen name="EditProfile" component={EditProfile} options={{ headerShown: false }}/>
        <Stack.Screen name="AppSettings" component={AppSettings} options={{ headerShown: false }}/>

        <Stack.Screen name="ContactSupport" component={ContactSupport} options={{ headerShown: false }}/>
        <Stack.Screen name="TermsPrivacy" component={TermsPrivacy} options={{ headerShown: false }}/>
        <Stack.Screen name="SavedPlaces" component={SavedPlaces} options={{ headerShown: false }}/>
        <Stack.Screen name="RoutePlanner" component={RoutePlanner} options={{ headerShown: false }}/>
        <Stack.Screen name="Guides" component={Guides} options={{ headerShown: false }}/>
        <Stack.Screen name="GuideDetails" component={GuideDetails} options={{ headerShown: false }}/>
        <Stack.Screen name="RequestBooking" component={RequestBooking} options={{ headerShown: false }}/>
        <Stack.Screen name="ChatList" component={ChatList} options={{ headerShown: false }}/>
        <Stack.Screen name="Chat" component={Chat} options={{ headerShown: false }}/>
        <Stack.Screen name="NearbyATMs" component={NearbyATMs} options={{ headerShown: false }}/>
        <Stack.Screen name="BusDestinationAlert" component={BusDestinationAlert} options={{ headerShown: false }}/>
      </Stack.Navigator>
      <ReviewsModalContainer />
    </NavigationContainer>
  );
}