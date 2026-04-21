import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import { MainLayout } from "@/components/layout/MainLayout";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import Events from "./pages/Events";
import EventDetails from "./pages/EventDetails";
import StudentDashboard from "./pages/StudentDashboard";
import GroupDashboard from "./pages/GroupDashboard";
import CreateEvent from "./pages/CreateEvent";
import EventSubscribers from "./pages/EventSubscribers";
import Certificate from "./pages/Certificate";
import ValidateCertificate from "./pages/ValidateCertificate";
import GroupProfile from "./pages/GroupProfile";
import Profile from "./pages/Profile";
import CheckIn from "./pages/CheckIn";
import Achievements from "./pages/Achievements";
import Ranking from "./pages/Ranking";
import ExploreGroups from "./pages/ExploreGroups";
import StudentPortfolio from "./pages/StudentPortfolio";
import Unsubscribe from "./pages/Unsubscribe";
import NotFound from "./pages/NotFound";
import { XPNotification } from "@/components/gamification/XPNotification";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <XPNotification />
          <BrowserRouter>
            <Routes>
              <Route element={<MainLayout />}>
                <Route path="/" element={<Index />} />
                <Route path="/eventos" element={<Events />} />
                <Route path="/grupos" element={<ExploreGroups />} />
                <Route path="/evento/:id" element={<EventDetails />} />
                <Route path="/dashboard" element={<StudentDashboard />} />
                <Route path="/dashboard/certificados" element={<StudentDashboard />} />
                <Route path="/grupo/dashboard" element={<GroupDashboard />} />
                <Route path="/grupo/criar-evento" element={<CreateEvent />} />
                <Route path="/grupo/editar-evento/:eventId" element={<CreateEvent />} />
                <Route path="/grupo/evento/:eventId/inscritos" element={<EventSubscribers />} />
                <Route path="/certificado/:id" element={<Certificate />} />
                <Route path="/grupo/:groupId" element={<GroupProfile />} />
                <Route path="/perfil" element={<Profile />} />
                <Route path="/check-in/:eventId" element={<CheckIn />} />
                <Route path="/conquistas" element={<Achievements />} />
                <Route path="/ranking" element={<Ranking />} />
                <Route path="/aluno/:userId" element={<StudentPortfolio />} />
              </Route>
              <Route path="/auth" element={<Auth />} />
              <Route path="/validar" element={<ValidateCertificate />} />
              <Route path="/unsubscribe" element={<Unsubscribe />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </TooltipProvider>
      </AuthProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
