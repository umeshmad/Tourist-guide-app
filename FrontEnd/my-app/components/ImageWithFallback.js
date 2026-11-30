import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Image, View, ActivityIndicator } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import BASE_URL from '../../../BackEnd/config.js';

const RETRY_DELAYS = [1500];
const MAX_RETRIES = RETRY_DELAYS.length;
/** Timeout (ms) before we give up and treat the image as failed */
const LOAD_TIMEOUT_MS = 10000;
const warnedUris = new Set();

function cleanUri(raw) {
    if (typeof raw !== 'string') return '';
    const t = raw.trim().replace(/^["']|["']$/g, '');
    return t.startsWith('//') ? `https:${t}` : t;
}

export default function ImageWithFallback({
    source,
    className,
    style,
    accessibilityLabel,
    ...imageProps
}) {
    const sourceUri = cleanUri(source?.uri);
    const uri = sourceUri.startsWith('https://res.cloudinary.com/')
        ? `${BASE_URL}/image-proxy?url=${encodeURIComponent(sourceUri)}`
        : sourceUri;
    const invalid = !uri || uri === 'null' || uri === 'undefined';

    const [retryCount, setRetryCount] = useState(0);
    const [loading, setLoading] = useState(!invalid);
    const [failed, setFailed] = useState(false);
    const retryTimer = useRef(null);
    const timeoutTimer = useRef(null);
    const mounted = useRef(true);

    const clearTimers = () => {
        if (retryTimer.current) clearTimeout(retryTimer.current);
        if (timeoutTimer.current) clearTimeout(timeoutTimer.current);
    };

    useEffect(() => {
        mounted.current = true;
        setRetryCount(0);
        setLoading(!invalid);
        setFailed(false);
        return () => {
            mounted.current = false;
            clearTimers();
        };
    }, [uri]);

    const handleError = useCallback((event) => {
        if (!mounted.current) return;
        clearTimers();
        if (retryCount < MAX_RETRIES) {
            retryTimer.current = setTimeout(() => {
                if (mounted.current) {
                    setRetryCount(c => c + 1);
                    setLoading(true);
                }
            }, RETRY_DELAYS[retryCount]);
        } else {
            if (!warnedUris.has(uri)) {
                warnedUris.add(uri);
                console.warn('[ImageWithFallback] Failed to load image:', uri, event?.nativeEvent?.error);
            }
            setFailed(true);
            setLoading(false);
        }
    }, [retryCount, uri]);

    const handleLoadStart = useCallback(() => {
        if (!mounted.current) return;
        setLoading(true);
        // Start a timeout — if the image hasn't loaded in LOAD_TIMEOUT_MS, treat as error
        if (timeoutTimer.current) clearTimeout(timeoutTimer.current);
        timeoutTimer.current = setTimeout(() => {
            if (mounted.current && loading) {
                handleError({ nativeEvent: { error: 'timeout' } });
            }
        }, LOAD_TIMEOUT_MS);
    }, [loading, handleError]);

    const handleLoad = useCallback(() => {
        if (!mounted.current) return;
        clearTimers();
        setLoading(false);
        setFailed(false);
    }, []);

    const handleLoadEnd = useCallback(() => {
        if (!mounted.current) return;
        clearTimers();
        setLoading(false);
    }, []);

    // Grey box for permanently failed or invalid URI
    if (invalid || failed) {
        return (
            <View
                className={className}
                style={[style, { backgroundColor: '#D1D5DB', justifyContent: 'center', alignItems: 'center', overflow: 'hidden' }]}
                accessibilityRole="image"
                accessibilityLabel={accessibilityLabel || 'Image unavailable'}
            >
                <MaterialIcons name="image-not-supported" size={28} color="#9CA3AF" />
            </View>
        );
    }

    // On retries add cache-bust so Android makes a fresh request
    const src = retryCount > 0
        ? `${uri}${uri.includes('?') ? '&' : '?'}_r=${retryCount}`
        : uri;

    return (
        <View
            className={className}
            style={[style, { overflow: 'hidden', backgroundColor: '#E2E8F0' }]}
            accessibilityRole="image"
            accessibilityLabel={accessibilityLabel}
        >
            {/* Spinner shown while image is loading */}
            {loading && (
                <View
                    style={{
                        position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
                        justifyContent: 'center', alignItems: 'center',
                        zIndex: 1,
                    }}
                    pointerEvents="none"
                >
                    <ActivityIndicator size="small" color="#9CA3AF" />
                </View>
            )}

            <Image
                {...imageProps}
                className={undefined}
                style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }}
                resizeMethod={imageProps.resizeMethod || 'resize'}
                source={{ uri: src }}
                key={src}
                onLoadStart={handleLoadStart}
                onLoad={handleLoad}
                onLoadEnd={handleLoadEnd}
                onError={handleError}
            />
        </View>
    );
}
