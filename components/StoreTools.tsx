'use client';

import { useEffect } from 'react';

export default function StoreTools() {
  useEffect(() => {
    if (document.getElementById('sim-one-store-script')) return;

    const navigation = document.createElement('script');
    navigation.src = '/brand/navigation.js?v=navigation49';
    document.head.appendChild(navigation);

    const store = document.createElement('script');
    store.id = 'sim-one-store-script';
    store.type = 'module';
    store.src = '/store/store-catalogue.js?v=cart-count';
    document.head.appendChild(store);
  }, []);

  return null;
}
