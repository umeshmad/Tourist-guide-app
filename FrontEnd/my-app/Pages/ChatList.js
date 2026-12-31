import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useColorScheme } from 'nativewind';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MaterialIcons } from '@expo/vector-icons';
import { io } from 'socket.io-client';
import BASE_URL from '../../../BackEnd/config.js';
import { getUserEmail } from '../utils/prefUtils';
import ImageWithFallback from '../components/ImageWithFallback';
import ScreenHeader from '../components/ScreenHeader';
import ScenicBackground from '../components/ScenicBackground';
import { COLORS, SHADOWS, STITCH_IMAGES } from '../constants/theme';
import '../global.css';

export default function ChatList() {
  const navigation = useNavigation();
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';

  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadConversations = useCallback(async () => {
    try {
      const email = await getUserEmail();
      if (!email) {
        setConversations([]);
        setLoading(false);
        return;
      }
      const token = await AsyncStorage.getItem('authToken');
      const role = (await AsyncStorage.getItem('userRole')) || 'tourist';
      const res = await fetch(`${BASE_URL}/Conversations?email=${encodeURIComponent(email)}&role=${encodeURIComponent(role)}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await res.json();
      setConversations(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to load conversations:', err);
      setConversations([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadConversations();
    }, [loadConversations])
  );

  useEffect(() => {
    let socket;
    (async () => {
      const email = await getUserEmail();
      if (!email) return;
      socket = io(BASE_URL, { transports: ['websocket', 'polling'] });
      socket.on('connect', () => socket.emit('join_user', email));
      socket.on('conversation_updated', () => loadConversations());
    })();
    return () => {
      if (socket) socket.disconnect();
    };
  }, [loadConversations]);

  const cardBg = isDark ? 'rgba(30,41,59,0.92)' : 'rgba(255,255,255,0.94)';
  const borderColor = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(196,197,213,0.4)';

  return (
    <SafeAreaProvider>
      <SafeAreaView className="flex-1 bg-[#faf8ff] dark:bg-slate-950" edges={['top', 'left', 'right']}>
        <ScenicBackground source={STITCH_IMAGES.sigiriya} />
        <ScreenHeader title="Messages" subtitle="Voyage Ceylon" mode="stack" />

        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32, gap: 10 }}>
          {loading ? (
            <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 32 }} />
          ) : conversations.length === 0 ? (
            <View style={[{ backgroundColor: cardBg, borderRadius: 20, padding: 24, alignItems: 'center', gap: 10 }, SHADOWS.card]}>
              <MaterialIcons name="chat-bubble-outline" size={36} color={COLORS.outline} />
              <Text style={{ fontSize: 15, fontWeight: '700', color: isDark ? '#fff' : COLORS.onSurface }}>
                No conversations yet
              </Text>
              <Text style={{ fontSize: 13, textAlign: 'center', color: isDark ? '#94A3B8' : COLORS.onSurfaceVariant }}>
                Open any guide or tour company profile and tap Message to start chatting.
              </Text>
              <TouchableOpacity
                onPress={() => navigation.navigate('Guides')}
                style={{ backgroundColor: COLORS.primary, paddingHorizontal: 18, paddingVertical: 10, borderRadius: 999, marginTop: 4 }}
              >
                <Text style={{ color: '#fff', fontWeight: '800', fontSize: 13 }}>Browse Guides</Text>
              </TouchableOpacity>
            </View>
          ) : (
            conversations.map((conv) => (
              <TouchableOpacity
                key={conv._id}
                activeOpacity={0.88}
                onPress={() => navigation.navigate('Chat', { conversation: conv })}
                style={[
                  {
                    backgroundColor: cardBg,
                    borderRadius: 18,
                    borderWidth: 1,
                    borderColor,
                    padding: 14,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 12,
                  },
                  !isDark && SHADOWS.card,
                ]}
              >
                <ImageWithFallback
                  source={{ uri: conv.guideAvatarUrl }}
                  style={{ width: 52, height: 52, borderRadius: conv.guideType === 'company' ? 14 : 26 }}
                  resizeMode="cover"
                />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Text style={{ fontSize: 15, fontWeight: '800', color: isDark ? '#fff' : COLORS.onSurface, flexShrink: 1 }} numberOfLines={1}>
                      {conv.guideName}
                    </Text>
                    <View
                      style={{
                        backgroundColor: conv.guideType === 'company' ? COLORS.tertiaryFixed : COLORS.primaryFixed,
                        paddingHorizontal: 7,
                        paddingVertical: 2,
                        borderRadius: 999,
                        flexShrink: 0,
                      }}
                    >
                      <Text style={{ fontSize: 9.5, fontWeight: '800', color: conv.guideType === 'company' ? COLORS.tertiary : COLORS.primary }}>
                        {conv.guideType === 'company' ? 'Company' : 'Guide'}
                      </Text>
                    </View>
                  </View>
                  <Text style={{ fontSize: 13, color: isDark ? '#94A3B8' : COLORS.onSurfaceVariant, marginTop: 3 }} numberOfLines={1}>
                    {conv.lastMessage || 'Tap to start chatting'}
                  </Text>
                </View>
                <MaterialIcons name="chevron-right" size={20} color={COLORS.outline} />
              </TouchableOpacity>
            ))
          )}
        </ScrollView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
