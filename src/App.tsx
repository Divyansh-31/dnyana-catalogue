import { Suspense, lazy } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

function RouteFallback(): JSX.Element {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#fff9f5] text-xs uppercase tracking-[0.2em] text-[#762f40]">
      Loading...
    </div>
  );
}

let ModeRoutes: () => JSX.Element;

if (import.meta.env.MODE === "admin") {
  const AdminLoginPage = lazy(() =>
    import("./pages/AdminLoginPage").then((m) => ({
      default: m.AdminLoginPage,
    })),
  );
  const AdminPage = lazy(() =>
    import("./pages/AdminPage").then((m) => ({
      default: m.AdminPage,
    })),
  );

  ModeRoutes = function AdminModeRoutes(): JSX.Element {
    return (
      <Routes>
        <Route path="/login" element={<AdminLoginPage />} />
        <Route path="/" element={<AdminPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    );
  };
} else {
  const HomePage = lazy(() =>
    import("./pages/HomePage").then((m) => ({
      default: m.HomePage,
    })),
  );
  const CataloguePage = lazy(() =>
    import("./pages/CataloguePage").then((m) => ({
      default: m.CataloguePage,
    })),
  );
  const NotFoundPage = lazy(() =>
    import("./pages/NotFoundPage").then((m) => ({
      default: m.NotFoundPage,
    })),
  );

  ModeRoutes = function PublicModeRoutes(): JSX.Element {
    return (
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/salon" element={<CataloguePage category="salon" />} />
        <Route path="/makeup" element={<CataloguePage category="makeup" />} />
        <Route
          path="/jewellery"
          element={<CataloguePage category="jewellery" />}
        />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    );
  };
}

export function App(): JSX.Element {
  return (
    <BrowserRouter>
      <Suspense fallback={<RouteFallback />}>
        <ModeRoutes />
      </Suspense>
    </BrowserRouter>
  );
}

export default App;
