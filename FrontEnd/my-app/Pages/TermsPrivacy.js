import React, { useState } from 'react';
import '../global.css';
import { View, Text, TouchableOpacity, ScrollView } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useColorScheme } from 'nativewind';
import { MaterialIcons } from '@expo/vector-icons';
import ScreenHeader from '../components/ScreenHeader';
import ScenicBackground from '../components/ScenicBackground';
import { COLORS, SHADOWS, STITCH_IMAGES } from '../constants/theme';

export default function TermsPrivacy() {
    const navigation = useNavigation();
    const { colorScheme } = useColorScheme();
    const isDark = colorScheme === 'dark';
    const [activeTab, setActiveTab] = useState('terms');

    const cardBg = isDark ? 'rgba(30,41,59,0.92)' : 'rgba(255,255,255,0.9)';
    const borderColor = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(196,197,213,0.4)';

    const SectionBlock = ({ title, children }) => (
        <View style={{ marginBottom: 16 }}>
            <Text style={{ color: isDark ? '#fff' : COLORS.onSurface, fontSize: 15, fontWeight: '800', marginBottom: 8, paddingHorizontal: 2 }}>{title}</Text>
            <View style={[
                {
                    backgroundColor: cardBg,
                    borderRadius: 20,
                    borderWidth: 1,
                    borderColor,
                    padding: 16,
                },
                !isDark && SHADOWS.card,
            ]}>
                {children}
            </View>
        </View>
    );

    const Paragraph = ({ children }) => (
        <Text style={{ color: isDark ? '#cbd5e1' : COLORS.onSurfaceVariant, fontSize: 13.5, lineHeight: 21, marginBottom: 8 }}>{children}</Text>
    );

    const BulletPoint = ({ text }) => (
        <View style={{ flexDirection: 'row', marginBottom: 6, paddingLeft: 4 }}>
            <Text style={{ color: isDark ? COLORS.primaryFixedDim : COLORS.primary, marginRight: 8, fontSize: 14, fontWeight: '800' }}>•</Text>
            <Text style={{ color: isDark ? '#cbd5e1' : COLORS.onSurfaceVariant, fontSize: 13.5, lineHeight: 20, flex: 1 }}>{text}</Text>
        </View>
    );

    const termsContent = (
        <>
            <SectionBlock title="1. Acceptance of Terms">
                <Paragraph>
                    By downloading, accessing, or using the Tourist Guide mobile application ("App"), you agree to be bound by these Terms of Service ("Terms"). If you do not agree to these Terms, please do not use the App.
                </Paragraph>
                <Paragraph>
                    We reserve the right to update these Terms at any time. Continued use of the App after changes constitutes acceptance of the updated Terms.
                </Paragraph>
            </SectionBlock>

            <SectionBlock title="2. Use of the App">
                <Paragraph>The App is designed to help tourists explore Sri Lanka by providing:</Paragraph>
                <BulletPoint text="Attraction and destination information" />
                <BulletPoint text="Hotel and restaurant recommendations" />
                <BulletPoint text="Photo spot suggestions" />
                <BulletPoint text="Trip planning and scheduling tools" />
                <BulletPoint text="Festival and event information" />
                <Paragraph>
                    You agree to use the App only for lawful purposes and in accordance with these Terms. You must not misuse the App or attempt to access it through unauthorized means.
                </Paragraph>
            </SectionBlock>

            <SectionBlock title="3. User Accounts">
                <Paragraph>
                    To access certain features, you must create an account. You are responsible for maintaining the confidentiality of your account credentials and for all activities that occur under your account.
                </Paragraph>
                <BulletPoint text="You must provide accurate and complete registration information" />
                <BulletPoint text="You must be at least 13 years old to create an account" />
                <BulletPoint text="You must promptly update your information if it changes" />
                <BulletPoint text="You must notify us immediately of any unauthorized access" />
            </SectionBlock>

            <SectionBlock title="4. User Content">
                <Paragraph>
                    You may submit reviews, ratings, photos, and other content ("User Content"). By submitting User Content, you grant us a non-exclusive, royalty-free, worldwide license to use, display, and distribute your content within the App.
                </Paragraph>
                <Paragraph>
                    You agree not to submit content that is illegal, offensive, misleading, or infringes on the intellectual property rights of others.
                </Paragraph>
            </SectionBlock>

            <SectionBlock title="5. Location Services">
                <Paragraph>
                    The App may request access to your device's location services to provide personalized recommendations and navigation features. You can enable or disable location services at any time through your device settings or the App's settings page.
                </Paragraph>
            </SectionBlock>

            <SectionBlock title="6. Disclaimers">
                <Paragraph>
                    The App provides information for general guidance only. We make no warranties about the accuracy, completeness, or reliability of any information, including hotel availability, restaurant hours, attraction details, or route suggestions.
                </Paragraph>
                <Paragraph>
                    Tourist Guide is not responsible for any decisions made based on the information provided in the App. Always verify critical details directly with service providers.
                </Paragraph>
            </SectionBlock>

            <SectionBlock title="7. Limitation of Liability">
                <Paragraph>
                    To the fullest extent permitted by law, Tourist Guide shall not be liable for any indirect, incidental, special, or consequential damages arising from your use of or inability to use the App, even if we have been advised of the possibility of such damages.
                </Paragraph>
            </SectionBlock>

            <SectionBlock title="8. Termination">
                <Paragraph>
                    We may suspend or terminate your access to the App at any time, with or without cause or notice. Upon termination, your right to use the App ceases immediately, and you must delete all copies of the App from your devices.
                </Paragraph>
            </SectionBlock>

            <SectionBlock title="9. Governing Law">
                <Paragraph>
                    These Terms are governed by and construed in accordance with the laws of Sri Lanka. Any disputes arising from these Terms or the use of the App shall be subject to the exclusive jurisdiction of the courts in Colombo, Sri Lanka.
                </Paragraph>
            </SectionBlock>
        </>
    );

    const privacyContent = (
        <>
            <SectionBlock title="1. Information We Collect">
                <Paragraph>We collect the following types of information to provide and improve our services:</Paragraph>
                <View style={{ backgroundColor: isDark ? 'rgba(30,64,175,0.2)' : COLORS.primaryFixed, borderRadius: 14, padding: 12, marginBottom: 10 }}>
                    <Text style={{ color: isDark ? COLORS.primaryFixedDim : COLORS.primary, fontSize: 13, fontWeight: '800', marginBottom: 4 }}>Personal Information</Text>
                    <BulletPoint text="Name, email address, and profile photo" />
                    <BulletPoint text="Travel preferences and interests" />
                    <BulletPoint text="Account credentials (encrypted)" />
                </View>
                <View style={{ backgroundColor: isDark ? 'rgba(133,83,0,0.2)' : COLORS.secondaryFixed, borderRadius: 14, padding: 12, marginBottom: 10 }}>
                    <Text style={{ color: isDark ? COLORS.secondaryFixedDim : COLORS.onSecondaryFixed, fontSize: 13, fontWeight: '800', marginBottom: 4 }}>Usage Data</Text>
                    <BulletPoint text="Pages visited and features used" />
                    <BulletPoint text="Search queries and saved places" />
                    <BulletPoint text="Device type and operating system" />
                </View>
                <View style={{ backgroundColor: isDark ? 'rgba(0,86,58,0.2)' : COLORS.tertiaryFixed, borderRadius: 14, padding: 12 }}>
                    <Text style={{ color: isDark ? COLORS.tertiaryFixedDim : COLORS.onTertiaryFixed, fontSize: 13, fontWeight: '800', marginBottom: 4 }}>Location Data</Text>
                    <BulletPoint text="GPS coordinates (when location services are enabled)" />
                    <BulletPoint text="Approximate location for regional recommendations" />
                </View>
            </SectionBlock>

            <SectionBlock title="2. How We Use Your Information">
                <Paragraph>Your information is used to:</Paragraph>
                <BulletPoint text="Provide personalized travel recommendations" />
                <BulletPoint text="Power dynamic route suggestions based on your location" />
                <BulletPoint text="Improve app features and user experience" />
                <BulletPoint text="Send important service updates and notifications" />
                <BulletPoint text="Respond to your support inquiries" />
                <BulletPoint text="Ensure the security and integrity of our services" />
            </SectionBlock>

            <SectionBlock title="3. Data Sharing">
                <Paragraph>
                    We do not sell your personal information to third parties. We may share your data only in the following circumstances:
                </Paragraph>
                <BulletPoint text="With service providers who assist in app operations (hosting, analytics)" />
                <BulletPoint text="When required by law or to protect our legal rights" />
                <BulletPoint text="With your explicit consent" />
                <BulletPoint text="In anonymized, aggregated form for research and analytics" />
            </SectionBlock>

            <SectionBlock title="4. Data Security">
                <Paragraph>
                    We implement industry-standard security measures to protect your personal information, including:
                </Paragraph>
                <BulletPoint text="End-to-end encryption for sensitive data" />
                <BulletPoint text="Secure server infrastructure with regular audits" />
                <BulletPoint text="Password hashing using bcrypt algorithms" />
                <BulletPoint text="Regular security assessments and vulnerability testing" />
            </SectionBlock>

            <SectionBlock title="5. Data Retention">
                <Paragraph>
                    We retain your personal data for as long as your account is active or as needed to provide services. If you delete your account, we will remove your personal data within 30 days, except where retention is required by law.
                </Paragraph>
            </SectionBlock>

            <SectionBlock title="6. Your Rights">
                <Paragraph>You have the right to:</Paragraph>
                <BulletPoint text="Access and review the personal data we hold about you" />
                <BulletPoint text="Request correction of inaccurate data" />
                <BulletPoint text="Request deletion of your account and data" />
                <BulletPoint text="Withdraw consent for data processing at any time" />
                <BulletPoint text="Export your data in a portable format" />
                <Paragraph>
                    To exercise these rights, please contact us at privacy@touristguide.lk or through the Contact Support page.
                </Paragraph>
            </SectionBlock>

            <SectionBlock title="7. Cookies & Local Storage">
                <Paragraph>
                    The App uses AsyncStorage and similar technologies to save your preferences, settings, and session data locally on your device. This data is not transmitted to external servers unless explicitly stated.
                </Paragraph>
            </SectionBlock>

            <SectionBlock title="8. Children's Privacy">
                <Paragraph>
                    The App is not intended for children under 13. We do not knowingly collect personal information from children. If you believe a child has provided us with personal data, please contact us so we can take appropriate action.
                </Paragraph>
            </SectionBlock>

            <SectionBlock title="9. Changes to This Policy">
                <Paragraph>
                    We may update this Privacy Policy from time to time. We will notify you of significant changes through the App or via email. The "Last Updated" date at the top of this page indicates when the policy was last revised.
                </Paragraph>
            </SectionBlock>
        </>
    );

    return (
        <SafeAreaProvider>
            <SafeAreaView style={{ flex: 1, backgroundColor: isDark ? '#0f172a' : COLORS.surface }} edges={['top', 'left', 'right']}>
                <ScenicBackground source={STITCH_IMAGES.mistyTeaWallpaper} />
                <ScreenHeader title="Terms & Privacy" subtitle="LEGAL & DATA POLICY" mode="stack" />

                {/* Tab Switcher */}
                <View style={{ flexDirection: 'row', paddingHorizontal: 16, paddingTop: 12, paddingBottom: 8, gap: 10 }}>
                    <TouchableOpacity
                        onPress={() => setActiveTab('terms')}
                        style={[
                            {
                                flex: 1,
                                paddingVertical: 11,
                                borderRadius: 999,
                                alignItems: 'center',
                                borderWidth: 1,
                                borderColor: activeTab === 'terms' ? COLORS.primary : borderColor,
                                backgroundColor: activeTab === 'terms' ? COLORS.primary : cardBg,
                                flexDirection: 'row',
                                justifyContent: 'center',
                                gap: 6,
                            },
                            !isDark && SHADOWS.subtle,
                        ]}
                    >
                        <MaterialIcons name="description" size={16} color={activeTab === 'terms' ? '#fff' : (isDark ? '#94a3b8' : COLORS.onSurfaceVariant)} />
                        <Text style={{ fontWeight: '800', fontSize: 13, color: activeTab === 'terms' ? '#fff' : (isDark ? '#cbd5e1' : COLORS.onSurfaceVariant) }}>
                            Terms of Service
                        </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        onPress={() => setActiveTab('privacy')}
                        style={[
                            {
                                flex: 1,
                                paddingVertical: 11,
                                borderRadius: 999,
                                alignItems: 'center',
                                borderWidth: 1,
                                borderColor: activeTab === 'privacy' ? COLORS.primary : borderColor,
                                backgroundColor: activeTab === 'privacy' ? COLORS.primary : cardBg,
                                flexDirection: 'row',
                                justifyContent: 'center',
                                gap: 6,
                            },
                            !isDark && SHADOWS.subtle,
                        ]}
                    >
                        <MaterialIcons name="lock-outline" size={16} color={activeTab === 'privacy' ? '#fff' : (isDark ? '#94a3b8' : COLORS.onSurfaceVariant)} />
                        <Text style={{ fontWeight: '800', fontSize: 13, color: activeTab === 'privacy' ? '#fff' : (isDark ? '#cbd5e1' : COLORS.onSurfaceVariant) }}>
                            Privacy Policy
                        </Text>
                    </TouchableOpacity>
                </View>

                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
                        <View style={{ backgroundColor: isDark ? '#1e293b' : COLORS.surfaceContainerHigh, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 }}>
                            <Text style={{ color: isDark ? '#94a3b8' : COLORS.onSurfaceVariant, fontSize: 11.5, fontWeight: '700' }}>
                                Last updated: July 15, 2026
                            </Text>
                        </View>
                    </View>

                    {activeTab === 'terms' ? termsContent : privacyContent}

                    <View style={[
                        {
                            backgroundColor: cardBg,
                            borderRadius: 22,
                            padding: 20,
                            alignItems: 'center',
                            marginTop: 8,
                            borderWidth: 1,
                            borderColor,
                        },
                        !isDark && SHADOWS.card,
                    ]}>
                        <Text style={{ color: isDark ? '#fff' : COLORS.onSurface, fontSize: 15, fontWeight: '800' }}>
                            Questions about these policies?
                        </Text>
                        <Text style={{ color: isDark ? '#94a3b8' : COLORS.onSurfaceVariant, fontSize: 12.5, marginTop: 4, textAlign: 'center' }}>
                            Reach out to our legal team at legal@touristguide.lk
                        </Text>
                        <TouchableOpacity
                            onPress={() => navigation.navigate('ContactSupport')}
                            style={{ backgroundColor: COLORS.primary, borderRadius: 999, paddingHorizontal: 28, paddingVertical: 12, marginTop: 14 }}
                        >
                            <Text style={{ color: '#fff', fontWeight: '800', fontSize: 13 }}>Contact Us</Text>
                        </TouchableOpacity>
                    </View>
                </ScrollView>
            </SafeAreaView>
        </SafeAreaProvider>
    );
}
