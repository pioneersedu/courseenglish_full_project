"use client";

import { useEffect, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faChevronLeft, faChevronRight } from "@fortawesome/free-solid-svg-icons";

const AUTO_PLAY_MS = 4500;

export default function BranchImageSlider({
    images = [],
    schoolName = "",
    className = "",
    roundedClass = "rounded-2xl",
    showArrows = true,
    autoPlay = true,
}) {
    const [currentIndex, setCurrentIndex] = useState(0);
    const [paused, setPaused] = useState(false);
    const imgs = images?.length ? images : [];

    useEffect(() => {
        setCurrentIndex(0);
    }, [imgs.length, imgs[0]]);

    useEffect(() => {
        if (!autoPlay || paused || imgs.length <= 1) return undefined;

        const timer = window.setInterval(() => {
            setCurrentIndex((index) => (index === imgs.length - 1 ? 0 : index + 1));
        }, AUTO_PLAY_MS);

        return () => window.clearInterval(timer);
    }, [autoPlay, paused, imgs.length]);

    if (imgs.length === 0) return null;

    const prev = () => setCurrentIndex((index) => (index === 0 ? imgs.length - 1 : index - 1));
    const next = () => setCurrentIndex((index) => (index === imgs.length - 1 ? 0 : index + 1));

    return (
        <div
            className={`relative h-full w-full overflow-hidden bg-gray-100 group ${roundedClass} ${className}`}
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
        >
            <img loading="lazy" decoding="async"
                src={imgs[currentIndex]}
                alt={schoolName || "Gallery"}
                className="h-full w-full object-cover transition-all duration-500"
            />
            {imgs.length > 1 && (
                <>
                    {showArrows && (
                        <>
                            <button
                                type="button"
                                onClick={prev}
                                className="absolute left-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/80 text-slate-700 opacity-0 shadow transition hover:bg-white group-hover:opacity-100"
                                aria-label="Previous image"
                            >
                                <FontAwesomeIcon icon={faChevronLeft} className="h-3 w-3" />
                            </button>
                            <button
                                type="button"
                                onClick={next}
                                className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/80 text-slate-700 opacity-0 shadow transition hover:bg-white group-hover:opacity-100"
                                aria-label="Next image"
                            >
                                <FontAwesomeIcon icon={faChevronRight} className="h-3 w-3" />
                            </button>
                        </>
                    )}
                    <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5">
                        {imgs.map((_, idx) => (
                            <button
                                key={idx}
                                type="button"
                                onClick={() => setCurrentIndex(idx)}
                                aria-label={`Show image ${idx + 1}`}
                                className={`h-2 rounded-full transition-all ${idx === currentIndex ? "w-6 bg-[#0057B7]" : "w-2 bg-white"}`}
                            />
                        ))}
                    </div>
                </>
            )}
        </div>
    );
}
