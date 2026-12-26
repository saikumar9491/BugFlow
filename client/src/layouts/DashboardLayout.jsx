import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  Bell,
  Bug,
  ChevronDown,
  ClipboardList,
  FileText,
  FolderKanban,
  Kanban,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  PlusCircle,
  Settings,
  Sparkles,
  Sun,
  Users,
  X,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { ROLE_BADGE_CLASSES, ROLE_SHORT_LABELS } from '../utils/constants';

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [recentNotifs, setRecentNotifs] = useState([]);

  useEffect(() => {
    const fetchUnread = () => {
      api
        .get('/notifications/unread-count')
        .then(({ data }) => setUnreadCount(data.unreadCount || 0))
        .catch(() => {});
    };
    fetchUnread();
    const interval = setInterval(fetchUnread, 30000);
    return () => clearInterval(interval);
  }, []);

  const openNotifDropdown = async () => {
    const next = !notifOpen;
    setNotifOpen(next);
    setMenuOpen(false);
    if (next) {
      try {
        const { data } = await api.get('/notifications', { params: { limit: 6 } });
        setRecentNotifs(data.notifications || []);
        setUnreadCount(data.unreadCount || 0);
      } catch {
        // Ignore dropdown fetch error
      }
    }
  };

  const navItems = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['admin', 'developer', 'tester'] },
    { to: '/projects', label: 'Projects', icon: FolderKanban, roles: ['admin', 'developer', 'tester'] },
    { to: '/bugs', label: 'All Bugs', icon: Bug, roles: ['admin', 'developer', 'tester'] },
    { to: '/kanban', label: 'Kanban Board', icon: Kanban, roles: ['admin', 'developer', 'tester'] },
    { to: '/my-bugs', label: 'My Assigned Bugs', icon: ClipboardList, roles: ['admin', 'developer'] },
    { to: '/bugs/new', label: 'Report Bug', icon: PlusCircle, roles: ['admin', 'tester'] },
    { to: '/ai-analyzer', label: 'AI Bug Analyzer', icon: Sparkles, roles: ['admin', 'developer', 'tester'] },
    { to: '/log-analyzer', label: 'Error Log Analyzer', icon: FileText, roles: ['admin', 'developer', 'tester'] },
    { to: '/monitors', label: 'API Health Monitor', icon: Activity, roles: ['admin', 'developer', 'tester'] },
    { to: '/analytics', label: 'Analytics & Reports', icon: BarChart3, roles: ['admin', 'developer', 'tester'] },
    { to: '/notifications', label: 'Notifications', icon: Bell, roles: ['admin', 'developer', 'tester'] },
    { to: '/team', label: 'Team Management', icon: Users, roles: ['admin'] },
    { to: '/profile', label: 'Profile Settings', icon: Settings, roles: ['admin', 'developer', 'tester'] },
  ].filter((item) => item.roles.includes(user?.role));

  const initials = (user?.name || 'U')
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleLogout = async () => {
    setMenuOpen(false);
    await logout();
    navigate('/login');
  };

  const renderNav = (onClick) => (
    <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Workspace navigation">
      {navItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={onClick}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                isActive
                  ? 'bg-brand-indigo text-white shadow-sm'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`
            }
          >
            <Icon className="h-5 w-5 shrink-0" />
            {!collapsed && <span className="truncate">{item.label}</span>}
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-surface-light dark:bg-navy-950">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden shrink-0 flex-col bg-navy-900 text-white transition-all duration-200 lg:flex ${
          collapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
          <Link to="/" className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-indigo text-white">
              <Bug className="h-5 w-5" />
            </div>
            {!collapsed && (
              <span className="truncate text-base font-bold tracking-tight">
                BugFlow <span className="text-indigo-400">AI</span>
              </span>
            )}
          </Link>
        </div>

        {renderNav()}

        <div className="border-t border-white/10 p-3">
          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            className="flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-slate-400 transition hover:bg-white/10 hover:text-white"
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <>
                <PanelLeftClose className="h-4 w-4" />
                <span>Collapse sidebar</span>
              </>
            )}
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative flex w-64 flex-col bg-navy-900 text-white shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
              <Link to="/" className="flex items-center gap-2.5" onClick={() => setMobileOpen(false)}>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-indigo">
                  <Bug className="h-5 w-5" />
                </div>
                <span className="text-base font-bold">
                  BugFlow <span className="text-indigo-400">AI</span>
                </span>
              </Link>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close sidebar"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderNav(() => setMobileOpen(false))}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 dark:border-slate-800 dark:bg-navy-900 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-lg border border-slate-200 p-2 text-slate-600 dark:border-slate-700 dark:text-slate-300 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="hidden text-xs font-medium uppercase tracking-wider text-slate-400 sm:inline">
              Phase 8 — Log Analyzer &amp; API Monitor Active
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="relative">
              <button
                type="button"
                onClick={openNotifDropdown}
                aria-label="Notifications"
                className="relative rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-status-critical px-1 text-[10px] font-bold text-white">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setNotifOpen(false)} />
                  <div className="absolute right-0 z-20 mt-2 w-80 rounded-xl border border-slate-200 bg-white p-2 shadow-xl dark:border-slate-700 dark:bg-navy-900">
                    <div className="flex items-center justify-between border-b border-slate-100 px-3 py-2 dark:border-slate-800">
                      <span className="text-xs font-bold uppercase text-slate-500">
                        Notifications
                      </span>
                      <Link
                        to="/notifications"
                        onClick={() => setNotifOpen(false)}
                        className="text-xs font-semibold text-brand-indigo hover:underline"
                      >
                        View all
                      </Link>
                    </div>
                    {recentNotifs.length === 0 ? (
                      <p className="px-3 py-6 text-center text-xs text-slate-400">
                        No notifications yet.
                      </p>
                    ) : (
                      <ul className="max-h-72 divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800">
                        {recentNotifs.map((n) => (
                          <li key={n._id}>
                            <Link
                              to={n.bug?._id ? `/bugs/${n.bug._id}` : '/notifications'}
                              onClick={() => {
                                setNotifOpen(false);
                                if (!n.isRead) {
                                  api.patch(`/notifications/${n._id}/read`).catch(() => {});
                                  setUnreadCount((c) => Math.max(0, c - 1));
                                }
                              }}
                              className={`block rounded-lg px-3 py-2.5 text-xs hover:bg-slate-50 dark:hover:bg-slate-800 ${
                                !n.isRead ? 'bg-brand-indigo/5' : ''
                              }`}
                            >
                              <div className="font-semibold text-navy-950 dark:text-white">
                                {n.title || n.type}
                              </div>
                              <div className="mt-0.5 line-clamp-2 text-slate-500">
                                {n.message}
                              </div>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-left transition hover:bg-slate-50 dark:border-slate-700 dark:bg-navy-950 dark:hover:bg-slate-800"
              >
                {user?.avatar ? (
                  <img
                    src={user.avatar}
                    alt={user.name}
                    className="h-8 w-8 rounded-full object-cover"
                  />
                ) : (
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-indigo/15 text-xs font-bold text-brand-indigo">
                    {initials}
                  </div>
                )}
                <div className="hidden sm:block">
                  <div className="text-sm font-semibold leading-tight text-navy-950 dark:text-white">
                    {user?.name}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {ROLE_SHORT_LABELS[user?.role] || user?.role}
                  </div>
                </div>
                <ChevronDown className="h-4 w-4 text-slate-400" />
              </button>

              {menuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setMenuOpen(false)}
                  />
                  <div className="absolute right-0 z-20 mt-2 w-60 rounded-xl border border-slate-200 bg-white p-2 shadow-xl dark:border-slate-700 dark:bg-navy-900">
                    <div className="border-b border-slate-100 px-3 py-2.5 dark:border-slate-800">
                      <p className="truncate text-sm font-semibold text-navy-950 dark:text-white">
                        {user?.name}
                      </p>
                      <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                        {user?.email}
                      </p>
                      <span
                        className={`mt-2 inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          ROLE_BADGE_CLASSES[user?.role] || ''
                        }`}
                      >
                        {ROLE_SHORT_LABELS[user?.role] || user?.role}
                      </span>
                    </div>
                    <div className="mt-1 space-y-0.5">
                      <Link
                        to="/profile"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        <Settings className="h-4 w-4" />
                        Profile Settings
                      </Link>
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-status-critical hover:bg-red-50 dark:hover:bg-red-950/40"
                      >
                        <LogOut className="h-4 w-4" />
                        Sign out
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
