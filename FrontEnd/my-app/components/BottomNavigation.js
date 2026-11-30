import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColorScheme } from 'nativewind';

const TABS = [
    { label: 'Home', route: 'Home', icon: 'home' },
    { label: 'Explore', route: 'Explore', icon: 'explore' },
    { label: 'Schedule', route: 'Tour Planing', icon: 'schedule' },
    { label: 'Profile', route: 'Profile', icon: 'profile' },
];

function NavigationIcon({ name, color }) {
    const stroke = { borderColor: color };
    const fill = { backgroundColor: color };

    if (name === 'home') {
        return (
            <View style={{ width: 22, height: 22 }}>
                <View style={[{ position: 'absolute', top: 3, left: 5, width: 12, height: 12, borderTopWidth: 2, borderLeftWidth: 2, transform: [{ rotate: '45deg' }] }, stroke]} />
                <View style={[{ position: 'absolute', top: 9, left: 5, width: 12, height: 10, borderLeftWidth: 2, borderRightWidth: 2, borderBottomWidth: 2 }, stroke]} />
                <View style={[{ position: 'absolute', bottom: 1, left: 9, width: 4, height: 6, borderTopLeftRadius: 2, borderTopRightRadius: 2 }, fill]} />
            </View>
        );
    }

    if (name === 'explore') {
        return (
            <View style={[{ width: 19, height: 19, borderWidth: 2, borderRadius: 10, alignItems: 'center', justifyContent: 'center' }, stroke]}>
                <View style={[{ width: 7, height: 7, transform: [{ rotate: '45deg' }], borderTopWidth: 2, borderLeftWidth: 2 }, stroke]} />
            </View>
        );
    }

    if (name === 'schedule') {
        return (
            <View style={[{ width: 18, height: 18, borderWidth: 2, borderRadius: 4, overflow: 'hidden' }, stroke]}>
                <View style={[{ height: 4, borderBottomWidth: 2 }, stroke]} />
                <View style={{ flexDirection: 'row', justifyContent: 'space-evenly', paddingTop: 2 }}>
                    <View style={[{ width: 3, height: 3, borderRadius: 1 }, fill]} />
                    <View style={[{ width: 3, height: 3, borderRadius: 1 }, fill]} />
                    <View style={[{ width: 3, height: 3, borderRadius: 1 }, fill]} />
                </View>
            </View>
        );
    }

    return (
        <View style={{ width: 22, height: 22, alignItems: 'center' }}>
            <View style={[{ width: 7, height: 7, borderWidth: 2, borderRadius: 4, marginTop: 1 }, stroke]} />
            <View style={[{ width: 15, height: 8, borderWidth: 2, borderBottomWidth: 0, borderTopLeftRadius: 8, borderTopRightRadius: 8, marginTop: 2 }, stroke]} />
        </View>
    );
}

export default function BottomNavigation({ active }) {
    const navigation = useNavigation();
    const insets = useSafeAreaInsets();
    const { colorScheme } = useColorScheme();
    const isDark = colorScheme === 'dark';

    return (
        <View
            pointerEvents="box-none"
            className="absolute left-0 right-0 items-center"
            style={{ bottom: Math.max(insets.bottom, 8) + 10 }}
        >
            <View
                className="flex-row items-center rounded-full px-2 py-2"
                style={{
                    width: '90%',
                    maxWidth: 430,
                    minHeight: 66,
                    backgroundColor: isDark ? 'rgba(25,31,47,0.94)' : 'rgba(255,255,255,0.92)',
                    borderWidth: 1,
                    borderColor: isDark ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.9)',
                    shadowColor: '#15234b',
                    shadowOffset: { width: 0, height: 8 },
                    shadowOpacity: isDark ? 0.3 : 0.16,
                    shadowRadius: 18,
                    elevation: 12,
                }}
            >
                {TABS.map((tab) => {
                    const isActive = active === tab.label;
                    const color = isActive ? '#1E40AF' : (isDark ? '#AAB3C7' : '#68728A');

                    return (
                        <TouchableOpacity
                            key={tab.route}
                            onPress={() => navigation.navigate(tab.route)}
                            accessibilityRole="button"
                            accessibilityLabel={tab.label}
                            accessibilityState={{ selected: isActive }}
                            className="relative flex-1 items-center justify-center"
                            style={{ minHeight: 50 }}
                            activeOpacity={0.75}
                        >
                            {isActive && (
                                <View
                                    className="absolute top-0 rounded-full"
                                    style={{
                                        width: 5,
                                        height: 5,
                                        backgroundColor: '#FEA619',
                                    }}
                                />
                            )}
                            <View
                                className="mb-1 items-center justify-center rounded-full"
                                style={{
                                    width: 38,
                                    height: 29,
                                    backgroundColor: isActive
                                        ? (isDark ? 'rgba(168,184,255,0.16)' : 'rgba(30,64,175,0.09)')
                                        : 'transparent',
                                }}
                            >
                                <NavigationIcon name={tab.icon} color={color} />
                            </View>
                            <Text style={{ color, fontSize: 10, fontWeight: isActive ? '700' : '500' }}>
                                {tab.label}
                            </Text>
                        </TouchableOpacity>
                    );
                })}
            </View>
        </View>
    );
}
