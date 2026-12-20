import { BrowserRouter, Route, Routes } from "react-router-dom";
import { AdminPage } from "./pages/AdminPage";
import { CataloguePage } from "./pages/CataloguePage";
import { HomePage } from "./pages/HomePage";

export function App(): JSX.Element {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/salon" element={<CataloguePage category="salon" />} />
        <Route path="/makeup" element={<CataloguePage category="makeup" />} />
        <Route path="/jewellery" element={<CataloguePage category="jewellery" />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="*" element={<HomePage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
