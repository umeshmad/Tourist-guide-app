import React, { useState } from 'react';
import '../global.css';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  ScrollView,
  Image,
  ImageBackground,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons, Ionicons } from '@expo/vector-icons';
import lotus from '../assets/lotus.png';
import BASE_URL from '../../../BackEnd/config.js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { COLORS, SHADOWS, STITCH_IMAGES } from '../constants/theme';

export default function Login({ navigation }) {
  const [email, setEmail] = useState('umesh1234@gmail.com');
  const [password, setPassword] = useState('12345678');
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [loading, setLoading] = useState(false);

  const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);
    try {
      setLoading(true);
      const response = await fetch(`${BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
        signal: controller.signal,
      });
      const data = await response.json();
      if (!response.ok) {
        Alert.alert('Error', data.error || 'Invalid credentials');
        return;
      }
      await AsyncStorage.setItem('userEmail', email.trim());
      if (data.token) await AsyncStorage.setItem('authToken', data.token);
      if (data.user?.role) await AsyncStorage.setItem('userRole', data.user.role);
      if (data.user?.name) await AsyncStorage.setItem('userName', data.user.name);
      navigation.navigate('Home');
    } catch (err) {
      if (err?.name === 'AbortError') {
        Alert.alert('Login timed out', 'The server did not respond. Check that the backend is running and try again.');
      } else {
        Alert.alert('Error', 'Could not connect to server');
      }
    } finally {
      clearTimeout(timeoutId);
      setLoading(false);
    }
  };

  return (
    <SafeAreaProvider>
      <SafeAreaView className="flex-1 bg-[#0b1322]" edges={['top', 'left', 'right']}>
        <ImageBackground
          source={STITCH_IMAGES.mistyTeaWallpaper}
          resizeMode="cover"
          style={{ flex: 1 }}
        >
          <View
            style={[
              StyleSheet.absoluteFillObject,
              { backgroundColor: 'rgba(10, 16, 28, 0.56)' },
            ]}
          />

          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{
              flexGrow: 1,
              justifyContent: 'center',
              paddingHorizontal: 20,
              paddingVertical: 28,
            }}
            showsVerticalScrollIndicator={false}
          >
            {/* Top Brand Emblem & Editorial Headline */}
            <View className="items-center mb-6">
              <View style={{ position: 'relative', alignItems: 'center' }}>
                <View
                  style={[
                    {
                      width: 80,
                      height: 80,
                      borderRadius: 40,
                      padding: 4,
                      backgroundColor: 'rgba(255, 255, 255, 0.92)',
                      borderWidth: 1.5,
                      borderColor: 'rgba(255, 255, 255, 0.5)',
                      alignItems: 'center',
                      justifyContent: 'center',
                    },
                    SHADOWS.floating,
                  ]}
                >
                  <Image
                    source={lotus}
                    style={{ width: 46, height: 46 }}
                    resizeMode="contain"
                  />
                </View>

                <View
                  style={{
                    marginTop: -12,
                    paddingHorizontal: 12,
                    paddingVertical: 3,
                    borderRadius: 9999,
                    backgroundColor: COLORS.primary,
                    borderWidth: 1,
                    borderColor: 'rgba(221, 225, 255, 0.35)',
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 4,
                  }}
                >
                  <MaterialIcons name="star" size={11} color="#ffffff" />
                  <Text
                    style={{
                      color: '#ffffff',
                      fontSize: 10,
                      fontWeight: '700',
                      letterSpacing: 1.5,
                    }}
                  >
                    CEYLON
                  </Text>
                </View>
              </View>

              <Text
                style={{
                  color: '#ffffff',
                  fontSize: 28,
                  fontWeight: '800',
                  marginTop: 18,
                  letterSpacing: -0.5,
                  textAlign: 'center',
                }}
              >
                Welcome Back
              </Text>
              <Text
                style={{
                  color: 'rgba(255, 255, 255, 0.82)',
                  fontSize: 14,
                  lineHeight: 20,
                  marginTop: 6,
                  textAlign: 'center',
                  maxWidth: 290,
                }}
              >
                Continue exploring the timeless coastlines & royal highlands of Ceylon.
              </Text>
            </View>

            {/* Frosted Glassmorphism Interaction Card */}
            <View
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.18)',
                borderWidth: 1,
                borderColor: 'rgba(255, 255, 255, 0.28)',
                borderRadius: 20,
                padding: 20,
              }}
            >
              {/* Email Address */}
              <View style={{ marginBottom: 16 }}>
                <Text
                  style={{
                    color: '#ffffff',
                    fontSize: 12,
                    fontWeight: '600',
                    marginBottom: 6,
                    marginLeft: 4,
                    letterSpacing: 0.3,
                  }}
                >
                  Email Address
                </Text>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    backgroundColor: 'rgba(0, 0, 0, 0.34)',
                    borderWidth: 1,
                    borderColor: 'rgba(255, 255, 255, 0.22)',
                    borderRadius: 14,
                    paddingHorizontal: 14,
                    height: 52,
                  }}
                >
                  <MaterialIcons
                    name="alternate-email"
                    size={20}
                    color="rgba(255,255,255,0.72)"
                    style={{ marginRight: 10 }}
                  />
                  <TextInput
                    placeholder="name@voyage.com"
                    placeholderTextColor="rgba(255,255,255,0.45)"
                    value={email}
                    onChangeText={setEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoComplete="email"
                    style={{ flex: 1, color: '#ffffff', fontSize: 14 }}
                  />
                  {isEmailValid && (
                    <MaterialIcons
                      name="check-circle"
                      size={19}
                      color={COLORS.tertiaryFixed}
                    />
                  )}
                </View>
              </View>

              {/* Password */}
              <View>
                <Text
                  style={{
                    color: '#ffffff',
                    fontSize: 12,
                    fontWeight: '600',
                    marginBottom: 6,
                    marginLeft: 4,
                    letterSpacing: 0.3,
                  }}
                >
                  Password
                </Text>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    backgroundColor: 'rgba(0, 0, 0, 0.34)',
                    borderWidth: 1,
                    borderColor: 'rgba(255, 255, 255, 0.22)',
                    borderRadius: 14,
                    paddingHorizontal: 14,
                    height: 52,
                  }}
                >
                  <MaterialIcons
                    name="lock-outline"
                    size={20}
                    color="rgba(255,255,255,0.72)"
                    style={{ marginRight: 10 }}
                  />
                  <TextInput
                    placeholder="••••••••"
                    placeholderTextColor="rgba(255,255,255,0.45)"
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry={!passwordVisible}
                    autoComplete="password"
                    style={{
                      flex: 1,
                      color: '#ffffff',
                      fontSize: 14,
                      letterSpacing: passwordVisible ? 0 : 2,
                    }}
                  />
                  <TouchableOpacity
                    onPress={() => setPasswordVisible((v) => !v)}
                    hitSlop={10}
                    accessibilityRole="button"
                    accessibilityLabel={passwordVisible ? 'Hide password' : 'Show password'}
                  >
                    <MaterialIcons
                      name={passwordVisible ? 'visibility-off' : 'visibility'}
                      size={20}
                      color="rgba(255,255,255,0.78)"
                    />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Forgot Password */}
              <TouchableOpacity
                onPress={() =>
                  Alert.alert('Reset Password', 'Please contact support@voyageceylon.lk to reset your password.')
                }
                style={{ alignSelf: 'flex-end', marginTop: 10 }}
              >
                <Text
                  style={{
                    color: COLORS.primaryFixed,
                    fontSize: 12,
                    fontWeight: '600',
                  }}
                >
                  Forgot Password?
                </Text>
              </TouchableOpacity>

              {/* Primary CTA Button */}
              <TouchableOpacity
                onPress={handleLogin}
                disabled={loading}
                activeOpacity={0.9}
                accessibilityRole="button"
                style={[
                  {
                    height: 52,
                    borderRadius: 9999,
                    backgroundColor: COLORS.primaryContainer,
                    borderWidth: 1,
                    borderColor: 'rgba(255, 255, 255, 0.22)',
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    marginTop: 18,
                  },
                  SHADOWS.floating,
                ]}
              >
                {loading ? (
                  <ActivityIndicator color="#ffffff" />
                ) : (
                  <>
                    <Text
                      style={{
                        color: '#ffffff',
                        fontSize: 15,
                        fontWeight: '700',
                      }}
                    >
                      Log In
                    </Text>
                    <MaterialIcons name="arrow-forward" size={20} color="#ffffff" />
                  </>
                )}
              </TouchableOpacity>

              {/* Divider */}
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  marginVertical: 18,
                }}
              >
                <View style={{ flex: 1, height: 1, backgroundColor: 'rgba(255,255,255,0.22)' }} />
                <View
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 3,
                    marginHorizontal: 8,
                    borderRadius: 9999,
                    backgroundColor: 'rgba(0,0,0,0.42)',
                    borderWidth: 1,
                    borderColor: 'rgba(255,255,255,0.12)',
                  }}
                >
                  <Text
                    style={{
                      color: 'rgba(255,255,255,0.85)',
                      fontSize: 10,
                      fontWeight: '700',
                      letterSpacing: 1.2,
                      textTransform: 'uppercase',
                    }}
                  >
                    or continue with
                  </Text>
                </View>
                <View style={{ flex: 1, height: 1, backgroundColor: 'rgba(255,255,255,0.22)' }} />
              </View>

              {/* Social Login Cluster */}
              <View style={{ flexDirection: 'row', gap: 12 }}>
                <TouchableOpacity
                  onPress={() => Alert.alert('Sign-in unavailable', 'Apple sign-in is not configured yet.')}
                  activeOpacity={0.85}
                  style={{
                    flex: 1,
                    height: 48,
                    borderRadius: 14,
                    backgroundColor: 'rgba(255,255,255,0.16)',
                    borderWidth: 1,
                    borderColor: 'rgba(255,255,255,0.22)',
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                  }}
                >
                  <Ionicons name="logo-apple" size={18} color="#ffffff" />
                  <Text style={{ color: '#ffffff', fontSize: 13, fontWeight: '600' }}>Apple</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => Alert.alert('Sign-in unavailable', 'Google sign-in is not configured yet.')}
                  activeOpacity={0.85}
                  style={{
                    flex: 1,
                    height: 48,
                    borderRadius: 14,
                    backgroundColor: 'rgba(255,255,255,0.16)',
                    borderWidth: 1,
                    borderColor: 'rgba(255,255,255,0.22)',
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                  }}
                >
                  <Ionicons name="logo-google" size={17} color="#ffffff" />
                  <Text style={{ color: '#ffffff', fontSize: 13, fontWeight: '600' }}>Google</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Editorial Micro Highlight Tag */}
            <View
              style={{
                marginTop: 16,
                padding: 12,
                borderRadius: 14,
                backgroundColor: 'rgba(0, 0, 0, 0.42)',
                borderWidth: 1,
                borderColor: 'rgba(255, 255, 255, 0.16)',
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                <View
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 10,
                    backgroundColor: 'rgba(254, 166, 25, 0.25)',
                    borderWidth: 1,
                    borderColor: 'rgba(254, 166, 25, 0.35)',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <MaterialIcons name="explore" size={18} color={COLORS.secondaryFixed} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: '#ffffff', fontSize: 11, fontWeight: '700' }}>
                    Curated Itineraries Waiting
                  </Text>
                  <Text style={{ color: 'rgba(255,255,255,0.72)', fontSize: 11, marginTop: 1 }}>
                    Sigiriya, Galle Fort & Yala Safari
                  </Text>
                </View>
              </View>
              <MaterialIcons name="chevron-right" size={20} color="rgba(255,255,255,0.72)" />
            </View>

            {/* Registration Footer */}
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'center',
                alignItems: 'center',
                marginTop: 20,
              }}
            >
              <Text style={{ color: 'rgba(255,255,255,0.82)', fontSize: 14 }}>
                Don't have an account?{' '}
              </Text>
              <TouchableOpacity
                onPress={() => navigation.navigate('Register')}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}
              >
                <Text
                  style={{
                    color: COLORS.primaryFixed,
                    fontSize: 14,
                    fontWeight: '700',
                    textDecorationLine: 'underline',
                  }}
                >
                  Register
                </Text>
                <MaterialIcons name="open-in-new" size={14} color={COLORS.primaryFixed} />
              </TouchableOpacity>
            </View>
          </ScrollView>
        </ImageBackground>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
