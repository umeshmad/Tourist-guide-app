import React, { useState } from 'react';
import { Image, View } from 'react-native';

export default function ImageWithFallback({
    source,
    className,
    style,
    accessibilityLabel,
    ...imageProps
}) {
    const uri = source?.uri;
    const [failedUri, setFailedUri] = useState(null);

    if (!uri || failedUri === uri) {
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
            source={{ uri }}
            onError={(event) => {
                console.warn('Failed to load remote image:', event.nativeEvent?.error);
                setFailedUri(uri);
            }}
        />
    );
}
