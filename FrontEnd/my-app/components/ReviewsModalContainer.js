import React, { useState, useEffect } from 'react';
import ReviewsModal from './ReviewsModal';
import { registerReviewsModal } from '../utils/reviewUtils';

export default function ReviewsModalContainer() {
  const [modalState, setModalState] = useState({
    visible: false,
    targetName: '',
    city: '',
    targetType: 'Attraction',
    latitude: null,
    longitude: null,
  });

  useEffect(() => {
    const unregister = registerReviewsModal((params) => {
      setModalState({
        visible: true,
        targetName: params.targetName || '',
        city: params.city || '',
        targetType: params.targetType || 'Attraction',
        latitude: params.latitude || null,
        longitude: params.longitude || null,
      });
    });

    return () => {
      unregister();
    };
  }, []);

  const handleClose = () => {
    setModalState((prev) => ({ ...prev, visible: false }));
  };

  return (
    <ReviewsModal
      visible={modalState.visible}
      targetName={modalState.targetName}
      city={modalState.city}
      targetType={modalState.targetType}
      latitude={modalState.latitude}
      longitude={modalState.longitude}
      onClose={handleClose}
    />
  );
}
