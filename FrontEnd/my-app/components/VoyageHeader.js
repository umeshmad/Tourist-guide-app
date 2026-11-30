import React from 'react';
import { Alert, Image, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';

const avatar = require('../assets/Women.jpg');
const brandMark = require('../assets/lotus.png');
const notificationIcon = require('../assets/bell.png');

export function MainHeader({ title }) {
    const navigation = useNavigation();

    return (
        <View className="h-16 flex-row items-center justify-between border-b border-outline-variant/30 bg-surface/90 px-5">
            <View className="flex-row items-center">
                <View className="mr-3 h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                    <Image source={brandMark} className="h-6 w-6" resizeMode="contain" />
                </View>
                <View>
                    <Text className="text-[9px] font-bold uppercase tracking-[1.5px] text-primary">
                        Voyage Ceylon
                    </Text>
                    <Text className="text-lg font-bold text-on-surface">{title}</Text>
                </View>
            </View>
            <View className="flex-row items-center">
                <TouchableOpacity
                    onPress={() => Alert.alert('Travel updates', 'You are all caught up. Weather alerts appear on your Home screen.')}
                    accessibilityRole="button"
                    accessibilityLabel="View notifications"
                    className="mr-2 h-10 w-10 items-center justify-center rounded-full border border-white/80 bg-white/75"
                >
                    <Image source={notificationIcon} className="h-5 w-5" />
                </TouchableOpacity>
                <TouchableOpacity
                    onPress={() => navigation.navigate('Profile')}
                    accessibilityRole="button"
                    accessibilityLabel="Open traveler profile"
                    className="rounded-full border-2 border-primary/20"
                >
                    <Image source={avatar} className="h-10 w-10 rounded-full" />
                </TouchableOpacity>
            </View>
        </View>
    );
}

export function SubpageHeader({ title, onBack }) {
    const navigation = useNavigation();

    return (
        <View className="h-16 flex-row items-center border-b border-outline-variant/30 bg-surface/90 px-4">
            <TouchableOpacity
                onPress={onBack || (() => navigation.goBack())}
                accessibilityRole="button"
                accessibilityLabel="Go back"
                className="mr-3 h-10 w-10 items-center justify-center rounded-full bg-surface-container-low"
            >
                <Text className="text-3xl leading-8 text-on-surface">‹</Text>
            </TouchableOpacity>
            <View className="flex-1">
                <Text className="text-[9px] font-bold uppercase tracking-[1.5px] text-primary">
                    Voyage Ceylon
                </Text>
                <Text className="text-lg font-bold text-on-surface" numberOfLines={1}>{title}</Text>
            </View>
            <TouchableOpacity
                onPress={() => navigation.navigate('Profile')}
                accessibilityRole="button"
                accessibilityLabel="Open traveler profile"
                className="rounded-full border-2 border-primary/20"
            >
                <Image source={avatar} className="h-9 w-9 rounded-full" />
            </TouchableOpacity>
        </View>
    );
}
