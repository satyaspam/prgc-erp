import { ReactNode, useState } from 'react';
import { Globe, KeyRound, LogOut, Menu, X } from 'lucide-react';
import { COLLEGE_INFO } from '../data/collegeData';
import { UserAccount } from '../types/erp';

export interface NavItem {
  id: string;
  label: string;
  icon: ReactNode;
  badgeCount?: number;
}

interface ErpShellProps {
  user: UserAccount;
  roleLabel: string;
  navItems: NavItem[];
  activeTab: string;
  onSelectTab: (id: string) => void;
  onLogout: () => void;
  onViewPublicSite: () => void;
  onChangePassword: () => void;
  headerAction?: ReactNode;
  children: ReactNode;
}

export function ErpShell({
  user,
  roleLabel,
  navItems,
  activeTab,
  onSelectTab,
  onLogout,
  onViewPublicSite,
  onChangePassword,
  headerAction,
  children,
}: ErpShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const currentLabel = navItems.find((item) => item.id === activeTab)?.label ?? 'Overview';

  const handleSelect = (id: string) => {
    onSelectTab(id);
    setSidebarOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#F8F9FB] text-[#0F172A] flex">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-slate-200 flex flex-col justify-between transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col min-h-0">
          {/* Sidebar Brand */}
          <div className="h-16 px-5 border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
            <div className="min-w-0">
              <div className="font-serif text-base font-bold text-[#1B365D] truncate">
                {COLLEGE_INFO.shortName}
              </div>
              <div className="text-[11px] text-slate-500 truncate">{roleLabel} Portal</div>
            </div>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close sidebar"
              className="lg:hidden p-1.5 text-slate-500 hover:bg-slate-100 rounded-md cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* User Profile Summary */}
          <div className="px-5 py-4 border-b border-slate-100">
            <div className="text-sm font-semibold text-slate-900 truncate">{user.name}</div>
            <div className="text-xs text-slate-500 truncate mt-0.5">{user.title}</div>
            <div className="mt-1.5 font-mono text-[11px] text-[#1B365D] tabular-nums">
              {user.code}
            </div>
          </div>

          {/* Navigation */}
          <nav className="p-3 space-y-1 overflow-y-auto" aria-label="Workspace navigation">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 text-sm font-medium rounded-md transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#F0F4F9] text-[#1B365D]'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span className="shrink-0">{item.icon}</span>
                    <span className="truncate whitespace-nowrap">{item.label}</span>
                  </span>
                  {item.badgeCount !== undefined && item.badgeCount > 0 && (
                    <span className="font-mono text-xs text-[#8B1E24] font-semibold tabular-nums shrink-0">
                      {item.badgeCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer Actions */}
        <div className="p-3 border-t border-slate-200 space-y-1 shrink-0">
          <button
            type="button"
            onClick={onViewPublicSite}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 rounded-md transition-colors cursor-pointer"
          >
            <Globe className="h-4 w-4 shrink-0" />
            <span>College Website</span>
          </button>
          <button
            type="button"
            onClick={onChangePassword}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 rounded-md transition-colors cursor-pointer"
          >
            <KeyRound className="h-4 w-4 shrink-0" />
            <span>Change Password</span>
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-[#8B1E24] hover:bg-[#FDF3F3] rounded-md transition-colors cursor-pointer"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract: Breadcrumb left, 1-2 compact actions right */}
        <header className="no-print sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-sm border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:bg-slate-100 rounded-md cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-500 hidden sm:inline whitespace-nowrap">
                {roleLabel}
              </span>
              <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
                /
              </span>
              <h1 className="font-semibold text-slate-900 truncate whitespace-nowrap">
                {currentLabel}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {headerAction}
            <button
              type="button"
              onClick={onLogout}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </header>

        {/* Scrollable Workspace Content */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
