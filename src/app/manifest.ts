import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'FridgeGenie',
    short_name: 'FridgeGenie',
    description: 'Take a photo of your fridge and get dinner recipes that fit your household.',
    start_url: '/',
    display: 'standalone',
    background_color: '#FBF5EC',
    theme_color: '#FBF5EC',
    icons: [
      { src: '/icons/192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
