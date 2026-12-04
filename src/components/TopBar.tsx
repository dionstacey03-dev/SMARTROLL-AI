import React from 'react';
import {Bell, ClipboardCheck, Menu, Moon, RefreshCw, Sun} from 'lucide-react';
import type {NavViewId, UserRole} from '../data/attendanceData';
import {SCHOOL_METADATA} from '../data/attendanceData';
import {triggerHaptic} from '../utils/haptics';

interface TopBarProps {
  activeView: NavViewId;
  onOpenMobileMenu: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  activeRole: UserRole;
  onChangeRole: (role: UserRole) => void;
  onQuickRollCall: () => void;
  onSimulateRefresh: () => void;
  isRefreshing: boolean;
  activeAlertsCount: number;
  onOpenNotifications: () => void;
}

const VIEW_TITLES: Record<NavViewId, string> = {
  dashboard: 'Attendance Overview',
  rollcall: 'Daily Roll Call',
  students: 'Student Directory',
  analytics: 'Attendance Analytics',
  insights: 'AI Attendance Insights',
  events: 'School Events Schedule',
};

const ROLES: UserRole[] = ['Administrator', 'Teacher', 'Parent', 'Student'];

export function TopBar({
  activeView,
  onOpenMobileMenu,
  theme,
  onToggleTheme,
  activeRole,
  onChangeRole,
  onQuickRollCall,
  onSimulateRefresh,
  isRefreshing,
  activeAlertsCount,
  onOpenNotifications,
}: TopBarProps) {
  return (
    <header className="clay-card px-4 py-3.5 sm:px-6 sm:py-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        {/* Left: Mobile Trigger + Context Title */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              onOpenMobileMenu();
            }}
            className="clay-button flex h-11 w-11 shrink-0 items-center justify-center lg:hidden"
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5 text-[var(--text-primary)]" />
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
              <span className="truncate">{SCHOOL_METADATA.name}</span>
              <span aria-hidden="true">·</span>
              <span className="hidden sm:inline whitespace-nowrap">{SCHOOL_METADATA.currentDateLabel}</span>
            </div>
            <h1 className="font-display text-lg sm:text-xl font-bold tracking-tight text-[var(--text-primary)] truncate">
              {VIEW_TITLES[activeView]}
            </h1>
          </div>
        </div>

        {/* Right: Role Switcher, Refresh, Theme Toggle, Primary Action */}
        <div className="flex items-center gap-2.5 sm:gap-3 flex-wrap">
          {/* Role Perspective Selector */}
          <div className="clay-inset hidden xl:flex items-center p-1 gap-1" role="group" aria-label="View perspective">
            {ROLES.map((role) => {
              const active = activeRole === role;
              return (
                <button
                  key={role}
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    onChangeRole(role);
                  }}
                  aria-pressed={active}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-xl transition-all duration-150 whitespace-nowrap shrink-0 ${
                    active
                      ? 'clay-button text-violet-700 dark:text-violet-300'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {role}
                </button>
              );
            })}
          </div>

          <div className="xl:hidden">
            <label htmlFor="mobile-role-select" className="sr-only">
              Select view role
            </label>
            <select
              id="mobile-role-select"
              value={activeRole}
              onChange={(e) => {
                triggerHaptic('light');
                onChangeRole(e.target.value as UserRole);
              }}
              className="clay-button h-11 px-3 text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
            >
              {ROLES.map((role) => (
                <option key={role} value={role}>
                  {role} View
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              onOpenNotifications();
            }}
            className={`clay-button flex h-11 items-center justify-center gap-1.5 px-3 ${
              activeAlertsCount > 0
                ? 'text-rose-700 dark:text-rose-400'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
            aria-label={`Open attendance alerts, ${activeAlertsCount} active`}
            title="Automated Attendance Alerts"
          >
            <Bell className="h-4 w-4 shrink-0" />
            {activeAlertsCount > 0 && (
              <span className="font-mono-tabular text-xs font-bold">
                {activeAlertsCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              onSimulateRefresh();
            }}
            disabled={isRefreshing}
            className="clay-button flex h-11 w-11 items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            aria-label="Refresh attendance view"
            title="Refresh dashboard view"
          >
            <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin text-violet-600' : ''}`} />
          </button>

          <button
            type="button"
            onClick={() => {
              triggerHaptic('medium');
              onToggleTheme();
            }}
            className="clay-button flex h-11 w-11 items-center justify-center text-[var(--text-primary)]"
            aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
            aria-pressed={theme === 'dark'}
            title={theme === 'light' ? 'Dark mode' : 'Light mode'}
          >
            {theme === 'light' ? (
              <Moon className="h-4 w-4 text-violet-700" />
            ) : (
              <Sun className="h-4 w-4 text-violet-300" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              triggerHaptic('medium');
              onQuickRollCall();
            }}
            className="clay-button-primary flex h-11 items-center gap-2 px-4 text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0"
          >
            <ClipboardCheck className="h-4 w-4 shrink-0" />
            <span>Take Roll Call</span>
          </button>
        </div>
      </div>
    </header>
  );
}
