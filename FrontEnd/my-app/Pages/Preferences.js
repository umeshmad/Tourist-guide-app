import React, { useState } from 'react';
import '../global.css';
import { View, Text, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import BASE_URL from '../../../BackEnd/config.js';
import ScenicBackground from '../components/ScenicBackground';
import { COLORS, SHADOWS, STITCH_IMAGES } from '../constants/theme';

export default function Preferences({ route, navigation }) {
    const { registrationData = {}, isEditMode = false, email: editEmail = '' } = route.params || {};

    // Preference States
    const [travelStyle, setTravelStyle] = useState('');
    const [accommodation, setAccommodation] = useState('');
    const [environment, setEnvironment] = useState('');
    const [pace, setPace] = useState('');
    const [dietary, setDietary] = useState('');
    const [activities, setActivities] = useState([]);
    
    // Wizard Step State
    const [currentStep, setCurrentStep] = useState(1);

    // Questions Data (Emojis removed)
    const travelStyles = [
        { id: 'relaxation', label: 'Relaxation & Leisure', description: 'Beaches, resorts, wellness, and slow breaks' },
        { id: 'adventure', label: 'Adventure & Thrills', description: 'Hiking, water sports, and outdoor activities' },
        { id: 'culture', label: 'Culture & History', description: 'Temples, heritage sites, arts, and monuments' },
        { id: 'nature', label: 'Nature & Wildlife', description: 'Scenic parks, reserves, safaris, and ecotourism' },
    ];

    const accommodations = [
        { id: 'luxury', label: 'Luxury Hotels & Resorts', description: 'Premium stays with premium amenities' },
        { id: 'boutique', label: 'Boutique & Heritage Stays', description: 'Unique, local-themed charming properties' },
        { id: 'eco', label: 'Eco Lodges & Homestays', description: 'Nature-aligned, sustainable rustic stays' },
        { id: 'hostel', label: 'Hostels & Shared Guesthouses', description: 'Social, budget-friendly backpacker spots' },
    ];

    const environments = [
        { id: 'mountains', label: 'Mountains & Highlands', description: 'Chilly winds, tea plantations, and scenic peaks' },
        { id: 'coastal', label: 'Beaches & Coastal Towns', description: 'Golden sands, ocean breezes, and surf points' },
        { id: 'historic', label: 'Ancient & Historic Cities', description: 'Ruins, old fortresses, and cultural centers' },
        { id: 'forest', label: 'Rain Forests & National Parks', description: 'Lush green woods and wildlife trails' },
    ];

    const paces = [
        { id: 'slow', label: 'Slow & Relaxed', description: 'Taking time to soak in one location per day' },
        { id: 'moderate', label: 'Balanced', description: 'Moderate schedule covering key sights smoothly' },
        { id: 'fast', label: 'Fast-paced', description: 'Action-packed schedules seeing as much as possible' },
    ];

    const dietaryOptions = [
        { id: 'none', label: 'All Cuisines', description: 'No restrictions, eager to try local foods' },
        { id: 'veg', label: 'Vegetarian / Vegan', description: 'Plant-based options and clean green cafes' },
        { id: 'local', label: 'Local & Street Food', description: 'Authentic street eats, hoppers, kottu & local bites' },
        { id: 'seafood', label: 'Seafood Fanatic', description: 'Ocean fresh fish, prawns, and coastal dishes' },
    ];

    const activityList = [
        { id: 'hiking', label: 'Hiking & Trekking' },
        { id: 'beaches', label: 'Water Sports & Beaches' },
        { id: 'sightseeing', label: 'Sightseeing & Museums' },
        { id: 'foodie', label: 'Local Food & Dining' },
        { id: 'wildlife', label: 'Wildlife Safaris' },
        { id: 'nightlife', label: 'Music & Nightlife' },
    ];

    const toggleActivity = (id) => {
        if (activities.includes(id)) {
            setActivities(activities.filter(a => a !== id));
        } else {
            setActivities([...activities, id]);
        }
    };

    const isStepValid = () => {
        switch (currentStep) {
            case 1: return travelStyle !== '';
            case 2: return accommodation !== '';
            case 3: return environment !== '';
            case 4: return pace !== '';
            case 5: return dietary !== '';
            case 6: return activities.length > 0;
            default: return false;
        }
    };

    const handleNext = () => {
        if (!isStepValid()) {
            Alert.alert("Selection Required", "Please choose an option to proceed.");
            return;
        }
        if (currentStep < 6) {
            setCurrentStep(currentStep + 1);
        } else {
            handleFinish();
        }
    };

    const handleBack = () => {
        if (currentStep > 1) {
            setCurrentStep(currentStep - 1);
        }
    };

    const handleFinish = async () => {
        const userEmail = isEditMode ? editEmail : registrationData.email;
        const completeProfile = {
            ...registrationData,
            preferences: {
                travelStyle,
                accommodation,
                environment,
                pace,
                dietary,
                activities
            }
        };

        try{
            const response=await fetch(`${BASE_URL}/auth/preferances`,{
                method:"POST",
                headers:{"Content-Type":"application/json"},
                body:JSON.stringify({
                    email: userEmail,
                    preferences: completeProfile.preferences
                })
            });
            const data=await response.json();
            if(!response.ok){
                Alert.alert("Error", data.error);
                return;
            }
            if (isEditMode) {
                Alert.alert("Success", "Preferences updated successfully!");
                navigation.goBack();
            } else {
                navigation.navigate("Home");
            }
        }catch(err){
            Alert.alert("Error", "Could not save preferences");
        }
    };

    const getStepDetails = () => {
        switch (currentStep) {
            case 1:
                return {
                    title: "What is your primary travel style?",
                    subtitle: "Select the option that best describes your trip goals.",
                    data: travelStyles,
                    selectedId: travelStyle,
                    onSelect: setTravelStyle,
                };
            case 2:
                return {
                    title: "Preferred accommodation style?",
                    subtitle: "Choose your favorite type of lodging.",
                    data: accommodations,
                    selectedId: accommodation,
                    onSelect: setAccommodation,
                };
            case 3:
                return {
                    title: "Which environment do you enjoy?",
                    subtitle: "Pick the landscape you would love to explore.",
                    data: environments,
                    selectedId: environment,
                    onSelect: setEnvironment,
                };
            case 4:
                return {
                    title: "What is your travel pace?",
                    subtitle: "Tell us how active or relaxed you want your schedule.",
                    data: paces,
                    selectedId: pace,
                    onSelect: setPace,
                };
            case 5:
                return {
                    title: "Any dietary preferences?",
                    subtitle: "Help us find matching restaurants for you.",
                    data: dietaryOptions,
                    selectedId: dietary,
                    onSelect: setDietary,
                };
            default:
                return null;
        }
    };

    const stepDetails = getStepDetails();

    return (
        <SafeAreaProvider>
            <SafeAreaView className="flex-1 bg-[#faf8ff]" edges={['top', 'left', 'right']}>
                <ScenicBackground source={STITCH_IMAGES.highlandsTea} />

                {/* Frosted Header Profile Setup Indicator */}
                <View
                    style={{
                        paddingHorizontal: 20,
                        paddingTop: 18,
                        paddingBottom: 14,
                        backgroundColor: 'rgba(255, 255, 255, 0.86)',
                        borderBottomWidth: 1,
                        borderBottomColor: 'rgba(255, 255, 255, 0.7)',
                    }}
                >
                    <View className="flex-row justify-between items-center mb-2.5">
                        <Text style={{ color: COLORS.primaryContainer, fontWeight: '700', fontSize: 11, letterSpacing: 1.2, textTransform: 'uppercase' }}>
                            Voyage Ceylon • Step {currentStep} of 6
                        </Text>
                        <Text style={{ color: COLORS.outline, fontSize: 12, fontWeight: '600' }}>
                            {Math.round((currentStep / 6) * 100)}% Complete
                        </Text>
                    </View>
                    <View style={{ height: 8, width: '100%', backgroundColor: COLORS.surfaceContainerHigh, borderRadius: 9999, overflow: 'hidden' }}>
                        <View
                            style={{
                                height: '100%',
                                backgroundColor: COLORS.primaryContainer,
                                borderRadius: 9999,
                                width: `${(currentStep / 6) * 100}%`,
                            }}
                        />
                    </View>
                </View>

                <ScrollView
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={{ paddingBottom: 110, paddingHorizontal: 20, paddingTop: 22 }}
                    className="flex-1"
                >
                    <View className="mb-6">
                        <Text style={{ fontSize: 24, fontWeight: '800', color: COLORS.onSurface, letterSpacing: -0.4 }}>
                            {currentStep === 6 ? 'Select specific activities' : stepDetails?.title}
                        </Text>
                        <Text style={{ color: COLORS.onSurfaceVariant, fontSize: 14, marginTop: 6, fontWeight: '500' }}>
                            {currentStep === 6 ? 'Choose multiple options that match your interests.' : stepDetails?.subtitle}
                        </Text>
                    </View>

                    {currentStep < 6 && stepDetails && (
                        <View style={{ gap: 12 }}>
                            {stepDetails.data.map((item) => {
                                const selected = stepDetails.selectedId === item.id;
                                return (
                                    <TouchableOpacity
                                        key={item.id}
                                        onPress={() => stepDetails.onSelect(item.id)}
                                        activeOpacity={0.8}
                                        style={[
                                            {
                                                padding: 18,
                                                borderRadius: 18,
                                                borderWidth: 1.5,
                                                borderColor: selected ? COLORS.primaryContainer : 'rgba(255,255,255,0.85)',
                                                backgroundColor: selected ? 'rgba(221, 225, 255, 0.92)' : 'rgba(255, 255, 255, 0.88)',
                                                flexDirection: 'row',
                                                alignItems: 'center',
                                            },
                                            SHADOWS.subtle,
                                        ]}
                                    >
                                        <View className="flex-1 pr-3">
                                            <Text
                                                style={{
                                                    fontWeight: '700',
                                                    fontSize: 15,
                                                    color: selected ? COLORS.primary : COLORS.onSurface,
                                                }}
                                            >
                                                {item.label}
                                            </Text>
                                            <Text style={{ color: COLORS.onSurfaceVariant, fontSize: 12, marginTop: 4 }}>
                                                {item.description}
                                            </Text>
                                        </View>
                                        <View
                                            style={{
                                                width: 24,
                                                height: 24,
                                                borderRadius: 12,
                                                borderWidth: 2,
                                                borderColor: selected ? COLORS.primaryContainer : COLORS.outlineVariant,
                                                backgroundColor: selected ? COLORS.primaryContainer : 'transparent',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                            }}
                                        >
                                            {selected && <MaterialIcons name="check" size={14} color="#ffffff" />}
                                        </View>
                                    </TouchableOpacity>
                                );
                            })}
                        </View>
                    )}

                    {currentStep === 6 && (
                        <View className="flex-row flex-wrap justify-between">
                            {activityList.map((item) => {
                                const selected = activities.includes(item.id);
                                return (
                                    <TouchableOpacity
                                        key={item.id}
                                        onPress={() => toggleActivity(item.id)}
                                        activeOpacity={0.8}
                                        style={[
                                            {
                                                width: '48%',
                                                padding: 16,
                                                borderRadius: 18,
                                                borderWidth: 1.5,
                                                borderColor: selected ? COLORS.primaryContainer : 'rgba(255,255,255,0.85)',
                                                backgroundColor: selected ? COLORS.primaryContainer : 'rgba(255,255,255,0.88)',
                                                marginBottom: 14,
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                minHeight: 96,
                                            },
                                            SHADOWS.subtle,
                                        ]}
                                    >
                                        <Text
                                            style={{
                                                fontSize: 14,
                                                fontWeight: '700',
                                                textAlign: 'center',
                                                color: selected ? '#ffffff' : COLORS.onSurface,
                                            }}
                                        >
                                            {item.label}
                                        </Text>
                                        <View
                                            style={{
                                                width: 20,
                                                height: 20,
                                                borderRadius: 6,
                                                borderWidth: 1.5,
                                                borderColor: selected ? '#ffffff' : COLORS.outlineVariant,
                                                backgroundColor: selected ? '#ffffff' : 'transparent',
                                                marginTop: 10,
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                            }}
                                        >
                                            {selected && <MaterialIcons name="check" size={14} color={COLORS.primaryContainer} />}
                                        </View>
                                    </TouchableOpacity>
                                );
                            })}
                        </View>
                    )}
                </ScrollView>

                {/* Bottom Navigation Buttons */}
                <View
                    style={{
                        position: 'absolute',
                        bottom: 0,
                        left: 0,
                        right: 0,
                        padding: 20,
                        backgroundColor: 'rgba(255,255,255,0.92)',
                        borderTopWidth: 1,
                        borderTopColor: 'rgba(255,255,255,0.8)',
                        flexDirection: 'row',
                        alignItems: 'center',
                    }}
                >
                    <TouchableOpacity
                        onPress={() => (currentStep > 1 ? handleBack() : navigation.goBack())}
                        activeOpacity={0.8}
                        style={{
                            backgroundColor: COLORS.surfaceContainer,
                            borderRadius: 9999,
                            height: 50,
                            alignItems: 'center',
                            justifyContent: 'center',
                            flex: 1,
                            marginRight: 12,
                        }}
                    >
                        <Text style={{ color: COLORS.onSurfaceVariant, fontSize: 14, fontWeight: '700' }}>
                            {currentStep > 1 ? 'Back' : 'Cancel'}
                        </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        onPress={handleNext}
                        activeOpacity={0.85}
                        disabled={!isStepValid()}
                        style={[
                            {
                                borderRadius: 9999,
                                height: 50,
                                alignItems: 'center',
                                justifyContent: 'center',
                                flex: 2,
                                backgroundColor: isStepValid() ? COLORS.primaryContainer : COLORS.primaryFixedDim,
                                flexDirection: 'row',
                                gap: 6,
                            },
                            isStepValid() ? SHADOWS.floating : {},
                        ]}
                    >
                        <Text style={{ color: '#ffffff', fontSize: 15, fontWeight: '700' }}>
                            {currentStep === 6 ? (isEditMode ? 'Save Preferences' : 'Complete Setup') : 'Next Question'}
                        </Text>
                        <MaterialIcons name="arrow-forward" size={18} color="#ffffff" />
                    </TouchableOpacity>
                </View>
            </SafeAreaView>
        </SafeAreaProvider>
    );
}
