import React, { useEffect, useState } from 'react';
import {
  Bell,
  BookOpen,
  Compass,
  FolderKanban,
  Gamepad2,
  LayoutDashboard,
  LogOut,
  Map,
  Menu,
  MessageSquare,
  Mic,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Trophy,
  UserCheck,
  X,
} from 'lucide-react';
import { AuthModal } from './components/AuthModal';
import { LandingPage } from './components/LandingPage';
import { OnboardingWizard } from './components/OnboardingWizard';
import { CareerAgentPage } from './pages/CareerAgentPage';
import { CareerSimulatorPage } from './pages/CareerSimulatorPage';
import { CareerTwinPage } from './pages/CareerTwinPage';
import { DiscoverCareersPage } from './pages/DiscoverCareersPage';
import { LearnUpskillPage } from './pages/LearnUpskillPage';
import { MockInterviewPage } from './pages/MockInterviewPage';
import { OpportunitiesPage } from './pages/OpportunitiesPage';
import { OverviewPage } from './pages/OverviewPage';
import { ProfileSettingsPage } from './pages/ProfileSettingsPage';
import { ProjectsPortfolioPage } from './pages/ProjectsPortfolioPage';
import { RoadmapPage } from './pages/RoadmapPage';
import { api } from './services/api';
import type { AuthUser, NavSection, StudentWorkspace } from './types';

const NAV_ITEMS: { id: NavSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'discover', label: 'Discover Careers', icon: Compass },
  { id: 'simulator', label: 'Career Simulator', icon: Gamepad2 },
  { id: 'roadmap', label: 'My Roadmap', icon: Map },
  { id: 'learn', label: 'Learn & Upskill', icon: BookOpen },
  { id: 'projects', label: 'Projects & Portfolio', icon: FolderKanban },
  { id: 'opportunities', label: 'Opportunities', icon: Trophy },
  { id: 'agent', label: 'Career Agent', icon: MessageSquare },
  { id: 'interviews', label: 'Mock Interviews', icon: Mic },
  { id: 'twin', label: 'Career Twin', icon: UserCheck },
  { id: 'profile', label: 'Profile & Settings', icon: Settings },
];

export default function App() {
  const [booting, setBooting] = useState(true);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [workspace, setWorkspace] = useState<StudentWorkspace | null>(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);

  const [activeNav, setActiveNav] = useState<NavSection>('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [avatarFailed, setAvatarFailed] = useState(false);

  useEffect(() => {
    let active = true;
    api
      .getMe()
      .then((res) => {
        if (!active) return;
        setUser(res.user);
        setWorkspace(res.workspace);
      })
      .catch(() => {
        // Unauthenticated
      })
      .finally(() => {
        if (active) setBooting(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const showNotify = (msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => {
      setToast((prev) => (prev?.msg === msg ? null : prev));
    }, 4500);
  };

  const handleStartDemo = async () => {
    setDemoLoading(true);
    try {
      const res = await api.startDemo();
      setUser(res.user);
      setWorkspace(res.workspace);
      setActiveNav('overview');
      showNotify("Welcome to Ananya's Demo Journey!");
    } catch (err) {
      showNotify(err instanceof Error ? err.message : 'Unable to start demo.', 'error');
    } finally {
      setDemoLoading(false);
    }
  };

  const handleAuthenticated = (authUser: AuthUser, ws: StudentWorkspace) => {
    setUser(authUser);
    setWorkspace(ws);
    setShowAuthModal(false);
    setActiveNav('overview');
  };

  const handleUpdateWorkspace = async (nextWs: StudentWorkspace) => {
    setWorkspace(nextWs);
    try {
      const res = await api.saveWorkspace(nextWs);
      setWorkspace(res.workspace);
    } catch (err) {
      showNotify(err instanceof Error ? err.message : 'Failed to save changes.', 'error');
    }
  };

  const handleLogout = async () => {
    await api.logout();
    setUser(null);
    setWorkspace(null);
    setActiveNav('overview');
  };

  if (booting) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#070B14] text-sm text-slate-400">
        Loading FUTURIX...
      </div>
    );
  }

  if (!user || !workspace) {
    return (
      <>
        <LandingPage
          onStartJourney={() => setShowAuthModal(true)}
          onStartDemo={handleStartDemo}
          demoLoading={demoLoading}
        />
        {showAuthModal && (
          <AuthModal
            onClose={() => setShowAuthModal(false)}
            onAuthenticated={handleAuthenticated}
          />
        )}
        {toast && (
          <div
            className={`fixed bottom-5 right-5 z-50 rounded-lg border px-4 py-2.5 text-xs font-medium shadow-xl ${
              toast.type === 'error'
                ? 'border-rose-500/50 bg-rose-950 text-rose-200'
                : 'border-emerald-500/50 bg-[#0D1322] text-emerald-300'
            }`}
          >
            {toast.msg}
          </div>
        )}
      </>
    );
  }

  if (!workspace.profile.onboardingCompleted) {
    return (
      <OnboardingWizard
        initialProfile={workspace.profile}
        onComplete={(updatedWs) => {
          setWorkspace(updatedWs);
          showNotify('Onboarding complete! Your Career Twin is ready.');
        }}
      />
    );
  }

  const unreadNotifications = workspace.notifications.filter((n) => !n.read).length;
  const activeItem = NAV_ITEMS.find((n) => n.id === activeNav);

  return (
    <div className="flex min-h-screen bg-[#070B14] text-slate-100">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden md:flex flex-col border-r border-slate-800/90 bg-[#0A0F1C] transition-all shrink-0 ${
          sidebarCollapsed ? 'w-16' : 'w-64'
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-800/80 px-4 py-4">
          {!sidebarCollapsed && (
            <span className="font-display text-base font-bold tracking-tight text-white whitespace-nowrap">
              FUTURIX
            </span>
          )}
          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-2.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveNav(item.id)}
                title={sidebarCollapsed ? item.label : undefined}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-blue-600/15 text-blue-300 border border-blue-500/30'
                    : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-100 border border-transparent'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-800/80 p-3">
          {!sidebarCollapsed && (
            <div className="mb-3 flex items-center gap-2.5 px-1">
              {workspace.isDemo && !avatarFailed ? (
                <img
                  src="/src/assets/images/avatar_ananya_1796315470840.jpg"
                  alt="Ananya avatar"
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarFailed(true)}
                  className="h-8 w-8 rounded-full object-cover border border-slate-700"
                />
              ) : (
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-600/20 text-xs font-semibold text-blue-300 border border-blue-500/30">
                  {workspace.profile.name.slice(0, 1).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-white">{workspace.profile.name}</p>
                <p className="truncate text-[11px] text-slate-400">
                  {workspace.isDemo ? 'Demo Student Mode' : 'Student Account'}
                </p>
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs text-slate-400 hover:bg-slate-800/60 hover:text-white cursor-pointer"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!sidebarCollapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 flex w-64 flex-col border-r border-slate-800 bg-[#0A0F1C]">
            <div className="flex items-center justify-between border-b border-slate-800 px-4 py-4">
              <span className="font-display text-base font-bold text-white">FUTURIX</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 overflow-y-auto p-3">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveNav(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-xs font-medium cursor-pointer ${
                      activeNav === item.id
                        ? 'bg-blue-600/15 text-blue-300'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="border-t border-slate-800 p-3">
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs text-slate-400 hover:text-white cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-slate-800/80 bg-[#070B14]/90 px-4 py-3.5 backdrop-blur-md sm:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white md:hidden cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="text-xs text-slate-400 whitespace-nowrap">
              <span>FUTURIX</span>
              <span className="mx-2">/</span>
              <span className="font-medium text-slate-100">{activeItem?.label}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {workspace.isDemo && (
              <span className="hidden sm:inline text-xs font-medium text-emerald-400">
                Demo Mode: Ananya (Age 15)
              </span>
            )}
            <button
              type="button"
              onClick={() => setActiveNav('profile')}
              aria-label="Notifications"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#0D1322] px-3 py-1.5 text-xs text-slate-300 hover:border-slate-600 cursor-pointer"
            >
              <Bell className="h-3.5 w-3.5 text-blue-400" />
              <span className="font-mono tabular-nums">{unreadNotifications}</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-7 sm:px-8">
          {activeNav === 'overview' && (
            <OverviewPage
              workspace={workspace}
              onUpdateWorkspace={handleUpdateWorkspace}
              onNavigate={setActiveNav}
              onNotify={showNotify}
            />
          )}
          {activeNav === 'discover' && (
            <DiscoverCareersPage
              workspace={workspace}
              onUpdateWorkspace={handleUpdateWorkspace}
              onNavigate={setActiveNav}
              onNotify={showNotify}
            />
          )}
          {activeNav === 'simulator' && (
            <CareerSimulatorPage
              workspace={workspace}
              onUpdateWorkspace={handleUpdateWorkspace}
              onNotify={showNotify}
            />
          )}
          {activeNav === 'roadmap' && (
            <RoadmapPage
              workspace={workspace}
              onUpdateWorkspace={handleUpdateWorkspace}
              onNotify={showNotify}
            />
          )}
          {activeNav === 'learn' && (
            <LearnUpskillPage
              workspace={workspace}
              onUpdateWorkspace={handleUpdateWorkspace}
              onNotify={showNotify}
            />
          )}
          {activeNav === 'projects' && (
            <ProjectsPortfolioPage
              workspace={workspace}
              onUpdateWorkspace={handleUpdateWorkspace}
              onNotify={showNotify}
            />
          )}
          {activeNav === 'opportunities' && (
            <OpportunitiesPage
              workspace={workspace}
              onUpdateWorkspace={handleUpdateWorkspace}
              onNotify={showNotify}
            />
          )}
          {activeNav === 'agent' && (
            <CareerAgentPage
              workspace={workspace}
              onUpdateWorkspace={handleUpdateWorkspace}
              onNotify={showNotify}
            />
          )}
          {activeNav === 'interviews' && (
            <MockInterviewPage
              workspace={workspace}
              onUpdateWorkspace={handleUpdateWorkspace}
              onNotify={showNotify}
            />
          )}
          {activeNav === 'twin' && (
            <CareerTwinPage
              workspace={workspace}
              onUpdateWorkspace={handleUpdateWorkspace}
              onNavigate={setActiveNav}
            />
          )}
          {activeNav === 'profile' && (
            <ProfileSettingsPage
              workspace={workspace}
              onUpdateWorkspace={handleUpdateWorkspace}
              onNotify={showNotify}
            />
          )}
        </main>
      </div>

      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 max-w-sm rounded-lg border px-4 py-2.5 text-xs font-medium shadow-xl ${
            toast.type === 'error'
              ? 'border-rose-500/50 bg-rose-950 text-rose-200'
              : 'border-emerald-500/50 bg-[#0D1322] text-emerald-300'
          }`}
        >
          {toast.msg}
        </div>
      )}
    </div>
  );
}
