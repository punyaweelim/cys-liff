import * as React from "react";
export declare const Dialog: ({ children, open, onOpenChange }: {
    children: React.ReactNode;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}) => import("react/jsx-runtime").JSX.Element | null;
export declare const DialogTrigger: ({ children, asChild, ...props }: any) => import("react/jsx-runtime").JSX.Element;
export declare const DialogContent: ({ className, children, onOpenChange }: any) => import("react/jsx-runtime").JSX.Element;
export declare const DialogHeader: ({ className, ...props }: any) => import("react/jsx-runtime").JSX.Element;
export declare const DialogTitle: ({ className, ...props }: any) => import("react/jsx-runtime").JSX.Element;
