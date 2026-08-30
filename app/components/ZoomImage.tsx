"use client";

import { useRef, useState } from "react";

type Props = {
  src: string;
  alt: string;
  className?: string;
};

export default function ZoomImage({ src, alt, className = "" }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ x: 50, y: 50 });
  const [zoom, setZoom] = useState(false);

  function handleMove(e: React.MouseEvent<HTMLDivElement>) {
    const box = ref.current?.getBoundingClientRect();
    if (!box) return;
    setPos({
      x: ((e.clientX - box.left) / box.width) * 100,
      y: ((e.clientY - box.top) / box.height) * 100,
    });
  }

  return (
    <div
      ref={ref}
      role="img"
      aria-label={alt}
      onMouseEnter={() => setZoom(true)}
      onMouseLeave={() => setZoom(false)}
      onMouseMove={handleMove}
      className={`bg-no-repeat transition-[background-size] duration-200 ${zoom ? "cursor-zoom-in" : ""} ${className}`}
      style={{
        backgroundImage: `url(${src})`,
        backgroundSize: zoom ? "230%" : "cover",
        backgroundPosition: `${pos.x}% ${pos.y}%`,
      }}
    />
  );
}