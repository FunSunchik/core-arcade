"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { StoreProvider, useStore } from "@/lib/store";
import { play8BitSound } from "@/lib/sfx";
import Header from "./Header";
import Hero from "./Hero";
import Catalog from "./Catalog";
import GamePageHost from "./GamePage";
import { AdminBar, GameFormModal } from "./Admin";
import {
  AdminLoginModal,
  AdventCalendarModal,
  AuthModal,
  CartModal,
  EmailSettingsModal,
  FramesModal,
  MenuDecorModal,
  NewsModal,
  ProfileModal,
  ReceiptModal,
  SearchModal,
  SettingsModal,
  SupportModal,
  WardrobeModal,
} from "./Modals";
import { Footer, PlayingWidget, Toasts } from "./Chrome";
import { BundlesView, FeedbackView, LibraryView } from "./Sections";
import { ArkieJokeWidget, SplashScreen } from "./Arkie";

interface Flake {
  id: number;
  left: number;
  size: number;
  duration: number;
  delay: number;
  char: string;
}

function SnowLayer() {
  const { settings } = useStore();
  const [flakes, setFlakes] = useState<Flake[]>([]);

  useEffect(() => {
    if (!settings.snowEnabled) { setFlakes([]); return; }
    setFlakes(Array.from({ length: 50 }, (_, i) => ({
      id: i, left: Math.random() * 100, size: 10 + Math.random() * 18,
      duration: 8 + Math.random() * 14, delay: Math.random() * 15,
      char: ["❄", "❅", "❆", "✻"][Math.floor(Math.random() * 4)],
    })));
  }, [settings.snowEnabled]);

  if (!flakes.length) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[35] overflow-hidden">
      {flakes.map((f) => (
        <span key={f.id} className="snowflake" style={{ "--x": `${f.left}%`, "--size": `${f.size}px`, "--duration": `${f.duration}s`, "--delay": `${f.delay}s` } as React.CSSProperties}>{f.char}</span>
      ))}
    </div>
  );
}

function StickersLayer() {
  const { currentUser, stickers, moveSticker, removeSticker, playSound } = useStore();
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);
  const placed = currentUser?.inventory?.placedStickers ?? [];

  useEffect(() => {
    if (!draggingId) return;
    function onMove(e: MouseEvent) {
      const x = (e.clientX / window.innerWidth) * 100;
      const y = (e.clientY / window.innerHeight) * 100;
      moveSticker(draggingId, Math.max(0, Math.min(100, x)), Math.max(0, Math.min(100, y)));
    }
    function onUp(e: MouseEvent) {
      const start = dragStartRef.current;
      const moved = start && (Math.abs(e.clientX - start.x) > 4 || Math.abs(e.clientY - start.y) > 4);
      setDraggingId(null);
      dragStartRef.current = null;
      if (!moved) {
        if (confirm("Удалить этот стикер с экрана?")) { removeSticker(draggingId); playSound("click"); }
      }
    }
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => { window.removeEventListener("mousemove", onMove); window.removeEventListener("mouseup", onUp); };
  }, [draggingId, moveSticker, removeSticker, playSound]);

  if (!placed.length) return null;

  function handleMouseDown(e: React.MouseEvent, stickerId: string) {
    e.preventDefault(); e.stopPropagation();
    dragStartRef.current = { x: e.clientX, y: e.clientY };
    setDraggingId(stickerId);
  }

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[36] overflow-hidden">
      {placed.map((p) => {
        const s = stickers.find((x) => x.id === p.stickerId);
        if (!s) return null;
        const isImg = s.url.startsWith("data:") || s.url.startsWith("http");
        return (
          <div key={p.stickerId} onMouseDown={(e) => handleMouseDown(e, p.stickerId)} className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 cursor-grab select-none text-4xl transition-transform hover:scale-110 active:cursor-grabbing active:scale-95" style={{ left: `${p.x}%`, top: `${p.y}%` }} title="Перетащите, чтобы переместить. Клик без движения — удалить.">
            {isImg ? <img src={s.url} alt={s.name} className="h-12 w-12 object-contain" draggable={false} /> : <span>{s.url}</span>}
          </div>
        );
      })}
    </div>
  );
}

function Shell() {
  const { view, ready, isAdmin, currentUser, backgrounds } = useStore();

  useEffect(() => {
    function handleGlobalButtonClick(e: MouseEvent) {
      const target = e.target as HTMLElement | null;
      if (target?.closest("button, [role='button']")) play8BitSound("click");
    }
    document.addEventListener("click", handleGlobalButtonClick, true);
    return () => document.removeEventListener("click", handleGlobalButtonClick, true);
  }, []);

  const equippedBg = useMemo(() => {
    const id = currentUser?.inventory?.equippedBackground;
    if (!id || id === "default") return null;
    return backgrounds.find((b) => b.id === id);
  }, [currentUser, backgrounds]);

  const rootStyle: React.CSSProperties = equippedBg?.url ? { backgroundImage: `url(${equippedBg.url})`, backgroundSize: "cover", backgroundPosition: "center", backgroundAttachment: "fixed" } : {};

  return (
    <div className="relative min-h-screen landscape:pl-[74px] lg:landscape:pl-0" style={rootStyle}>
      {equippedBg?.url && <div className="pointer-events-none fixed inset-0 z-0 bg-[#0b132b]/55 backdrop-blur-[1px]" />}
      <div className="relative z-10">
        <SplashScreen />
        <Header />
        {isAdmin && <AdminBar />}
        <main>
          {view === "store" && (<><Hero />{ready && <Catalog />}</>)}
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
        <AdventCalendarModal />
        <WardrobeModal />
        <MenuDecorModal />
        <FramesModal />
      </div>
      <SnowLayer />
      <StickersLayer />
    </div>
  );
}

export default function App() {
  return <StoreProvider><Shell /></StoreProvider>;
}