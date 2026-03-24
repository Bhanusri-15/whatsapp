import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { useState } from "react";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/hooks/useAuth";

// Components
import WhatsAppLayout from "@/components/WhatsAppLayout";
import { NewChatModal } from "@/components/NewChatModal";

// Pages
import ChatList from "./pages/ChatList";
import ChatScreen from "./pages/ChatScreen";
import MetaAIChat from "./pages/MetaAIChat";
import Auth from "./pages/Auth";
import NotFound from "./pages/NotFound";
import Settings from "./pages/Settings";
import Updates from "./pages/Updates";
import Calls from "./pages/Calls";
import Communities from "./pages/Communities";
import QRCode from "./pages/QRCode";
import Camera from "./pages/Camera";
import NewGroup from "./pages/NewGroup";
import LinkedDevices from "./pages/LinkedDevices";
import NewBroadcast from "./pages/NewBroadcast";

const queryClient = new QueryClient();

const AppContent = () => {
  const [showNewChatModal, setShowNewChatModal] = useState(false);

  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AuthProvider>
        <Routes>
          <Route path="/auth" element={<Auth />} />
          
          {/* Chat Routes - with WhatsApp Layout */}
          <Route element={<WhatsAppLayout />}>
            <Route 
              path="/" 
              element={
                <>
                  <ChatList onNewChat={() => setShowNewChatModal(true)} />
                  <NewChatModal 
                    isOpen={showNewChatModal} 
                    onClose={() => setShowNewChatModal(false)}
                  />
                </>
              } 
            />
            <Route path="/chat/:chatId" element={<ChatScreen />} />
            <Route path="/chat/meta-ai" element={<MetaAIChat />} />
            <Route path="/updates" element={<Updates />} />
            <Route path="/calls" element={<Calls />} />
            <Route path="/communities" element={<Communities />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/qrcode" element={<QRCode />} />
            <Route path="/camera" element={<Camera />} />
            <Route path="/new-group" element={<NewGroup />} />
            <Route path="/linked-devices" element={<LinkedDevices />} />
            <Route path="/new-broadcast" element={<NewBroadcast />} />
          </Route>
          
          {/* Catch All */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
};

const App = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <AppContent />
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;
