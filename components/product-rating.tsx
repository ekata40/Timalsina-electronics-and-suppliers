"use client";

import { useEffect, useState } from "react";

export function ProductRating({ productId, productName }: { productId: string; productName: string }) {
  const [rating, setRating] = useState<number | null>(null);

  useEffect(() => {
    try {
      const saved = Number(window.localStorage.getItem(`product-rating:${productId}`));
      setRating(saved >= 1 && saved <= 5 ? saved : null);
    } catch {
      setRating(null);
    }
  }, [productId]);

  function chooseRating(value: number) {
    setRating(value);
    try {
      window.localStorage.setItem(`product-rating:${productId}`, String(value));
    } catch {
      // Keep the current rating visible if browser storage is unavailable.
    }
  }

  return (
    <section className="mt-5 rounded-2xl border border-ink/10 bg-paper/70 px-4 py-3" aria-label={`Rate ${productName}`}>
      <p className="text-xs font-bold">Rate this product</p>
      <div className="mt-1 flex items-center gap-1" role="radiogroup" aria-label="Choose a rating from one to five stars">
        {[1, 2, 3, 4, 5].map((value) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={rating === value}
            aria-label={`${value} ${value === 1 ? "star" : "stars"}`}
            title={`${value} ${value === 1 ? "star" : "stars"}`}
            onClick={() => chooseRating(value)}
            className={`rounded-md px-1 text-2xl leading-none transition hover:scale-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest ${rating !== null && value <= rating ? "text-amber-500" : "text-ink/20"}`}
          >★</button>
        ))}
        <span className="ml-2 text-xs font-medium text-ink/60" aria-live="polite">
          {rating === null ? "Select 1–5 stars" : `Your rating: ${rating}/5`}
        </span>
      </div>
    </section>
  );
}
