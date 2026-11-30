import React, { useState } from 'react';
import '../global.css';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  ScrollView,
  ActivityIndicator,
  ImageBackground,
  StyleSheet,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import BASE_URL from '../../../BackEnd/config.js';
import { COLORS, SHADOWS, STITCH_IMAGES } from '../constants/theme';

export default function Register({ navigation }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [emergencyName, setEmergencyName] = useState('');
  const [emergencyPhone, setEmergencyPhone] = useState('');
  const [emergencyRelation, setEmergencyRelation] = useState('');
  const [loading, setLoading] = useState(false);

  const handleNext = async () => {
    if (!name || !email || !password || !phone) {
      Alert.alert('Missing Information', 'Please fill in all personal details.');
      return;
    }
    if (!emergencyName || !emergencyPhone) {
      Alert.alert(
        'Emergency Contact Required',
        'Please provide emergency contact person name and their phone number.'
      );
      return;
    }

    const registrationData = {
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      password,
      emergencyContact: {
        name: emergencyName.trim(),
        phone: emergencyPhone.trim(),
        relationship: emergencyRelation.trim(),
      },
    };

    try {
      setLoading(true);
      const response = await fetch(`${BASE_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(registrationData),
      });
      const data = await response.json();
      if (!response.ok) {
        Alert.alert('Registration Failed', data.error || 'Something went wrong');
        return;
      }
      navigation.navigate('Preferences', { registrationData });
    } catch (err) {
      Alert.alert('Error', 'Could not connect to server. Check your connection.');
    } finally {
      setLoading(false);
    }
  };

  const renderField = ({
    label,
    icon,
    placeholder,
    value,
    onChangeText,
    keyboardType,
    autoCapitalize,
    secureTextEntry,
    rightElement,
  }) => (
    <View style={{ marginBottom: 14 }}>
      <Text
        style={{
          fontSize: 12,
          fontWeight: '600',
          color: COLORS.onSurfaceVariant,
          marginBottom: 6,
          marginLeft: 2,
        }}
      >
        {label}
      </Text>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: '#f2f3ff',
          borderRadius: 14,
          borderWidth: 1,
          borderColor: 'rgba(196, 197, 213, 0.5)',
          paddingHorizontal: 14,
          height: 48,
        }}
      >
        <MaterialIcons
          name={icon}
          size={19}
          color={COLORS.primaryContainer}
          style={{ marginRight: 10 }}
        />
        <TextInput
          placeholder={placeholder}
          placeholderTextColor={COLORS.outline}
          value={value}
          onChangeText={onChangeText}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          secureTextEntry={secureTextEntry}
          style={{ flex: 1, fontSize: 14, color: COLORS.onSurface }}
        />
        {rightElement}
      </View>
    </View>
  );

  return (
    <SafeAreaProvider>
      <SafeAreaView className="flex-1 bg-[#faf8ff]" edges={['top', 'left', 'right']}>
        <ImageBackground
          source={STITCH_IMAGES.mistyHills}
          resizeMode="cover"
          style={{ flex: 1 }}
        >
          <View
            style={[
              StyleSheet.absoluteFillObject,
              { backgroundColor: 'rgba(250, 248, 255, 0.78)' },
            ]}
          />

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingHorizontal: 20, paddingVertical: 20, paddingBottom: 48 }}
          >
            {/* Header */}
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 20 }}>
              <TouchableOpacity
                onPress={() => navigation.goBack()}
                activeOpacity={0.75}
                style={[
                  {
                    width: 40,
                    height: 40,
                    borderRadius: 20,
                    backgroundColor: 'rgba(255,255,255,0.88)',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginRight: 12,
                  },
                  SHADOWS.subtle,
                ]}
              >
                <MaterialIcons name="arrow-back" size={22} color={COLORS.onSurface} />
              </TouchableOpacity>
              <View>
                <Text
                  style={{
                    fontSize: 10,
                    fontWeight: '700',
                    letterSpacing: 1.4,
                    textTransform: 'uppercase',
                    color: COLORS.primaryContainer,
                  }}
                >
                  Voyage Ceylon
                </Text>
                <Text
                  style={{
                    fontSize: 24,
                    fontWeight: '800',
                    color: COLORS.onSurface,
                    letterSpacing: -0.4,
                  }}
                >
                  Create Account
                </Text>
              </View>
            </View>

            <Text
              style={{
                fontSize: 14,
                color: COLORS.onSurfaceVariant,
                marginBottom: 18,
              }}
            >
              Your next Sri Lankan adventure starts here.
            </Text>

            {/* Personal Information Card */}
            <View
              style={[
                {
                  backgroundColor: 'rgba(255, 255, 255, 0.88)',
                  borderRadius: 20,
                  padding: 18,
                  marginBottom: 16,
                  borderWidth: 1,
                  borderColor: 'rgba(255, 255, 255, 0.9)',
                },
                SHADOWS.card,
              ]}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 14, gap: 8 }}>
                <View
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 10,
                    backgroundColor: COLORS.primaryFixed,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <MaterialIcons name="person" size={18} color={COLORS.primary} />
                </View>
                <Text style={{ fontSize: 16, fontWeight: '700', color: COLORS.onSurface }}>
                  Personal Information
                </Text>
              </View>

              {renderField({
                label: 'Full Name',
                icon: 'badge',
                placeholder: 'Sarah Jenkins',
                value: name,
                onChangeText: setName,
              })}

              {renderField({
                label: 'Email Address',
                icon: 'alternate-email',
                placeholder: 'sarah@voyage.com',
                value: email,
                onChangeText: setEmail,
                keyboardType: 'email-address',
                autoCapitalize: 'none',
              })}

              {renderField({
                label: 'Phone Number',
                icon: 'phone',
                placeholder: '+94 77 123 4567',
                value: phone,
                onChangeText: setPhone,
                keyboardType: 'phone-pad',
              })}

              {renderField({
                label: 'Password',
                icon: 'lock-outline',
                placeholder: 'Create password',
                value: password,
                onChangeText: setPassword,
                secureTextEntry: !passwordVisible,
                rightElement: (
                  <TouchableOpacity onPress={() => setPasswordVisible((v) => !v)} hitSlop={8}>
                    <MaterialIcons
                      name={passwordVisible ? 'visibility-off' : 'visibility'}
                      size={20}
                      color={COLORS.outline}
                    />
                  </TouchableOpacity>
                ),
              })}
            </View>

            {/* Emergency Contact Card */}
            <View
              style={[
                {
                  backgroundColor: 'rgba(255, 255, 255, 0.88)',
                  borderRadius: 20,
                  padding: 18,
                  marginBottom: 22,
                  borderWidth: 1,
                  borderColor: 'rgba(255, 255, 255, 0.9)',
                },
                SHADOWS.card,
              ]}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4, gap: 8 }}>
                <View
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 10,
                    backgroundColor: COLORS.errorContainer,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <MaterialIcons name="health-and-safety" size={18} color={COLORS.error} />
                </View>
                <Text style={{ fontSize: 16, fontWeight: '700', color: COLORS.onSurface }}>
                  Emergency Contact
                </Text>
              </View>
              <Text style={{ fontSize: 12, color: COLORS.outline, marginBottom: 14, marginLeft: 40 }}>
                Who should we contact in case of an emergency?
              </Text>

              {renderField({
                label: 'Contact Person Name',
                icon: 'person-outline',
                placeholder: 'John Jenkins',
                value: emergencyName,
                onChangeText: setEmergencyName,
              })}

              {renderField({
                label: 'Emergency Contact Number',
                icon: 'call',
                placeholder: '+94 71 987 6543',
                value: emergencyPhone,
                onChangeText: setEmergencyPhone,
                keyboardType: 'phone-pad',
              })}

              {renderField({
                label: 'Relationship (Optional)',
                icon: 'group',
                placeholder: 'e.g. Father, Spouse, Friend',
                value: emergencyRelation,
                onChangeText: setEmergencyRelation,
              })}
            </View>

            {/* Continue CTA */}
            <TouchableOpacity
              onPress={handleNext}
              disabled={loading}
              activeOpacity={0.9}
              style={[
                {
                  height: 52,
                  borderRadius: 9999,
                  backgroundColor: loading ? '#93c5fd' : COLORS.primaryContainer,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  marginBottom: 20,
                },
                SHADOWS.floating,
              ]}
            >
              {loading ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <>
                  <Text style={{ color: '#ffffff', fontSize: 15, fontWeight: '700' }}>
                    Continue to Preferences
                  </Text>
                  <MaterialIcons name="arrow-forward" size={20} color="#ffffff" />
                </>
              )}
            </TouchableOpacity>

            {/* Footer */}
            <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center' }}>
              <Text style={{ color: COLORS.onSurfaceVariant, fontSize: 14 }}>
                Already have an account?{' '}
              </Text>
              <TouchableOpacity onPress={() => navigation.navigate('Login')}>
                <Text style={{ color: COLORS.primaryContainer, fontSize: 14, fontWeight: '700' }}>
                  Log In
                </Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </ImageBackground>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
