'use client';

import dynamic from 'next/dynamic';
import LoadingScreen from '@/components/ui/LoadingScreen';
import HUD from '@/components/ui/HUD';
import Minimap from '@/components/ui/Minimap';
import BookInfoPanel from '@/components/ui/BookInfoPanel';
import MobileControls from '@/components/ui/MobileControls';

const Scene = dynamic(() => import('@/components/three/Scene'), {
  ssr: false,
});

export default function GalleryPage() {
  return (
    <main className="w-screen h-screen overflow-hidden" style={{ background: '#060504' }}>
      <LoadingScreen />
      <Scene />
      <HUD />
      <Minimap />
      <BookInfoPanel />
      <MobileControls />
    </main>
  );
}
