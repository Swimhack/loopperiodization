import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import React from "react";
import About from "./pages/About";
import Contact from "./pages/Contact";
import Schedule from "./pages/Schedule";
import NotFound from "./pages/NotFound";
import { ContentProvider } from "./content/cms";

const Editor = React.lazy(() => import("./pages/Editor"));
const EditorPreview = React.lazy(() => import("./pages/EditorPreview"));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,
      retry: 1,
    },
  },
});

const withPublishedContent = (page: React.ReactNode) => (
  <ContentProvider>{page}</ContentProvider>
);

const lazyPage = (page: React.ReactNode) => (
  <React.Suspense fallback={<div className="min-h-screen bg-[#070b12]" />}>{page}</React.Suspense>
);

const App = () => {
  return (
    <React.StrictMode>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <Routes>
              <Route path="/" element={withPublishedContent(<About />)} />
              <Route path="/about" element={<Navigate to="/" replace />} />
              <Route path="/coaching" element={<Navigate to="/" replace />} />
              <Route path="/massage" element={<Navigate to="/" replace />} />
              <Route path="/consultations" element={<Navigate to="/" replace />} />
              <Route path="/programs" element={<Navigate to="/" replace />} />
              <Route path="/schedule" element={withPublishedContent(<Schedule />)} />
              <Route path="/contact" element={withPublishedContent(<Contact />)} />
              {/* /edit and /admin are the same editor. /edit opens on the
                  assistant; /admin opens on the fields, which is what an
                  administrator arriving at the old address expects. */}
              <Route path="/edit" element={lazyPage(<Editor defaultTab="chat" />)} />
              <Route path="/edit/preview" element={lazyPage(<EditorPreview />)} />
              <Route path="/admin" element={lazyPage(<Editor defaultTab="fields" />)} />
              <Route path="/admin/preview" element={lazyPage(<EditorPreview />)} />
              <Route path="*" element={withPublishedContent(<NotFound />)} />
            </Routes>
          </BrowserRouter>
        </TooltipProvider>
      </QueryClientProvider>
    </React.StrictMode>
  );
};

export default App;
