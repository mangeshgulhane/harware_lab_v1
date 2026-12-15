import React, { useState, useEffect, useRef } from 'react';
import type { Board, Challenge, ProductKit, SavedProject } from './types';
import { getAllBoards, subscribeCatalog } from './data/store';
import { CHALLENGES } from './data/challenges';
import { PRODUCT_KITS } from './data/shopData';
import { loadCommunityProjects } from './services/apiService';
import { useAuth } from './contexts/AuthContext';
import { useTheme } from './ThemeContext';
import RaspberryPiBoard from './components/boards/RaspberryPiBoard';
import ArduinoBoard from './components/boards/ArduinoBoard';
import BlogPage from './components/BlogPage';
import ProductModal from './components/ProductModal';
import LandingPage from './components/landing/LandingPage';
import CircuitBackground from './components/landing/CircuitBackground';
import BrandLogo from './components/common/BrandLogo';

interface HomeProps {
  onSelectBoardForLab: (boardId: string, options?: { challenge?: Challenge; project?: SavedProject }) => void;
  onGoToAcademy: () => void;
  onGoToAdmin: () => void;
}

const formatCompactTokens = (value: number): string => {
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  }
  if (value >= 1_000) {
    return `${(value / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  }
  return String(value);
};

const FallbackBoardIcon: React.FC = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-24 h-24 text-gray-400">
    <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 3v1.5M4.5 8.25H3m18 0h-1.5M4.5 12H3m18 0h-1.5m-15 3.75H3m18 0h-1.5M8.25 19.5V21M12 3v1.5m0 15V21m3.75-18v1.5M19.5 8.25h-1.5m-15 3.75H3m18 0h-1.5M19.5 12h-1.5m0 3.75h-1.5m-15-3.75H3" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.75a5.25 5.25 0 1 1-10.5 0 5.25 5.25 0 0 1 10.5 0Zm0 0a5.25 5.25 0 1 0 10.5 0 5.25 5.25 0 0 0-10.5 0Z" />
  </svg>
);

const BoardVisual: React.FC<{ boardComponent?: string }> = ({ boardComponent }) => {
  if (boardComponent === 'RaspberryPiBoard') {
    return <RaspberryPiBoard />;
  }
  if (boardComponent === 'ArduinoBoard') {
    return <ArduinoBoard />;
  }
  if (boardComponent && boardComponent.trim().startsWith('<svg')) {
    return <div className="w-full h-full text-gray-800 dark:text-gray-200" dangerouslySetInnerHTML={{ __html: boardComponent }} />;
  }
  return <FallbackBoardIcon />;
};

const BoardCard: React.FC<{
  board: Board;
  onClick: () => void;
}> = ({ board, onClick }) => (
  <button
    onClick={onClick}
    className="bg-gray-50 dark:bg-gray-800 rounded-xl overflow-hidden shadow-lg hover:shadow-cyan-500/20 hover:ring-2 hover:ring-cyan-500 transition-all duration-300 transform hover:-translate-y-1 focus:outline-none focus:ring-2 focus:ring-cyan-400 flex flex-col"
    aria-label={`Select ${board.name}`}
  >
    <div className="h-64 bg-gray-100 dark:bg-gray-900 flex items-center justify-center p-8 overflow-hidden">
      <BoardVisual boardComponent={board.boardComponent} />
    </div>
    <div className="p-6 text-left flex-grow">
      <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">{board.name}</h3>
      <p className="text-gray-600 dark:text-gray-400">{board.description}</p>
    </div>
  </button>
);

const ChallengeCard: React.FC<{ challenge: Challenge; onClick: () => void }> = ({ challenge, onClick }) => {
  const difficultyColors = {
    Beginner: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
    Intermediate: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
    Advanced: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
  };
  return (
    <button
      onClick={onClick}
      className="bg-gray-50 dark:bg-gray-800 rounded-xl shadow-lg hover:shadow-cyan-500/20 hover:ring-2 hover:ring-cyan-500 transition-all duration-300 transform hover:-translate-y-1 focus:outline-none focus:ring-2 focus:ring-cyan-400 text-left p-6 w-full"
    >
      <div className="flex justify-between items-start mb-2">
        <h3 className="text-xl font-bold text-gray-900 dark:text-white">{challenge.title}</h3>
        <span className={`px-2 py-0.5 text-xs font-semibold rounded-full ${difficultyColors[challenge.difficulty]}`}>
          {challenge.difficulty}
        </span>
      </div>
      <p className="text-gray-600 dark:text-gray-400 text-sm">{challenge.goal}</p>
    </button>
  );
};

const ProductCard: React.FC<{ kit: ProductKit; onClick: () => void }> = ({ kit, onClick }) => {
  return (
    <button
      onClick={onClick}
      className="bg-gray-50 dark:bg-gray-800 rounded-xl overflow-hidden shadow-lg hover:shadow-cyan-500/20 hover:ring-2 hover:ring-cyan-500 transition-all duration-300 transform hover:-translate-y-1 focus:outline-none focus:ring-2 focus:ring-cyan-400 flex flex-col text-left"
    >
      <div className="relative h-48 bg-gray-200 dark:bg-gray-700 flex items-center justify-center text-gray-400 dark:text-gray-500 font-bold text-lg">
        <svg xmlns="http://www.w3.org/2000/svg" className="w-16 h-16 opacity-50" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
        <span className="absolute">{kit.imagePlaceholder}</span>
      </div>
      <div className="p-4 flex-grow flex flex-col">
        <h3 className="text-md font-bold text-gray-900 dark:text-white mb-2">{kit.name}</h3>
        <p className="text-xs text-gray-600 dark:text-gray-400 flex-grow">{kit.goal}</p>
      </div>
      <div className="px-4 py-3 bg-gray-100 dark:bg-gray-700/50 border-t border-gray-200 dark:border-gray-700 text-xs">
        <div className="flex justify-between items-center mb-1">
          <span className="font-semibold text-gray-700 dark:text-gray-300">Price:</span>
          <span className="font-mono bg-gray-200 dark:bg-gray-600 px-2 py-0.5 rounded">TBD</span>
        </div>
        <div className="flex justify-between items-center text-gray-500 dark:text-gray-400">
          <span>Shipping:</span>
          <span>2-3 days</span>
        </div>
      </div>
    </button>
  );
};

const CommunityProjectCard: React.FC<{ project: SavedProject; boards: Board[]; onClick: () => void }> = ({
  project,
  boards,
  onClick,
}) => {
  const board = boards.find((b) => b.id === project.boardType);

  return (
    <button
      onClick={onClick}
      className="bg-gray-50 dark:bg-gray-800 rounded-xl shadow-lg hover:shadow-cyan-500/20 hover:ring-2 hover:ring-cyan-500 transition-all duration-300 transform hover:-translate-y-1 focus:outline-none focus:ring-2 focus:ring-cyan-400 text-left p-6 w-full flex flex-col"
    >
      <div className="flex-grow">
        <div className="flex justify-between items-start mb-2">
          <h3 className="text-xl font-bold text-gray-900 dark:text-white">{project.name}</h3>
          {board && (
            <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300">
              {board.name}
            </span>
          )}
        </div>
        <p className="text-gray-600 dark:text-gray-400 text-sm mb-4 line-clamp-2">{project.state.projectIdea}</p>
      </div>
      <div className="mt-auto pt-4 border-t border-gray-200 dark:border-gray-700 text-xs text-gray-500 dark:text-gray-400">
        <p>By: {project.author || 'Anonymous'}</p>
        <p>Shared on: {new Date(project.createdAt).toLocaleDateString()}</p>
      </div>
    </button>
  );
};

type HomeView = 'overview' | 'sandbox' | 'challenges' | 'blog' | 'shop' | 'community';

const LoginRequiredGate: React.FC<{
  title?: string;
  description: string;
  onSignIn: () => void;
  onBackToOverview: () => void;
}> = ({
  title = 'Sign in to unlock hardware boards & hands-on challenges',
  description,
  onSignIn,
  onBackToOverview,
}) => (
  <div className="w-full max-w-xl mx-auto my-8 bg-gray-50 dark:bg-gray-800/90 border border-gray-200 dark:border-gray-700 rounded-2xl p-8 text-center shadow-xl">
    <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-600 dark:text-cyan-400">
      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.75} stroke="currentColor" className="w-7 h-7">
        <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z" />
      </svg>
    </div>
    <h2 className="text-2xl font-extrabold text-gray-900 dark:text-white mb-2">{title}</h2>
    <p className="text-sm text-gray-600 dark:text-gray-300 mb-6 leading-relaxed">{description}</p>
    <div className="flex flex-wrap items-center justify-center gap-3">
      <button
        type="button"
        onClick={onSignIn}
        className="px-6 py-2.5 text-sm font-semibold rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white shadow-md shadow-cyan-500/20 transition-colors"
      >
        Sign In to Unlock
      </button>
      <button
        type="button"
        onClick={onBackToOverview}
        className="px-5 py-2.5 text-sm font-semibold rounded-xl border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700/60 transition-colors"
      >
        Explore Overview
      </button>
    </div>
  </div>
);

const Home: React.FC<HomeProps> = ({ onSelectBoardForLab, onGoToAcademy, onGoToAdmin }) => {
  const {
    user,
    profile,
    quota,
    loading: authLoading,
    canAccessAdmin,
    openAuthModal,
    openProfileModal,
  } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const [boards, setBoards] = useState<Board[]>(() => getAllBoards());
  const [view, setView] = useState<HomeView>(() => (user ? 'sandbox' : 'overview'));
  const [selectedKit, setSelectedKit] = useState<ProductKit | null>(null);
  const [communityProjects, setCommunityProjects] = useState<SavedProject[]>([]);
  const [isLoadingCommunity, setIsLoadingCommunity] = useState(false);

  const prevUserUidRef = useRef<string | null>(user?.uid ?? null);

  useEffect(() => {
    const currentUid = user?.uid ?? null;
    if (currentUid && !prevUserUidRef.current) {
      setView((prev) => (prev === 'overview' ? 'sandbox' : prev));
    } else if (!currentUid && prevUserUidRef.current) {
      setView('overview');
    }
    prevUserUidRef.current = currentUid;
  }, [user]);

  useEffect(() => {
    setBoards(getAllBoards());
    return subscribeCatalog((data) => {
      setBoards(data.boards);
    });
  }, []);

  useEffect(() => {
    if (view === 'community') {
      const fetchCommunityProjects = async () => {
        setIsLoadingCommunity(true);
        try {
          const projects = await loadCommunityProjects();
          setCommunityProjects(projects);
        } catch (error) {
          console.error('Failed to load community projects', error);
        } finally {
          setIsLoadingCommunity(false);
        }
      };
      fetchCommunityProjects();
    }
  }, [view]);

  const challengesByBoard = CHALLENGES.reduce((acc, challenge) => {
    if (!acc[challenge.boardId]) {
      acc[challenge.boardId] = [];
    }
    acc[challenge.boardId].push(challenge);
    return acc;
  }, {} as Record<string, Challenge[]>);

  const usedTokens = quota?.usedTokens ?? profile?.usage?.aiTokensUsed ?? 0;
  const tokenLimit = quota?.tokenLimit ?? 25000;
  const quotaRatio = tokenLimit > 0 ? usedTokens / tokenLimit : 0;

  const userDisplayLabel =
    profile?.displayName || user?.displayName || user?.email?.split('@')[0] || 'Account';
  const userInitial = userDisplayLabel.charAt(0).toUpperCase();

  const renderContent = () => {
    if (view === 'overview') {
      return (
        <LandingPage
          isAuthenticated={Boolean(user)}
          onSignIn={() => openAuthModal()}
          onUnlockBoards={() => {
            if (user) {
              setView('sandbox');
            } else {
              openAuthModal('Sign in to unlock hardware boards and launch the AI workbench.');
            }
          }}
          onGoToAcademy={onGoToAcademy}
          onSelectBoard={(boardId) => onSelectBoardForLab(boardId)}
        />
      );
    }
    if (view === 'community') {
      return (
        <>
          <div className="text-center mb-12">
            <h1 className="text-5xl font-extrabold text-gray-900 dark:text-white mb-3">Community Projects</h1>
            <p className="text-xl text-gray-500 dark:text-gray-400">Explore projects shared by other users.</p>
          </div>
          {isLoadingCommunity ? (
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-cyan-400"></div>
          ) : communityProjects.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 w-full max-w-7xl">
              {communityProjects.map((project) => (
                <CommunityProjectCard
                  key={project.id}
                  project={project}
                  boards={boards}
                  onClick={() => onSelectBoardForLab(project.boardType, { project })}
                />
              ))}
            </div>
          ) : (
            <p className="text-gray-500 dark:text-gray-400">No community projects have been shared yet. Be the first!</p>
          )}
        </>
      );
    }
    if (view === 'blog') {
      return <BlogPage />;
    }
    if (view === 'shop') {
      return (
        <>
          <div className="text-center mb-12">
            <h1 className="text-5xl font-extrabold text-gray-900 dark:text-white mb-3">Hardware Kits Shop</h1>
            <p className="text-xl text-gray-500 dark:text-gray-400">Get everything you need to start building, all in one box.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 w-full max-w-7xl">
            {PRODUCT_KITS.map((kit) => (
              <ProductCard key={kit.id} kit={kit} onClick={() => setSelectedKit(kit)} />
            ))}
          </div>
        </>
      );
    }
    if (view === 'challenges') {
      if (!user) {
        return (
          <LoginRequiredGate
            description="Sign in with Google or email to unlock hardware boards, step-by-step guided challenges, and live AI coaching."
            onSignIn={() => openAuthModal('Sign in to unlock hardware boards & hands-on challenges.')}
            onBackToOverview={() => setView('overview')}
          />
        );
      }
      return (
        <>
          <div className="text-center mb-12">
            <h1 className="text-5xl font-extrabold text-gray-900 dark:text-white mb-3">Learning Challenges</h1>
            <p className="text-xl text-gray-500 dark:text-gray-400">Test your skills with guided projects.</p>
          </div>
          <div className="w-full max-w-5xl space-y-8">
            {boards.map(
              (board) =>
                challengesByBoard[board.id] && (
                  <div key={board.id}>
                    <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-200 mb-4 border-b-2 border-cyan-500 pb-2">
                      {board.name} Challenges
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {challengesByBoard[board.id].map((challenge) => (
                        <ChallengeCard
                          key={challenge.id}
                          challenge={challenge}
                          onClick={() => onSelectBoardForLab(challenge.boardId, { challenge })}
                        />
                      ))}
                    </div>
                  </div>
                )
            )}
          </div>
        </>
      );
    }

    if (!user) {
      return (
        <LoginRequiredGate
          description="Sign in to unlock your hardware boards, AI circuit architect, live virtual simulation, and 1-click USB flashing."
          onSignIn={() => openAuthModal('Sign in to unlock hardware boards & hands-on challenges.')}
          onBackToOverview={() => setView('overview')}
        />
      );
    }

    return (
      <>
        <div className="text-center mb-12 space-y-3">
          <div className="inline-flex justify-center">
            <BrandLogo size="md" />
          </div>
          <h1 className="font-brand text-4xl sm:text-5xl font-bold text-gray-900 dark:text-white">
            Hardware Lab Workbench
          </h1>
          <p className="text-lg sm:text-xl text-gray-500 dark:text-gray-400">
            Choose your platform to start building in the sandbox.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10 w-full max-w-7xl">
          {boards.map((board) => (
            <BoardCard key={board.id} board={board} onClick={() => onSelectBoardForLab(board.id)} />
          ))}
        </div>
      </>
    );
  };

  return (
    <div className="relative overflow-x-hidden flex flex-col items-center min-h-screen p-6 md:p-8 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100">
      <CircuitBackground />
      <header className="relative z-10 w-full flex flex-wrap xl:flex-nowrap items-center justify-between gap-2 mb-4">
        <div className="flex flex-wrap xl:flex-nowrap items-center gap-2 min-w-0">
          <BrandLogo
            size="sm"
            onClick={() => setView(user ? 'sandbox' : 'overview')}
            className="pr-1 shrink-0"
          />
          <nav className="bg-gray-100/95 dark:bg-gray-800/95 p-1 rounded-lg shadow-md flex flex-wrap sm:flex-nowrap items-center gap-0.5 whitespace-nowrap">
          <button
            onClick={() => setView('overview')}
            className={`px-2.5 py-1 text-xs sm:text-sm font-semibold rounded-md transition-colors ${
              view === 'overview'
                ? 'bg-white dark:bg-gray-700 text-cyan-600 dark:text-cyan-400 shadow-sm'
                : 'text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700/50'
            }`}
          >
            Overview
          </button>
          <button
            onClick={() => setView('sandbox')}
            className={`px-2.5 py-1 text-xs sm:text-sm font-semibold rounded-md transition-colors flex items-center gap-1 ${
              view === 'sandbox'
                ? 'bg-white dark:bg-gray-700 text-cyan-600 dark:text-cyan-400 shadow-sm'
                : 'text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700/50'
            }`}
          >
            {!user && (
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5 opacity-75">
                <path fillRule="evenodd" d="M10 1a4.5 4.5 0 0 0-4.5 4.5V9H5a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2h-.5V5.5A4.5 4.5 0 0 0 10 1Zm3 8V5.5a3 3 0 1 0-6 0V9h6Z" clipRule="evenodd" />
              </svg>
            )}
            <span>Boards</span>
          </button>
          <button
            onClick={() => setView('community')}
            className={`px-2.5 py-1 text-xs sm:text-sm font-semibold rounded-md transition-colors ${
              view === 'community'
                ? 'bg-white dark:bg-gray-700 text-cyan-600 dark:text-cyan-400 shadow-sm'
                : 'text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700/50'
            }`}
          >
            Community
          </button>
          <button
            onClick={onGoToAcademy}
            className="px-2.5 py-1 text-xs sm:text-sm font-semibold rounded-md transition-colors text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700/50"
          >
            Academy
          </button>
          <button
            onClick={() => setView('challenges')}
            className={`px-2.5 py-1 text-xs sm:text-sm font-semibold rounded-md transition-colors flex items-center gap-1 ${
              view === 'challenges'
                ? 'bg-white dark:bg-gray-700 text-cyan-600 dark:text-cyan-400 shadow-sm'
                : 'text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700/50'
            }`}
          >
            {!user && (
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5 opacity-75">
                <path fillRule="evenodd" d="M10 1a4.5 4.5 0 0 0-4.5 4.5V9H5a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2h-.5V5.5A4.5 4.5 0 0 0 10 1Zm3 8V5.5a3 3 0 1 0-6 0V9h6Z" clipRule="evenodd" />
              </svg>
            )}
            <span>Challenges</span>
          </button>
          <button
            onClick={() => setView('blog')}
            className={`px-2.5 py-1 text-xs sm:text-sm font-semibold rounded-md transition-colors ${
              view === 'blog'
                ? 'bg-white dark:bg-gray-700 text-cyan-600 dark:text-cyan-400 shadow-sm'
                : 'text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700/50'
            }`}
          >
            Blog
          </button>
          <button
            onClick={() => setView('shop')}
            className={`px-2.5 py-1 text-xs sm:text-sm font-semibold rounded-md transition-colors ${
              view === 'shop'
                ? 'bg-white dark:bg-gray-700 text-cyan-600 dark:text-cyan-400 shadow-sm'
                : 'text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700/50'
            }`}
          >
            Shop
          </button>
          {canAccessAdmin && (
            <button
              onClick={onGoToAdmin}
              className="px-2.5 py-1 text-xs sm:text-sm font-semibold rounded-md transition-colors text-cyan-700 dark:text-cyan-300 hover:bg-cyan-100 dark:hover:bg-cyan-900/40"
            >
              Admin
            </button>
          )}
        </nav>
        </div>

        <div className="ml-auto flex items-center justify-end flex-wrap sm:flex-nowrap gap-2 shrink-0">
          {/* Light / Dark Theme Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="p-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:border-cyan-500 transition-colors shrink-0"
          >
            {theme === 'dark' ? (
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.75} stroke="currentColor" className="w-4 h-4 text-amber-400">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v2.25m6.364.386-1.591 1.591M21 12h-2.25m-.386 6.364-1.591-1.591M12 18.75V21m-4.773-4.227-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0Z" />
              </svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.75} stroke="currentColor" className="w-4 h-4 text-indigo-600">
                <path strokeLinecap="round" strokeLinejoin="round" d="M21.752 15.002A9.72 9.72 0 0 1 18 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 0 0 3 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 0 0 9.002-5.998Z" />
              </svg>
            )}
          </button>

          {/* Google Classroom Placeholder Indicator */}
          <button
            type="button"
            onClick={() => (user ? openProfileModal() : openAuthModal())}
            title="Google Classroom integration coming soon (Placeholder)"
            className="px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-emerald-300/70 dark:border-emerald-700/70 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-800 dark:text-emerald-200 flex items-center gap-1.5 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition-colors whitespace-nowrap shrink-0"
          >
            <span className="w-2 h-2 rounded-full bg-amber-400 inline-block shrink-0" />
            <span className="hidden 2xl:inline">Google Classroom (Placeholder)</span>
            <span className="2xl:hidden">Classroom (Soon)</span>
          </button>

          {user ? (
            <>
              {/* Live Quota Pill */}
              <button
                type="button"
                onClick={openProfileModal}
                title="View monthly AI token quota & plans"
                className={`px-2.5 py-1.5 text-xs font-mono font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                  quotaRatio >= 0.95
                    ? 'bg-red-50 dark:bg-red-900/30 border-red-300 dark:border-red-700 text-red-700 dark:text-red-300'
                    : quotaRatio >= 0.75
                    ? 'bg-amber-50 dark:bg-amber-900/30 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-200'
                    : 'bg-gray-100 dark:bg-gray-800 border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:border-cyan-500'
                }`}
              >
                {formatCompactTokens(usedTokens)} / {formatCompactTokens(tokenLimit)} tokens
              </button>

              {/* User Profile Pill */}
              <button
                type="button"
                onClick={openProfileModal}
                className="flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full bg-gray-100 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 hover:border-cyan-500 transition-colors shadow-sm whitespace-nowrap shrink-0"
              >
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={userDisplayLabel}
                    className="w-6 h-6 rounded-full object-cover shrink-0"
                  />
                ) : (
                  <span className="w-6 h-6 rounded-full bg-cyan-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
                    {userInitial}
                  </span>
                )}
                <span className="text-xs font-semibold max-w-[120px] truncate">{userDisplayLabel}</span>
                {profile?.role && (
                  <span className="px-1.5 py-0.5 text-[10px] font-bold uppercase rounded bg-cyan-100 dark:bg-cyan-900/60 text-cyan-800 dark:text-cyan-200">
                    {profile.role.replace('_', ' ')}
                  </span>
                )}
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => openAuthModal()}
              disabled={authLoading}
              className="px-4 py-1.5 text-sm font-semibold rounded-lg bg-cyan-600 hover:bg-cyan-700 text-white shadow-sm transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {authLoading ? 'Loading...' : 'Sign In'}
            </button>
          )}
        </div>
      </header>

      <main className="relative z-10 flex flex-col items-center justify-center flex-grow w-full pt-8">
        {renderContent()}
      </main>
      <footer className="relative z-10 py-6 text-center text-sm text-gray-500 dark:text-gray-400 shrink-0">
        <p className="font-medium">
          <span className="font-brand font-bold text-gray-700 dark:text-gray-200">AI Proto School</span> &bull; Copyright &copy; 2025&ndash;2026 Mangesh Gulhane. All Rights Reserved.
        </p>
      </footer>
      {selectedKit && <ProductModal kit={selectedKit} onClose={() => setSelectedKit(null)} />}
    </div>
  );
};

export default Home;
