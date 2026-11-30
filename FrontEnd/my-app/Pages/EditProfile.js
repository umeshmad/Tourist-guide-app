import React, { useState } from 'react';
import '../global.css';
import { View, Text, TextInput, TouchableOpacity, ScrollView, Image, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useColorScheme } from 'nativewind';
import { MaterialIcons } from '@expo/vector-icons';
import Women from '../assets/Women.jpg';
import ScreenHeader from '../components/ScreenHeader';
import ScenicBackground from '../components/ScenicBackground';
import { COLORS, SHADOWS, STITCH_IMAGES } from '../constants/theme';

export default function EditProfile() {
    const navigation = useNavigation();
    const { colorScheme } = useColorScheme();
    const isDark = colorScheme === 'dark';

    const [name, setName] = useState('Jhon Jhone');
    const [email, setEmail] = useState('sarahJhon.Jhone@gmail.com');
    const [phone, setPhone] = useState('+1 234 567 8900');
    const [bio, setBio] = useState('Travel Lover');
    const [emergencyName, setEmergencyName] = useState('');
    const [emergencyPhone, setEmergencyPhone] = useState('');
    const [emergencyRelation, setEmergencyRelation] = useState('');

    const handleSave = () => {
        navigation.goBack();
    };

    const cardBg = isDark ? 'rgba(30,41,59,0.92)' : 'rgba(255,255,255,0.9)';
    const borderColor = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(196,197,213,0.4)';
    const inputBg = isDark ? '#0f172a' : COLORS.surfaceContainerLow;

    return (
        <SafeAreaProvider>
            <SafeAreaView style={{ flex: 1, backgroundColor: isDark ? '#0f172a' : COLORS.surface }} edges={['top', 'left', 'right']}>
                <ScenicBackground source={STITCH_IMAGES.mistyHills} />
                <ScreenHeader
                    title="Edit Profile"
                    subtitle="PERSONAL DETAILS"
                    mode="stack"
                    rightAction={
                        <TouchableOpacity
                            onPress={handleSave}
                            style={{
                                flexDirection: 'row',
                                alignItems: 'center',
                                gap: 4,
                                backgroundColor: COLORS.primary,
                                paddingHorizontal: 12,
                                paddingVertical: 7,
                                borderRadius: 999,
                            }}
                        >
                            <MaterialIcons name="check" size={16} color="#fff" />
                            <Text style={{ color: '#fff', fontSize: 12, fontWeight: '800' }}>Save</Text>
                        </TouchableOpacity>
                    }
                />
                <KeyboardAvoidingView
                    behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                    style={{ flex: 1 }}
                >
                    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
                        {/* Profile Picture */}
                        <View style={{ alignItems: 'center', marginTop: 10, marginBottom: 22 }}>
                            <View style={{ position: 'relative' }}>
                                <Image source={Women} style={{ width: 108, height: 108, borderRadius: 54, borderWidth: 3, borderColor: '#fff' }} />
                                <TouchableOpacity
                                    style={[
                                        {
                                            position: 'absolute',
                                            bottom: 0,
                                            right: 0,
                                            backgroundColor: COLORS.primary,
                                            width: 34,
                                            height: 34,
                                            borderRadius: 17,
                                            justifyContent: 'center',
                                            alignItems: 'center',
                                            borderWidth: 2,
                                            borderColor: '#fff',
                                        },
                                        SHADOWS.subtle,
                                    ]}
                                >
                                    <MaterialIcons name="edit" size={16} color="#fff" />
                                </TouchableOpacity>
                            </View>
                        </View>

                        {/* Personal Info Card */}
                        <View style={[
                            {
                                backgroundColor: cardBg,
                                borderRadius: 22,
                                borderWidth: 1,
                                borderColor,
                                padding: 18,
                                marginBottom: 16,
                            },
                            !isDark && SHADOWS.card,
                        ]}>
                            <Text style={{ fontSize: 16, fontWeight: '800', color: isDark ? '#fff' : COLORS.onSurface, marginBottom: 14 }}>
                                Traveler Information
                            </Text>

                            <View style={{ marginBottom: 14 }}>
                                <Text style={{ fontSize: 12, fontWeight: '700', color: isDark ? '#94a3b8' : COLORS.onSurfaceVariant, marginBottom: 6 }}>Full Name</Text>
                                <TextInput
                                    value={name}
                                    onChangeText={setName}
                                    placeholder="Enter your full name"
                                    placeholderTextColor={isDark ? '#64748b' : COLORS.outline}
                                    style={{ backgroundColor: inputBg, borderWidth: 1, borderColor, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, color: isDark ? '#fff' : COLORS.onSurface, fontSize: 14 }}
                                />
                            </View>

                            <View style={{ marginBottom: 14 }}>
                                <Text style={{ fontSize: 12, fontWeight: '700', color: isDark ? '#94a3b8' : COLORS.onSurfaceVariant, marginBottom: 6 }}>Email Address</Text>
                                <TextInput
                                    value={email}
                                    onChangeText={setEmail}
                                    placeholder="Enter your email"
                                    placeholderTextColor={isDark ? '#64748b' : COLORS.outline}
                                    keyboardType="email-address"
                                    autoCapitalize="none"
                                    editable={false}
                                    style={{ backgroundColor: isDark ? '#1e293b' : COLORS.surfaceContainer, borderWidth: 1, borderColor, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, color: isDark ? '#94a3b8' : COLORS.outline, fontSize: 14 }}
                                />
                                <Text style={{ fontSize: 11, color: isDark ? '#64748b' : COLORS.outline, marginTop: 4, marginLeft: 4 }}>
                                    Email cannot be changed directly.
                                </Text>
                            </View>

                            <View style={{ marginBottom: 14 }}>
                                <Text style={{ fontSize: 12, fontWeight: '700', color: isDark ? '#94a3b8' : COLORS.onSurfaceVariant, marginBottom: 6 }}>Phone Number</Text>
                                <TextInput
                                    value={phone}
                                    onChangeText={setPhone}
                                    placeholder="Enter your phone number"
                                    placeholderTextColor={isDark ? '#64748b' : COLORS.outline}
                                    keyboardType="phone-pad"
                                    style={{ backgroundColor: inputBg, borderWidth: 1, borderColor, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, color: isDark ? '#fff' : COLORS.onSurface, fontSize: 14 }}
                                />
                            </View>

                            <View>
                                <Text style={{ fontSize: 12, fontWeight: '700', color: isDark ? '#94a3b8' : COLORS.onSurfaceVariant, marginBottom: 6 }}>Bio / Tagline</Text>
                                <TextInput
                                    value={bio}
                                    onChangeText={setBio}
                                    placeholder="e.g. Travel Lover"
                                    placeholderTextColor={isDark ? '#64748b' : COLORS.outline}
                                    style={{ backgroundColor: inputBg, borderWidth: 1, borderColor, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, color: isDark ? '#fff' : COLORS.onSurface, fontSize: 14 }}
                                />
                            </View>
                        </View>

                        {/* Emergency Contact Card */}
                        <View style={[
                            {
                                backgroundColor: cardBg,
                                borderRadius: 22,
                                borderWidth: 1,
                                borderColor,
                                padding: 18,
                                marginBottom: 16,
                            },
                            !isDark && SHADOWS.card,
                        ]}>
                            <Text style={{ fontSize: 16, fontWeight: '800', color: isDark ? '#fff' : COLORS.onSurface, marginBottom: 14 }}>
                                Emergency Contact
                            </Text>

                            <View style={{ marginBottom: 14 }}>
                                <Text style={{ fontSize: 12, fontWeight: '700', color: isDark ? '#94a3b8' : COLORS.onSurfaceVariant, marginBottom: 6 }}>Contact Person Name</Text>
                                <TextInput
                                    value={emergencyName}
                                    onChangeText={setEmergencyName}
                                    placeholder="Enter contact person name"
                                    placeholderTextColor={isDark ? '#64748b' : COLORS.outline}
                                    style={{ backgroundColor: inputBg, borderWidth: 1, borderColor, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, color: isDark ? '#fff' : COLORS.onSurface, fontSize: 14 }}
                                />
                            </View>

                            <View style={{ marginBottom: 14 }}>
                                <Text style={{ fontSize: 12, fontWeight: '700', color: isDark ? '#94a3b8' : COLORS.onSurfaceVariant, marginBottom: 6 }}>Emergency Contact Number</Text>
                                <TextInput
                                    value={emergencyPhone}
                                    onChangeText={setEmergencyPhone}
                                    placeholder="Enter emergency contact number"
                                    placeholderTextColor={isDark ? '#64748b' : COLORS.outline}
                                    keyboardType="phone-pad"
                                    style={{ backgroundColor: inputBg, borderWidth: 1, borderColor, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, color: isDark ? '#fff' : COLORS.onSurface, fontSize: 14 }}
                                />
                            </View>

                            <View>
                                <Text style={{ fontSize: 12, fontWeight: '700', color: isDark ? '#94a3b8' : COLORS.onSurfaceVariant, marginBottom: 6 }}>Relationship</Text>
                                <TextInput
                                    value={emergencyRelation}
                                    onChangeText={setEmergencyRelation}
                                    placeholder="e.g. Father, Spouse, Friend"
                                    placeholderTextColor={isDark ? '#64748b' : COLORS.outline}
                                    style={{ backgroundColor: inputBg, borderWidth: 1, borderColor, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, color: isDark ? '#fff' : COLORS.onSurface, fontSize: 14 }}
                                />
                            </View>
                        </View>

                        {/* Travel Preferences Card */}
                        <View style={[
                            {
                                backgroundColor: cardBg,
                                borderRadius: 22,
                                borderWidth: 1,
                                borderColor,
                                padding: 18,
                                marginBottom: 18,
                            },
                            !isDark && SHADOWS.card,
                        ]}>
                            <Text style={{ fontSize: 16, fontWeight: '800', color: isDark ? '#fff' : COLORS.onSurface, marginBottom: 6 }}>
                                Travel Preferences
                            </Text>
                            <Text style={{ fontSize: 12, color: isDark ? '#94a3b8' : COLORS.onSurfaceVariant, marginBottom: 14, lineHeight: 18 }}>
                                Update the travel preferences you set during registration to get better recommendations.
                            </Text>
                            <TouchableOpacity
                                onPress={() => navigation.navigate('Preferences', { isEditMode: true, email: email })}
                                style={{
                                    backgroundColor: isDark ? 'rgba(30,64,175,0.28)' : COLORS.primaryFixed,
                                    borderRadius: 999,
                                    paddingVertical: 13,
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                }}
                            >
                                <Text style={{ color: isDark ? COLORS.primaryFixedDim : COLORS.primary, fontSize: 13, fontWeight: '800' }}>
                                    Edit Travel Preferences
                                </Text>
                            </TouchableOpacity>
                        </View>

                        <TouchableOpacity
                            onPress={handleSave}
                            style={{
                                backgroundColor: COLORS.primary,
                                borderRadius: 999,
                                paddingVertical: 15,
                                alignItems: 'center',
                            }}
                        >
                            <Text style={{ color: '#fff', fontSize: 15, fontWeight: '800' }}>Save Changes</Text>
                        </TouchableOpacity>
                    </ScrollView>
                </KeyboardAvoidingView>
            </SafeAreaView>
        </SafeAreaProvider>
    );
}
