import React, { useState, useEffect } from 'react';
import '../global.css';
import { View, Text, TouchableOpacity, ScrollView, Switch, ActivityIndicator } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useColorScheme } from 'nativewind';
import { MaterialIcons } from '@expo/vector-icons';
import ScreenHeader from '../components/ScreenHeader';
import ScenicBackground from '../components/ScenicBackground';
import { COLORS, SHADOWS, STITCH_IMAGES } from '../constants/theme';

export default function AppSettings() {
    const navigation = useNavigation();
    const { colorScheme, setColorScheme } = useColorScheme();
    const isDarkTheme = colorScheme === 'dark';

    const [loading, setLoading] = useState(true);
    const [locationServices, setLocationServices] = useState(true);
    const [currency, setCurrency] = useState('USD ($)');
    const [searchRadius, setSearchRadius] = useState(10);

    useEffect(() => {
        const loadSettings = async () => {
            try {
                const savedSettings = await AsyncStorage.getItem('appSettings');
                if (savedSettings) {
                    const parsed = JSON.parse(savedSettings);
                    if (parsed.locationServices !== undefined) setLocationServices(parsed.locationServices);
                    if (parsed.currency) setCurrency(parsed.currency);
                    if (parsed.searchRadius) setSearchRadius(parsed.searchRadius);
                }
            } catch (error) {
                console.error("Failed to load settings", error);
            } finally {
                setLoading(false);
            }
        };
        loadSettings();
    }, []);

    useEffect(() => {
        if (loading) return;
        const saveSettings = async () => {
            const settingsToSave = {
                isDarkMode: isDarkTheme,
                locationServices,
                currency,
                searchRadius
            };
            try {
                await AsyncStorage.setItem('appSettings', JSON.stringify(settingsToSave));
            } catch (error) {
                console.error("Failed to save settings", error);
            }
        };
        saveSettings();
    }, [isDarkTheme, locationServices, currency, searchRadius, loading]);

    const handleThemeToggle = (value) => {
        setColorScheme(value ? 'dark' : 'light');
    };

    const cardBg = isDarkTheme ? 'rgba(30,41,59,0.92)' : 'rgba(255,255,255,0.9)';
    const borderColor = isDarkTheme ? 'rgba(255,255,255,0.08)' : 'rgba(196,197,213,0.4)';

    const SettingsSection = ({ title, children }) => (
        <View style={{ marginBottom: 20 }}>
            <Text style={{ color: isDarkTheme ? '#fff' : COLORS.onSurface, fontSize: 15, fontWeight: '800', marginBottom: 10, paddingHorizontal: 4 }}>
                {title}
            </Text>
            <View style={[
                {
                    backgroundColor: cardBg,
                    borderRadius: 22,
                    borderWidth: 1,
                    borderColor,
                    overflow: 'hidden',
                },
                !isDarkTheme && SHADOWS.card,
            ]}>
                {children}
            </View>
        </View>
    );

    const ToggleItem = ({ label, description, value, onValueChange, isLast }) => (
        <View style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingHorizontal: 16,
            paddingVertical: 15,
            borderBottomWidth: isLast ? 0 : 1,
            borderBottomColor: borderColor,
        }}>
            <View style={{ flex: 1, paddingRight: 14 }}>
                <Text style={{ color: isDarkTheme ? '#e2e8f0' : COLORS.onSurface, fontSize: 14.5, fontWeight: '700' }}>{label}</Text>
                {description && <Text style={{ color: isDarkTheme ? '#94a3b8' : COLORS.onSurfaceVariant, fontSize: 12, marginTop: 3 }}>{description}</Text>}
            </View>
            <Switch
                trackColor={{ false: isDarkTheme ? '#334155' : COLORS.surfaceContainerHigh, true: COLORS.primary }}
                thumbColor="#ffffff"
                ios_backgroundColor={isDarkTheme ? '#334155' : COLORS.surfaceContainerHigh}
                onValueChange={onValueChange}
                value={value}
            />
        </View>
    );

    const SelectionItem = ({ label, value, options, onSelect, isLast }) => {
        const handlePress = () => {
            const currentIndex = options.indexOf(value);
            const nextIndex = (currentIndex + 1) % options.length;
            onSelect(options[nextIndex]);
        };

        return (
            <TouchableOpacity
                onPress={handlePress}
                style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    paddingHorizontal: 16,
                    paddingVertical: 15,
                    borderBottomWidth: isLast ? 0 : 1,
                    borderBottomColor: borderColor,
                }}
            >
                <Text style={{ color: isDarkTheme ? '#e2e8f0' : COLORS.onSurface, fontSize: 14.5, fontWeight: '700' }}>{label}</Text>
                <View style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    backgroundColor: isDarkTheme ? 'rgba(30,64,175,0.25)' : COLORS.primaryFixed,
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    borderRadius: 999,
                    gap: 4,
                }}>
                    <Text style={{ color: isDarkTheme ? COLORS.primaryFixedDim : COLORS.primary, fontWeight: '800', fontSize: 13 }}>{value}</Text>
                    <MaterialIcons name="chevron-right" size={16} color={isDarkTheme ? COLORS.primaryFixedDim : COLORS.primary} />
                </View>
            </TouchableOpacity>
        );
    };

    const RadiusSelector = () => (
        <View style={{ padding: 16 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <Text style={{ color: isDarkTheme ? '#e2e8f0' : COLORS.onSurface, fontSize: 14.5, fontWeight: '700' }}>Search Radius</Text>
                <Text style={{ color: isDarkTheme ? COLORS.primaryFixedDim : COLORS.primary, fontWeight: '800', fontSize: 14 }}>{searchRadius} km</Text>
            </View>
            <Text style={{ color: isDarkTheme ? '#94a3b8' : COLORS.onSurfaceVariant, fontSize: 12, marginBottom: 14, lineHeight: 17 }}>
                Maximum distance to look for dynamic route recommendations and nearby spots.
            </Text>

            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                {[5, 10, 20, 50].map((radius) => {
                    const active = searchRadius === radius;
                    return (
                        <TouchableOpacity
                            key={radius}
                            onPress={() => setSearchRadius(radius)}
                            style={{
                                flex: 1,
                                paddingVertical: 10,
                                borderRadius: 999,
                                alignItems: 'center',
                                borderWidth: 1,
                                borderColor: active ? COLORS.primary : borderColor,
                                backgroundColor: active ? COLORS.primary : (isDarkTheme ? '#0f172a' : COLORS.surfaceContainerLow),
                            }}
                        >
                            <Text style={{ fontWeight: '800', fontSize: 13, color: active ? '#fff' : (isDarkTheme ? '#94a3b8' : COLORS.onSurfaceVariant) }}>
                                {radius}km
                            </Text>
                        </TouchableOpacity>
                    );
                })}
            </View>
        </View>
    );

    if (loading) {
        return (
            <SafeAreaProvider>
                <SafeAreaView style={{ flex: 1, backgroundColor: isDarkTheme ? '#0f172a' : COLORS.surface, justifyContent: 'center', alignItems: 'center' }}>
                    <ActivityIndicator size="large" color={COLORS.primary} />
                </SafeAreaView>
            </SafeAreaProvider>
        );
    }

    return (
        <SafeAreaProvider>
            <SafeAreaView style={{ flex: 1, backgroundColor: isDarkTheme ? '#0f172a' : COLORS.surface }} edges={['top', 'left', 'right']}>
                <ScenicBackground source={STITCH_IMAGES.highlandsTea} />
                <ScreenHeader title="App Settings" subtitle="PREFERENCES & PRIVACY" mode="stack" />

                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
                    <SettingsSection title="Dynamic Recommendations">
                        <RadiusSelector />
                    </SettingsSection>

                    <SettingsSection title="Appearance & Preferences">
                        <ToggleItem
                            label="Dark Mode"
                            description="Change the app theme to dark for easier night viewing"
                            value={isDarkTheme}
                            onValueChange={handleThemeToggle}
                            isLast={false}
                        />
                        <SelectionItem
                            label="Default Currency"
                            value={currency}
                            options={['USD ($)', 'LKR (Rs)', 'EUR (€)', 'GBP (£)']}
                            onSelect={setCurrency}
                            isLast={true}
                        />
                    </SettingsSection>

                    <SettingsSection title="Permissions & Privacy">
                        <ToggleItem
                            label="Location Services"
                            description="Allow app to suggest nearby attractions and photo spots"
                            value={locationServices}
                            onValueChange={setLocationServices}
                            isLast={true}
                        />
                    </SettingsSection>

                    <Text style={{ textAlign: 'center', color: isDarkTheme ? '#64748b' : COLORS.outline, fontSize: 12, marginTop: 12 }}>
                        Voyage Ceylon · Version 1.0.0 (Build 204)
                    </Text>
                </ScrollView>
            </SafeAreaView>
        </SafeAreaProvider>
    );
}
