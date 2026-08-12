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
import Admin from "./pages/Admin";
import AdminPreview from "./pages/AdminPreview";
import { ContentProvider } from "./content/cms";


const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,
      retry: 1,
    },
  },
});

const App = () => {
  return (
    <React.StrictMode>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <ContentProvider>
              <Routes>
                <Route path="/" element={<About />} />
                <Route path="/about" element={<Navigate to="/" replace />} />
                <Route path="/coaching" element={<Navigate to="/" replace />} />
                <Route path="/massage" element={<Navigate to="/" replace />} />
                <Route path="/consultations" element={<Navigate to="/" replace />} />
                <Route path="/programs" element={<Navigate to="/" replace />} />
                <Route path="/schedule" element={<Schedule />} />
                <Route path="/contact" element={<Contact />} />
                <Route path="/admin" element={<Admin />} />
                <Route path="/admin/preview" element={<AdminPreview />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </ContentProvider>
          </BrowserRouter>
        </TooltipProvider>
      </QueryClientProvider>
    </React.StrictMode>
  );
};

export default App;
