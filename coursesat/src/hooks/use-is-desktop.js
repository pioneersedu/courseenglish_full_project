"use client";

import { useEffect, useState } from "react";

const DESKTOP_QUERY = "(min-width: 1024px)";

export function useIsDesktop(defaultValue = false) {
    const [isDesktop, setIsDesktop] = useState(defaultValue);

    useEffect(() => {
        const media = window.matchMedia(DESKTOP_QUERY);
        const update = () => setIsDesktop(media.matches);

        update();
        media.addEventListener("change", update);
        return () => media.removeEventListener("change", update);
    }, []);

    return isDesktop;
}
