import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useRoute } from '@react-navigation/native';
import { useColorScheme } from 'nativewind';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MaterialIcons } from '@expo/vector-icons';
import { io } from 'socket.io-client';
import BASE_URL from '../../../BackEnd/config.js';
import { getUserEmail } from '../utils/prefUtils';
import ScreenHeader from '../components/ScreenHeader';
import { COLORS, SHADOWS } from '../constants/theme';
import '../global.css';

export default function Chat() {
  const route = useRoute();
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';

  const conversation = route.params?.conversation || {};
  const convId = String(conversation._id || '');

  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState('');
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [scheduleDays, setScheduleDays] = useState([]);
  const [myEmail, setMyEmail] = useState('');
  const [myName, setMyName] = useState('');
  const [myRole, setMyRole] = useState('tourist');
  const socketRef = useRef(null);
  const scrollRef = useRef(null);

  const loadMessages = useCallback(async () => {
    if (!convId) return;
    try {
      const token = await AsyncStorage.getItem('authToken');
      const res = await fetch(`${BASE_URL}/Conversations/${convId}/messages`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await res.json();
      setMessages(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to load messages:', err);
    } finally {
      setLoading(false);
    }
  }, [convId]);

  useEffect(() => {
    let active = true;
    (async () => {
      const email = (await getUserEmail()) || '';
      const name = (await AsyncStorage.getItem('userName')) || email;
      const role = (await AsyncStorage.getItem('userRole')) || 'tourist';
      if (!active) return;
      setMyEmail(email);
      setMyName(name);
      setMyRole(role);

      await loadMessages();

      const socket = io(BASE_URL, { transports: ['websocket', 'polling'] });
      socketRef.current = socket;
      socket.on('connect', () => {
        if (convId) socket.emit('join_conversation', convId);
      });
      socket.on('new_message', (msg) => {
        if (String(msg.conversationId) !== convId) return;
        setMessages((prev) => {
          if (prev.some((m) => String(m._id) === String(msg._id))) return prev;
          return [...prev, msg];
        });
      });
    })();

    return () => {
      active = false;
      if (socketRef.current) {
        if (convId) socketRef.current.emit('leave_conversation', convId);
        socketRef.current.disconnect();
      }
    };
  }, [convId, loadMessages]);

  const sendMessage = async (overrideText) => {
    const clean = (typeof overrideText === 'string' ? overrideText : text).trim();
    if (!clean || !convId || !myEmail) return;
    if (typeof overrideText !== 'string') setText('');

    const payload = {
      conversationId: convId,
      senderEmail: myEmail,
      senderName: myName || myEmail,
      senderRole: myRole,
      text: clean,
    };

    if (socketRef.current?.connected) {
      socketRef.current.emit('send_message', payload);
      return;
    }

    try {
      const token = await AsyncStorage.getItem('authToken');
      const res = await fetch(`${BASE_URL}/Conversations/${convId}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(payload),
      });
      const saved = await res.json();
      if (res.ok && saved?._id) {
        setMessages((prev) => (prev.some((m) => String(m._id) === String(saved._id)) ? prev : [...prev, saved]));
      }
    } catch (err) {
      console.error('REST send_message fallback failed:', err);
    }
  };

  const openScheduleModal = async () => {
    try {
      const keys = await AsyncStorage.getAllKeys();
      const dayKeys = keys.filter((k) => k.startsWith('task_day_'));
      const days = [];
      for (const key of dayKeys) {
        const dayNum = Number(key.replace('task_day_', '')) || 0;
        const raw = await AsyncStorage.getItem(key);
        const tasks = raw ? JSON.parse(raw) : [];
        if (Array.isArray(tasks) && tasks.length > 0) {
          days.push({ day: dayNum, tasks });
        }
      }
      days.sort((a, b) => a.day - b.day);
      setScheduleDays(days);
      setShowScheduleModal(true);
    } catch (err) {
      console.error('Failed to load schedule:', err);
    }
  };

  const shareDaySchedule = async (dayItem) => {
    const lines = dayItem.tasks.map((t, idx) => {
      const name = t.attraction_name || t.title || t.name || `Activity ${idx + 1}`;
      const time = t.time || t.startTime || '';
      const city = t.city ? ` (${t.city})` : '';
      return `• ${time ? `${time} - ` : ''}${name}${city}`;
    });
    const message = `📅 Shared Schedule — Day ${dayItem.day}\n${lines.join('\n')}`;
    setShowScheduleModal(false);
    await sendMessage(message);
  };

  return (
    <SafeAreaProvider>
      <SafeAreaView className="flex-1 bg-[#faf8ff] dark:bg-slate-950" edges={['top', 'left', 'right', 'bottom']}>
        <ScreenHeader
          title={conversation.guideName || 'Guide Chat'}
          subtitle={conversation.guideType === 'company' ? 'Tour Guide Company' : 'Tourist Guide'}
          mode="stack"
        />

        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          keyboardVerticalOffset={10}
        >
          <ScrollView
            ref={scrollRef}
            onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
            contentContainerStyle={{ padding: 16, gap: 10, flexGrow: 1 }}
          >
            {loading ? (
              <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 32 }} />
            ) : messages.length === 0 ? (
              <Text style={{ textAlign: 'center', marginTop: 32, fontSize: 13, color: isDark ? '#94A3B8' : COLORS.outline }}>
                Say hello to {conversation.guideName || 'your guide'}!
              </Text>
            ) : (
              messages.map((msg, idx) => {
                const mine = msg.senderEmail === myEmail;
                return (
                  <View
                    key={msg._id || idx}
                    style={{
                      alignSelf: mine ? 'flex-end' : 'flex-start',
                      maxWidth: '78%',
                      backgroundColor: mine ? COLORS.primary : (isDark ? '#1E293B' : '#FFFFFF'),
                      borderRadius: 18,
                      paddingHorizontal: 14,
                      paddingVertical: 10,
                      ...(!mine && !isDark ? SHADOWS.subtle : {}),
                    }}
                  >
                    <Text style={{ fontSize: 14, lineHeight: 20, color: mine ? '#fff' : (isDark ? '#F8FAFC' : COLORS.onSurface) }}>
                      {msg.text}
                    </Text>
                  </View>
                );
              })
            )}
          </ScrollView>

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
              paddingHorizontal: 14,
              paddingVertical: 10,
              borderTopWidth: 1,
              borderTopColor: isDark ? 'rgba(255,255,255,0.08)' : '#E2E8F0',
              backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
            }}
          >
            <TouchableOpacity
              onPress={openScheduleModal}
              style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: isDark ? '#1E293B' : COLORS.surfaceContainerLow,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <MaterialIcons name="event-note" size={20} color={COLORS.primary} />
            </TouchableOpacity>
            <TextInput
              value={text}
              onChangeText={setText}
              placeholder="Type a message..."
              placeholderTextColor={COLORS.outline}
              onSubmitEditing={sendMessage}
              style={{
                flex: 1,
                backgroundColor: isDark ? '#1E293B' : COLORS.surfaceContainerLow,
                borderRadius: 999,
                paddingHorizontal: 16,
                paddingVertical: 10,
                fontSize: 14,
                color: isDark ? '#fff' : COLORS.onSurface,
              }}
            />
            <TouchableOpacity
              onPress={sendMessage}
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                backgroundColor: COLORS.primary,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <MaterialIcons name="send" size={20} color="#fff" />
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>

        <Modal
          visible={showScheduleModal}
          transparent
          animationType="slide"
          onRequestClose={() => setShowScheduleModal(false)}
        >
          <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' }}>
            <View
              style={{
                backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
                borderTopLeftRadius: 22,
                borderTopRightRadius: 22,
                padding: 18,
                maxHeight: '70%',
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                <Text style={{ fontSize: 16, fontWeight: '800', color: isDark ? '#fff' : COLORS.onSurface }}>
                  Share Schedule by Day
                </Text>
                <TouchableOpacity onPress={() => setShowScheduleModal(false)}>
                  <MaterialIcons name="close" size={22} color={isDark ? '#fff' : COLORS.onSurface} />
                </TouchableOpacity>
              </View>
              <ScrollView contentContainerStyle={{ gap: 10, paddingBottom: 16 }}>
                {scheduleDays.length === 0 ? (
                  <Text style={{ fontSize: 13, color: COLORS.onSurfaceVariant, textAlign: 'center', paddingVertical: 20 }}>
                    No saved schedule days found. Add places in the Scheduler first.
                  </Text>
                ) : (
                  scheduleDays.map((dayItem) => (
                    <View
                      key={dayItem.day}
                      style={{
                        backgroundColor: isDark ? '#1E293B' : COLORS.surfaceContainerLow,
                        borderRadius: 14,
                        padding: 12,
                        gap: 6,
                      }}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                        <Text style={{ fontSize: 14, fontWeight: '800', color: isDark ? '#fff' : COLORS.onSurface }}>
                          Day {dayItem.day} ({dayItem.tasks.length} {dayItem.tasks.length === 1 ? 'place' : 'places'})
                        </Text>
                        <TouchableOpacity
                          onPress={() => shareDaySchedule(dayItem)}
                          style={{
                            backgroundColor: COLORS.primary,
                            paddingHorizontal: 12,
                            paddingVertical: 6,
                            borderRadius: 999,
                          }}
                        >
                          <Text style={{ color: '#fff', fontSize: 12, fontWeight: '700' }}>Share</Text>
                        </TouchableOpacity>
                      </View>
                      {dayItem.tasks.map((t, idx) => (
                        <Text key={idx} style={{ fontSize: 12, color: isDark ? '#CBD5E1' : COLORS.onSurfaceVariant }}>
                          • {t.attraction_name || t.title || t.name || `Activity ${idx + 1}`}
                        </Text>
                      ))}
                    </View>
                  ))
                )}
              </ScrollView>
            </View>
          </View>
        </Modal>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
