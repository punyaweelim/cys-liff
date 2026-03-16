import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState, useEffect, useMemo, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { ShoppingCart, Search, Filter, Plus, Minus, Trash2, User, X, Clock, Loader2, CheckCircle2, XCircle, ShoppingBag, ArrowRight, TrendingUp, Tag, Receipt } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, Input, Badge, Label, Textarea } from "@/components/ui/ui-base";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ImageWithFallback } from "@/components/ImageWithFallback";
import { api } from "@/utils/api";
import { toast } from "sonner";
import liff from "@line/liff";
// Prevent multiple initialization attempts
let liffInitializationPromise = null;
const tierInfo = {
    bronze: { emoji: "🥉", name: "Bronze", discount: "Standard Price" },
    silver: { emoji: "🥈", name: "Silver", discount: "5-7% Off" },
    gold: { emoji: "🥇", name: "Gold", discount: "10-13% Off" },
    platinum: { emoji: "💎", name: "Platinum", discount: "15-20% Off" },
};
export function ProductCatalog() {
    const navigate = useNavigate();
    const [customer, setCustomer] = useState(null);
    const [selectedStore, setSelectedStore] = useState(null);
    const [products, setProducts] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const [filterCategory, setFilterCategory] = useState("all");
    const [cart, setCart] = useState([]);
    const [isCartOpen, setIsCartOpen] = useState(false);
    const [isPreviewOpen, setIsPreviewOpen] = useState(false);
    const [previewData, setPreviewData] = useState(null);
    const [checkoutNotes, setCheckoutNotes] = useState("");
    const [liffUserId, setLiffUserId] = useState("");
    const [lineName, setLineName] = useState("");
    const [isNotRegistered, setIsNotRegistered] = useState(false);
    const [orderSuccess, setOrderSuccess] = useState(null);
    // New state for quantity selection modal
    const [quantityModalProduct, setQuantityModalProduct] = useState(null);
    const [inputQuantity, setInputQuantity] = useState(1);
    useEffect(() => {
        const initLiff = async () => {
            try {
                const liffId = import.meta.env.VITE_LIFF_ID;
                if (!liffId) {
                    console.warn("LIFF ID not found in environment variables");
                    setIsLoading(false);
                    return;
                }
                if (!liffInitializationPromise) {
                    liffInitializationPromise = liff.init({ liffId });
                }
                await liffInitializationPromise;
                if (!liff.isLoggedIn()) {
                    const urlParams = new URLSearchParams(window.location.search);
                    if (!urlParams.has("code")) {
                        liff.login();
                    }
                    return;
                }
                const profile = await liff.getProfile();
                setLiffUserId(profile.userId);
                setLineName(profile.displayName);
                await fetchCustomerByLineId(profile.userId);
            }
            catch (err) {
                console.error("LIFF Initialization failed", err);
                if (err.toString().includes("code_verifier")) {
                    sessionStorage.clear();
                    window.location.href = window.location.origin + window.location.pathname;
                }
            }
        };
        initLiff();
    }, []);
    const fetchCustomerByLineId = async (lineId) => {
        try {
            const found = await api.get(`/customers/line/${lineId}`);
            if (found) {
                setIsNotRegistered(false);
                fetchCatalog(found.id);
            }
            else {
                setIsNotRegistered(true);
                setIsLoading(false);
            }
        }
        catch (err) {
            console.error("Failed to fetch customer by lineId", err);
            setIsNotRegistered(true);
            setIsLoading(false);
        }
    };
    const fetchCatalog = async (id, storeId) => {
        setIsLoading(true);
        try {
            let currentStoreId = storeId;
            if (!currentStoreId) {
                const custRes = await api.get(`/customers/${id}`);
                if (!custRes) {
                    toast.error("Customer not found");
                    setIsLoading(false);
                    return;
                }
                setCustomer(custRes);
                if (custRes.storeAccess?.length > 0) {
                    currentStoreId = custRes.storeAccess[0].storeId;
                }
                else {
                    currentStoreId = "3a";
                }
            }
            const catalogRes = await api.get(`/customers/${id}/catalog?storeId=${currentStoreId}`);
            setCustomer(catalogRes.customer);
            setSelectedStore(catalogRes.store);
            setProducts(catalogRes.products);
        }
        catch (err) {
            toast.error(err.message || "Failed to fetch catalog");
        }
        finally {
            setIsLoading(false);
        }
    };
    const handleStoreChange = (storeId) => {
        if (!customer?.id)
            return;
        setCart([]);
        fetchCatalog(customer.id, storeId);
    };
    const filteredProducts = products.filter((product) => {
        const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            product.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
            (product.description && product.description.toLowerCase().includes(searchTerm.toLowerCase()));
        const matchesCategory = filterCategory === "all" || product.category === filterCategory;
        return matchesSearch && matchesCategory;
    });
    const categories = useMemo(() => Array.from(new Set(products.map((p) => p.category))), [products]);
    const openQuantityModal = (product) => {
        setQuantityModalProduct(product);
        setInputQuantity(product.minOrder || 1);
    };
    const handleConfirmAddToCart = () => {
        if (!quantityModalProduct)
            return;
        if (inputQuantity < (quantityModalProduct.minOrder || 1)) {
            toast.error(`Minimum order for this item is ${quantityModalProduct.minOrder}`);
            return;
        }
        const existing = cart.find((item) => item.id === quantityModalProduct.id);
        if (existing) {
            setCart(cart.map((item) => item.id === quantityModalProduct.id ? { ...item, quantity: item.quantity + inputQuantity } : item));
        }
        else {
            setCart([...cart, { ...quantityModalProduct, quantity: inputQuantity }]);
        }
        toast.success(`Added ${quantityModalProduct.name} to cart`);
        setQuantityModalProduct(null);
    };
    const updateQuantity = (productId, newQuantity) => {
        setCart(cart.map((item) => item.id === productId ? { ...item, quantity: newQuantity } : item));
    };
    const removeFromCart = (productId) => {
        setCart(cart.filter((item) => item.id !== productId));
    };
    const handlePreviewOrder = async () => {
        if (cart.length === 0 || isSubmitting)
            return;
        // Validate minimum quantities
        for (const item of cart) {
            if (item.quantity < (item.minOrder || 1)) {
                toast.error(`${item.name} requires a minimum of ${item.minOrder || 1} units`);
                return;
            }
        }
        setIsSubmitting(true);
        try {
            const response = await api.post("/orders/preview", {
                customerId: customer.id,
                storeId: selectedStore.storeId,
                items: cart.map(item => ({
                    productId: item.id,
                    quantity: item.quantity
                }))
            });
            setPreviewData(response);
            setIsPreviewOpen(true);
            setIsCartOpen(false); // Hide cart when preview opens
        }
        catch (err) {
            toast.error(err.message || "Failed to calculate preview");
        }
        finally {
            setIsSubmitting(false);
        }
    };
    const handleSubmitOrder = async () => {
        if (cart.length === 0 || isSubmitting)
            return;
        setIsSubmitting(true);
        try {
            const response = await api.post("/orders", {
                customerId: customer.id,
                storeId: selectedStore.storeId,
                items: cart.map(item => ({
                    productId: item.id,
                    quantity: item.quantity
                })),
                notes: checkoutNotes
            });
            setOrderSuccess({
                orderId: response.orderId,
                billId: response.billId,
                total: response.totalAmount
            });
            setCart([]);
            setCheckoutNotes("");
            setIsCartOpen(false);
            setIsPreviewOpen(false);
            setPreviewData(null);
        }
        catch (err) {
            toast.error(err.message || "Failed to submit order");
        }
        finally {
            setIsSubmitting(false);
        }
    };
    const cartTotal = cart.reduce((sum, item) => sum + item.customerPrice * item.quantity, 0);
    const cartItemsCount = cart.reduce((sum, item) => sum + item.quantity, 0);
    if (isLoading && !customer) {
        return (_jsx("div", { className: "min-h-screen bg-background flex items-center justify-center p-4", children: _jsxs(Card, { className: "max-w-md w-full", children: [_jsx(CardHeader, { children: _jsx(CardTitle, { children: "Loading..." }) }), _jsxs(CardContent, { className: "flex flex-col items-center py-10", children: [_jsx(Loader2, { className: "h-10 w-10 animate-spin text-muted-foreground mb-4" }), _jsx("p", { className: "text-muted-foreground text-sm font-medium", children: "Initializing LINE Account..." })] })] }) }));
    }
    if (orderSuccess) {
        return (_jsx("div", { className: "min-h-screen bg-background flex items-center justify-center p-4", children: _jsxs(Card, { className: "max-w-md w-full overflow-hidden border-0 shadow-2xl", children: [_jsx("div", { className: "bg-green-500 py-12 flex justify-center", children: _jsx("div", { className: "bg-white rounded-full p-4 animate-bounce", children: _jsx(CheckCircle2, { className: "h-12 w-12 text-green-500" }) }) }), _jsxs(CardHeader, { className: "text-center", children: [_jsx(CardTitle, { className: "text-2xl font-black", children: "Order Successful!" }), _jsx("p", { className: "text-muted-foreground text-sm", children: "Your order has been sent to our staff." })] }), _jsxs(CardContent, { className: "space-y-6", children: [_jsxs("div", { className: "bg-gray-50 rounded-2xl p-4 border border-gray-100 space-y-3", children: [_jsxs("div", { className: "flex justify-between items-center text-xs", children: [_jsx("span", { className: "text-gray-400 font-bold uppercase tracking-widest", children: "Order ID" }), _jsx("span", { className: "font-mono font-bold text-black", children: orderSuccess.orderId })] }), _jsxs("div", { className: "flex justify-between items-center text-xs", children: [_jsx("span", { className: "text-gray-400 font-bold uppercase tracking-widest", children: "Invoice" }), _jsx("span", { className: "font-mono font-bold text-black", children: orderSuccess.billId })] }), _jsxs("div", { className: "border-t border-gray-200 pt-3 flex justify-between items-center", children: [_jsx("span", { className: "text-gray-900 font-black", children: "Total Amount" }), _jsxs("span", { className: "text-xl font-black text-green-600", children: ["\u0E3F", orderSuccess.total.toLocaleString()] })] })] }), _jsx("div", { className: "text-center space-y-2", children: _jsx("p", { className: "text-xs text-gray-400 leading-relaxed italic", children: "* Please wait for our staff to confirm your order via LINE chat. You can now close this window or continue shopping." }) }), _jsx(Button, { className: "w-full h-12 bg-black text-white rounded-2xl font-black shadow-lg", onClick: () => {
                                    setOrderSuccess(null);
                                    fetchCatalog(customer.id, selectedStore.storeId);
                                }, children: "Continue Shopping" })] })] }) }));
    }
    if (isNotRegistered) {
        return (_jsx("div", { className: "min-h-screen bg-background flex items-center justify-center p-4 text-center", children: _jsxs(Card, { className: "max-w-md w-full overflow-hidden shadow-2xl border-0", children: [_jsx("div", { className: "bg-black py-10 flex justify-center", children: _jsxs("div", { className: "relative", children: [_jsx(User, { className: "h-20 w-16 text-white" }), _jsx("div", { className: "absolute -bottom-1 -right-1 bg-red-500 rounded-full p-1 border-4 border-black", children: _jsx(X, { className: "h-4 w-4 text-white" }) })] }) }), _jsx(CardHeader, { children: _jsx(CardTitle, { className: "text-2xl font-black", children: "Member Not Found" }) }), _jsxs(CardContent, { className: "space-y-6", children: [_jsxs("div", { className: "space-y-2", children: [_jsxs("p", { className: "text-muted-foreground font-medium", children: ["Hello, ", _jsx("span", { className: "text-black font-bold", children: lineName })] }), _jsx("p", { className: "text-sm text-gray-500 leading-relaxed px-4", children: "Your LINE account is not yet registered in our membership system." })] }), _jsxs("div", { className: "bg-gray-100 p-4 rounded-2xl border border-gray-200", children: [_jsx("p", { className: "text-[10px] uppercase font-bold text-gray-400 mb-1 tracking-widest", children: "Your LINE User ID" }), _jsx("p", { className: "text-xs font-mono font-bold text-black select-all", children: liffUserId })] }), _jsx("div", { className: "pt-2", children: _jsx(Button, { className: "w-full h-12 bg-black text-white rounded-2xl font-bold shadow-lg", onClick: () => window.location.reload(), children: "Retry Authorization" }) })] })] }) }));
    }
    return (_jsxs("div", { className: "min-h-screen bg-background", children: [_jsx("header", { className: "border-b border-border bg-black text-white sticky top-0 z-50", children: _jsx("div", { className: "container mx-auto px-4 py-3", children: _jsxs("div", { className: "flex items-center justify-between gap-3", children: [_jsxs("div", { className: "min-w-0", children: [_jsx("h1", { className: "text-sm font-black leading-tight truncate uppercase tracking-tight", children: lineName || "Member Catalog" }), _jsxs("div", { className: "flex items-center gap-1.5 opacity-60", children: [_jsx("div", { className: "w-1 h-1 bg-green-500 rounded-full animate-pulse" }), _jsx("p", { className: "text-[9px] font-mono truncate tracking-tighter", children: liffUserId || "LINE Authenticated" })] })] }), _jsxs("div", { className: "flex items-center gap-2 shrink-0", children: [customer?.storeAccess?.length > 1 ? (_jsxs(Select, { value: selectedStore?.storeId, onValueChange: handleStoreChange, children: [_jsx(SelectTrigger, { className: "border-0 bg-white/10 text-white h-9 px-3 gap-1.5 focus:ring-0 w-auto max-w-[140px] sm:max-w-[200px] hover:bg-white/20 transition-colors rounded-xl", children: _jsx(SelectValue, { placeholder: "Store", value: selectedStore ? `${tierInfo[selectedStore.tier]?.emoji || ""} ${selectedStore.storeName?.replace("Store Account ", "S")}` : "" }) }), _jsx(SelectContent, { className: "bg-white text-black shadow-2xl border-gray-200 rounded-2xl", children: customer.storeAccess.map((store) => (_jsx(SelectItem, { value: store.storeId, children: _jsxs("div", { className: "flex items-center gap-2 py-1", children: [_jsx("span", { className: "text-base", children: tierInfo[store.tier]?.emoji }), _jsxs("div", { className: "flex flex-col", children: [_jsx("span", { className: "font-black text-[10px] uppercase tracking-tight", children: store.storeName }), _jsxs("span", { className: "text-[9px] text-gray-400 font-bold uppercase", children: [tierInfo[store.tier]?.name, " Level"] })] })] }) }, store.storeId))) })] })) : (_jsxs("div", { className: "bg-white/10 px-3 py-1.5 rounded-xl text-[10px] font-black uppercase flex items-center gap-2 border border-white/5", children: [_jsx("span", { children: selectedStore ? tierInfo[selectedStore.tier]?.emoji : "🏢" }), _jsx("span", { className: "hidden sm:inline", children: selectedStore?.storeName || "Main Store" })] })), _jsxs(Button, { variant: "outline", size: "sm", className: "relative bg-white text-black hover:bg-gray-100 h-9 px-3 gap-1.5 rounded-xl border-0 shadow-lg shadow-black/10", onClick: () => setIsCartOpen(true), children: [_jsx(ShoppingCart, { className: "h-4 w-4 shrink-0" }), _jsx("span", { className: "hidden sm:inline text-xs font-black uppercase", children: "Cart" }), cart.length > 0 && (_jsx(Badge, { className: "absolute -top-1 -right-1 bg-red-600 text-white text-[9px] font-black p-0 h-4 w-4 flex items-center justify-center border-2 border-black rounded-full", children: cart.length }))] })] })] }) }) }), _jsxs("main", { className: "container mx-auto px-4 py-5 sm:py-8", children: [_jsxs("div", { className: "flex flex-col sm:flex-row gap-3 mb-6", children: [_jsxs("div", { className: "relative flex-1", children: [_jsx(Search, { className: "absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" }), _jsx(Input, { placeholder: "\u0E04\u0E49\u0E19\u0E2B\u0E32\u0E2A\u0E34\u0E19\u0E04\u0E49\u0E32...", value: searchTerm, onChange: (e) => setSearchTerm(e.target.value), className: "pl-10 h-10 bg-white" })] }), _jsxs(Select, { value: filterCategory, onValueChange: setFilterCategory, children: [_jsx(SelectTrigger, { className: "w-full sm:w-[180px]", children: _jsxs("div", { className: "flex items-center gap-2", children: [_jsx(Filter, { className: "h-4 w-4 shrink-0" }), _jsx(SelectValue, { placeholder: "Category", value: filterCategory === 'all' ? 'All Categories' : filterCategory })] }) }), _jsxs(SelectContent, { className: "bg-white text-black", children: [_jsx(SelectItem, { value: "all", children: "All Categories" }), categories.map((category) => (_jsx(SelectItem, { value: category, children: category }, category)))] })] })] }), filteredProducts.length === 0 ? (_jsx("div", { className: "text-center py-16 text-muted-foreground", children: "No products found in this store" })) : (_jsx("div", { className: "grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5", children: filteredProducts.map((product) => (_jsxs(Card, { className: "overflow-hidden hover:shadow-lg transition-shadow flex flex-col h-full border border-gray-100 rounded-3xl", children: [_jsxs("div", { className: "aspect-square bg-gray-100 overflow-hidden relative", children: [_jsx(ImageWithFallback, { src: product.imageUrl, alt: product.name, className: "w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" }), product.status !== "available" && (_jsx(Badge, { variant: "destructive", className: "absolute top-2 left-2 uppercase text-[8px] font-bold", children: product.status })), product.isCustomPrice && (_jsx(Badge, { className: "absolute top-2 right-2 bg-yellow-400 text-black border-0 text-[8px] font-black uppercase px-1.5 h-4", children: "Special" }))] }), _jsxs("div", { className: "p-3 sm:p-4 flex flex-col flex-1 gap-2", children: [_jsxs("div", { children: [_jsx("p", { className: "text-[10px] text-gray-400 font-black uppercase tracking-widest mb-1", children: product.category }), _jsx("h3", { className: "font-bold text-sm leading-tight line-clamp-2 min-h-[2.5rem] text-gray-900", children: product.name })] }), _jsxs("div", { className: "mt-auto pt-1", children: [_jsxs("div", { className: "flex items-baseline gap-1", children: [_jsxs("span", { className: "text-lg sm:text-xl font-black text-black", children: ["\u0E3F", product.customerPrice?.toLocaleString()] }), _jsx("span", { className: "text-[9px] text-gray-400 font-bold lowercase", children: "/ unit" })] }), product.savings > 0 && _jsxs("p", { className: "text-[10px] text-green-600 font-bold", children: ["\u0E1B\u0E23\u0E30\u0E2B\u0E22\u0E31\u0E14 \u0E3F", product.savings?.toLocaleString()] }), _jsxs("p", { className: "text-[9px] text-gray-400 mt-1", children: ["Min. ", product.minOrder, " \u00B7 Stock ", product.stock?.toLocaleString()] })] }), _jsxs(Button, { className: "w-full bg-black text-white hover:bg-gray-800 h-9 rounded-2xl text-[11px] font-black uppercase tracking-wider", onClick: () => openQuantityModal(product), disabled: product.status === "out of stock", children: [_jsx(ShoppingCart, { className: "h-3.5 w-3.5 mr-1.5 shrink-0" }), _jsx("span", { className: "truncate", children: product.status === "out of stock" ? "หมดสต็อก" : "ใส่ตะกร้า" })] })] })] }, product.id))) }))] }), _jsx(Dialog, { open: !!quantityModalProduct, onOpenChange: (open) => !open && setQuantityModalProduct(null), children: _jsx(DialogContent, { className: "max-w-sm rounded-[2rem] p-6 overflow-hidden", children: quantityModalProduct && (_jsxs("div", { className: "space-y-6", children: [_jsxs("div", { className: "flex items-center gap-4", children: [_jsx("div", { className: "w-20 h-20 bg-gray-50 rounded-2xl overflow-hidden shrink-0 border border-gray-100", children: _jsx(ImageWithFallback, { src: quantityModalProduct.imageUrl, alt: quantityModalProduct.name, className: "w-full h-full object-cover" }) }), _jsxs("div", { className: "min-w-0", children: [_jsx("h3", { className: "font-bold text-sm leading-tight text-black line-clamp-2", children: quantityModalProduct.name }), _jsxs("p", { className: "text-xs text-gray-400 mt-1 uppercase font-bold tracking-wider", children: ["\u0E3F", quantityModalProduct.customerPrice.toLocaleString(), " / unit"] })] })] }), _jsxs("div", { className: "space-y-3", children: [_jsx(Label, { className: "text-[10px] uppercase font-black text-gray-400 tracking-[0.2em] px-1", children: "Specify Quantity" }), _jsx("div", { className: "flex items-center gap-4", children: _jsxs("div", { className: "flex items-center bg-gray-100 rounded-2xl p-1 gap-1 flex-1", children: [_jsx("button", { onClick: () => setInputQuantity(prev => Math.max(quantityModalProduct.minOrder || 1, prev - 1)), className: "w-10 h-10 flex items-center justify-center bg-white rounded-xl shadow-sm active:scale-90 transition-all disabled:opacity-30", disabled: inputQuantity <= (quantityModalProduct.minOrder || 1), children: _jsx(Minus, { className: "h-4 w-4" }) }), _jsx(Input, { type: "number", value: inputQuantity, onChange: (e) => setInputQuantity(parseInt(e.target.value) || 0), className: "border-0 bg-transparent text-center font-black text-lg h-10 focus:ring-0" }), _jsx("button", { onClick: () => setInputQuantity(prev => prev + 1), className: "w-10 h-10 flex items-center justify-center bg-white rounded-xl shadow-sm active:scale-90 transition-all", children: _jsx(Plus, { className: "h-4 w-4" }) })] }) }), _jsxs("p", { className: "text-[10px] text-center text-gray-400 font-bold italic", children: ["* Minimum order: ", quantityModalProduct.minOrder, " units"] })] }), _jsxs("div", { className: "bg-gray-50 rounded-2xl p-4 flex justify-between items-center border border-gray-100", children: [_jsx("span", { className: "text-[10px] uppercase font-black text-gray-400", children: "Total Price" }), _jsxs("span", { className: "text-xl font-black text-black", children: ["\u0E3F", (quantityModalProduct.customerPrice * inputQuantity).toLocaleString()] })] }), _jsxs("div", { className: "flex gap-2", children: [_jsx(Button, { variant: "outline", onClick: () => setQuantityModalProduct(null), className: "flex-1 h-12 rounded-2xl font-bold", children: "Cancel" }), _jsx(Button, { onClick: handleConfirmAddToCart, className: "flex-1 h-12 bg-black text-white rounded-2xl font-black shadow-lg", children: "Add to Cart" })] })] })) }) }), isCartOpen && (_jsx("div", { className: "fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-300", children: _jsxs("div", { className: "bg-white w-full max-w-xl rounded-t-[2.5rem] sm:rounded-[2.5rem] max-h-[90vh] flex flex-col overflow-hidden animate-in slide-in-from-bottom duration-500 shadow-2xl", children: [_jsxs("div", { className: "p-6 border-b border-gray-50 flex items-center justify-between", children: [_jsxs("div", { children: [_jsx("h2", { className: "font-black text-xl tracking-tight text-black", children: "Your Cart" }), _jsxs("p", { className: "text-[10px] text-gray-400 font-bold uppercase tracking-widest", children: [cartItemsCount, " items selected"] })] }), _jsx(Button, { variant: "ghost", size: "icon", onClick: () => setIsCartOpen(false), className: "rounded-full h-10 w-10 hover:bg-gray-100", children: _jsx(X, { className: "h-5 w-5" }) })] }), _jsx("div", { className: "flex-1 overflow-y-auto p-6 space-y-6", children: cart.length === 0 ? (_jsxs("div", { className: "text-center py-20", children: [_jsx("div", { className: "w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4 border border-gray-100", children: _jsx(ShoppingCart, { className: "h-10 w-10 text-gray-200" }) }), _jsx("p", { className: "text-gray-400 font-bold uppercase text-xs tracking-widest", children: "Cart is empty" })] })) : (cart.map((item) => (_jsxs("div", { className: "flex gap-4 group", children: [_jsx("div", { className: "w-20 h-20 bg-gray-50 rounded-2xl overflow-hidden shrink-0 border border-gray-100 shadow-sm", children: _jsx(ImageWithFallback, { src: item.imageUrl, className: "w-full h-full object-cover" }) }), _jsxs("div", { className: "flex-1 min-w-0 flex flex-col justify-center", children: [_jsxs("div", { className: "flex justify-between items-start mb-1", children: [_jsx("p", { className: "text-sm font-bold text-black truncate pr-2", children: item.name }), _jsx(Button, { variant: "ghost", size: "icon", onClick: () => removeFromCart(item.id), className: "text-gray-300 hover:text-red-500 h-6 w-6 rounded-full", children: _jsx(Trash2, { className: "h-3.5 w-3.5" }) })] }), _jsxs("p", { className: "text-[10px] text-gray-400 font-bold uppercase mb-2", children: ["\u0E3F", item.customerPrice.toLocaleString(), " ", _jsx("span", { className: "mx-1", children: "/" }), " unit"] }), _jsxs("div", { className: "flex items-center justify-between", children: [_jsxs("div", { className: "flex items-center bg-gray-100 rounded-xl p-1 gap-1", children: [_jsx("button", { onClick: () => updateQuantity(item.id, item.quantity - 1), disabled: item.quantity <= (item.minOrder || 1), className: "w-7 h-7 flex items-center justify-center bg-white rounded-lg shadow-sm disabled:opacity-30 active:scale-90 transition-all", children: _jsx(Minus, { className: "h-3 w-3" }) }), _jsx(Input, { type: "number", value: item.quantity, onChange: (e) => updateQuantity(item.id, parseInt(e.target.value) || 0), className: "w-12 border-0 bg-transparent text-center font-black text-xs h-7 p-0 focus:ring-0" }), _jsx("button", { onClick: () => updateQuantity(item.id, item.quantity + 1), className: "w-7 h-7 flex items-center justify-center bg-white rounded-lg shadow-sm active:scale-90 transition-all", children: _jsx(Plus, { className: "h-3 w-3" }) })] }), _jsxs("p", { className: "font-black text-sm text-black", children: ["\u0E3F", (item.customerPrice * item.quantity).toLocaleString()] })] })] })] }, item.id)))) }), cart.length > 0 && (_jsxs("div", { className: "p-6 bg-gray-50 border-t border-gray-100 space-y-6", children: [_jsxs("div", { className: "space-y-4", children: [_jsxs("div", { className: "flex justify-between items-center", children: [_jsx("span", { className: "text-gray-400 font-black uppercase text-xs tracking-widest", children: "Grand Total" }), _jsxs("span", { className: "text-2xl font-black text-black tracking-tighter", children: ["\u0E3F", cartTotal.toLocaleString()] })] }), _jsxs("div", { className: "space-y-2", children: [_jsx(Label, { className: "text-[10px] uppercase font-black text-gray-400 tracking-[0.2em] px-1", children: "Shipping Notes" }), _jsx(Textarea, { placeholder: "e.g. Please pack carefully, ship before 5 PM...", value: checkoutNotes, onChange: (e) => setCheckoutNotes(e.target.value), className: "bg-white rounded-2xl border-gray-200 focus:ring-black h-20 text-sm py-3" })] })] }), _jsxs(Button, { className: "w-full h-14 bg-black text-white rounded-2xl text-base font-black shadow-2xl shadow-black/20 group relative overflow-hidden", onClick: handlePreviewOrder, disabled: isSubmitting, children: [_jsxs("span", { className: `flex items-center gap-2 transition-all ${isSubmitting ? 'opacity-0' : 'opacity-100'}`, children: ["Review Order ", _jsx(ArrowRight, { className: "h-4 w-4 group-hover:translate-x-1 transition-transform" })] }), isSubmitting && (_jsx("div", { className: "absolute inset-0 flex items-center justify-center", children: _jsx(Loader2, { className: "h-6 w-6 animate-spin text-white" }) }))] })] }))] }) })), _jsx(Dialog, { open: isPreviewOpen, onOpenChange: (open) => !open && setIsPreviewOpen(false), children: _jsxs(DialogContent, { className: "max-w-md rounded-[2.5rem] p-0 overflow-hidden border-0 shadow-2xl", children: [_jsxs("div", { className: "bg-black p-8 text-white", children: [_jsxs("div", { className: "flex items-center gap-3 mb-2", children: [_jsx(Receipt, { className: "h-6 w-6 text-green-400" }), _jsx("h2", { className: "text-2xl font-black tracking-tight uppercase", children: "Review Order" })] }), _jsx("p", { className: "text-white/60 text-xs font-bold uppercase tracking-widest", children: "Please check your totals before placing the order" })] }), previewData && (_jsxs("div", { className: "p-8 space-y-8", children: [_jsxs("div", { className: "space-y-4", children: [_jsxs("div", { className: "flex justify-between items-center text-sm", children: [_jsx("span", { className: "text-gray-400 font-bold uppercase", children: "Subtotal" }), _jsxs("span", { className: "font-black text-black", children: ["\u0E3F", previewData.subtotal.toLocaleString()] })] }), (previewData.promotions || []).length > 0 && (_jsxs("div", { className: "space-y-3 bg-blue-50/50 rounded-2xl p-4 border border-blue-100/50", children: [_jsxs("p", { className: "text-[10px] font-black text-blue-400 uppercase tracking-widest flex items-center gap-1.5", children: [_jsx(Tag, { className: "h-3 w-3" }), " Applied Promotions"] }), previewData.promotions.map((promo, idx) => (_jsxs("div", { className: "flex justify-between items-center", children: [_jsx("span", { className: "text-xs font-bold text-blue-700", children: promo.name }), _jsxs("span", { className: "text-xs font-black text-blue-700", children: ["-\u0E3F", promo.discount.toLocaleString()] })] }, idx)))] })), _jsxs("div", { className: "pt-4 border-t border-dashed border-gray-200 flex justify-between items-end", children: [_jsxs("div", { children: [_jsx("p", { className: "text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-1", children: "Final Amount" }), _jsxs("p", { className: "text-3xl font-black text-black tracking-tighter", children: ["\u0E3F", previewData.totalAmount.toLocaleString()] })] }), (previewData.totalDiscount > 0) && (_jsxs(Badge, { className: "bg-green-100 text-green-700 border-green-200 text-[10px] font-black uppercase mb-1.5 h-6 px-3", children: ["Saved \u0E3F", previewData.totalDiscount.toLocaleString()] }))] })] }), _jsxs("div", { className: "flex gap-3", children: [_jsx(Button, { variant: "outline", onClick: () => {
                                                setIsPreviewOpen(false);
                                                setIsCartOpen(true);
                                            }, className: "flex-1 h-14 rounded-2xl font-bold border-gray-200 hover:bg-gray-50 active:scale-95 transition-transform", children: "Edit Cart" }), _jsx(Button, { onClick: handleSubmitOrder, className: "flex-[1.5] h-14 bg-black text-white rounded-2xl font-black shadow-xl shadow-black/20 active:scale-95 transition-all disabled:opacity-50", disabled: isSubmitting, children: isSubmitting ? _jsx(Loader2, { className: "h-6 w-6 animate-spin" }) : "Place Order Now" })] })] }))] }) }), _jsx("footer", { className: "mt-20 border-t border-gray-50 bg-white py-12", children: _jsxs("div", { className: "container mx-auto px-4 text-center", children: [_jsx("div", { className: "bg-black text-white px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-widest inline-block mb-4", children: "Official Catalog" }), _jsx("p", { className: "text-[10px] font-bold text-gray-300 uppercase tracking-[0.3em]", children: "\u00A9 2026 LINE@ Bulk Order System" })] }) })] }));
}
