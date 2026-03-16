interface ImageWithFallbackProps extends React.ImgHTMLAttributes<HTMLImageElement> {
    fallbackSrc?: string;
}
export declare const ImageWithFallback: ({ src, alt, fallbackSrc, ...props }: ImageWithFallbackProps) => import("react/jsx-runtime").JSX.Element;
export {};
