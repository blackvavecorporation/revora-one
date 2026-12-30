"use client";

import Image from "next/image";
import { useState } from "react";
import type { VehicleImage } from "@/data/vehicles";

export function Gallery({ images, label }: { images: VehicleImage[]; label: string }) {
  const [active, setActive] = useState(0);
  const current = images[Math.min(active, images.length - 1)];

  return (
    <div className="gallery" role="group" aria-label={`${label} photo gallery`}>
      <div className="gallery__main">
        <Image
          key={current.src}
          src={current.src}
          alt={current.alt}
          fill
          priority
          sizes="(max-width: 1080px) 100vw, 760px"
        />
        <span className="gallery__count">
          Photo {active + 1} of {images.length}
        </span>
      </div>

      {images.length > 1 ? (
        <div className="gallery__thumbs">
          {images.map((image, index) => (
            <button
              key={image.src}
              type="button"
              className="gallery__thumb"
              aria-pressed={index === active}
              aria-label={`Show photo ${index + 1} of ${images.length}`}
              onClick={() => setActive(index)}
            >
              <Image src={image.src} alt="" fill sizes="120px" />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
