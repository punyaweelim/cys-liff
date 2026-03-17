import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ProductCatalog } from "@/components/ProductCatalog";
import { Toaster } from "sonner";

function App() {
  return (
    <BrowserRouter>
      <Toaster position="top-center" mobilePosition="top-left" />
      <Routes>
        <Route path="/" element={<ProductCatalog />} />
        <Route path="/product-catalog" element={<ProductCatalog />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
