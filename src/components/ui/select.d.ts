import * as React from "react";
export declare const Select: ({ children, value, onValueChange }: {
    children: React.ReactNode;
    value: string;
    onValueChange: (v: string) => void;
}) => import("react/jsx-runtime").JSX.Element;
export declare const SelectTrigger: ({ className, children }: {
    className?: string;
    children: React.ReactNode;
}) => import("react/jsx-runtime").JSX.Element | null;
export declare const SelectValue: ({ placeholder, value: propValue }: {
    placeholder?: string;
    value?: string;
}) => import("react/jsx-runtime").JSX.Element | null;
export declare const SelectContent: ({ className, children }: {
    className?: string;
    children: React.ReactNode;
}) => import("react/jsx-runtime").JSX.Element | null;
export declare const SelectItem: ({ className, children, value }: {
    className?: string;
    children: React.ReactNode;
    value: string;
}) => import("react/jsx-runtime").JSX.Element | null;
