import { lazy, Suspense, useEffect } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";

import "@/App.css";
import Layout from "./components/layout/Layout";
import ErrorBoundary from "./components/ErrorBoundary";
import InstallPrompt from "./components/InstallPrompt";
import { useThemeStore } from "./store/themeStore";
import { registerPwa } from "./lib/pwa";
import { monitoring } from "./lib/monitoring";
import { ChartSkeleton } from "./components/skeletons/Skeletons";

// Code-split each route
const Dashboard = lazy(() => import("./pages/Dashboard"));
const StockDetails = lazy(() => import("./pages/StockDetails"));
const Watchlist = lazy(() => import("./pages/Watchlist"));
const Portfolio = lazy(() => import("./pages/Portfolio"));
const NotFound = lazy(() => import("./pages/NotFound"));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
      staleTime: 30_000,
    },
  },
});

function PageLoader() {
  return (
    <div className="space-y-6">
      <div className="skeleton h-12 w-64 rounded" />
      <ChartSkeleton height={300} />
    </div>
  );
}

function App() {
  const init = useThemeStore((s) => s.init);

  useEffect(() => {
    init();
    monitoring.init();
    registerPwa();
  }, [init]);

  return (
    <QueryClientProvider client={queryClient}>
      <ErrorBoundary>
        <BrowserRouter>
          <Layout>
            <Suspense fallback={<PageLoader />}>
              <Routes>
                <Route path="/" element={<Dashboard />} />
                <Route path="/stocks/:symbol" element={<StockDetails />} />
                <Route path="/watchlist" element={<Watchlist />} />
                <Route path="/portfolio" element={<Portfolio />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          </Layout>
          <InstallPrompt />
        </BrowserRouter>
      </ErrorBoundary>
      <Toaster
        position="bottom-right"
        richColors
        closeButton
        toastOptions={{
          classNames: { toast: "font-sans" },
        }}
      />
    </QueryClientProvider>
  );
}

export default App;
