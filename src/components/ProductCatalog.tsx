import { useState, useEffect, useMemo } from "react";

import { ShoppingCart, Search, Filter, Plus, Minus, Trash2, User, X, Loader2, CheckCircle2, ArrowRight, Tag, Receipt } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, Input, Badge, Label, Textarea } from "@/components/ui/ui-base";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { ImageWithFallback } from "@/components/ImageWithFallback";
import { api } from "@/utils/api";
import { toast } from "sonner";
import liff from "@line/liff";

// Prevent multiple initialization attempts
let liffInitializationPromise: Promise<void> | null = null;

type CustomerTier = "bronze" | "silver" | "gold" | "platinum";

const tierInfo: Record<CustomerTier, { emoji: string; name: string; discount: string }> = {
  bronze: { emoji: "🥉", name: "Bronze", discount: "Standard Price" },
  silver: { emoji: "🥈", name: "Silver", discount: "5-7% Off" },
  gold: { emoji: "🥇", name: "Gold", discount: "10-13% Off" },
  platinum: { emoji: "💎", name: "Platinum", discount: "15-20% Off" },
};

export function ProductCatalog() {
  const [customer, setCustomer] = useState<any>(null);
  const [selectedStore, setSelectedStore] = useState<any>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterCategory, setFilterCategory] = useState<string>("all");
  const [cart, setCart] = useState<any[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [previewData, setPreviewData] = useState<any>(null);
  const [checkoutNotes, setCheckoutNotes] = useState("");
  const [liffUserId, setLiffUserId] = useState<string>("");
  const [lineName, setLineName] = useState<string>("");
  const [isNotRegistered, setIsNotRegistered] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState<any>(null);

  // New state for quantity selection modal
  const [quantityModalProduct, setQuantityModalProduct] = useState<any>(null);
  const [inputQuantity, setInputQuantity] = useState<number>(1);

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
      } catch (err: any) {
        console.error("LIFF Initialization failed", err);
        if (err.toString().includes("code_verifier")) {
          sessionStorage.clear();
          window.location.href = window.location.origin + window.location.pathname;
        }
      }
    };

    initLiff();
  }, []);

  const fetchCustomerByLineId = async (lineId: string) => {
    try {
      const found = await api.get<any>(`/customers/line/${lineId}`);
      if (found) {
        setIsNotRegistered(false);
        fetchCatalog(found.id);
      } else {
        setIsNotRegistered(true);
        setIsLoading(false);
      }
    } catch (err) {
      console.error("Failed to fetch customer by lineId", err);
      setIsNotRegistered(true);
      setIsLoading(false);
    }
  };

  const fetchCatalog = async (id: string, storeId?: string) => {
    setIsLoading(true);
    try {
      let currentStoreId = storeId;
      if (!currentStoreId) {
        const custRes = await api.get<any>(`/customers/${id}`);
        if (!custRes) {
          toast.error("Customer not found");
          setIsLoading(false);
          return;
        }
        setCustomer(custRes);
        if (custRes.storeAccess?.length > 0) {
          currentStoreId = custRes.storeAccess[0].storeId;
        } else {
          currentStoreId = "3a";
        }
      }

      const catalogRes = await api.get<any>(`/customers/${id}/catalog?storeId=${currentStoreId}`);
      setCustomer(catalogRes.customer);
      setSelectedStore(catalogRes.store);
      setProducts(catalogRes.products);
    } catch (err: any) {
      toast.error(err.message || "Failed to fetch catalog");
    } finally {
      setIsLoading(false);
    }
  };

  const handleStoreChange = (storeId: string) => {
    if (!customer?.id) return;
    setCart([]);
    fetchCatalog(customer.id, storeId);
  };

  const filteredProducts = products.filter((product) => {
    const matchesSearch =
      product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (product.description && product.description.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesCategory = filterCategory === "all" || product.category === filterCategory;
    return matchesSearch && matchesCategory;
  });

  const categories = useMemo(() => Array.from(new Set(products.map((p) => p.category))), [products]);

  const openQuantityModal = (product: any) => {
    setQuantityModalProduct(product);
    setInputQuantity(product.minOrder || 1);
  };

  const handleConfirmAddToCart = () => {
    if (!quantityModalProduct) return;
    
    if (inputQuantity < (quantityModalProduct.minOrder || 1)) {
      toast.error(`Minimum order for this item is ${quantityModalProduct.minOrder}`);
      return;
    }

    const existing = cart.find((item) => item.id === quantityModalProduct.id);
    if (existing) {
      setCart(cart.map((item) =>
        item.id === quantityModalProduct.id ? { ...item, quantity: item.quantity + inputQuantity } : item
      ));
    } else {
      setCart([...cart, { ...quantityModalProduct, quantity: inputQuantity }]);
    }
    
    toast.success(`Added ${quantityModalProduct.name} to cart`);
    setQuantityModalProduct(null);
  };

  const updateQuantity = (productId: string, newQuantity: number) => {
    setCart(cart.map((item) =>
      item.id === productId ? { ...item, quantity: newQuantity } : item
    ));
  };

  const removeFromCart = (productId: string) => {
    setCart(cart.filter((item) => item.id !== productId));
  };

  const handlePreviewOrder = async () => {
    if (cart.length === 0 || isSubmitting) return;
    
    // Validate minimum quantities
    for (const item of cart) {
      if (item.quantity < (item.minOrder || 1)) {
        toast.error(`${item.name} requires a minimum of ${item.minOrder || 1} units`);
        return;
      }
    }

    setIsSubmitting(true);
    try {
      const response = await api.post<any>("/orders/preview", {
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
    } catch (err: any) {
      toast.error(err.message || "Failed to calculate preview");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmitOrder = async () => {
    if (cart.length === 0 || isSubmitting) return;
    
    setIsSubmitting(true);
    try {
      const response = await api.post<any>("/orders", {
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
    } catch (err: any) {
      toast.error(err.message || "Failed to submit order");
    } finally {
      setIsSubmitting(false);
    }
  };

  const cartTotal = cart.reduce((sum, item) => sum + item.customerPrice * item.quantity, 0);
  const cartItemsCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  if (isLoading && !customer) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardHeader><CardTitle>Loading...</CardTitle></CardHeader>
          <CardContent className="flex flex-col items-center py-10">
            <Loader2 className="h-10 w-10 animate-spin text-muted-foreground mb-4" />
            <p className="text-muted-foreground text-sm font-medium">Initializing LINE Account...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (orderSuccess) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="max-w-md w-full overflow-hidden border-0 shadow-2xl">
          <div className="bg-green-500 py-12 flex justify-center">
            <div className="bg-white rounded-full p-4 animate-bounce">
              <CheckCircle2 className="h-12 w-12 text-green-500" />
            </div>
          </div>
          <CardHeader className="text-center">
            <CardTitle className="text-2xl font-black">Order Successful!</CardTitle>
            <p className="text-muted-foreground text-sm">Your order has been sent to our staff.</p>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="bg-gray-50 rounded-2xl p-4 border border-gray-100 space-y-3">
              <div className="flex justify-between items-center text-xs">
                <span className="text-gray-400 font-bold uppercase tracking-widest">Order ID</span>
                <span className="font-mono font-bold text-black">{orderSuccess.orderId}</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-gray-400 font-bold uppercase tracking-widest">Invoice</span>
                <span className="font-mono font-bold text-black">{orderSuccess.billId}</span>
              </div>
              <div className="border-t border-gray-200 pt-3 flex justify-between items-center">
                <span className="text-gray-900 font-black">Total Amount</span>
                <span className="text-xl font-black text-green-600">฿{orderSuccess.total.toLocaleString()}</span>
              </div>
            </div>
            
            <div className="text-center space-y-2">
              <p className="text-xs text-gray-400 leading-relaxed italic">
                * Please wait for our staff to confirm your order via LINE chat. You can now close this window or continue shopping.
              </p>
            </div>

            <Button 
              className="w-full h-12 bg-black text-white rounded-2xl font-black shadow-lg" 
              onClick={() => {
                setOrderSuccess(null);
                fetchCatalog(customer.id, selectedStore.storeId);
              }}
            >
              Continue Shopping
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isNotRegistered) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4 text-center">
        <Card className="max-w-md w-full overflow-hidden shadow-2xl border-0">
          <div className="bg-black py-10 flex justify-center">
            <div className="relative">
              <User className="h-20 w-16 text-white" />
              <div className="absolute -bottom-1 -right-1 bg-red-500 rounded-full p-1 border-4 border-black">
                <X className="h-4 w-4 text-white" />
              </div>
            </div>
          </div>
          <CardHeader>
            <CardTitle className="text-2xl font-black">Member Not Found</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <p className="text-muted-foreground font-medium">Hello, <span className="text-black font-bold">{lineName}</span></p>
              <p className="text-sm text-gray-500 leading-relaxed px-4">
                Your LINE account is not yet registered in our membership system.
              </p>
            </div>
            
            <div className="bg-gray-100 p-4 rounded-2xl border border-gray-200">
              <p className="text-[10px] uppercase font-bold text-gray-400 mb-1 tracking-widest">Your LINE User ID</p>
              <p className="text-xs font-mono font-bold text-black select-all">{liffUserId}</p>
            </div>

            <div className="pt-2">
              <Button 
                className="w-full h-12 bg-black text-white rounded-2xl font-bold shadow-lg" 
                onClick={() => window.location.reload()}
              >
                Retry Authorization
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header - Modern Classic */}
      <header className="border-b border-border bg-black text-white sticky top-0 z-50">
        <div className="container mx-auto px-4 py-3">
          <div className="flex items-center justify-between gap-3">
            {/* Left: Identity */}
            <div className="min-w-0">
              <h1 className="text-sm font-black leading-tight truncate uppercase tracking-tight">
                {lineName || "Member Catalog"}
              </h1>
              <div className="flex items-center gap-1.5 opacity-60">
                <div className="w-1 h-1 bg-green-500 rounded-full animate-pulse" />
                <p className="text-[9px] font-mono truncate tracking-tighter">
                  {liffUserId || "LINE Authenticated"}
                </p>
              </div>
            </div>

            {/* Right: Controls */}
            <div className="flex items-center gap-2 shrink-0">
              {/* Store Switcher */}
              {customer?.storeAccess?.length > 1 ? (
                <Select
                  value={selectedStore?.storeId}
                  onValueChange={handleStoreChange}
                >
                  <SelectTrigger className="border-0 bg-white/10 text-white h-9 px-3 gap-1.5 focus:ring-0 w-auto max-w-[140px] sm:max-w-[200px] hover:bg-white/20 transition-colors rounded-xl">
                    <SelectValue placeholder="Store" value={selectedStore ? `${tierInfo[selectedStore.tier as CustomerTier]?.emoji || ""} ${selectedStore.storeName?.replace("Store Account ", "S")}` : ""} />
                  </SelectTrigger>
                  <SelectContent className="bg-white text-black shadow-2xl border-gray-200 rounded-2xl">
                    {customer.storeAccess.map((store: any) => (
                      <SelectItem key={store.storeId} value={store.storeId}>
                        <div className="flex items-center gap-2 py-1">
                          <span className="text-base">{tierInfo[store.tier as CustomerTier]?.emoji}</span>
                          <div className="flex flex-col">
                            <span className="font-black text-[10px] uppercase tracking-tight">{store.storeName}</span>
                            <span className="text-[9px] text-gray-400 font-bold uppercase">{tierInfo[store.tier as CustomerTier]?.name} Level</span>
                          </div>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <div className="bg-white/10 px-3 py-1.5 rounded-xl text-[10px] font-black uppercase flex items-center gap-2 border border-white/5">
                  <span>{selectedStore ? tierInfo[selectedStore.tier as CustomerTier]?.emoji : "🏢"}</span>
                  <span className="hidden sm:inline">{selectedStore?.storeName || "Main Store"}</span>
                </div>
              )}

              {/* Cart Toggle */}
              <Button
                variant="outline"
                size="sm"
                className="relative bg-white text-black hover:bg-gray-100 h-9 px-3 gap-1.5 rounded-xl border-0 shadow-lg shadow-black/10"
                onClick={() => setIsCartOpen(true)}
              >
                <ShoppingCart className="h-4 w-4 shrink-0" />
                <span className="hidden sm:inline text-xs font-black uppercase">Cart</span>
                {cart.length > 0 && (
                  <Badge className="absolute -top-1 -right-1 bg-red-600 text-white text-[9px] font-black p-0 h-4 w-4 flex items-center justify-center border-2 border-black rounded-full">
                    {cart.length}
                  </Badge>
                )}
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-5 sm:py-8">
        {/* Search & Filter */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="relative flex-1 min-w-0">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 sm:h-5 sm:w-5 text-muted-foreground" />
            <Input
              placeholder="ค้นหาสินค้า..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 sm:pl-11 h-10 sm:h-12 bg-white text-sm sm:text-base w-full"
            />
          </div>
          <Select value={filterCategory} onValueChange={setFilterCategory}>
            <SelectTrigger className="w-full sm:w-[220px] h-10 sm:h-12 text-sm sm:text-base">
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4 shrink-0" />
                <SelectValue placeholder="Category" value={filterCategory === 'all' ? 'All Categories' : filterCategory} />
              </div>
            </SelectTrigger>
            <SelectContent className="bg-white text-black">
              <SelectItem value="all">All Categories</SelectItem>
              {categories.map((category: any) => (
                <SelectItem key={category} value={category}>{category}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Product Grid */}
        {filteredProducts.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground">No products found in this store</div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
            {filteredProducts.map((product) => (
              <Card key={product.id} className="overflow-hidden hover:shadow-lg transition-shadow flex flex-col h-full border border-gray-100 rounded-3xl">
                <div className="aspect-square bg-gray-100 overflow-hidden relative">
                  <ImageWithFallback src={product.imageUrl} alt={product.name} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
                  {product.status !== "available" && (
                    <Badge variant="destructive" className="absolute top-2 left-2 uppercase text-[8px] font-bold">
                      {product.status}
                    </Badge>
                  )}
                  {product.isCustomPrice && (
                    <Badge className="absolute top-2 right-2 bg-yellow-400 text-black border-0 text-[8px] font-black uppercase px-1.5 h-4">
                      Special
                    </Badge>
                  )}
                </div>

                <div className="p-3 sm:p-4 flex flex-col flex-1 gap-2">
                  <div>
                    <p className="text-[10px] text-gray-400 font-black uppercase tracking-widest mb-1">{product.category}</p>
                    <h3 className="font-bold text-sm leading-tight line-clamp-2 min-h-[2.5rem] text-gray-900">{product.name}</h3>
                  </div>

                  <div className="mt-auto pt-1">
                    <div className="flex items-baseline gap-1">
                      <span className="text-lg sm:text-xl font-black text-black">฿{product.customerPrice?.toLocaleString()}</span>
                      <span className="text-[9px] text-gray-400 font-bold lowercase">/ ชิ้น</span>
                    </div>
                    {product.savings > 0 && <p className="text-[10px] text-green-600 font-bold">ประหยัด ฿{product.savings?.toLocaleString()}</p>}
                    <p className="text-[9px] text-gray-400 mt-1">ขั้นต่ำ. {product.minOrder} · คงเหลือ {product.stock?.toLocaleString()}</p>
                  </div>

                  <Button
                    className="w-full bg-black text-white hover:bg-gray-800 h-9 rounded-2xl text-[11px] font-black uppercase tracking-wider"
                    onClick={() => openQuantityModal(product)}
                    disabled={product.status === "out of stock"}
                  >
                    <ShoppingCart className="h-3.5 w-3.5 mr-1.5 shrink-0" />
                    <span className="truncate">{product.status === "out of stock" ? "หมดสต็อก" : "ใส่ตะกร้า"}</span>
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </main>

      {/* Quantity Selection Modal */}
      <Dialog open={!!quantityModalProduct} onOpenChange={(open) => !open && setQuantityModalProduct(null)}>
        <DialogContent className="max-w-sm rounded-[2rem] p-6 overflow-hidden">
          {quantityModalProduct && (
            <div className="space-y-6">
              <div className="flex items-center gap-4">
                <div className="w-20 h-20 bg-gray-50 rounded-2xl overflow-hidden shrink-0 border border-gray-100">
                  <ImageWithFallback src={quantityModalProduct.imageUrl} alt={quantityModalProduct.name} className="w-full h-full object-cover" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-bold text-sm leading-tight text-black line-clamp-2">{quantityModalProduct.name}</h3>
                  <p className="text-xs text-gray-400 mt-1 uppercase font-bold tracking-wider">฿{quantityModalProduct.customerPrice.toLocaleString()} / unit</p>
                </div>
              </div>

              <div className="space-y-3">
                <Label className="text-[10px] uppercase font-black text-gray-400 tracking-[0.2em] px-1">Specify Quantity</Label>
                <div className="flex items-center gap-4">
                  <div className="flex items-center bg-gray-100 rounded-2xl p-1 gap-1 flex-1">
                    <button 
                      onClick={() => setInputQuantity(prev => Math.max(quantityModalProduct.minOrder || 1, prev - 1))} 
                      className="w-10 h-10 flex items-center justify-center bg-white rounded-xl shadow-sm active:scale-90 transition-all disabled:opacity-30"
                      disabled={inputQuantity <= (quantityModalProduct.minOrder || 1)}
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <Input 
                      type="number" 
                      value={inputQuantity} 
                      onChange={(e) => setInputQuantity(parseInt(e.target.value) || 0)}
                      className="border-0 bg-transparent text-center font-black text-lg h-10 focus:ring-0"
                    />
                    <button 
                      onClick={() => setInputQuantity(prev => prev + 1)} 
                      className="w-10 h-10 flex items-center justify-center bg-white rounded-xl shadow-sm active:scale-90 transition-all"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <p className="text-[10px] text-center text-gray-400 font-bold italic">* Minimum order: {quantityModalProduct.minOrder} units</p>
              </div>

              <div className="bg-gray-50 rounded-2xl p-4 flex justify-between items-center border border-gray-100">
                <span className="text-[10px] uppercase font-black text-gray-400">Total Price</span>
                <span className="text-xl font-black text-black">฿{(quantityModalProduct.customerPrice * inputQuantity).toLocaleString()}</span>
              </div>

              <div className="flex gap-2">
                <Button variant="outline" onClick={() => setQuantityModalProduct(null)} className="flex-1 h-12 rounded-2xl font-bold">Cancel</Button>
                <Button onClick={handleConfirmAddToCart} className="flex-1 h-12 bg-black text-white rounded-2xl font-black shadow-lg">Add to Cart</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Cart Drawer Overlay */}
      {isCartOpen && (
        <div className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-300">
          <div className="bg-white w-full max-w-xl rounded-t-[2.5rem] sm:rounded-[2.5rem] max-h-[90vh] flex flex-col overflow-hidden animate-in slide-in-from-bottom duration-500 shadow-2xl">
            <div className="p-6 border-b border-gray-50 flex items-center justify-between">
              <div>
                <h2 className="font-black text-xl tracking-tight text-black">Your Cart</h2>
                <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">{cartItemsCount} items selected</p>
              </div>
              <Button variant="ghost" size="icon" onClick={() => setIsCartOpen(false)} className="rounded-full h-10 w-10 hover:bg-gray-100">
                <X className="h-5 w-5" />
              </Button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {cart.length === 0 ? (
                <div className="text-center py-20">
                  <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4 border border-gray-100">
                    <ShoppingCart className="h-10 w-10 text-gray-200" />
                  </div>
                  <p className="text-gray-400 font-bold uppercase text-xs tracking-widest">Cart is empty</p>
                </div>
              ) : (
                cart.map((item) => (
                  <div key={item.id} className="flex gap-4 group">
                    <div className="w-20 h-20 bg-gray-50 rounded-2xl overflow-hidden shrink-0 border border-gray-100 shadow-sm">
                      <ImageWithFallback src={item.imageUrl} className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 min-w-0 flex flex-col justify-center">
                      <div className="flex justify-between items-start mb-1">
                        <p className="text-sm font-bold text-black truncate pr-2">{item.name}</p>
                        <Button variant="ghost" size="icon" onClick={() => removeFromCart(item.id)} className="text-gray-300 hover:text-red-500 h-6 w-6 rounded-full"><Trash2 className="h-3.5 w-3.5" /></Button>
                      </div>
                      <p className="text-[10px] text-gray-400 font-bold uppercase mb-2">฿{item.customerPrice.toLocaleString()} <span className="mx-1">/</span> unit</p>
                      
                      <div className="flex items-center justify-between">
                        <div className="flex items-center bg-gray-100 rounded-xl p-1 gap-1">
                          <button onClick={() => updateQuantity(item.id, item.quantity - 1)} disabled={item.quantity <= (item.minOrder || 1)} className="w-7 h-7 flex items-center justify-center bg-white rounded-lg shadow-sm disabled:opacity-30 active:scale-90 transition-all"><Minus className="h-3 w-3" /></button>
                          <Input 
                            type="number" 
                            value={item.quantity} 
                            onChange={(e) => updateQuantity(item.id, parseInt(e.target.value) || 0)}
                            className="w-12 border-0 bg-transparent text-center font-black text-xs h-7 p-0 focus:ring-0"
                          />
                          <button onClick={() => updateQuantity(item.id, item.quantity + 1)} className="w-7 h-7 flex items-center justify-center bg-white rounded-lg shadow-sm active:scale-90 transition-all"><Plus className="h-3 w-3" /></button>
                        </div>
                        <p className="font-black text-sm text-black">฿{(item.customerPrice * item.quantity).toLocaleString()}</p>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {cart.length > 0 && (
              <div className="p-6 bg-gray-50 border-t border-gray-100 space-y-6">
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-400 font-black uppercase text-xs tracking-widest">Grand Total</span>
                    <span className="text-2xl font-black text-black tracking-tighter">฿{cartTotal.toLocaleString()}</span>
                  </div>
                  
                  <div className="space-y-2">
                    <Label className="text-[10px] uppercase font-black text-gray-400 tracking-[0.2em] px-1">Shipping Notes</Label>
                    <Textarea
                      placeholder="e.g. Please pack carefully, ship before 5 PM..."
                      value={checkoutNotes}
                      onChange={(e) => setCheckoutNotes(e.target.value)}
                      className="bg-white rounded-2xl border-gray-200 focus:ring-black h-20 text-sm py-3"
                    />
                  </div>
                </div>

                <Button 
                  className="w-full h-14 bg-black text-white rounded-2xl text-base font-black shadow-2xl shadow-black/20 group relative overflow-hidden" 
                  onClick={handlePreviewOrder}
                  disabled={isSubmitting}
                >
                  <span className={`flex items-center gap-2 transition-all ${isSubmitting ? 'opacity-0' : 'opacity-100'}`}>
                    Review Order <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                  </span>
                  {isSubmitting && (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <Loader2 className="h-6 w-6 animate-spin text-white" />
                    </div>
                  )}
                </Button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Order Review Modal */}
      <Dialog open={isPreviewOpen} onOpenChange={(open) => !open && setIsPreviewOpen(false)}>
        <DialogContent className="max-w-md rounded-[2.5rem] p-0 overflow-hidden border-0 shadow-2xl">
          <div className="bg-black p-8 text-white">
            <div className="flex items-center gap-3 mb-2">
              <Receipt className="h-6 w-6 text-green-400" />
              <h2 className="text-2xl font-black tracking-tight uppercase">Review Order</h2>
            </div>
            <p className="text-white/60 text-xs font-bold uppercase tracking-widest">Please check your totals before placing the order</p>
          </div>

          {previewData && (
            <div className="p-8 space-y-8">
              {/* Main Summary */}
              <div className="space-y-4">
                <div className="flex justify-between items-center text-sm">
                  <span className="text-gray-400 font-bold uppercase">Subtotal</span>
                  <span className="font-black text-black">฿{previewData.subtotal.toLocaleString()}</span>
                </div>

                {/* Promotions Breakdown */}
                {(previewData.promotions || []).length > 0 && (
                  <div className="space-y-3 bg-blue-50/50 rounded-2xl p-4 border border-blue-100/50">
                    <p className="text-[10px] font-black text-blue-400 uppercase tracking-widest flex items-center gap-1.5">
                      <Tag className="h-3 w-3" /> Applied Promotions
                    </p>
                    {previewData.promotions.map((promo: any, idx: number) => (
                      <div key={idx} className="flex justify-between items-center">
                        <span className="text-xs font-bold text-blue-700">{promo.name}</span>
                        <span className="text-xs font-black text-blue-700">-฿{promo.discount.toLocaleString()}</span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="pt-4 border-t border-dashed border-gray-200 flex justify-between items-end">
                  <div>
                    <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-1">Final Amount</p>
                    <p className="text-3xl font-black text-black tracking-tighter">฿{previewData.totalAmount.toLocaleString()}</p>
                  </div>
                  {(previewData.totalDiscount > 0) && (
                    <Badge className="bg-green-100 text-green-700 border-green-200 text-[10px] font-black uppercase mb-1.5 h-6 px-3">
                      Saved ฿{previewData.totalDiscount.toLocaleString()}
                    </Badge>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3">
                <Button 
                  variant="outline" 
                  onClick={() => {
                    setIsPreviewOpen(false);
                    setIsCartOpen(true);
                  }} 
                  className="flex-1 h-14 rounded-2xl font-bold border-gray-200 hover:bg-gray-50 active:scale-95 transition-transform"
                >
                  Edit Cart
                </Button>
                <Button 
                  onClick={handleSubmitOrder} 
                  className="flex-[1.5] h-14 bg-black text-white rounded-2xl font-black shadow-xl shadow-black/20 active:scale-95 transition-all disabled:opacity-50"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? <Loader2 className="h-6 w-6 animate-spin" /> : "Place Order Now"}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <footer className="mt-20 border-t border-gray-50 bg-white py-12">
        <div className="container mx-auto px-4 text-center">
          <div className="bg-black text-white px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-widest inline-block mb-4">Official Catalog</div>
          <p className="text-[10px] font-bold text-gray-300 uppercase tracking-[0.3em]">© 2026 LINE@ Bulk Order System</p>
        </div>
      </footer>
    </div>
  );
}
