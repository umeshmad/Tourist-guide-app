import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useColorScheme } from 'nativewind';
import { MaterialIcons } from '@expo/vector-icons';
import BASE_URL from '../../../BackEnd/config.js';
import ImageWithFallback from '../components/ImageWithFallback';
import ScreenHeader from '../components/ScreenHeader';
import ScenicBackground from '../components/ScenicBackground';
import { COLORS, SHADOWS, STITCH_IMAGES } from '../constants/theme';
import '../global.css';

const TYPE_TABS = [
  { key: 'all', label: 'All Guides', icon: 'groups' },
  { key: 'company', label: 'Companies', icon: 'business' },
  { key: 'individual', label: 'Individual Guides', icon: 'person' },
];

const LANGUAGE_CHIPS = ['All', 'English', 'Sinhala', 'Tamil', 'German', 'French', 'Japanese'];
const AREA_CHIPS = ['All', 'Colombo', 'Kandy', 'Galle', 'Sigiriya', 'Ella', 'Yala'];
const PRICE_CHIPS = [
  { label: 'Any Price', value: '' },
  { label: 'Under $50', value: '50' },
  { label: 'Under $80', value: '80' },
  { label: 'Under $120', value: '120' },
];

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const addDaysIso = (offset) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d.toISOString().slice(0, 10);
};

export default function Guides() {
  const navigation = useNavigation();
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';

  const [guides, setGuides] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [guideType, setGuideType] = useState('all');
  const [language, setLanguage] = useState('All');
  const [area, setArea] = useState('All');
  const [maxPrice, setMaxPrice] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const hasValidDateRange =
    ISO_DATE_RE.test(startDate.trim()) &&
    ISO_DATE_RE.test(endDate.trim()) &&
    startDate.trim() <= endDate.trim();

  const fetchGuides = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (guideType !== 'all') params.set('guideType', guideType);
      if (language !== 'All') params.set('language', language);
      if (area !== 'All') params.set('area', area);
      if (maxPrice) params.set('maxPrice', maxPrice);
      if (search.trim()) params.set('q', search.trim());
      if (hasValidDateRange) {
        params.set('startDate', startDate.trim());
        params.set('endDate', endDate.trim());
      }

      const qs = params.toString();
      const res = await fetch(`${BASE_URL}/Guides${qs ? `?${qs}` : ''}`);
      const data = await res.json();
      setGuides(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to fetch guides:', err);
      setGuides([]);
    } finally {
      setLoading(false);
    }
  }, [guideType, language, area, maxPrice, search, hasValidDateRange, startDate, endDate]);

  useEffect(() => {
    fetchGuides();
  }, [fetchGuides]);

  const companies = guides.filter((g) => g.guideType === 'company');
  const individuals = guides.filter((g) => g.guideType !== 'company');

  const cardBg = isDark ? 'rgba(30,41,59,0.92)' : 'rgba(255,255,255,0.94)';
  const borderColor = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(196,197,213,0.4)';

  const renderGuideCard = (guide) => {
    const isCompany = guide.guideType === 'company';
    return (
      <TouchableOpacity
        key={guide._id || guide.name}
        activeOpacity={0.9}
        onPress={() => navigation.navigate('GuideDetails', {
          guide,
          ...(hasValidDateRange ? { startDate: startDate.trim(), endDate: endDate.trim() } : {}),
        })}
        style={[
          {
            backgroundColor: cardBg,
            borderRadius: 22,
            borderWidth: 1,
            borderColor,
            padding: 15,
            marginBottom: 12,
          },
          !isDark && SHADOWS.card,
        ]}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <ImageWithFallback
            source={{ uri: guide.avatarUrl }}
            style={{ width: 64, height: 64, borderRadius: isCompany ? 16 : 32, backgroundColor: COLORS.surfaceContainer }}
            resizeMode="cover"
          />
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <Text style={{ fontSize: 16, fontWeight: '800', color: isDark ? '#fff' : COLORS.onSurface }} numberOfLines={1}>
                {guide.name}
              </Text>
              {guide.verified && <MaterialIcons name="verified" size={16} color={COLORS.primaryContainer} />}
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 }}>
              <View
                style={{
                  backgroundColor: isCompany
                    ? (isDark ? 'rgba(0,86,58,0.35)' : COLORS.tertiaryFixed)
                    : (isDark ? 'rgba(30,64,175,0.28)' : COLORS.primaryFixed),
                  paddingHorizontal: 8,
                  paddingVertical: 2,
                  borderRadius: 999,
                }}
              >
                <Text
                  style={{
                    fontSize: 10,
                    fontWeight: '800',
                    color: isCompany
                      ? (isDark ? COLORS.tertiaryFixedDim : COLORS.tertiary)
                      : (isDark ? COLORS.primaryFixedDim : COLORS.primary),
                  }}
                >
                  {isCompany ? 'Tour Company' : 'Individual Guide'}
                </Text>
              </View>
              <Text style={{ fontSize: 12, color: isDark ? '#94A3B8' : COLORS.onSurfaceVariant }}>
                {guide.city}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <MaterialIcons name="star" size={15} color="#F59E0B" />
                <Text style={{ fontSize: 13, fontWeight: '800', color: isDark ? '#fff' : COLORS.onSurface }}>
                  {guide.rating || '4.8'}
                </Text>
                <Text style={{ fontSize: 11, color: isDark ? '#94A3B8' : COLORS.outline }}>
                  ({guide.reviewCount || 0}) · {guide.experienceYears || 1}y exp
                </Text>
              </View>
              <Text style={{ fontSize: 15, fontWeight: '800', color: isDark ? COLORS.primaryFixedDim : COLORS.primary }}>
                ${guide.pricePerDay}/day
              </Text>
            </View>
          </View>
        </View>

        {Array.isArray(guide.languages) && guide.languages.length > 0 && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
            {guide.languages.slice(0, 4).map((lang) => (
              <View
                key={lang}
                style={{
                  backgroundColor: isDark ? '#0F172A' : COLORS.surfaceContainerLow,
                  paddingHorizontal: 9,
                  paddingVertical: 4,
                  borderRadius: 999,
                }}
              >
                <Text style={{ fontSize: 11, fontWeight: '600', color: isDark ? '#CBD5E1' : COLORS.onSurfaceVariant }}>
                  {lang}
                </Text>
              </View>
            ))}
          </View>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaProvider>
      <SafeAreaView className="flex-1 bg-[#faf8ff] dark:bg-slate-950" edges={['top', 'left', 'right']}>
        <ScenicBackground source={STITCH_IMAGES.sigiriya} />
        <ScreenHeader
          title="Tourist Guides"
          subtitle="Voyage Ceylon"
          mode="stack"
          rightAction={
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TouchableOpacity
                onPress={() => navigation.navigate('RequestBooking', { mode: 'mine' })}
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 19,
                  backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.9)',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <MaterialIcons name="event-note" size={19} color={isDark ? '#fff' : COLORS.primary} />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => navigation.navigate('ChatList')}
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 19,
                  backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.9)',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <MaterialIcons name="chat-bubble-outline" size={19} color={isDark ? '#fff' : COLORS.primary} />
              </TouchableOpacity>
            </View>
          }
        />

        {/* Search Bar */}
        <View style={{ paddingHorizontal: 18, paddingTop: 10, paddingBottom: 6 }}>
          <View
            style={[
              {
                flexDirection: 'row',
                alignItems: 'center',
                borderRadius: 9999,
                backgroundColor: isDark ? 'rgba(30,41,59,0.92)' : 'rgba(255,255,255,0.94)',
                borderWidth: 1,
                borderColor,
                paddingHorizontal: 15,
                paddingVertical: 10,
                gap: 8,
              },
              SHADOWS.card,
            ]}
          >
            <MaterialIcons name="search" size={20} color={COLORS.primary} />
            <TextInput
              placeholder="Search guides, companies, areas..."
              placeholderTextColor={COLORS.outline}
              value={search}
              onChangeText={setSearch}
              style={{ flex: 1, fontSize: 14, color: isDark ? '#F8FAFC' : COLORS.onSurface, padding: 0 }}
            />
            {search ? (
              <TouchableOpacity onPress={() => setSearch('')}>
                <MaterialIcons name="close" size={18} color={COLORS.outline} />
              </TouchableOpacity>
            ) : null}
          </View>
        </View>

        {/* Date Range Availability Picker */}
        <View style={{ flexShrink: 0, paddingHorizontal: 18, paddingBottom: 6 }}>
          <View
            style={[
              {
                backgroundColor: cardBg,
                borderRadius: 16,
                borderWidth: 1,
                borderColor,
                padding: 10,
                gap: 8,
              },
              !isDark && SHADOWS.subtle,
            ]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <MaterialIcons name="date-range" size={16} color={COLORS.primary} />
                <Text style={{ fontSize: 12, fontWeight: '800', color: isDark ? '#F8FAFC' : COLORS.onSurface }}>
                  Check Availability Dates
                </Text>
              </View>
              {(startDate || endDate) ? (
                <TouchableOpacity onPress={() => { setStartDate(''); setEndDate(''); }}>
                  <Text style={{ fontSize: 11.5, fontWeight: '700', color: COLORS.primary }}>Clear</Text>
                </TouchableOpacity>
              ) : null}
            </View>

            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TextInput
                value={startDate}
                onChangeText={setStartDate}
                placeholder="Start (YYYY-MM-DD)"
                placeholderTextColor={COLORS.outline}
                style={{
                  flex: 1,
                  backgroundColor: isDark ? '#0F172A' : COLORS.surfaceContainerLow,
                  borderRadius: 10,
                  paddingHorizontal: 10,
                  paddingVertical: 7,
                  fontSize: 12.5,
                  color: isDark ? '#fff' : COLORS.onSurface,
                }}
              />
              <TextInput
                value={endDate}
                onChangeText={setEndDate}
                placeholder="End (YYYY-MM-DD)"
                placeholderTextColor={COLORS.outline}
                style={{
                  flex: 1,
                  backgroundColor: isDark ? '#0F172A' : COLORS.surfaceContainerLow,
                  borderRadius: 10,
                  paddingHorizontal: 10,
                  paddingVertical: 7,
                  fontSize: 12.5,
                  color: isDark ? '#fff' : COLORS.onSurface,
                }}
              />
            </View>

            <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
              {[
                { label: 'Tomorrow', s: 1, e: 1 },
                { label: 'Next 3 Days', s: 1, e: 3 },
                { label: 'Next 7 Days', s: 1, e: 7 },
              ].map((preset) => (
                <TouchableOpacity
                  key={preset.label}
                  onPress={() => {
                    setStartDate(addDaysIso(preset.s));
                    setEndDate(addDaysIso(preset.e));
                  }}
                  style={{
                    backgroundColor: isDark ? 'rgba(30,64,175,0.25)' : COLORS.primaryFixed,
                    paddingHorizontal: 10,
                    paddingVertical: 4,
                    borderRadius: 999,
                  }}
                >
                  <Text style={{ fontSize: 11, fontWeight: '700', color: isDark ? COLORS.primaryFixedDim : COLORS.primary }}>
                    {preset.label}
                  </Text>
                </TouchableOpacity>
              ))}
              {hasValidDateRange && (
                <Text style={{ fontSize: 11, fontWeight: '700', color: COLORS.tertiary, alignSelf: 'center', marginLeft: 'auto' }}>
                  Available only
                </Text>
              )}
            </View>
          </View>
        </View>

        {/* Company vs Individual Switcher */}
        <View style={{ flexShrink: 0, paddingHorizontal: 18, paddingVertical: 6 }}>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {TYPE_TABS.map((tab) => {
              const active = guideType === tab.key;
              return (
                <TouchableOpacity
                  key={tab.key}
                  onPress={() => setGuideType(tab.key)}
                  style={{
                    flex: 1,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 5,
                    paddingVertical: 9,
                    borderRadius: 999,
                    backgroundColor: active ? COLORS.primary : (isDark ? 'rgba(30,41,59,0.88)' : 'rgba(255,255,255,0.92)'),
                  }}
                >
                  <MaterialIcons name={tab.icon} size={15} color={active ? '#fff' : COLORS.primary} />
                  <Text style={{ fontSize: 11.5, fontWeight: '800', color: active ? '#fff' : (isDark ? '#F8FAFC' : COLORS.onSurface) }}>
                    {tab.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Filter Chips: Language, Area, Price */}
        <View style={{ flexShrink: 0 }}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ flexGrow: 0, flexShrink: 0 }}
            contentContainerStyle={{ paddingHorizontal: 18, paddingVertical: 5, gap: 7, alignItems: 'center' }}
          >
            {LANGUAGE_CHIPS.map((lang) => {
              const active = language === lang;
              return (
                <TouchableOpacity
                  key={`lang-${lang}`}
                  onPress={() => setLanguage(lang)}
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    borderRadius: 999,
                    backgroundColor: active ? COLORS.secondaryContainer : (isDark ? 'rgba(30,41,59,0.88)' : 'rgba(255,255,255,0.9)'),
                  }}
                >
                  <Text style={{ fontSize: 11.5, fontWeight: '700', color: active ? COLORS.onSecondaryFixed : (isDark ? '#CBD5E1' : COLORS.onSurface) }}>
                    {lang === 'All' ? 'All Languages' : lang}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ flexGrow: 0, flexShrink: 0 }}
            contentContainerStyle={{ paddingHorizontal: 18, paddingVertical: 5, gap: 7, alignItems: 'center' }}
          >
            {AREA_CHIPS.map((a) => {
              const active = area === a;
              return (
                <TouchableOpacity
                  key={`area-${a}`}
                  onPress={() => setArea(a)}
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    borderRadius: 999,
                    backgroundColor: active ? COLORS.tertiary : (isDark ? 'rgba(30,41,59,0.88)' : 'rgba(255,255,255,0.9)'),
                  }}
                >
                  <Text style={{ fontSize: 11.5, fontWeight: '700', color: active ? '#fff' : (isDark ? '#CBD5E1' : COLORS.onSurface) }}>
                    {a === 'All' ? 'All Areas' : a}
                  </Text>
                </TouchableOpacity>
              );
            })}
            {PRICE_CHIPS.map((p) => {
              const active = maxPrice === p.value;
              return (
                <TouchableOpacity
                  key={`price-${p.label}`}
                  onPress={() => setMaxPrice(p.value)}
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    borderRadius: 999,
                    backgroundColor: active ? COLORS.primaryContainer : (isDark ? 'rgba(30,41,59,0.88)' : 'rgba(255,255,255,0.9)'),
                  }}
                >
                  <Text style={{ fontSize: 11.5, fontWeight: '700', color: active ? '#fff' : (isDark ? '#CBD5E1' : COLORS.onSurface) }}>
                    {p.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 10, paddingBottom: 30 }} showsVerticalScrollIndicator={false}>
          {loading ? (
            <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 30 }} />
          ) : guides.length === 0 ? (
            <Text style={{ textAlign: 'center', marginTop: 32, fontSize: 14, color: isDark ? '#94A3B8' : COLORS.outline }}>
              No guides match your current filters.
            </Text>
          ) : (
            <>
              {(guideType === 'all' || guideType === 'company') && companies.length > 0 && (
                <View style={{ marginBottom: 18 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10, paddingHorizontal: 2 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <MaterialIcons name="business" size={20} color={isDark ? COLORS.tertiaryFixedDim : COLORS.tertiary} />
                      <Text style={{ fontSize: 18, fontWeight: '800', color: isDark ? '#fff' : COLORS.onSurface }}>
                        Tour Guide Companies
                      </Text>
                    </View>
                    <Text style={{ fontSize: 12, fontWeight: '700', color: isDark ? '#94A3B8' : COLORS.outline }}>
                      {companies.length}
                    </Text>
                  </View>
                  {companies.map(renderGuideCard)}
                </View>
              )}

              {(guideType === 'all' || guideType === 'individual') && individuals.length > 0 && (
                <View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10, paddingHorizontal: 2 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <MaterialIcons name="person" size={20} color={isDark ? COLORS.primaryFixedDim : COLORS.primary} />
                      <Text style={{ fontSize: 18, fontWeight: '800', color: isDark ? '#fff' : COLORS.onSurface }}>
                        Individual Tourist Guides
                      </Text>
                    </View>
                    <Text style={{ fontSize: 12, fontWeight: '700', color: isDark ? '#94A3B8' : COLORS.outline }}>
                      {individuals.length}
                    </Text>
                  </View>
                  {individuals.map(renderGuideCard)}
                </View>
              )}
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
