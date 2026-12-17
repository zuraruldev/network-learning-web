import { Suspense, lazy } from 'react';
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { AppShell } from './components/AppShell';
import { StatePanel } from './components/StatePanel';
import { DashboardPage } from './pages/DashboardPage';

const LearnPage = lazy(() => import('./pages/LearnPage').then((m) => ({ default: m.LearnPage })));
const ModuleViewPage = lazy(() => import('./pages/ModuleViewPage').then((m) => ({ default: m.ModuleViewPage })));
const PracticePage = lazy(() => import('./pages/PracticePage').then((m) => ({ default: m.PracticePage })));
const CliTrainerPage = lazy(() => import('./pages/CliTrainerPage').then((m) => ({ default: m.CliTrainerPage })));
const VlsmArenaPage = lazy(() => import('./pages/VlsmArenaPage').then((m) => ({ default: m.VlsmArenaPage })));
const QuizHuntPage = lazy(() => import('./pages/QuizHuntPage').then((m) => ({ default: m.QuizHuntPage })));
const StudyCasesPage = lazy(() => import('./pages/StudyCasesPage').then((m) => ({ default: m.StudyCasesPage })));
const KamusPage = lazy(() => import('./pages/KamusPage').then((m) => ({ default: m.KamusPage })));
const ProfilePage = lazy(() => import('./pages/ProfilePage').then((m) => ({ default: m.ProfilePage })));
const AuthPage = lazy(() => import('./pages/AuthPage').then((m) => ({ default: m.AuthPage })));

function NotFoundView() {
  return (
    <StatePanel
      kind="empty"
      title="Halaman tidak ditemukan"
      message="Rute yang Anda buka tidak tersedia di ZuraNet. Kembali ke Dashboard untuk melanjutkan latihan NETCOMP 5.0."
      action={
        <Link to="/" className="wb-btn wb-btn-primary">
          Kembali ke Dashboard
        </Link>
      }
    />
  );
}

export function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <AppShell>
          <Suspense
            fallback={
              <StatePanel
                kind="loading"
                title="Memuat halaman"
                message="Menyiapkan komponen interaktif ZuraNet."
              />
            }
          >
            <Routes>
              <Route path="/" element={<DashboardPage />} />
              <Route path="/belajar" element={<LearnPage />} />
              <Route path="/belajar/:slug" element={<ModuleViewPage />} />
              <Route path="/latihan" element={<PracticePage />} />
              <Route path="/latihan/cli/:id" element={<CliTrainerPage />} />
              <Route path="/latihan/vlsm" element={<VlsmArenaPage />} />
              <Route path="/latihan/quiz/:id" element={<QuizHuntPage />} />
              <Route path="/study-cases" element={<StudyCasesPage />} />
              <Route path="/kamus" element={<KamusPage />} />
              <Route path="/profil" element={<ProfilePage />} />
              <Route path="/login" element={<AuthPage initialMode="login" />} />
              <Route path="/register" element={<AuthPage initialMode="register" />} />
              <Route path="*" element={<NotFoundView />} />
            </Routes>
          </Suspense>
        </AppShell>
      </AppProvider>
    </BrowserRouter>
  );
}

export default App;
