"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { SpinColor } from "@/lib/vehicles/scrape-kia";

type Props = {
  colors: SpinColor[];
  defaultHex?: string | null;
  alt: string;
};

export function Vehicle360Spinner({ colors, defaultHex, alt }: Props) {
  const [colorHex, setColorHex] = useState(
    defaultHex && colors.some((c) => c.hex === defaultHex)
      ? defaultHex
      : colors[0]?.hex ?? ""
  );
  const color = colors.find((c) => c.hex === colorHex) ?? colors[0];
  const frames = useMemo(() => color?.frameUrls ?? [], [color?.frameUrls]);
  const [frame, setFrame] = useState(0);
  const dragging = useRef(false);
  const lastX = useRef(0);
  const acc = useRef(0);

  useEffect(() => {
    setFrame(0);
  }, [colorHex]);

  useEffect(() => {
    if (!frames.length) return;
    const img = new Image();
    img.src = frames[0];
  }, [frames]);

  const nudge = useCallback(
    (delta: number) => {
      if (!frames.length) return;
      setFrame((f) => {
        const next = (f + delta) % frames.length;
        return next < 0 ? next + frames.length : next;
      });
    },
    [frames.length]
  );

  const onPointerDown = (clientX: number) => {
    dragging.current = true;
    lastX.current = clientX;
    acc.current = 0;
  };

  const onPointerMove = (clientX: number) => {
    if (!dragging.current) return;
    const dx = clientX - lastX.current;
    lastX.current = clientX;
    acc.current += dx;
    const step = 10;
    while (acc.current <= -step) {
      nudge(1);
      acc.current += step;
    }
    while (acc.current >= step) {
      nudge(-1);
      acc.current -= step;
    }
  };

  const onPointerUp = () => {
    dragging.current = false;
  };

  if (!color || !frames.length) {
    return (
      <div className="flex aspect-[16/10] items-center justify-center bg-kia-surface text-sm text-kia-dark-gray">
        No 360 frames
      </div>
    );
  }

  return (
    <div>
      <div
        className="relative aspect-[16/10] touch-none select-none bg-kia-surface"
        onMouseDown={(e) => onPointerDown(e.clientX)}
        onMouseMove={(e) => onPointerMove(e.clientX)}
        onMouseUp={onPointerUp}
        onMouseLeave={onPointerUp}
        onTouchStart={(e) => onPointerDown(e.touches[0].clientX)}
        onTouchMove={(e) => onPointerMove(e.touches[0].clientX)}
        onTouchEnd={onPointerUp}
        role="img"
        aria-label={`${alt} 360 exterior — drag to rotate`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={frames[frame]}
          alt={`${alt} — ${color.name}`}
          className="h-full w-full object-contain"
          draggable={false}
        />
        <p className="pointer-events-none absolute bottom-3 left-4 text-xs text-kia-medium-gray">
          Drag to spin
        </p>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
        <div className="flex flex-wrap gap-2">
          {colors.map((c) => (
            <button
              key={c.hex}
              type="button"
              title={c.name}
              onClick={() => setColorHex(c.hex)}
              className={`h-7 w-7 border-2 transition-colors ${
                c.hex === color.hex
                  ? "border-kia-midnight"
                  : "border-transparent ring-1 ring-kia-light-gray"
              }`}
              style={{ backgroundColor: `#${c.hex}` }}
              aria-label={c.name}
              aria-pressed={c.hex === color.hex}
            />
          ))}
        </div>
        <span className="text-sm text-kia-dark-gray">{color.name}</span>
      </div>
    </div>
  );
}
