import React, { useState } from 'react';
import '../global.css';
import { View, Text, TouchableOpacity, ScrollView, TextInput, Alert, Linking, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useColorScheme } from 'nativewind';
import { MaterialIcons } from '@expo/vector-icons';
import BASE_URL from '../../../BackEnd/config.js';
import ScreenHeader from '../components/ScreenHeader';
import ScenicBackground from '../components/ScenicBackground';
import { COLORS, SHADOWS, STITCH_IMAGES } from '../constants/theme';

export default function ContactSupport() {
    const navigation = useNavigation();
    const { colorScheme } = useColorScheme();
    const isDark = colorScheme === 'dark';

    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [subject, setSubject] = useState('');
    const [message, setMessage] = useState('');
    const [selectedCategory, setSelectedCategory] = useState(null);

    const categories = [
        { id: 'bug', label: 'Bug Report', icon: 'bug-report', color: COLORS.error, bg: COLORS.errorContainer },
        { id: 'feature', label: 'Feature Request', icon: 'auto-awesome', color: COLORS.primary, bg: COLORS.primaryFixed },
        { id: 'account', label: 'Account Issue', icon: 'person', color: COLORS.secondary, bg: COLORS.secondaryFixed },
        { id: 'general', label: 'General Inquiry', icon: 'chat-bubble-outline', color: COLORS.tertiary, bg: COLORS.tertiaryFixed },
    ];

    const handleSubmit = async () => {
        if (!name.trim() || !email.trim() || !message.trim()) {
            Alert.alert('Missing Information', 'Please fill in your name, email, and message before submitting.');
            return;
        }
        if (!selectedCategory) {
            Alert.alert('Select Category', 'Please select a category for your inquiry.');
            return;
        }

        try {
            const res = await fetch(`${BASE_URL}/support/contact`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, email, subject, message, category: selectedCategory })
            });
            const data = await res.json();
            if (data.success) {
                Alert.alert(
                    'Message Sent!',
                    'Thank you for reaching out. Our support team will get back to you within 24-48 hours.',
                    [{ text: 'OK', onPress: () => navigation.goBack() }]
                );
            } else {
                Alert.alert('Error', data.error || 'Failed to send message.');
            }
        } catch (err) {
            console.error('Contact support error:', err);
            Alert.alert('Error', 'Failed to connect to the server. Please try again later.');
        }
    };

    const cardBg = isDark ? 'rgba(30,41,59,0.92)' : 'rgba(255,255,255,0.9)';
    const borderColor = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(196,197,213,0.4)';
    const inputBg = isDark ? '#0f172a' : COLORS.surfaceContainerLow;

    return (
        <SafeAreaProvider>
            <SafeAreaView style={{ flex: 1, backgroundColor: isDark ? '#0f172a' : COLORS.surface }} edges={['top', 'left', 'right']}>
                <ScenicBackground source={STITCH_IMAGES.sigiriya} />
                <ScreenHeader title="Contact Support" subtitle="24/7 TRAVELER HELP" mode="stack" />

                <KeyboardAvoidingView
                    behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                    style={{ flex: 1 }}
                >
                    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
                        {/* Contact info cards */}
                        <View style={{ flexDirection: 'row', gap: 10, marginBottom: 14 }}>
                            <TouchableOpacity
                                onPress={() => Linking.openURL('mailto:support@touristguide.lk')}
                                style={[
                                    {
                                        flex: 1,
                                        backgroundColor: cardBg,
                                        borderRadius: 20,
                                        borderWidth: 1,
                                        borderColor,
                                        padding: 16,
                                        alignItems: 'center',
                                    },
                                    !isDark && SHADOWS.card,
                                ]}
                            >
                                <View style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: isDark ? 'rgba(30,64,175,0.28)' : COLORS.primaryFixed, justifyContent: 'center', alignItems: 'center', marginBottom: 8 }}>
                                    <MaterialIcons name="email" size={20} color={isDark ? COLORS.primaryFixedDim : COLORS.primary} />
                                </View>
                                <Text style={{ color: isDark ? '#fff' : COLORS.onSurface, fontSize: 14, fontWeight: '800' }}>Email Us</Text>
                                <Text style={{ color: isDark ? COLORS.primaryFixedDim : COLORS.primary, fontSize: 11, marginTop: 3, fontWeight: '600' }}>support@touristguide.lk</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                onPress={() => Linking.openURL('tel:+94112345678')}
                                style={[
                                    {
                                        flex: 1,
                                        backgroundColor: cardBg,
                                        borderRadius: 20,
                                        borderWidth: 1,
                                        borderColor,
                                        padding: 16,
                                        alignItems: 'center',
                                    },
                                    !isDark && SHADOWS.card,
                                ]}
                            >
                                <View style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: isDark ? 'rgba(0,86,58,0.28)' : COLORS.tertiaryFixed, justifyContent: 'center', alignItems: 'center', marginBottom: 8 }}>
                                    <MaterialIcons name="phone" size={20} color={isDark ? COLORS.tertiaryFixedDim : COLORS.tertiary} />
                                </View>
                                <Text style={{ color: isDark ? '#fff' : COLORS.onSurface, fontSize: 14, fontWeight: '800' }}>Call Us</Text>
                                <Text style={{ color: isDark ? COLORS.tertiaryFixedDim : COLORS.tertiary, fontSize: 11, marginTop: 3, fontWeight: '600' }}>+94 11 234 5678</Text>
                            </TouchableOpacity>
                        </View>

                        {/* Response time notice */}
                        <View style={{
                            backgroundColor: isDark ? 'rgba(0,86,58,0.25)' : COLORS.tertiaryFixed,
                            borderRadius: 18,
                            padding: 14,
                            marginBottom: 18,
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 12,
                        }}>
                            <MaterialIcons name="schedule" size={22} color={isDark ? COLORS.tertiaryFixedDim : COLORS.tertiary} />
                            <View style={{ flex: 1 }}>
                                <Text style={{ color: isDark ? COLORS.tertiaryFixedDim : COLORS.onTertiaryFixed, fontSize: 13.5, fontWeight: '800' }}>
                                    Average Response Time
                                </Text>
                                <Text style={{ color: isDark ? '#cbd5e1' : COLORS.onTertiaryFixedVariant, fontSize: 12, marginTop: 2 }}>
                                    We typically respond within 24–48 hours on business days.
                                </Text>
                            </View>
                        </View>

                        {/* Category Selection */}
                        <Text style={{ color: isDark ? '#fff' : COLORS.onSurface, fontSize: 16, fontWeight: '800', marginBottom: 10, paddingHorizontal: 4 }}>
                            What can we help with?
                        </Text>
                        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 18 }}>
                            {categories.map((cat) => {
                                const active = selectedCategory === cat.id;
                                return (
                                    <TouchableOpacity
                                        key={cat.id}
                                        onPress={() => setSelectedCategory(cat.id)}
                                        style={{
                                            paddingHorizontal: 14,
                                            paddingVertical: 10,
                                            borderRadius: 999,
                                            borderWidth: 1,
                                            borderColor: active ? cat.color : borderColor,
                                            backgroundColor: active ? cat.color : cardBg,
                                            flexDirection: 'row',
                                            alignItems: 'center',
                                            gap: 6,
                                        }}
                                    >
                                        <MaterialIcons name={cat.icon} size={16} color={active ? '#fff' : (isDark ? '#e2e8f0' : cat.color)} />
                                        <Text style={{ fontSize: 13, fontWeight: '700', color: active ? '#fff' : (isDark ? '#e2e8f0' : COLORS.onSurface) }}>
                                            {cat.label}
                                        </Text>
                                    </TouchableOpacity>
                                );
                            })}
                        </View>

                        {/* Contact Form */}
                        <Text style={{ color: isDark ? '#fff' : COLORS.onSurface, fontSize: 16, fontWeight: '800', marginBottom: 10, paddingHorizontal: 4 }}>
                            Send us a message
                        </Text>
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
                            <View style={{ marginBottom: 14 }}>
                                <Text style={{ color: isDark ? '#94a3b8' : COLORS.onSurfaceVariant, fontSize: 12, fontWeight: '700', marginBottom: 6 }}>Full Name</Text>
                                <TextInput
                                    value={name}
                                    onChangeText={setName}
                                    placeholder="Enter your full name"
                                    placeholderTextColor={isDark ? '#64748b' : COLORS.outline}
                                    style={{ backgroundColor: inputBg, borderWidth: 1, borderColor, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, color: isDark ? '#fff' : COLORS.onSurface, fontSize: 14 }}
                                />
                            </View>
                            <View style={{ marginBottom: 14 }}>
                                <Text style={{ color: isDark ? '#94a3b8' : COLORS.onSurfaceVariant, fontSize: 12, fontWeight: '700', marginBottom: 6 }}>Email Address</Text>
                                <TextInput
                                    value={email}
                                    onChangeText={setEmail}
                                    placeholder="your.email@example.com"
                                    placeholderTextColor={isDark ? '#64748b' : COLORS.outline}
                                    keyboardType="email-address"
                                    style={{ backgroundColor: inputBg, borderWidth: 1, borderColor, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, color: isDark ? '#fff' : COLORS.onSurface, fontSize: 14 }}
                                />
                            </View>
                            <View style={{ marginBottom: 14 }}>
                                <Text style={{ color: isDark ? '#94a3b8' : COLORS.onSurfaceVariant, fontSize: 12, fontWeight: '700', marginBottom: 6 }}>Subject</Text>
                                <TextInput
                                    value={subject}
                                    onChangeText={setSubject}
                                    placeholder="Brief description of your issue"
                                    placeholderTextColor={isDark ? '#64748b' : COLORS.outline}
                                    style={{ backgroundColor: inputBg, borderWidth: 1, borderColor, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, color: isDark ? '#fff' : COLORS.onSurface, fontSize: 14 }}
                                />
                            </View>
                            <View>
                                <Text style={{ color: isDark ? '#94a3b8' : COLORS.onSurfaceVariant, fontSize: 12, fontWeight: '700', marginBottom: 6 }}>Message</Text>
                                <TextInput
                                    value={message}
                                    onChangeText={setMessage}
                                    placeholder="Describe your issue or question in detail..."
                                    placeholderTextColor={isDark ? '#64748b' : COLORS.outline}
                                    multiline={true}
                                    numberOfLines={5}
                                    textAlignVertical="top"
                                    style={{ backgroundColor: inputBg, borderWidth: 1, borderColor, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, minHeight: 110, color: isDark ? '#fff' : COLORS.onSurface, fontSize: 14 }}
                                />
                            </View>
                        </View>

                        {/* Submit Button */}
                        <TouchableOpacity
                            onPress={handleSubmit}
                            style={[
                                {
                                    backgroundColor: COLORS.primary,
                                    borderRadius: 999,
                                    paddingVertical: 15,
                                    alignItems: 'center',
                                    marginBottom: 18,
                                },
                                SHADOWS.floating,
                            ]}
                        >
                            <Text style={{ color: '#fff', fontSize: 15, fontWeight: '800' }}>Send Message</Text>
                        </TouchableOpacity>

                        {/* Office info */}
                        <View style={[
                            {
                                backgroundColor: cardBg,
                                borderRadius: 22,
                                borderWidth: 1,
                                borderColor,
                                padding: 18,
                            },
                            !isDark && SHADOWS.card,
                        ]}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10, gap: 8 }}>
                                <MaterialIcons name="business" size={20} color={isDark ? COLORS.primaryFixedDim : COLORS.primary} />
                                <Text style={{ color: isDark ? '#fff' : COLORS.onSurface, fontSize: 15, fontWeight: '800' }}>Our Office</Text>
                            </View>
                            <Text style={{ color: isDark ? '#94a3b8' : COLORS.onSurfaceVariant, fontSize: 13, lineHeight: 20 }}>
                                Voyage Ceylon / Tourist Guide (Pvt) Ltd{'\n'}
                                42 Galle Road, Colombo 03{'\n'}
                                Sri Lanka{'\n\n'}
                                Business Hours:{'\n'}
                                Mon – Fri: 9:00 AM – 6:00 PM (IST){'\n'}
                                Sat: 9:00 AM – 1:00 PM (IST)
                            </Text>
                        </View>
                    </ScrollView>
                </KeyboardAvoidingView>
            </SafeAreaView>
        </SafeAreaProvider>
    );
}
