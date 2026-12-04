import React, {useEffect} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {
  BarChart3,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  LayoutDashboard,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import type {NavViewId, PersonaProfile} from '../data/attendanceData';
import {triggerHaptic} from '../utils/haptics';

interface SidebarProps {
  activeView: NavViewId;
  onSelectView: (view: NavViewId) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  persona: PersonaProfile;
  pendingAbsencesCount: number;
}

const NAV_ITEMS: Array<{
  id: NavViewId;
  label: string;
  icon: React.ComponentType<{className?: string}>;
}> = [
  {id: 'dashboard', label: 'Overview', icon: LayoutDashboard},
  {id: 'rollcall', label: 'Roll Call', icon: ClipboardCheck},
  {id: 'students', label: 'Students', icon: Users},
  {id: 'analytics', label: 'Analytics', icon: BarChart3},
  {id: 'insights', label: 'AI Insights', icon: Sparkles},
  {id: 'events', label: 'School Events', icon: CalendarDays},
];

export function Sidebar({
  activeView,
  onSelectView,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  persona,
  pendingAbsencesCount,
}: SidebarProps) {
  useEffect(() => {
    if (!mobileOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCloseMobile();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileOpen, onCloseMobile]);

  const handleNavClick = (view: NavViewId) => {
    triggerHaptic('light');
    onSelectView(view);
    onCloseMobile();
  };

  const renderSidebarBody = (isMobile: boolean) => {
    const isCompact = !isMobile && collapsed;

    return (
      <div className="flex h-full flex-col justify-between p-4 select-none">
        <div>
          {/* Brand Header */}
          <div className="flex items-center justify-between gap-3 px-2 pt-1 pb-6">
            <button
              type="button"
              onClick={() => handleNavClick('dashboard')}
              className="flex items-center gap-3 text-left rounded-2xl focus-visible:outline-2 focus-visible:outline-violet-500"
              aria-label="SMARTROLL AI Home"
            >
              <div
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-purple-700 text-white shadow-[6px_8px_18px_rgba(109,40,217,0.34),inset_2px_2px_4px_rgba(255,255,255,0.35)]"
                aria-hidden="true"
              >
                <ClipboardCheck className="h-5 w-5" />
              </div>
              {!isCompact && (
                <div className="min-w-0">
                  <span className="font-display block text-[17px] font-extrabold tracking-tight text-[var(--text-primary)] whitespace-nowrap">
                    SMARTROLL AI
                  </span>
                </div>
              )}
            </button>

            {isMobile ? (
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  onCloseMobile();
                }}
                className="clay-button flex h-11 w-11 items-center justify-center text-[var(--text-secondary)]"
                aria-label="Close navigation menu"
              >
                <X className="h-5 w-5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  onToggleCollapse();
                }}
                className="clay-button flex h-9 w-9 shrink-0 items-center justify-center text-[var(--text-secondary)]"
                aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                aria-expanded={!collapsed}
              >
                {collapsed ? (
                  <ChevronRight className="h-4 w-4" />
                ) : (
                  <ChevronLeft className="h-4 w-4" />
                )}
              </button>
            )}
          </div>

          {/* Primary Navigation */}
          <nav aria-label="Primary Navigation" className="space-y-2">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  title={isCompact ? item.label : undefined}
                  className={`group relative flex w-full items-center gap-3.5 rounded-2xl px-3.5 py-3 text-sm font-semibold transition-all duration-150 whitespace-nowrap ${
                    isCompact ? 'justify-center px-0' : 'justify-between'
                  } ${
                    isActive
                      ? 'clay-button-primary text-white'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--surface-clay-soft)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <span className="flex items-center gap-3.5 min-w-0">
                    <Icon
                      className={`h-5 w-5 shrink-0 transition-transform duration-150 group-hover:scale-105 ${
                        isActive ? 'text-white' : 'text-violet-600 dark:text-violet-400'
                      }`}
                    />
                    {!isCompact && <span className="truncate">{item.label}</span>}
                  </span>

                  {!isCompact && item.id === 'rollcall' && pendingAbsencesCount > 0 && (
                    <span
                      className={`font-mono-tabular text-xs font-semibold ${
                        isActive ? 'text-violet-100' : 'text-violet-700 dark:text-violet-300'
                      }`}
                    >
                      {pendingAbsencesCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Persona Profile */}
        <div className="pt-4 border-t clay-divider">
          <div
            className={`clay-soft flex items-center gap-3 p-3 ${
              isCompact ? 'justify-center p-2' : ''
            }`}
          >
            <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-2xl bg-violet-100 dark:bg-violet-950/60 flex items-center justify-center text-sm font-bold text-violet-700 dark:text-violet-300 shadow-inner">
              {persona.avatarUrl ? (
                <img
                  src={persona.avatarUrl}
                  alt={persona.name}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              ) : (
                <span>{persona.initials}</span>
              )}
            </div>
            {!isCompact && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                  {persona.name}
                </p>
                <p className="truncate text-xs text-[var(--text-muted)]">
                  {persona.role} · {persona.title}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop Collapsible Sidebar */}
      <motion.aside
        initial={false}
        animate={{width: collapsed ? 88 : 268}}
        transition={{type: 'spring', stiffness: 320, damping: 30}}
        className="hidden lg:block shrink-0 sticky top-4 h-[calc(100vh-2rem)] clay-sidebar rounded-[30px] z-20"
        aria-label="Sidebar Navigation"
      >
        {renderSidebarBody(false)}
      </motion.aside>

      {/* Mobile & Tablet Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation Menu">
            <motion.div
              initial={{opacity: 0}}
              animate={{opacity: 1}}
              exit={{opacity: 0}}
              transition={{duration: 0.18}}
              onClick={onCloseMobile}
              className="fixed inset-0 bg-slate-950/45 backdrop-blur-xs"
            />
            <motion.aside
              initial={{x: -290}}
              animate={{x: 0}}
              exit={{x: -290}}
              transition={{type: 'spring', stiffness: 340, damping: 32}}
              className="fixed inset-y-3 left-3 w-[276px] clay-sidebar rounded-[28px] overflow-y-auto"
            >
              {renderSidebarBody(true)}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
