import React, { useState, useEffect, Suspense } from 'react';
import Home from './Home';
import { ThemeProvider } from './ThemeContext';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import AuthModal from './components/auth/AuthModal';
import ProfileModal from './components/auth/ProfileModal';
import RoleGuard from './components/auth/RoleGuard';
import { getAllBoards, subscribeCatalog, syncCatalogFromBackend } from './data/store';
import type { Board, Challenge, SavedProject } from './types';

const AdminPage = React.lazy(() => import('./components/admin/AdminPage'));
const LabApp = React.lazy(() => import('./LabApp'));
const AcademyPage = React.lazy(() => import('./components/academy/Academy'));

const AppContent: React.FC = () => {
  const [view, setView] = useState<'home' | 'lab' | 'admin' | 'academy'>('home');
  const [selectedBoard, setSelectedBoard] = useState<Board | null>(null);
  const [activeChallenge, setActiveChallenge] = useState<Challenge | null>(null);
  const [initialProject, setInitialProject] = useState<SavedProject | null>(null);
  const { user, openAuthModal } = useAuth();

  useEffect(() => {
    void syncCatalogFromBackend();
    return subscribeCatalog((data) => {
      setSelectedBoard((prev) => {
        if (!prev) return prev;
        return data.boards.find((b) => b.id === prev.id) || prev;
      });
    });
  }, []);

  const handleSelectBoardForLab = (
    boardId: string,
    options?: { challenge?: Challenge; project?: SavedProject }
  ) => {
    if (!user) {
      openAuthModal('Sign in to unlock hardware boards and launch the AI Hardware Lab.');
      return;
    }
    const board = getAllBoards().find((b) => b.id === boardId);
    if (board) {
      setSelectedBoard(board);
      setActiveChallenge(options?.challenge || null);
      setInitialProject(options?.project || null);
      setView('lab');
    } else {
      console.error(`Board with id ${boardId} not found.`);
    }
  };

  const handleGoToAcademy = () => setView('academy');

  const handleGoToAdmin = () => setView('admin');

  const handleBackToHome = () => {
    setSelectedBoard(null);
    setActiveChallenge(null);
    setInitialProject(null);
    setView('home');
  };

  const loadingFallback = (
    <div className="flex h-screen w-screen items-center justify-center bg-white dark:bg-gray-900">
      <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-cyan-400"></div>
    </div>
  );

  let content;
  if (view === 'admin') {
    content = (
      <RoleGuard allowedRoles={['school_admin', 'super_admin']} onBack={handleBackToHome}>
        <Suspense fallback={loadingFallback}>
          <AdminPage onBack={handleBackToHome} />
        </Suspense>
      </RoleGuard>
    );
  } else if (view === 'academy') {
    content = (
      <Suspense fallback={loadingFallback}>
        <AcademyPage onBack={handleBackToHome} />
      </Suspense>
    );
  } else if (view === 'lab' && selectedBoard && user) {
    content = (
      <Suspense fallback={loadingFallback}>
        <LabApp
          board={selectedBoard}
          challenge={activeChallenge}
          onBack={handleBackToHome}
          initialProject={initialProject}
        />
      </Suspense>
    );
  } else {
    content = (
      <Home
        onSelectBoardForLab={handleSelectBoardForLab}
        onGoToAcademy={handleGoToAcademy}
        onGoToAdmin={handleGoToAdmin}
      />
    );
  }

  return (
    <>
      {content}
      <AuthModal />
      <ProfileModal />
    </>
  );
};

const App: React.FC = () => {
  return (
    <AuthProvider>
      <ThemeProvider>
        <AppContent />
      </ThemeProvider>
    </AuthProvider>
  );
};

export default App;
