import React, { useState } from 'react';
import { Image, View } from 'react-native';

export default function ImageWithFallback({
    source,
    className,
    style,
    accessibilityLabel,
    ...imageProps
}) {
    const rawUri = source?.uri;
    const trimmedUri = typeof rawUri === 'string'
        ? rawUri.trim().replace(/^["']|["']$/g, '')
        : '';
    const uri = trimmedUri.startsWith('//') ? `https:${trimmedUri}` : trimmedUri;
    const [retryState, setRetryState] = useState({ uri: null, count: 0 });
    const retryCount = retryState.uri === uri ? retryState.count : 0;
    const maxRetries = 2;

    if (!uri || uri === 'null' || uri === 'undefined' || retryCount > maxRetries) {
        return (
            <View
                className={className}
                style={[style, { backgroundColor: '#e5e7eb' }]}
                accessibilityRole="image"
                accessibilityLabel={accessibilityLabel || 'Image unavailable'}
            />
        );
    }

    return (
        <Image
            {...imageProps}
            className={className}
            style={style}
            resizeMethod={imageProps.resizeMethod || 'resize'}
            source={{ uri }}
            key={`${uri}:${retryCount}`}
            onError={(event) => {
                if (retryCount >= maxRetries) {
                    console.warn('Failed to load remote image:', event.nativeEvent?.error);
                }
                setRetryState((previous) => ({
                    uri,
                    count: previous.uri === uri ? previous.count + 1 : 1,
                }));
            }}
        />
    );
}
