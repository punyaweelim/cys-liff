import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ProductCatalog } from "@/components/ProductCatalog";
import { Toaster } from "sonner";
function App() {
    return (_jsxs(BrowserRouter, { children: [_jsx(Toaster, { position: "top-center" }), _jsxs(Routes, { children: [_jsx(Route, { path: "/", element: _jsx(ProductCatalog, {}) }), _jsx(Route, { path: "/product-catalog", element: _jsx(ProductCatalog, {}) })] })] }));
}
export default App;
