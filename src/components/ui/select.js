import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import * as React from "react";
import { cn } from "@/utils/utils";
import { ChevronDown, Check } from "lucide-react";
const SelectContext = React.createContext(null);
export const Select = ({ children, value, onValueChange }) => {
    const [open, setOpen] = React.useState(false);
    const containerRef = React.useRef(null);
    React.useEffect(() => {
        const handleClickOutside = (event) => {
            if (containerRef.current && !containerRef.current.contains(event.target)) {
                setOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);
    return (_jsx(SelectContext.Provider, { value: { value, onValueChange, open, setOpen }, children: _jsx("div", { className: "relative inline-block w-full", ref: containerRef, children: children }) }));
};
export const SelectTrigger = ({ className, children }) => {
    const context = React.useContext(SelectContext);
    if (!context)
        return null;
    return (_jsxs("button", { type: "button", onClick: () => context.setOpen(!context.open), className: cn("flex h-9 w-full items-center justify-between rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring disabled:cursor-not-allowed disabled:opacity-50", className), children: [children, _jsx(ChevronDown, { className: "h-4 w-4 opacity-50" })] }));
};
export const SelectValue = ({ placeholder, value: propValue }) => {
    const context = React.useContext(SelectContext);
    if (!context)
        return null;
    return _jsx("span", { className: "truncate", children: propValue || context.value || placeholder });
};
export const SelectContent = ({ className, children }) => {
    const context = React.useContext(SelectContext);
    if (!context || !context.open)
        return null;
    return (_jsx("div", { className: cn("absolute z-50 min-w-[8rem] overflow-hidden rounded-md border bg-popover text-popover-foreground shadow-md animate-in fade-in-80 zoom-in-95 mt-1 w-full", className), children: _jsx("div", { className: "p-1", children: children }) }));
};
export const SelectItem = ({ className, children, value }) => {
    const context = React.useContext(SelectContext);
    if (!context)
        return null;
    const isSelected = context.value === value;
    return (_jsxs("div", { onClick: () => {
            context.onValueChange(value);
            context.setOpen(false);
        }, className: cn("relative flex w-full cursor-default select-none items-center rounded-sm py-1.5 pl-8 pr-2 text-sm outline-none hover:bg-accent hover:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50", isSelected && "bg-accent text-accent-foreground", className), children: [_jsx("span", { className: "absolute left-2 flex h-3.5 w-3.5 items-center justify-center", children: isSelected && _jsx(Check, { className: "h-4 w-4" }) }), children] }));
};
