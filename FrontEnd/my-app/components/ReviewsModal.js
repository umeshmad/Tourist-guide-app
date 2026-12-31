import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Image,
  TextInput,
  ActivityIndicator,
  Alert,
  Linking
} from 'react-native';
import { useColorScheme } from 'nativewind';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import BASE_URL from '../../../BackEnd/config.js';
import starIcon from '../assets/star.png';
import { notifyRatingUpdated } from '../utils/reviewUtils';

export default function ReviewsModal({
  visible,
  targetName,
  city = '',
  targetType = 'Attraction',
  latitude = null,
  longitude = null,
  onClose
}) {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';

  const [loading, setLoading] = useState(false);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  // New review form states
  const [showAddReview, setShowAddReview] = useState(false);
  const [authorName, setAuthorName] = useState('');
  const [rating, setRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [userEmail, setUserEmail] = useState('');
  const [isScheduled, setIsScheduled] = useState(false);
  const [hideFace, setHideFace] = useState(false);
  const [selectedImages, setSelectedImages] = useState([]);

  useEffect(() => {
    if (visible && targetName) {
      fetchReviews(targetName);
      loadUserAndScheduleStatus(targetName);
      setShowAddReview(false);
      setReviewText('');
      setRating(5);
      setHideFace(false);
      setSelectedImages([]);
    } else {
      setData(null);
      setError(null);
    }
  }, [visible, targetName]);

  const loadUserAndScheduleStatus = async (name) => {
    try {
      const [email, storedName] = await Promise.all([
        AsyncStorage.getItem('userEmail'),
        AsyncStorage.getItem('userName'),
      ]);
      const cleanEmail = (email || '').trim();
      setUserEmail(cleanEmail);
      if (storedName) setAuthorName(storedName);
      else if (cleanEmail) setAuthorName(cleanEmail.split('@')[0]);

      if (name) {
        const keys = await AsyncStorage.getAllKeys();
        const dayKeys = keys.filter((k) => k.startsWith('task_day_'));
        if (dayKeys.length === 0) {
          setIsScheduled(false);
          return;
        }
        const entries = await AsyncStorage.multiGet(dayKeys);
        const normalizedTarget = name.trim().toLowerCase();
        const found = entries.some(([, value]) => {
          if (!value) return false;
          try {
            const tasks = JSON.parse(value);
            return Array.isArray(tasks) && tasks.some((item) => {
              const itemName = (item?.name || item?.title || item?.placeName || '').trim().toLowerCase();
              return itemName === normalizedTarget;
            });
          } catch {
            return false;
          }
        });
        setIsScheduled(found);
      } else {
        setIsScheduled(false);
      }
    } catch (err) {
      console.error('Load schedule status error:', err);
      setIsScheduled(false);
    }
  };

  const handlePickImages = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Needed', 'Please allow photo library access to attach images to your review.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsMultipleSelection: true,
        selectionLimit: 3 - selectedImages.length,
        quality: 0.7,
      });
      if (!result.canceled && Array.isArray(result.assets)) {
        const newUris = result.assets.map((a) => a.uri).filter(Boolean);
        setSelectedImages((prev) => [...prev, ...newUris].slice(0, 3));
      }
    } catch (err) {
      console.error('Image picker error:', err);
      Alert.alert('Error', 'Could not pick images.');
    }
  };

  const fetchReviews = async (name) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${BASE_URL}/reviews/${encodeURIComponent(name.trim())}`);
      const json = await res.json();
      if (json && json.success) {
        setData(json);
        if (json.averageRating != null) {
          notifyRatingUpdated(name, json.averageRating);
        }
      } else {
        setError(json?.error || 'Could not load reviews.');
      }
    } catch (err) {
      console.error('Fetch reviews error:', err);
      setError('Network error: Unable to load reviews.');
    } finally {
      setLoading(false);
    }
  };

  const handleAddReview = async () => {
    if (!userEmail) {
      Alert.alert('Login Required', 'Anonymous reviews are not allowed. Please log in to submit a review.');
      return;
    }
    if (!hasVisited) {
      Alert.alert('Visit Required', 'You can only add a review for places you have visited. Please mark this place as visited first.');
      return;
    }
    if (!reviewText.trim()) {
      Alert.alert('Missing Text', 'Please write a brief comment for your review.');
      return;
    }

    setSubmitting(true);
    try {
      const uploadedUrls = [];
      for (const uri of selectedImages) {
        const formData = new FormData();
        const filename = uri.split('/').pop() || `review-${Date.now()}.jpg`;
        const match = /\.(\w+)$/.exec(filename);
        const type = match ? `image/${match[1]}` : 'image/jpeg';
        formData.append('image', { uri, name: filename, type });

        const uploadRes = await fetch(`${BASE_URL}/upload/image`, {
          method: 'POST',
          body: formData,
        });
        const uploadJson = await uploadRes.json();
        if (uploadJson?.imageUrl) {
          uploadedUrls.push(uploadJson.imageUrl);
        }
      }

      const res = await fetch(`${BASE_URL}/reviews/add`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetName: targetName.trim(),
          targetType: targetType || 'Attraction',
          userEmail,
          author_name: authorName.trim() || userEmail.split('@')[0],
          hideFace,
          images: uploadedUrls,
          rating: rating,
          text: reviewText.trim(),
          source: 'Tourist Guide User',
          relative_time_description: 'Just now',
          isScheduled: true
        })
      });

      const result = await res.json();
      if (result && result.success) {
        Alert.alert('Review Added!', 'Thank you for sharing your experience.');
        setReviewText('');
        setSelectedImages([]);
        setHideFace(false);
        setShowAddReview(false);
        // Refresh reviews list
        fetchReviews(targetName);
      } else {
        Alert.alert('Failed to submit', result?.error || 'Could not save review.');
      }
    } catch (err) {
      console.error('Add review error:', err);
      Alert.alert('Network Error', 'Could not connect to server.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenMaps = () => {
    const cleanName = (targetName || '').trim().replace(/\s+/g, '+');
    let url;
    if (latitude && longitude) {
      url = `https://www.google.com/maps/place/${cleanName}/@${latitude},${longitude},17z/data=!9m1!1b1`;
    } else {
      const cleanCity = (city || '').trim().replace(/\s+/g, '+');
      const slug = cleanCity ? `${cleanName}+${cleanCity}+Sri+Lanka` : `${cleanName}+Sri+Lanka`;
      url = `https://www.google.com/maps/place/${slug}/data=!9m1!1b1`;
    }
    Linking.openURL(url).catch(() => {
      Alert.alert('Notice', 'Could not open Google Maps.');
    });
  };

  if (!visible) return null;

  const reviewsList = data?.reviews || [];
  const avgRating = data?.averageRating != null ? Number(data.averageRating).toFixed(1) : '4.5';
  const totalCount = data?.totalReviews != null ? data.totalReviews : reviewsList.length;
  const distribution = data?.distribution || { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={{ flex: 1, backgroundColor: 'rgba(19,27,46,0.58)', justifyContent: 'flex-end' }}>
        {/* Tapping outside the sheet closes the modal */}
        <TouchableOpacity
          style={{ flex: 1 }}
          activeOpacity={1}
          onPress={onClose}
        />

        <View
          style={{
            backgroundColor: isDark ? '#191f2f' : 'rgba(250,248,255,0.98)',
            borderTopLeftRadius: 30,
            borderTopRightRadius: 30,
            maxHeight: '95%',
            width: '100%',
            overflow: 'hidden',
            paddingTop: 6,
            elevation: 25,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: -4 },
            shadowOpacity: 0.3,
            shadowRadius: 10,
          }}
        >
          {/* Visual Drag Handle */}
          <View style={{ alignItems: 'center', paddingTop: 6, paddingBottom: 6 }}>
            <View style={{ width: 44, height: 5, borderRadius: 3, backgroundColor: isDark ? '#59627a' : '#C4C5D5' }} />
          </View>

          {/* Header with LARGE, FULLY VISIBLE, UNCLIPPED Close Button */}
          <View
            style={{
              paddingHorizontal: 20,
              paddingTop: 6,
              paddingBottom: 14,
              borderBottomWidth: 1,
              borderBottomColor: isDark ? '#30384d' : '#E2E7FF',
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <View style={{ flex: 1, marginRight: 12 }}>
              <Text
                style={{
                  color: isDark ? '#FFFFFF' : '#131B2E',
                  fontWeight: '800',
                  fontSize: 18,
                  lineHeight: 24,
                }}
                numberOfLines={1}
              >
                {targetName || 'Place Reviews'}
              </Text>
              <Text className="mt-1 text-[9px] font-bold uppercase tracking-wider text-primary-container">
                Google Verified Heritage
              </Text>
              <Text
                style={{
                  color: isDark ? '#AAB3C7' : '#444653',
                  fontSize: 12,
                  marginTop: 2,
                  fontWeight: '500',
                }}
              >
                {city ? `${city} • ` : ''}Verified Google Reviews
              </Text>
            </View>

            {/* THE CLOSE BUTTON - Fully unclipped, prominent, easily tapable */}
            <TouchableOpacity
              onPress={onClose}
              style={{
                width: 38,
                height: 38,
                borderRadius: 19,
                backgroundColor: isDark ? '#374151' : '#E2E8F0',
                justifyContent: 'center',
                alignItems: 'center',
              }}
              hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
              activeOpacity={0.7}
            >
              <Text
                style={{
                  color: isDark ? '#FFFFFF' : '#0F172A',
                  fontWeight: '900',
                  fontSize: 18,
                  textAlign: 'center',
                  lineHeight: 22,
                }}
              >
                ✕
              </Text>
            </TouchableOpacity>
          </View>

          {/* Scrollable Content */}
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 35, paddingTop: 16 }}
          >
            {/* Loading Indicator */}
            {loading && (
              <View className="py-12 items-center justify-center">
                <ActivityIndicator size="large" color="#1E40AF" />
                <Text className="text-gray-500 dark:text-gray-400 text-xs mt-3">Loading verified reviews…</Text>
              </View>
            )}

            {/* Error Message */}
            {!loading && error && (
              <View className="bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-2xl p-4 my-4">
                <Text className="text-red-600 dark:text-red-400 text-xs font-semibold">{error}</Text>
                <TouchableOpacity
                  onPress={() => fetchReviews(targetName)}
                  className="mt-2 bg-red-500 rounded-xl py-1.5 px-3 self-start"
                >
                  <Text className="text-white text-xs font-bold">Try Again</Text>
                </TouchableOpacity>
              </View>
            )}

            {!loading && (
              <>
                {/* Rating Summary Card */}
                <View
                  className="bg-white/85 dark:bg-gray-800 rounded-3xl p-5 mb-4 border border-white/70 dark:border-gray-700"
                  style={{ elevation: isDark ? 0 : 2 }}
                >
                  <View className="flex-row items-center">
                    {/* Big Score Box */}
                    <View className="items-center pr-5 border-r border-gray-200 dark:border-gray-700">
                      <Text className="text-4xl font-extrabold text-on-surface dark:text-white">
                        {avgRating}
                      </Text>
                      <View className="flex-row my-1">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Text
                            key={s}
                            className={`text-sm ${
                              s <= Math.round(Number(avgRating)) ? 'text-amber-500' : 'text-gray-300 dark:text-gray-600'
                            }`}
                          >
                            ★
                          </Text>
                        ))}
                      </View>
                      <Text className="text-gray-500 dark:text-gray-400 text-[10px]">
                        {Number(totalCount || 0).toLocaleString()} {totalCount === 1 ? 'review' : 'reviews'}
                      </Text>
                    </View>

                    {/* Breakdown Bars */}
                    <View className="flex-1 pl-4">
                      {[5, 4, 3, 2, 1].map((starNum) => {
                        const count = distribution[starNum] || 0;
                        const pct = totalCount > 0 ? Math.round((count / totalCount) * 100) : 0;
                        return (
                          <View key={starNum} className="flex-row items-center my-0.5">
                            <Text className="text-gray-500 dark:text-gray-400 text-[10px] w-4 font-bold">
                              {starNum}★
                            </Text>
                            <View className="flex-1 h-2 bg-gray-200 dark:bg-gray-700 rounded-full mx-2 overflow-hidden">
                              <View
                                className="h-full bg-amber-500 rounded-full"
                                style={{ width: `${pct}%` }}
                              />
                            </View>
                            <Text className="text-gray-400 text-[9px] w-6 text-right">
                              {count}
                            </Text>
                          </View>
                        );
                      })}
                    </View>
                  </View>
                </View>

                {/* Add Review Accordion Button */}
                <TouchableOpacity
                  onPress={() => {
                    if (!userEmail) {
                      Alert.alert('Login Required', 'Anonymous reviews are not allowed. Please log in first.');
                      return;
                    }
                    if (!isScheduled) {
                      Alert.alert('Scheduler Required', 'You can only review places added to your scheduler. Please add this place to your scheduler first.');
                      return;
                    }
                    setShowAddReview(!showAddReview);
                  }}
                  className={`rounded-2xl py-3.5 px-4 mb-4 flex-row items-center justify-between ${
                    isScheduled ? 'bg-secondary-container' : 'bg-gray-200 dark:bg-gray-700'
                  }`}
                  activeOpacity={0.8}
                >
                  <Text className={`font-bold text-sm ${isScheduled ? 'text-on-secondary-container' : 'text-gray-500 dark:text-gray-400'}`}>
                    {showAddReview ? '✕ Cancel Writing' : '✍️ Write a Review'}
                  </Text>
                  <Text className={`text-xs ${isScheduled ? 'text-white' : 'text-gray-500'}`}>{showAddReview ? '▲' : '▼'}</Text>
                </TouchableOpacity>

                {/* Add Review Form */}
                {showAddReview && (
                  <View                   className="bg-secondary-fixed/40 dark:bg-gray-800 rounded-2xl p-4 mb-4 border border-secondary-fixed dark:border-gray-700">
                    <Text className="text-gray-900 dark:text-white font-bold text-xs mb-2">
                      Your Rating:
                    </Text>
                    <View className="flex-row mb-3">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <TouchableOpacity
                          key={s}
                          onPress={() => setRating(s)}
                          className="mr-2 p-1"
                        >
                          <Text className={`text-2xl ${s <= rating ? 'text-amber-500' : 'text-gray-300 dark:text-gray-600'}`}>
                            ★
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>

                    <Text className="text-gray-900 dark:text-white font-bold text-xs mb-1">
                      Your Name:
                    </Text>
                    <TextInput
                      value={authorName}
                      onChangeText={setAuthorName}
                      placeholder="e.g. Ruwangi A."
                      placeholderTextColor="#9ca3af"
                      className="bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl px-3 py-2 text-xs text-gray-900 dark:text-white mb-3"
                    />

                    <Text className="text-gray-900 dark:text-white font-bold text-xs mb-1">
                      Your Review:
                    </Text>
                    <TextInput
                      value={reviewText}
                      onChangeText={setReviewText}
                      placeholder="Share your experience at this place..."
                      placeholderTextColor="#9ca3af"
                      multiline
                      numberOfLines={3}
                      className="bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl px-3 py-2 text-xs text-gray-900 dark:text-white mb-3"
                      style={{ textAlignVertical: 'top', minHeight: 70 }}
                    />

                    {/* Hide Face Option */}
                    <TouchableOpacity
                      onPress={() => setHideFace(!hideFace)}
                      className="flex-row items-center mb-3 py-1"
                      activeOpacity={0.7}
                    >
                      <View className={`w-5 h-5 rounded-md mr-2.5 items-center justify-center border ${hideFace ? 'bg-primary-container border-primary-container' : 'bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600'}`}>
                        {hideFace && <Text className="text-white text-xs font-bold">✓</Text>}
                      </View>
                      <View className="flex-1">
                        <Text className="text-gray-900 dark:text-white font-semibold text-xs">
                          Hide my face (don't show profile photo)
                        </Text>
                        <Text className="text-gray-400 text-[10px]">
                          Your name will still appear (no anonymous reviews)
                        </Text>
                      </View>
                    </TouchableOpacity>

                    {/* Add Photos */}
                    <View className="mb-3">
                      <View className="flex-row items-center justify-between mb-2">
                        <Text className="text-gray-900 dark:text-white font-bold text-xs">
                          Photos ({selectedImages.length}/3):
                        </Text>
                        {selectedImages.length < 3 && (
                          <TouchableOpacity
                            onPress={handlePickImages}
                            className="bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 px-3 py-1.5 rounded-xl"
                          >
                            <Text className="text-primary-container text-xs font-bold">+ Add Photos</Text>
                          </TouchableOpacity>
                        )}
                      </View>
                      {selectedImages.length > 0 && (
                        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                          {selectedImages.map((uri, i) => (
                            <View key={i} className="mr-2 relative">
                              <Image source={{ uri }} className="w-16 h-16 rounded-xl bg-gray-200" />
                              <TouchableOpacity
                                onPress={() => setSelectedImages((prev) => prev.filter((_, idx) => idx !== i))}
                                className="absolute -top-1.5 -right-1.5 bg-red-500 w-5 h-5 rounded-full items-center justify-center"
                              >
                                <Text className="text-white text-[10px] font-bold">✕</Text>
                              </TouchableOpacity>
                            </View>
                          ))}
                        </ScrollView>
                      )}
                    </View>

                    <TouchableOpacity
                      onPress={handleAddReview}
                      disabled={submitting}
                      className="bg-primary-container rounded-xl py-3 items-center justify-center"
                      activeOpacity={0.8}
                    >
                      {submitting ? (
                        <ActivityIndicator size="small" color="#ffffff" />
                      ) : (
                        <Text className="text-white text-xs font-bold">Submit Review</Text>
                      )}
                    </TouchableOpacity>
                  </View>
                )}

                {/* Section Title */}
                <View className="flex-row items-center justify-between mb-3">
                  <Text className="text-gray-900 dark:text-white font-bold text-sm">
                    Recent Reviews ({reviewsList.length})
                  </Text>
                  <View className="bg-blue-50 dark:bg-blue-900/30 px-2 py-0.5 rounded-full">
                    <Text className="text-primary-container text-[10px] font-semibold">
                      Google Verified
                    </Text>
                  </View>
                </View>

                {/* Reviews List */}
                {reviewsList.length === 0 ? (
                  <View className="py-6 items-center">
                    <Text className="text-gray-400 text-xs">No reviews found yet. Be the first to add one!</Text>
                  </View>
                ) : (
                  reviewsList.map((rev, idx) => {
                    const stars = Math.max(1, Math.min(5, Math.round(Number(rev.rating) || 5)));
                    const avatarUrl =
                      rev.profile_photo_url ||
                      `https://ui-avatars.com/api/?name=${encodeURIComponent(rev.author_name || 'User')}&background=random`;

                    return (
                      <View
                        key={rev._id || idx}
                        className="bg-white/90 dark:bg-gray-800 border border-white/80 dark:border-gray-700 rounded-2xl p-4 mb-3"
                        style={{ elevation: isDark ? 0 : 2 }}
                      >
                        {/* Author row */}
                        <View className="flex-row items-center justify-between mb-2">
                          <View className="flex-row items-center flex-1 mr-2">
                            {rev.hideFace ? (
                              <View className="w-9 h-9 rounded-full mr-2.5 bg-gray-200 dark:bg-gray-700 items-center justify-center">
                                <Text className="text-base">👤</Text>
                              </View>
                            ) : (
                              <Image
                                source={{ uri: avatarUrl }}
                                className="w-9 h-9 rounded-full mr-2.5 bg-gray-200"
                              />
                            )}
                            <View className="flex-1">
                              <Text
                                className="text-gray-900 dark:text-white font-bold text-xs"
                                numberOfLines={1}
                              >
                                {rev.author_name || 'Traveler'}
                              </Text>
                              <Text className="text-gray-400 text-[10px]">
                                {rev.author_tag ? `${rev.author_tag} • ` : ''}{rev.relative_time_description || 'Recently'}
                              </Text>
                            </View>
                          </View>

                          {/* Star badges */}
                          <View className="flex-row items-center bg-amber-50 dark:bg-amber-950/30 px-2 py-0.5 rounded-lg border border-amber-200 dark:border-amber-800">
                            <Text className="text-amber-500 font-extrabold text-[11px] mr-1">
                              {stars}★
                            </Text>
                          </View>
                        </View>

                        {/* Review text */}
                        <Text className="text-gray-600 dark:text-gray-300 text-xs leading-5">
                          {rev.text}
                        </Text>

                        {/* Review images */}
                        {Array.isArray(rev.images) && rev.images.length > 0 && (
                          <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mt-2.5">
                            {rev.images.map((imgUri, imgIdx) => (
                              <Image
                                key={imgIdx}
                                source={{ uri: imgUri }}
                                className="w-24 h-24 rounded-xl mr-2 bg-gray-200"
                              />
                            ))}
                          </ScrollView>
                        )}

                        {/* Source badge */}
                        <View className="mt-2.5 pt-2 border-t border-gray-50 dark:border-gray-700 flex-row items-center justify-between">
                          <Text className="text-gray-400 text-[10px]">
                            Source: {rev.source || 'Google Reviews'}
                          </Text>
                        </View>
                      </View>
                    );
                  })
                )}

                {/* External Maps Link Option at bottom */}
                <TouchableOpacity
                  onPress={handleOpenMaps}
                  className="mt-2 py-3 px-4 rounded-xl border border-gray-200 dark:border-gray-700 items-center justify-center flex-row"
                  activeOpacity={0.7}
                >
                  <Text className="text-gray-600 dark:text-gray-300 text-xs font-semibold">
                    🗺️ Open in Google Maps App
                  </Text>
                </TouchableOpacity>

                {/* Bottom Close Button */}
                <TouchableOpacity
                  onPress={onClose}
                  style={{
                    marginTop: 10,
                    marginBottom: 10,
                    paddingVertical: 12,
                    borderRadius: 14,
                    backgroundColor: isDark ? '#374151' : '#F1F5F9',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                  activeOpacity={0.7}
                >
                  <Text
                    style={{
                      color: isDark ? '#FFFFFF' : '#0F172A',
                      fontWeight: '700',
                      fontSize: 13,
                    }}
                  >
                    ✕ Close Reviews
                  </Text>
                </TouchableOpacity>
              </>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
