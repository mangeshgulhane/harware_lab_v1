import { useState } from 'react';
import type { FC, ReactNode } from 'react';
import LiveWorkflowDemo from './LiveWorkflowDemo';
import ArduinoBoard from '../boards/ArduinoBoard';
import RaspberryPiBoard from '../boards/RaspberryPiBoard';
import BrandLogo from '../common/BrandLogo';

export interface LandingPageProps {
  isAuthenticated: boolean;
  onSignIn: () => void;
  onUnlockBoards: () => void;
  onGoToAcademy: () => void;
  onSelectBoard?: (boardId: string) => void;
}

type AudienceId = 'students' | 'teachers' | 'hobbyists';

interface FeatureItem {
  id: string;
  title: string;
  badge?: string;
  description: string;
  bullets: [string, string];
  accentClass: string;
  icon: ReactNode;
}

interface AudienceProfile {
  id: AudienceId;
  label: string;
  tagline: string;
  headline: string;
  summary: string;
  highlights: string[];
  exampleWorkflow: string;
  ctaLabel: string;
}

const HERO_HIGHLIGHTS = [
  {
    label: 'No Local IDE Needed',
    icon: (
      <svg className="w-4 h-4 text-cyan-600 dark:text-cyan-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
      </svg>
    ),
  },
  {
    label: '25K Free Explorer Tokens/mo',
    icon: (
      <svg className="w-4 h-4 text-indigo-600 dark:text-indigo-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
  },
  {
    label: 'Browser USB Flash',
    icon: (
      <svg className="w-4 h-4 text-emerald-600 dark:text-emerald-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
      </svg>
    ),
  },
];

const FEATURES: FeatureItem[] = [
  {
    id: 'architect',
    title: 'AI Circuit Architect',
    description: 'Turn a plain-English project idea into a safe, pin-verified wiring plan in seconds.',
    bullets: ['Prompt-to-wiring generation', 'Automatic pinout & voltage validation'],
    accentClass: 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/20',
    icon: (
      <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
      </svg>
    ),
  },
  {
    id: 'simulation',
    title: 'Live Virtual Simulation',
    description: 'Watch your circuit respond instantly before touching a single physical jumper wire.',
    bullets: ['Real-time LEDs, buzzers & OLED screens', 'Interactive sensor inputs & serial logs'],
    accentClass: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20',
    icon: (
      <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.348a1.125 1.125 0 010 1.971l-11.54 6.347a1.125 1.125 0 01-1.667-.985V5.653z" />
      </svg>
    ),
  },
  {
    id: 'flash',
    title: '1-Click Cloud Compile & Flash',
    description: 'Skip driver headaches with cloud compilation and direct Web Serial USB burning.',
    bullets: ['Zero local SDK or compiler setup', 'Direct browser-to-USB firmware flash'],
    accentClass: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
    icon: (
      <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
      </svg>
    ),
  },
  {
    id: 'academy',
    title: 'Interactive Academy & Challenges',
    description: 'Master electronics step by step with structured lessons and hands-on lab goals.',
    bullets: ['Guided beginner-to-pro electronics lessons', 'Challenge checks with instant AI hints'],
    accentClass: 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20',
    icon: (
      <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M4.26 10.147a60.436 60.436 0 00-.491 6.347A48.627 48.627 0 0112 20.904a48.627 48.627 0 018.232-4.41 60.46 60.46 0 00-.491-6.347m-15.482 0a50.57 50.57 0 00-2.658-.813A59.905 59.905 0 0112 3.493a59.902 59.902 0 0110.399 5.84c-.896.248-1.783.52-2.658.814m-15.482 0A50.697 50.697 0 0112 13.489a50.702 50.702 0 017.74-3.342" />
      </svg>
    ),
  },
  {
    id: 'quotas',
    title: 'Fair Quotas & Private Cloud Saves',
    description: 'Start building for free with clear usage limits and cloud-synced project history.',
    bullets: ['25K Explorer token tier included monthly', 'Live header quota bar & private saves'],
    accentClass: 'bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/20',
    icon: (
      <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z" />
      </svg>
    ),
  },
  {
    id: 'classroom',
    title: 'Classroom Ready',
    badge: 'Google Classroom Placeholder coming soon',
    description: 'Designed for school labs where teachers demonstrate live and students submit builds.',
    bullets: ['Google Classroom Placeholder coming soon', 'Browser-safe labs for Chromebooks & desktops'],
    accentClass: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
    icon: (
      <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M18 18.72a9.094 9.094 0 003.741-.479 3 3 0 00-4.682-2.72m.94 3.198l.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0112 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 016 18.719m12 0a5.971 5.971 0 00-.941-3.197m0 0A5.995 5.995 0 0012 12.75a5.995 5.995 0 00-5.058 2.772m0 0a3 3 0 00-4.681 2.72 8.986 8.986 0 003.74.477m.94-3.197a5.971 5.971 0 00-.94 3.197M15 6.75a3 3 0 11-6 0 3 3 0 016 0zm6 3a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0zm-13.5 0a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z" />
      </svg>
    ),
  },
];

const AUDIENCES: Record<AudienceId, AudienceProfile> = {
  students: {
    id: 'students',
    label: 'Students',
    tagline: 'Learn fast, wire safely',
    headline: 'Go from homework prompt to working hardware without frying parts.',
    summary:
      'Practice real embedded coding and breadboard wiring directly in your browser, validate pinouts before powering on, and earn hands-on lab confidence.',
    highlights: [
      'Guided Academy lessons & step-by-step challenge checks',
      'Instant AI explanations when a wire or syntax rule is off',
      '25K free Explorer AI tokens every month to prototype projects',
    ],
    exampleWorkflow: 'Describe a dorm motion alarm -> simulate LED & buzzer -> flash over USB before lab checkoff.',
    ctaLabel: 'Start Student Lab',
  },
  teachers: {
    id: 'teachers',
    label: 'Teachers',
    tagline: 'Zero setup for every desk',
    headline: 'Run live interactive hardware demos on any classroom browser.',
    summary:
      'Skip installing toolchains across 30 lab computers. Walk students through wiring diagrams, simulated outputs, and clean firmware builds from one screen.',
    highlights: [
      'Works on school Chromebooks, Macs, and Windows PCs',
      'Google Classroom Placeholder indicator for upcoming assignment sync',
      'Predictable per-student quotas & reusable starter challenges',
    ],
    exampleWorkflow: 'Demo a 2-button quiz buzzer on the projector -> students fork & test -> export lab report.',
    ctaLabel: 'Unlock Classroom Tools',
  },
  hobbyists: {
    id: 'hobbyists',
    label: 'Hobbyists',
    tagline: 'Prototype at weekend speed',
    headline: 'Sketch sensor ideas, verify code, and burn firmware in one flow.',
    summary:
      'Move from napkin sketch to compiled binary without fighting library paths or board manager caches. Save private builds in the cloud and share public ones.',
    highlights: [
      'Cloud compilation with clean compiler diagnostics',
      '1-click Web Serial USB flashing right from Chromium browsers',
      'Private cloud project saves plus Community showcase inspiration',
    ],
    exampleWorkflow: 'Draft a Wi-Fi temp monitor -> check I2C wiring -> flash directly to your desk board.',
    ctaLabel: 'Launch Maker Workbench',
  },
};

interface ShowcaseBoard {
  boardId: string;
  name: string;
  badges: string;
  specs: string;
  unauthButtonLabel: string;
  authButtonLabel: string;
  accentBorderClass: string;
  visual: ReactNode;
}

const AVAILABLE_BOARDS: ShowcaseBoard[] = [
  {
    boardId: 'arduino',
    name: 'Arduino Uno (R3)',
    badges: 'Microcontroller • C++ • USB Web Serial',
    specs: '14 Digital I/O (6 PWM) • 6 Analog Inputs • Cloud Compile & Flash',
    unauthButtonLabel: 'Sign In to Launch Arduino Uno',
    authButtonLabel: 'Open Arduino Uno Workbench →',
    accentBorderClass: 'hover:border-cyan-500/70 dark:hover:border-cyan-400/70 hover:shadow-cyan-500/15',
    visual: <ArduinoBoard />,
  },
  {
    boardId: 'raspberry-pi',
    name: 'Raspberry Pi 4 (Model B)',
    badges: 'Single-Board Computer • Python • GPIO',
    specs: '40-Pin GPIO Header • I2C / SPI / PWM • Interactive Sensor Simulation',
    unauthButtonLabel: 'Sign In to Launch Raspberry Pi 4',
    authButtonLabel: 'Open Raspberry Pi 4 Workbench →',
    accentBorderClass: 'hover:border-emerald-500/70 dark:hover:border-emerald-400/70 hover:shadow-emerald-500/15',
    visual: <RaspberryPiBoard />,
  },
];

const LandingPage: FC<LandingPageProps> = ({
  isAuthenticated,
  onSignIn,
  onUnlockBoards,
  onGoToAcademy,
  onSelectBoard,
}) => {
  const [activeAudience, setActiveAudience] = useState<AudienceId>('students');
  const selectedAudience = AUDIENCES[activeAudience];

  const handlePrimaryCta = () => {
    if (isAuthenticated) {
      onUnlockBoards();
    } else {
      onSignIn();
    }
  };

  const handleBoardAction = (boardId: string) => {
    if (!isAuthenticated) {
      onSignIn();
      return;
    }
    if (onSelectBoard) {
      onSelectBoard(boardId);
      return;
    }
    onUnlockBoards();
  };

  return (
    <div className="w-full max-w-7xl mx-auto space-y-16 pb-12">
      {/* HERO SECTION */}
      <section className="relative rounded-3xl border border-gray-200 dark:border-gray-800 bg-gradient-to-br from-white via-cyan-50/40 to-indigo-50/60 dark:from-gray-900 dark:via-gray-900 dark:to-indigo-950/35 p-6 sm:p-10 lg:p-12 shadow-xl shadow-cyan-950/5 dark:shadow-none overflow-hidden">
        <div
          className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-cyan-400/15 dark:bg-cyan-500/10 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-indigo-400/15 dark:bg-indigo-500/10 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Left Copy & CTAs */}
          <div className="lg:col-span-5 space-y-5 text-left">
            <BrandLogo size="lg" showSubtitle />

            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-100/80 dark:bg-cyan-950/70 border border-cyan-300/70 dark:border-cyan-700/70 text-cyan-800 dark:text-cyan-200 text-xs font-bold tracking-wide uppercase">
              <span className="w-2 h-2 rounded-full bg-cyan-500" />
              Browser-First AI Electronics Lab
            </div>

            <h1 className="font-brand text-4xl sm:text-5xl font-bold tracking-tight leading-[1.08] text-gray-900 dark:text-white">
              <span className="bg-gradient-to-r from-cyan-600 via-sky-500 to-indigo-600 dark:from-cyan-300 dark:via-sky-300 dark:to-indigo-400 bg-clip-text text-transparent">
                Learn, Wire &amp; Flash Real Hardware with AI
              </span>
            </h1>

            <p className="text-base sm:text-lg text-gray-600 dark:text-gray-300 leading-relaxed">
              Describe what you want to build, watch AI wire the breadboard and generate clean firmware, test it live in your browser, and flash via USB in one click.
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={handlePrimaryCta}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-bold text-sm sm:text-base text-white bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 shadow-lg shadow-cyan-600/25 transition-all transform hover:-translate-y-0.5 focus:outline-none focus:ring-2 focus:ring-cyan-400"
              >
                {isAuthenticated ? (
                  <>
                    <span>Open My Boards</span>
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                    </svg>
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
                    </svg>
                    <span>Sign In to Unlock Boards</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onGoToAcademy}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl font-semibold text-sm sm:text-base border border-gray-300 dark:border-gray-700 bg-white/90 dark:bg-gray-800/90 text-gray-800 dark:text-gray-100 hover:border-cyan-500 dark:hover:border-cyan-400 transition-colors focus:outline-none focus:ring-2 focus:ring-cyan-400"
              >
                <span>Explore Academy</span>
              </button>
            </div>

            {/* Quick Scannable Highlights */}
            <div className="flex flex-wrap gap-2.5 pt-2">
              {HERO_HIGHLIGHTS.map((item) => (
                <div
                  key={item.label}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/90 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 text-xs font-semibold text-gray-700 dark:text-gray-200 shadow-sm"
                >
                  {item.icon}
                  <span>{item.label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Right Live Workflow Demo */}
          <div className="lg:col-span-7">
            <LiveWorkflowDemo />
          </div>
        </div>
      </section>

      {/* AVAILABLE HARDWARE BOARDS SHOWCASE */}
      <section className="space-y-6" aria-labelledby="available-boards-heading">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/25 text-cyan-700 dark:text-cyan-300 text-xs font-bold uppercase tracking-wider">
              <span className={`w-2 h-2 rounded-full ${isAuthenticated ? 'bg-emerald-500' : 'bg-amber-500'}`} />
              <span>{isAuthenticated ? 'Workbench Unlocked' : 'Protected Hardware Workbench'}</span>
            </div>
            <h2 id="available-boards-heading" className="font-brand text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white">
              Available Hardware Boards
            </h2>
            <p className="text-sm sm:text-base text-gray-600 dark:text-gray-300 max-w-2xl">
              {isAuthenticated
                ? 'Choose a supported board below to open the interactive AI circuit architect, simulator, and code editor.'
                : 'Preview supported platforms below — Sign in to unlock the full AI workbench & start wiring.'}
            </p>
          </div>

          <button
            type="button"
            onClick={handlePrimaryCta}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm text-white bg-cyan-600 hover:bg-cyan-700 shadow-sm transition-colors self-start md:self-auto shrink-0 focus:outline-none focus:ring-2 focus:ring-cyan-400"
          >
            {isAuthenticated ? 'Browse All Boards' : 'Sign In with Google or Email'}
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {AVAILABLE_BOARDS.map((board) => (
            <article
              key={board.boardId}
              className={`group rounded-2xl border border-gray-200/90 dark:border-gray-700/80 bg-white/90 dark:bg-gray-900/85 backdrop-blur-sm p-6 flex flex-col justify-between shadow-lg transition-all duration-300 hover:-translate-y-1 ${board.accentBorderClass}`}
            >
              <div className="space-y-4">
                <div className="relative h-56 sm:h-64 rounded-xl border border-gray-200/80 dark:border-gray-800 bg-gray-100/80 dark:bg-gray-950/70 flex items-center justify-center p-6 overflow-hidden">
                  <div className="w-full h-full flex items-center justify-center transition-transform duration-300 group-hover:scale-[1.03]">
                    {board.visual}
                  </div>
                  {!isAuthenticated && (
                    <span className="absolute top-3 right-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-white/90 dark:bg-gray-900/90 text-gray-700 dark:text-gray-200 border border-gray-200 dark:border-gray-700 shadow-sm">
                      <svg className="w-3 h-3 text-amber-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
                      </svg>
                      <span>Sign-in Required</span>
                    </span>
                  )}
                </div>

                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-xl sm:text-2xl font-extrabold text-gray-900 dark:text-white">
                      {board.name}
                    </h3>
                  </div>

                  <p className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold bg-cyan-50 dark:bg-cyan-950/60 text-cyan-800 dark:text-cyan-200 border border-cyan-200/80 dark:border-cyan-800/70">
                    {board.badges}
                  </p>

                  <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed pt-1">
                    {board.specs}
                  </p>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-gray-200/80 dark:border-gray-800">
                <button
                  type="button"
                  onClick={() => handleBoardAction(board.boardId)}
                  className={`w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl font-bold text-sm transition-all focus:outline-none focus:ring-2 focus:ring-cyan-400 ${
                    isAuthenticated
                      ? 'text-white bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 shadow-md shadow-cyan-600/20'
                      : 'text-white bg-gray-900 hover:bg-gray-800 dark:bg-cyan-600 dark:hover:bg-cyan-500 shadow-sm'
                  }`}
                >
                  {!isAuthenticated && (
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
                    </svg>
                  )}
                  <span>{isAuthenticated ? board.authButtonLabel : board.unauthButtonLabel}</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* EASY-TO-READ FEATURE GRID (6 CARDS) */}
      <section className="space-y-8" aria-labelledby="features-heading">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <span className="text-xs font-bold uppercase tracking-widest text-cyan-600 dark:text-cyan-400">
            Everything In One Workspace
          </span>
          <h2 id="features-heading" className="font-brand text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white">
            Designed for Fast Learning &amp; Real Builds
          </h2>
          <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400">
            Six core tools that take you from first idea to physical hardware without clutter.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {FEATURES.map((feature) => (
            <article
              key={feature.id}
              className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/60 p-6 flex flex-col justify-between hover:border-cyan-500/60 dark:hover:border-cyan-500/50 transition-colors shadow-sm"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${feature.accentClass}`}>
                    {feature.icon}
                  </div>
                  {feature.badge && (
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-200 border border-amber-300/70 dark:border-amber-700/60">
                      {feature.badge}
                    </span>
                  )}
                </div>

                <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                  {feature.title}
                </h3>

                <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">
                  {feature.description}
                </p>
              </div>

              <ul className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700/80 space-y-1.5">
                {feature.bullets.map((bullet) => (
                  <li key={bullet} className="flex items-start gap-2 text-xs sm:text-sm text-gray-700 dark:text-gray-300">
                    <svg className="w-4 h-4 text-cyan-600 dark:text-cyan-400 shrink-0 mt-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>

      {/* AUDIENCE SWITCHER / CARDS ("BUILT FOR...") */}
      <section className="space-y-8" aria-labelledby="audience-heading">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2">
            <span className="text-xs font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
              Built For Every Builder
            </span>
            <h2 id="audience-heading" className="font-brand text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white">
              Built For Students, Teachers &amp; Hobbyists
            </h2>
          </div>

          {/* Interactive Role Switcher */}
          <div
            role="tablist"
            aria-label="Choose audience workflow"
            className="inline-flex p-1 rounded-xl bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 self-start"
          >
            {(Object.keys(AUDIENCES) as AudienceId[]).map((key) => {
              const item = AUDIENCES[key];
              const active = activeAudience === key;
              return (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveAudience(key)}
                  className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-all ${
                    active
                      ? 'bg-white dark:bg-gray-900 text-cyan-700 dark:text-cyan-300 shadow-sm'
                      : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Highlighted Selected Role Card + Compact 3-Column Role Overview */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-7 rounded-2xl border border-cyan-500/30 dark:border-cyan-500/30 bg-gradient-to-br from-white to-cyan-50/50 dark:from-gray-800/90 dark:to-gray-900 p-6 sm:p-8 flex flex-col justify-between shadow-md">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-cyan-100 dark:bg-cyan-900/60 text-cyan-800 dark:text-cyan-200">
                  {selectedAudience.label}
                </span>
                <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-300">
                  {selectedAudience.tagline}
                </span>
              </div>

              <h3 className="text-2xl font-bold text-gray-900 dark:text-white leading-snug">
                {selectedAudience.headline}
              </h3>

              <p className="text-sm sm:text-base text-gray-600 dark:text-gray-300 leading-relaxed">
                {selectedAudience.summary}
              </p>

              <ul className="space-y-2 pt-1">
                {selectedAudience.highlights.map((point) => (
                  <li key={point} className="flex items-start gap-2.5 text-sm text-gray-700 dark:text-gray-200">
                    <svg className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-6 pt-5 border-t border-gray-200 dark:border-gray-700/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <p className="text-xs font-mono text-gray-600 dark:text-gray-400">
                <span className="font-bold text-gray-800 dark:text-gray-200">Flow:</span>{' '}
                {selectedAudience.exampleWorkflow}
              </p>
              <button
                type="button"
                onClick={handlePrimaryCta}
                className="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-white bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 shadow-sm transition-all shrink-0"
              >
                {isAuthenticated ? 'Open My Boards' : selectedAudience.ctaLabel}
              </button>
            </div>
          </div>

          {/* 3-Card Quick Selector */}
          <div className="lg:col-span-5 flex flex-col gap-3.5">
            {(Object.keys(AUDIENCES) as AudienceId[]).map((key) => {
              const item = AUDIENCES[key];
              const active = activeAudience === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActiveAudience(key)}
                  className={`text-left rounded-2xl border p-4 sm:p-5 transition-all flex-1 ${
                    active
                      ? 'border-cyan-500 bg-cyan-50/70 dark:bg-cyan-950/30 shadow-sm ring-1 ring-cyan-500/40'
                      : 'border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/50 hover:border-gray-300 dark:hover:border-gray-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-base font-bold text-gray-900 dark:text-white">
                      {item.label}
                    </span>
                    <span
                      className={`text-xs font-semibold ${
                        active ? 'text-cyan-700 dark:text-cyan-300' : 'text-gray-500 dark:text-gray-400'
                      }`}
                    >
                      {item.tagline}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-300 line-clamp-2">
                    {item.headline}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
};

export default LandingPage;
