import {
  ChevronLeft,
  ChevronRight,
  Download,
  Heart,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Item } from "../types";

interface LightboxModalProps {
  item: Item;
  initialIndex: number;
  isLiked: boolean;
  onToggleLike: (id: string) => void;
  onClose: () => void;
}

const MIN_SCALE = 1;
const MAX_SCALE = 4;

function clampScale(value: number): number {
  return Math.min(MAX_SCALE, Math.max(MIN_SCALE, Number(value.toFixed(2))));
}

function getTouchDistance(touches: React.TouchList): number {
  const dx = touches[0].clientX - touches[1].clientX;
  const dy = touches[0].clientY - touches[1].clientY;
  return Math.hypot(dx, dy);
}

export function LightboxModal({
  item,
  initialIndex,
  isLiked,
  onToggleLike,
  onClose,
}: LightboxModalProps): JSX.Element {
  const images = item.images;
  const safeInitial =
    images.length > 0 ? ((initialIndex % images.length) + images.length) % images.length : 0;

  const [index, setIndex] = useState(safeInitial);
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const didInteractRef = useRef(false);
  const dragStartRef = useRef<{ x: number; y: number; originX: number; originY: number } | null>(
    null,
  );
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);
  const pinchStartRef = useRef<{ distance: number; scale: number } | null>(null);

  const currentImage = images[index] ?? "";

  const resetZoom = useCallback(() => {
    setScale(1);
    setOffset({ x: 0, y: 0 });
  }, []);

  const goPrev = useCallback(() => {
    if (images.length <= 1) return;
    setIndex((prev) => (prev - 1 + images.length) % images.length);
    resetZoom();
  }, [images.length, resetZoom]);

  const goNext = useCallback(() => {
    if (images.length <= 1) return;
    setIndex((prev) => (prev + 1) % images.length);
    resetZoom();
  }, [images.length, resetZoom]);

  const zoomBy = useCallback((delta: number) => {
    setScale((prev) => {
      const next = clampScale(prev + delta);
      if (next === 1) {
        setOffset({ x: 0, y: 0 });
      }
      return next;
    });
  }, []);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const previousFocus = document.activeElement as HTMLElement | null;
    document.body.style.overflow = "hidden";
    closeBtnRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        goPrev();
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        goNext();
      } else if (event.key === "+" || event.key === "=") {
        event.preventDefault();
        zoomBy(0.5);
      } else if (event.key === "-") {
        event.preventDefault();
        zoomBy(-0.5);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      previousFocus?.focus?.();
    };
  }, [goNext, goPrev, onClose, zoomBy]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const handleWheel = (event: WheelEvent) => {
      event.preventDefault();
      const step = event.deltaY < 0 ? 0.25 : -0.25;
      zoomBy(step);
    };

    stage.addEventListener("wheel", handleWheel, { passive: false });
    return () => stage.removeEventListener("wheel", handleWheel);
  }, [zoomBy]);

  function clampOffset(x: number, y: number, currentScale: number): { x: number; y: number } {
    if (currentScale <= 1) return { x: 0, y: 0 };
    const stage = stageRef.current;
    const maxX = stage ? (stage.clientWidth * (currentScale - 1)) / 2 : 300;
    const maxY = stage ? (stage.clientHeight * (currentScale - 1)) / 2 : 300;
    return {
      x: Math.max(-maxX, Math.min(maxX, x)),
      y: Math.max(-maxY, Math.min(maxY, y)),
    };
  }

  function handlePointerDown(event: React.PointerEvent<HTMLDivElement>): void {
    if (event.pointerType === "touch") return;
    if (scale <= 1) return;
    if ((event.target as HTMLElement).closest("button")) return;

    event.preventDefault();
    didInteractRef.current = false;
    setIsDragging(true);
    dragStartRef.current = {
      x: event.clientX,
      y: event.clientY,
      originX: offset.x,
      originY: offset.y,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>): void {
    if (event.pointerType === "touch") return;
    if (!isDragging || !dragStartRef.current) return;
    const dx = event.clientX - dragStartRef.current.x;
    const dy = event.clientY - dragStartRef.current.y;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
      didInteractRef.current = true;
    }
    setOffset(
      clampOffset(dragStartRef.current.originX + dx, dragStartRef.current.originY + dy, scale),
    );
  }

  function handlePointerUp(event: React.PointerEvent<HTMLDivElement>): void {
    if (event.pointerType === "touch") return;
    if (isDragging) {
      setIsDragging(false);
      dragStartRef.current = null;
    }
  }

  function handleTouchStart(event: React.TouchEvent<HTMLDivElement>): void {
    if ((event.target as HTMLElement).closest("button")) return;
    didInteractRef.current = false;

    if (event.touches.length === 2) {
      swipeStartRef.current = null;
      dragStartRef.current = null;
      pinchStartRef.current = {
        distance: getTouchDistance(event.touches),
        scale,
      };
      return;
    }

    if (event.touches.length === 1) {
      const touch = event.touches[0];
      if (scale > 1) {
        setIsDragging(true);
        dragStartRef.current = {
          x: touch.clientX,
          y: touch.clientY,
          originX: offset.x,
          originY: offset.y,
        };
      } else {
        swipeStartRef.current = { x: touch.clientX, y: touch.clientY };
      }
    }
  }

  function handleTouchMove(event: React.TouchEvent<HTMLDivElement>): void {
    if (event.touches.length === 2 && pinchStartRef.current) {
      didInteractRef.current = true;
      const dist = getTouchDistance(event.touches);
      const ratio = dist / pinchStartRef.current.distance;
      const nextScale = clampScale(pinchStartRef.current.scale * ratio);
      setScale(nextScale);
      if (nextScale === 1) {
        setOffset({ x: 0, y: 0 });
      }
      return;
    }

    if (event.touches.length === 1 && scale > 1 && dragStartRef.current) {
      const touch = event.touches[0];
      const dx = touch.clientX - dragStartRef.current.x;
      const dy = touch.clientY - dragStartRef.current.y;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
        didInteractRef.current = true;
      }
      setOffset(
        clampOffset(dragStartRef.current.originX + dx, dragStartRef.current.originY + dy, scale),
      );
    }
  }

  function handleTouchEnd(event: React.TouchEvent<HTMLDivElement>): void {
    if (pinchStartRef.current && event.touches.length < 2) {
      pinchStartRef.current = null;
    }

    if (isDragging) {
      setIsDragging(false);
      dragStartRef.current = null;
    }

    if (scale === 1 && swipeStartRef.current && event.changedTouches.length === 1) {
      const touch = event.changedTouches[0];
      const dx = touch.clientX - swipeStartRef.current.x;
      const dy = touch.clientY - swipeStartRef.current.y;
      swipeStartRef.current = null;
      if (Math.abs(dx) > 35 && Math.abs(dx) > Math.abs(dy)) {
        didInteractRef.current = true;
        if (dx < 0) {
          goNext();
        } else {
          goPrev();
        }
      }
    }
  }

  function handleBackdropClick(event: React.MouseEvent<HTMLDivElement>): void {
    if (didInteractRef.current) {
      didInteractRef.current = false;
      return;
    }
    if (event.target === event.currentTarget) {
      onClose();
    }
  }

  async function handleDownload(): Promise<void> {
    if (!currentImage || isDownloading) return;
    setIsDownloading(true);
    const filename = `${item.id}-${index + 1}.jpg`;

    try {
      const response = await fetch(currentImage, { mode: "cors" });
      if (!response.ok) throw new Error("Fetch failed");
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch {
      const anchor = document.createElement("a");
      anchor.href = currentImage;
      anchor.download = filename;
      anchor.target = "_blank";
      anchor.rel = "noreferrer";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
    } finally {
      setIsDownloading(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${item.name} gallery`}
      onClick={handleBackdropClick}
      className="fixed inset-0 z-50 flex flex-col bg-[#302126]/85 text-[#fff9f5] backdrop-blur-md [&_button:focus-visible]:outline-[#d6ad91]"
    >
      <div className="flex flex-col gap-2.5 border-b border-[#fff9f5]/15 bg-[#302126]/40 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-6">
        <div className="min-w-0">
          <p className="font-heading text-xl leading-tight text-[#fff9f5] sm:text-2xl">
            {item.name}
          </p>
          {images.length > 1 && (
            <p className="mt-0.5 text-[11px] uppercase tracking-[0.16em] text-[#d6ad91]">
              {index + 1} / {images.length}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-1.5 sm:shrink-0 sm:gap-2">
          <button
            type="button"
            onClick={() => zoomBy(-0.5)}
            disabled={scale <= MIN_SCALE}
            aria-label="Zoom out"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#fff9f5]/15 text-[#fff9f5] transition-colors hover:bg-[#fff9f5]/25 disabled:opacity-40"
          >
            <ZoomOut className="h-4 w-4" strokeWidth={1.6} />
          </button>

          <span className="hidden min-w-[3.2rem] text-center text-xs tabular-nums text-[#fff9f5]/90 sm:inline-block">
            {Math.round(scale * 100)}%
          </span>

          <button
            type="button"
            onClick={() => zoomBy(0.5)}
            disabled={scale >= MAX_SCALE}
            aria-label="Zoom in"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#fff9f5]/15 text-[#fff9f5] transition-colors hover:bg-[#fff9f5]/25 disabled:opacity-40"
          >
            <ZoomIn className="h-4 w-4" strokeWidth={1.6} />
          </button>

          {scale > 1 && (
            <button
              type="button"
              onClick={resetZoom}
              aria-label="Reset zoom"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#fff9f5]/15 text-[#fff9f5] transition-colors hover:bg-[#fff9f5]/25"
            >
              <RotateCcw className="h-4 w-4" strokeWidth={1.6} />
            </button>
          )}

          <button
            type="button"
            onClick={handleDownload}
            disabled={isDownloading || !currentImage}
            aria-label="Download image"
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#fff9f5]/15 px-3 text-xs font-medium text-[#fff9f5] transition-colors hover:bg-[#fff9f5]/25 disabled:opacity-40"
          >
            <Download className="h-4 w-4" strokeWidth={1.6} />
            <span className="hidden sm:inline">Download</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleLike(item.id)}
            aria-pressed={isLiked}
            aria-label={isLiked ? `Remove ${item.name} from favourites` : `Like ${item.name}`}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#fff9f5]/15 text-[#fff9f5] transition-colors hover:bg-[#fff9f5]/25"
          >
            <Heart
              className={`h-4 w-4 ${
                isLiked ? "fill-[#a85d70] text-[#a85d70]" : "text-[#fff9f5]"
              }`}
              strokeWidth={1.7}
            />
          </button>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close lightbox"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#fff9f5]/20 text-[#fff9f5] transition-colors hover:bg-[#762f40]"
          >
            <X className="h-4 w-4" strokeWidth={1.7} />
          </button>
        </div>
      </div>

      <div
        ref={stageRef}
        onClick={handleBackdropClick}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        className={`relative flex flex-1 touch-none select-none items-center justify-center overflow-hidden p-4 sm:p-10 ${
          scale > 1 ? (isDragging ? "cursor-grabbing" : "cursor-grab") : "cursor-default"
        }`}
      >
        {images.length > 1 && (
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous image"
            className="absolute left-3 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-[#fff9f5]/85 text-[#302126] shadow-sm backdrop-blur-sm transition hover:bg-[#fff9f5] sm:left-6"
          >
            <ChevronLeft className="h-5 w-5" strokeWidth={1.6} />
          </button>
        )}

        {currentImage && (
          <img
            src={currentImage}
            alt={`${item.name} — view ${index + 1}`}
            draggable={false}
            style={{
              transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${scale})`,
              transition: isDragging ? "none" : "transform 150ms ease-out",
            }}
            className="max-h-full max-w-full object-contain shadow-2xl"
          />
        )}

        {images.length > 1 && (
          <button
            type="button"
            onClick={goNext}
            aria-label="Next image"
            className="absolute right-3 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-[#fff9f5]/85 text-[#302126] shadow-sm backdrop-blur-sm transition hover:bg-[#fff9f5] sm:right-6"
          >
            <ChevronRight className="h-5 w-5" strokeWidth={1.6} />
          </button>
        )}
      </div>

      {images.length > 1 && (
        <div
          onClick={handleBackdropClick}
          className="flex items-center justify-center gap-2 pb-4 pt-1"
        >
          {images.map((_, dotIndex) => (
            <button
              key={dotIndex}
              type="button"
              onClick={() => {
                setIndex(dotIndex);
                resetZoom();
              }}
              aria-label={`View image ${dotIndex + 1}`}
              className={`h-2 rounded-full transition-all ${
                dotIndex === index
                  ? "w-6 bg-[#d6ad91]"
                  : "w-2 bg-[#fff9f5]/35 hover:bg-[#fff9f5]/60"
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
