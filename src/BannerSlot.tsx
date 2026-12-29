"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { Pause, Play } from "lucide-react";
import type { Slide } from "./banner";
import css from "./BannerSlot.module.scss";
export default function BannerSlot({
  slides,
  slot,
  children,
}: {
  slides: Slide[];
  slot: string;
  children: ReactNode;
}) {
  const list = slides.filter((b) => b.slot === slot);
  const [index, set] = useState(0);
  const [paused, pause] = useState(true);
  const video = useRef<HTMLVideoElement>(null);
  const i = index % list.length;
  const item = list[i];
  const count = list.length;
  useEffect(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => pause(motion.matches);
    sync();
    motion.addEventListener("change", sync);
    return () => motion.removeEventListener("change", sync);
  }, []);
  useEffect(() => {
    const el = video.current;
    if (paused) el?.pause();
    else if (el) void el.play().catch(() => {});
    if (paused || count < 2) return;
    const timer = setInterval(() => {
      if (!document.hidden && !document.querySelector("dialog[open]"))
        set((n) => (n + 1) % count);
    }, item.seconds * 1000);
    return () => clearInterval(timer);
  }, [item, count, paused]);
  if (!item) return children;
  const isVideo = item.mime.startsWith("video/");
  const src = "/api/banner/" + item.id;
  const media = isVideo ? (
    <video
      ref={video}
      key={src}
      aria-label={item.title}
      muted
      playsInline
      loop
      preload="metadata"
      src={src}
    />
  ) : (
    <Image unoptimized loading="lazy" src={src} alt={item.title} fill />
  );
  return (
    <section
      className={(slot === "inicio" ? "hero " : "promo ") + css.slot}
      data-slot={slot}
      aria-label={slot === "inicio" ? "Destaques" : "Ofertas"}
    >
      {item.href ? (
        <Link key={src} href={item.href} aria-label={item.title}>
          {media}
        </Link>
      ) : (
        media
      )}
      {(count > 1 || isVideo) && (
        <button
          className="rotation"
          aria-label={paused ? "Reproduzir destaques" : "Pausar destaques"}
          onClick={() => pause(!paused)}
        >
          {paused ? <Play size={14} /> : <Pause size={14} />}
        </button>
      )}
      {count > 1 && (
        <div className="dots">
          {list.map((b, n) => (
            <button
              key={b.id}
              aria-label={"Banner " + (n + 1)}
              aria-pressed={n === i}
              onClick={() => set(n)}
            />
          ))}
        </div>
      )}
    </section>
  );
}
