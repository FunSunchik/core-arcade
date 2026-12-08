"use client";

import { useEffect } from "react";
import { StoreProvider, useStore } from "@/lib/store";
import { play8BitSound } from "@/lib/sfx";
import Header from "./Header";
import Hero from "./Hero";
import Catalog from "./Catalog";
import GamePageHost from "./GamePage";
import { AdminBar, GameFormModal } from "./Admin";
import {
  AdminLoginModal,
  AuthModal,
  CartModal,
  EmailSettingsModal,
  NewsModal,
  ProfileModal,
  ReceiptModal,
  SearchModal,
  SettingsModal,
  SupportModal,
} from "./Modals";
import { Footer, PlayingWidget, Toasts } from "./Chrome";
import { BundlesView, FeedbackView, LibraryView } from "./Sections";
import { ArkieJokeWidget, SplashScreen } from "./Arkie";

function Shell() {
  const { view, ready, isAdmin } = useStore();

  useEffect(() => {
    function handleGlobalButtonClick(e: MouseEvent) {
      const target = e.target as HTMLElement | null;
      if (target?.closest("button, [role='button']")) {
        play8BitSound("click");
      }
    }
    document.addEventListener("click", handleGlobalButtonClick, true);
    return () => document.removeEventListener("click", handleGlobalButtonClick, true);
  }, []);

  return (
    <div className="min-h-screen landscape:pl-[74px] lg:landscape:pl-0">
      <SplashScreen />
      <Header />
      {isAdmin && <AdminBar />}
      <main>
        {view === "store" && (
          <>
            <Hero />
            {ready && <Catalog />}
          </>
        )}
        {ready && view === "library" && <LibraryView />}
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
      <CartModal />
      <ReceiptModal />
      <SettingsModal />
      <SearchModal />
      <NewsModal />
      <PlayingWidget />
      <ArkieJokeWidget />
      <Toasts />
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  );
}
