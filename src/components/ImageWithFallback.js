import { jsx as _jsx } from "react/jsx-runtime";
import { useState } from "react";
export const ImageWithFallback = ({ src, alt, fallbackSrc = "https://images.unsplash.com/photo-1584622650111-993a426fbf0a?w=400&q=80", ...props }) => {
    const [imgSrc, setImgSrc] = useState(src);
    return (_jsx("img", { ...props, src: imgSrc || fallbackSrc, alt: alt, onError: () => {
            if (imgSrc !== fallbackSrc) {
                setImgSrc(fallbackSrc);
            }
        } }));
};
