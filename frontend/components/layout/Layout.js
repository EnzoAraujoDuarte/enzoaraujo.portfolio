'use client';

import Header from './Header';
import Footer from './Footer';
import GrainOverlay from './GrainOverlay';
import MobileTabBar from './MobileTabBar';

export default function Layout({ children }) {
  return (
    // The bottom padding keeps the footer clear of the fixed tab bar on a phone.
    <div className="flex flex-col min-h-screen bg-ink pb-[calc(3.5rem_+_env(safe-area-inset-bottom))] tablet:pb-0">
      <Header />
      <main className="flex-grow">
        {children}
      </main>
      <Footer />
      <MobileTabBar />
      <GrainOverlay />
    </div>
  );
}
