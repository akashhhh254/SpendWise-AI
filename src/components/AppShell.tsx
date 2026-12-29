import { useState, type ReactNode } from 'react';
import {
  Activity,
  BarChart3,
  CheckSquare,
  ChevronRight,
  FileDown,
  FileText,
  FlaskConical,
  GitCompare,
  Home,
  LayoutDashboard,
  Menu,
  PlusCircle,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  TrendingUp,
  UserCheck,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import type { AppPage, CampaignRecord } from '../types.ts';

interface NavGroup {
  label: string;
  items: Array<{ id: AppPage; label: string; icon: typeof LayoutDashboard }>;
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Overview',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'landing', label: 'Landing Page', icon: Home },
    ],
  },
  {
    label: 'Campaign Workflow',
    items: [
      { id: 'new-campaign', label: 'New Campaign', icon: PlusCircle },
      { id: 'brief', label: 'Campaign Brief', icon: FileText },
      { id: 'agents', label: 'Agent Activity', icon: Activity },
      { id: 'recommendations', label: 'Recommendations', icon: Users },
      { id: 'budget', label: 'Budget Optimization', icon: Wallet },
      { id: 'simulator', label: 'What-If Simulator', icon: SlidersHorizontal },
      { id: 'comparison', label: 'Plan Comparison', icon: GitCompare },
      { id: 'approval', label: 'Final Approval', icon: CheckSquare },
    ],
  },
  {
    label: 'Intelligence',
    items: [
      { id: 'creator-detail', label: 'Creator Prediction', icon: UserCheck },
      { id: 'audit', label: 'Campaign Audit', icon: ShieldCheck },
      { id: 'trends', label: 'Trend Intelligence', icon: TrendingUp },
    ],
  },
  {
    label: 'Governance',
    items: [
      { id: 'reports', label: 'Reports & Export', icon: FileDown },
      { id: 'evaluation', label: 'Model Evaluation', icon: FlaskConical },
      { id: 'settings', label: 'Settings & Docs', icon: Settings },
    ],
  },
];

const PAGE_LABELS: Record<AppPage, string> = {
  landing: 'Landing Page',
  dashboard: 'Dashboard',
  'new-campaign': 'New Campaign Workspace',
  brief: 'Campaign Brief',
  agents: 'AI Analysis & Agents',
  recommendations: 'Influencer Recommendations',
  'creator-detail': 'Creator Detail & Prediction',
  audit: 'Campaign Audit',
  trends: 'Trend Intelligence',
  budget: 'Budget Optimization',
  simulator: 'What-If Simulator',
  comparison: 'Campaign Comparison',
  approval: 'Final Approval',
  reports: 'Reports & Export',
  evaluation: 'Data & Model Evaluation',
  settings: 'Settings & Documentation',
};

interface AppShellProps {
  activePage: AppPage;
  onNavigate: (page: AppPage) => void;
  campaigns: CampaignRecord[];
  activeCampaign: CampaignRecord | null;
  onSelectCampaign: (id: string) => void;
  organizationName: string;
  children: ReactNode;
}

export function AppShell({
  activePage,
  onNavigate,
  campaigns,
  activeCampaign,
  onSelectCampaign,
  organizationName,
  children,
}: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (page: AppPage) => {
    onNavigate(page);
    setMobileOpen(false);
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#0F172A] text-slate-200">
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
        <button
          type="button"
          onClick={() => handleNav('dashboard')}
          className="flex items-center gap-2.5 text-left"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded bg-[#1D4ED8] text-white">
            <BarChart3 className="h-4 w-4" />
          </span>
          <span className="font-display text-base font-bold tracking-tight text-white whitespace-nowrap">
            SpendWise AI
          </span>
        </button>
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setMobileOpen(false)}
          className="rounded p-1 text-slate-400 hover:text-white lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <p className="mb-1.5 px-3 text-[11px] font-medium tracking-wide text-slate-400">
              {group.label}
            </p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = activePage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNav(item.id)}
                    className={`flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-[13px] font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#1D4ED8] text-white'
                        : 'text-slate-300 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0 opacity-90" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-white/10 p-4">
        <div className="flex items-center gap-3">
          <img
            src="/src/assets/images/avatar_campaign_manager_1798511435832.jpg"
            alt="Campaign manager profile"
            referrerPolicy="no-referrer"
            className="h-9 w-9 rounded-full border border-white/20 object-cover shrink-0"
          />
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-white">Campaign Manager</p>
            <p className="truncate text-[11px] text-slate-400">{organizationName}</p>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F7F8FA] text-[#0F172A]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 lg:sticky lg:top-0 lg:block lg:h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 h-full w-64 max-w-[82vw]">{sidebarContent}</div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-8 no-print">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setMobileOpen(true)}
              className="rounded-md p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex min-w-0 items-center gap-2 text-xs text-slate-500">
              <span className="hidden sm:inline whitespace-nowrap">SpendWise AI</span>
              <ChevronRight className="hidden h-3.5 w-3.5 shrink-0 sm:inline" />
              <span className="truncate font-semibold text-slate-900">
                {PAGE_LABELS[activePage]}
              </span>
              {activeCampaign && (
                <>
                  <span aria-hidden="true" className="hidden md:inline text-slate-300">
                    /
                  </span>
                  <span className="hidden truncate text-slate-600 md:inline">
                    {activeCampaign.id} · {activeCampaign.status}
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            {campaigns.length > 0 && activeCampaign && (
              <select
                aria-label="Select active campaign"
                value={activeCampaign.id}
                onChange={(e) => onSelectCampaign(e.target.value)}
                className="hidden max-w-[230px] rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-800 sm:block"
              >
                {campaigns.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.brief.title}
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={() => onNavigate('new-campaign')}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#0F172A] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <PlusCircle className="h-3.5 w-3.5" />
              New Campaign
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-7 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
