import { useCallback, useEffect, useState } from 'react';
import type {
  AppPage,
  CampaignBrief,
  CampaignObjective,
  CampaignRecord,
  ModelEvaluationReport,
  PlatformSettings,
  RiskTolerance,
  TrendInsight,
} from './types.ts';
import { api, type CreatorDetailResponse, type HealthStatus } from './lib/api.ts';
import { LandingPage } from './components/LandingPage.tsx';
import { AppShell } from './components/AppShell.tsx';
import {
  CampaignBriefView,
  DashboardView,
  NewCampaignView,
} from './components/pages/DashboardAndCampaignViews.tsx';
import {
  AgentActivityView,
  CreatorDetailView,
  RecommendationsView,
} from './components/pages/AgentsAndCreatorsViews.tsx';
import {
  CampaignAuditView,
  TrendIntelligenceView,
} from './components/pages/IntelligenceAndAuditViews.tsx';
import {
  BudgetOptimizationView,
  CampaignComparisonView,
  WhatIfSimulatorView,
} from './components/pages/BudgetAndSimulatorViews.tsx';
import {
  FinalApprovalView,
  ModelEvaluationView,
  ReportsAndExportView,
  SettingsAndDocsView,
} from './components/pages/GovernanceAndReportsViews.tsx';
import { EmptyState, ErrorNotice, LoadingRows } from './components/ui/Primitives.tsx';

export default function App() {
  const [activePage, setActivePage] = useState<AppPage>('landing');
  const [campaigns, setCampaigns] = useState<CampaignRecord[]>([]);
  const [activeCampaignId, setActiveCampaignId] = useState<string>('');
  const [selectedCreatorId, setSelectedCreatorId] = useState<string>('CR-101');
  const [creatorDetail, setCreatorDetail] = useState<CreatorDetailResponse | null>(null);
  const [creatorLoading, setCreatorLoading] = useState(false);

  const [trends, setTrends] = useState<TrendInsight[]>([]);
  const [evaluation, setEvaluation] = useState<ModelEvaluationReport | null>(null);
  const [settings, setSettings] = useState<PlatformSettings | null>(null);
  const [health, setHealth] = useState<HealthStatus | null>(null);

  const [bootLoading, setBootLoading] = useState(true);
  const [actionBusy, setActionBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [simAnswer, setSimAnswer] = useState<string | null>(null);

  const activeCampaign =
    campaigns.find((c) => c.id === activeCampaignId) ?? campaigns[0] ?? null;

  const bootstrap = useCallback(async () => {
    setBootLoading(true);
    setErrorMsg(null);
    try {
      const [campList, evalData, trendList, setData, healthData] = await Promise.all([
        api.listCampaigns(),
        api.getEvaluation(),
        api.getTrends(),
        api.getSettings(),
        api.health(),
      ]);
      setCampaigns(campList);
      if (campList.length > 0) {
        setActiveCampaignId((prev) => prev || campList[0].id);
        setSelectedCreatorId(campList[0].budgetPlan.items[0]?.creatorId ?? 'CR-101');
      }
      setEvaluation(evalData);
      setTrends(trendList);
      setSettings(setData);
      setHealth(healthData);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to connect to SpendWise AI backend.');
    } finally {
      setBootLoading(false);
    }
  }, []);

  useEffect(() => {
    void bootstrap();
  }, [bootstrap]);

  useEffect(() => {
    if (activePage !== 'creator-detail' || !selectedCreatorId) return;
    let cancelled = false;
    setCreatorLoading(true);
    api
      .getCreatorDetail(selectedCreatorId)
      .then((res) => {
        if (!cancelled) setCreatorDetail(res);
      })
      .catch(() => {
        if (!cancelled) setCreatorDetail(null);
      })
      .finally(() => {
        if (!cancelled) setCreatorLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activePage, selectedCreatorId]);

  const replaceCampaignInList = (updated: CampaignRecord) => {
    setCampaigns((prev) => {
      const exists = prev.some((c) => c.id === updated.id);
      return exists ? prev.map((c) => (c.id === updated.id ? updated : c)) : [updated, ...prev];
    });
    setActiveCampaignId(updated.id);
  };

  const handleNavigate = (page: AppPage) => {
    setErrorMsg(null);
    setActivePage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleParseAndCreate = async (prompt: string, runImmediately: boolean) => {
    setActionBusy(true);
    setErrorMsg(null);
    try {
      const created = await api.createCampaign({ prompt });
      replaceCampaignInList(created);
      setSelectedCreatorId(created.budgetPlan.items[0]?.creatorId ?? 'CR-101');
      handleNavigate(runImmediately ? 'agents' : 'brief');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to analyze campaign goal.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleSaveBrief = async (brief: CampaignBrief) => {
    if (!activeCampaign) return;
    setActionBusy(true);
    setErrorMsg(null);
    try {
      const updated = await api.updateBrief(activeCampaign.id, brief);
      replaceCampaignInList(updated);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to update campaign brief.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleSimulateParams = async (params: {
    label: string;
    budgetInr: number;
    objective: CampaignObjective;
    riskTolerance: RiskTolerance;
    singleCreatorCapPct: number;
    excludedCreatorIds?: string[];
    forcedIncludeCreatorIds?: string[];
  }) => {
    if (!activeCampaign) return;
    setActionBusy(true);
    setErrorMsg(null);
    try {
      const updated = await api.simulate(activeCampaign.id, params);
      replaceCampaignInList(updated);
      setSimAnswer(updated.simulations[0]?.diffVsOriginal.summaryExplanation ?? null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Simulation failed.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleSimulateNl = async (instruction: string) => {
    if (!activeCampaign) return;
    setActionBusy(true);
    setErrorMsg(null);
    try {
      const result = await api.simulateNl(activeCampaign.id, instruction);
      replaceCampaignInList(result.campaign);
      setSimAnswer(result.answerText);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not interpret instruction.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleResetOriginal = async () => {
    if (!activeCampaign) return;
    setActionBusy(true);
    setErrorMsg(null);
    try {
      const restored = await api.resetCampaign(activeCampaign.id);
      replaceCampaignInList(restored);
      setSimAnswer('Restored original baseline allocation.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to restore original plan.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleApprove = async (payload: {
    approvedBy: string;
    approvalNotes: string;
    confirmedNoAutoOutreach: boolean;
  }) => {
    if (!activeCampaign) return;
    setActionBusy(true);
    setErrorMsg(null);
    try {
      const approved = await api.approveCampaign(activeCampaign.id, payload);
      replaceCampaignInList(approved);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Approval submission failed.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleRetrain = async () => {
    setActionBusy(true);
    setErrorMsg(null);
    try {
      const nextEval = await api.retrainModel();
      setEvaluation(nextEval);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Model retraining failed.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleSaveSettings = async (patch: Partial<PlatformSettings>) => {
    setActionBusy(true);
    setErrorMsg(null);
    try {
      const next = await api.updateSettings(patch);
      setSettings(next);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save settings.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleInspectCreator = (creatorId: string) => {
    setSelectedCreatorId(creatorId);
    handleNavigate('creator-detail');
  };

  if (activePage === 'landing') {
    return (
      <LandingPage
        evaluation={evaluation}
        onEnterWorkspace={(target) => handleNavigate(target ?? 'dashboard')}
      />
    );
  }

  const renderContent = () => {
    if (bootLoading) return <LoadingRows count={7} />;
    if (errorMsg && campaigns.length === 0) return <ErrorNotice message={errorMsg} />;

    if (!activeCampaign && activePage !== 'new-campaign' && activePage !== 'evaluation' && activePage !== 'settings') {
      return (
        <EmptyState
          title="No campaigns created yet"
          description="Describe your first marketing goal in natural language to run all three specialist agents."
          actionLabel="Create First Campaign"
          onAction={() => handleNavigate('new-campaign')}
        />
      );
    }

    switch (activePage) {
      case 'dashboard':
        return (
          <DashboardView
            campaigns={campaigns}
            activeCampaign={activeCampaign}
            evaluation={evaluation}
            onSelectCampaign={setActiveCampaignId}
            onNavigate={handleNavigate}
          />
        );
      case 'new-campaign':
        return (
          <NewCampaignView
            onParseAndCreate={handleParseAndCreate}
            busy={actionBusy}
            error={errorMsg}
          />
        );
      case 'brief':
        return (
          <CampaignBriefView
            key={activeCampaign!.id}
            campaign={activeCampaign!}
            onSaveBrief={handleSaveBrief}
            busy={actionBusy}
            error={errorMsg}
            onNavigate={handleNavigate}
          />
        );
      case 'agents':
        return <AgentActivityView campaign={activeCampaign!} onNavigate={handleNavigate} />;
      case 'recommendations':
        return (
          <RecommendationsView
            campaign={activeCampaign!}
            onInspectCreator={handleInspectCreator}
            onNavigate={handleNavigate}
          />
        );
      case 'creator-detail':
        return (
          <CreatorDetailView
            campaign={activeCampaign!}
            detail={creatorDetail}
            loading={creatorLoading}
            selectedCreatorId={selectedCreatorId}
            onSelectCreatorId={setSelectedCreatorId}
          />
        );
      case 'audit':
        return (
          <CampaignAuditView
            campaign={activeCampaign!}
            onInspectCreator={handleInspectCreator}
          />
        );
      case 'trends':
        return <TrendIntelligenceView trends={trends} campaign={activeCampaign!} />;
      case 'budget':
        return (
          <BudgetOptimizationView
            key={`${activeCampaign!.id}-${activeCampaign!.budgetPlan.allocatedInr}-${activeCampaign!.budgetPlan.objectiveUsed}`}
            campaign={activeCampaign!}
            onSimulate={handleSimulateParams}
            busy={actionBusy}
            onNavigate={handleNavigate}
          />
        );
      case 'simulator':
        return (
          <WhatIfSimulatorView
            key={activeCampaign!.id}
            campaign={activeCampaign!}
            onSimulateNl={handleSimulateNl}
            onSimulateParams={handleSimulateParams}
            onResetOriginal={handleResetOriginal}
            busy={actionBusy}
            lastAnswer={simAnswer}
            error={errorMsg}
            onNavigate={handleNavigate}
          />
        );
      case 'comparison':
        return (
          <CampaignComparisonView
            campaign={activeCampaign!}
            onResetOriginal={handleResetOriginal}
            onNavigate={handleNavigate}
          />
        );
      case 'approval':
        return (
          <FinalApprovalView
            campaign={activeCampaign!}
            onApprove={handleApprove}
            busy={actionBusy}
            error={errorMsg}
          />
        );
      case 'reports':
        return <ReportsAndExportView campaign={activeCampaign!} evaluation={evaluation} />;
      case 'evaluation':
        return (
          <ModelEvaluationView
            evaluation={evaluation}
            onRetrain={handleRetrain}
            busy={actionBusy}
          />
        );
      case 'settings':
        return settings ? (
          <SettingsAndDocsView
            settings={settings}
            health={health}
            onSaveSettings={handleSaveSettings}
            busy={actionBusy}
          />
        ) : (
          <LoadingRows count={4} />
        );
      default:
        return null;
    }
  };

  return (
    <AppShell
      activePage={activePage}
      onNavigate={handleNavigate}
      campaigns={campaigns}
      activeCampaign={activeCampaign}
      onSelectCampaign={(id) => {
        setActiveCampaignId(id);
        setSimAnswer(null);
      }}
      organizationName={settings?.organizationName ?? 'Northstar Consumer Labs'}
    >
      {renderContent()}
    </AppShell>
  );
}
