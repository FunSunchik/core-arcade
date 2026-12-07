"use client";

import { StoreProvider, useStore } from "@/lib/store";
import Header from "./Header";
import Hero from "./Hero";
import Catalog from "./Catalog";
import GamePageHost from "./GamePage";
import { AdminBar, GameFormModal } from "./Admin";
import { AdminLoginModal, AuthModal, EmailSettingsModal, ProfileModal, SupportModal } from "./Modals";
import { Footer, PlayingWidget, Toasts } from "./Chrome";
import { BundlesView, FeedbackView, LibraryView, TimelineView } from "./Sections";
import { SplashScreen } from "./Arkie";

function Shell() {
  const { view, ready } = useStore();
  return (
    <>
      <SplashScreen />
      <Header />
      <AdminBar />
      <main>
        {view === "store" && (
          <>
            <Hero />
            {ready && <Catalog />}
          </>
        )}
        {ready && view === "library" && <LibraryView />}
        {ready && view === "timeline" && <TimelineView />}
        {ready && view === "bundles" && <BundlesView />}
        {ready && view === "feedback" && <FeedbackView />}
      </main>
      <Footer />
      <GamePageHost />
      <AuthModal />
      <ProfileModal />
      <AdminLoginModal />
      <EmailSettingsModal />
      <SupportModal />
      <GameFormModal />
      <PlayingWidget />
      <Toasts />
    </>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  );
}