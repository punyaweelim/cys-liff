import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import * as React from "react";
import { cn } from "@/utils/utils";
import { X } from "lucide-react";
export const Dialog = ({ children, open, onOpenChange }) => {
    if (!open)
        return null;
    return (_jsxs("div", { className: "fixed inset-0 z-50 flex items-center justify-center", children: [_jsx("div", { className: "fixed inset-0 bg-black/80 animate-in fade-in duration-200", onClick: () => onOpenChange(false) }), _jsx("div", { className: "relative z-50 w-full max-w-lg animate-in zoom-in-95 duration-200", children: React.Children.map(children, (child) => {
                    if (React.isValidElement(child)) {
                        return React.cloneElement(child, { onOpenChange });
                    }
                    return child;
                }) })] }));
};
export const DialogTrigger = ({ children, asChild, ...props }) => {
    return _jsx(_Fragment, { children: children });
};
export const DialogContent = ({ className, children, onOpenChange }) => (_jsxs("div", { className: cn("bg-background p-6 shadow-lg rounded-lg relative", className), children: [_jsxs("button", { onClick: () => onOpenChange(false), className: "absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-accent data-[state=open]:text-muted-foreground", children: [_jsx(X, { className: "h-4 w-4" }), _jsx("span", { className: "sr-only", children: "Close" })] }), children] }));
export const DialogHeader = ({ className, ...props }) => (_jsx("div", { className: cn("flex flex-col space-y-1.5 text-center sm:text-left", className), ...props }));
export const DialogTitle = ({ className, ...props }) => (_jsx("h2", { className: cn("text-lg font-semibold leading-none tracking-tight", className), ...props }));
