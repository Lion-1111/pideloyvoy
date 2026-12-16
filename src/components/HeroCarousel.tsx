import { useState, useEffect } from "react";

const DEFAULT_HERO_IMAGES = [
  "/burrito 1.jpg",
  "/burrito 2.jpg",
  "/torta 1.jpg",
  "/torta 2.jpg",
  "/tacos 1.jpg",
];

export function HeroCarousel({ images }: { images?: string[] }) {
  const HERO_IMAGES = images && images.length > 0 ? images : DEFAULT_HERO_IMAGES;
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    if (HERO_IMAGES.length <= 1) return;
    const timer = setInterval(() => {
      setCurrent((c) => (c + 1) % HERO_IMAGES.length);
    }, 2800);
    return () => clearInterval(timer);
  }, [HERO_IMAGES.length]);

  return (
    <div className="absolute inset-0 bg-carb z-0 overflow-hidden">
      {HERO_IMAGES.map((src, i) => (
        <img
          key={src}
          src={src}
          alt={`Especialidad El Patrón ${i + 1}`}
          style={{ transition: "opacity 0.9s ease-in-out, transform 8s ease-out" }}
          className={`absolute inset-0 w-full h-full object-cover origin-center ${
            i === current ? "opacity-100 scale-105" : "opacity-0 scale-100 pointer-events-none"
          }`}
        />
      ))}
    </div>
  );
}

