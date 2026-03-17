import { useState } from "react";

interface ImageWithFallbackProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  fallbackSrc?: string;
}

const NO_IMAGE_PLACEHOLDER =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='400' viewBox='0 0 400 400'%3E%3Crect width='400' height='400' fill='%23f3f4f6'/%3E%3Crect x='150' y='130' width='100' height='80' rx='4' fill='%23d1d5db'/%3E%3Ccircle cx='175' cy='155' r='12' fill='%239ca3af'/%3E%3Cpolygon points='150,210 185,165 215,195 240,175 270,210' fill='%239ca3af'/%3E%3Ctext x='200' y='270' font-family='sans-serif' font-size='16' fill='%236b7280' text-anchor='middle'%3ENo Image Available%3C/text%3E%3C/svg%3E";

export const ImageWithFallback = ({
  src,
  alt,
  fallbackSrc = NO_IMAGE_PLACEHOLDER,
  ...props
}: ImageWithFallbackProps) => {
  const [imgSrc, setImgSrc] = useState(src);

  return (
    <img
      {...props}
      src={imgSrc || fallbackSrc}
      alt={alt}
      onError={() => {
        if (imgSrc !== fallbackSrc) {
          setImgSrc(fallbackSrc);
        }
      }}
    />
  );
};
