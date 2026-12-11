import React, { useCallback, useEffect, useState } from 'react';
import { api, setAuthToken } from './api';
import { Layout } from './components/Layout';
import { AuthModal } from './components/AuthModal';
import { PortalScreen } from './screens/PortalScreen';
import { DetailScreen } from './screens/DetailScreen';
import { MatrixScreen } from './screens/MatrixScreen';
import { BacklogScreen } from './screens/BacklogScreen';
import { PlaceholderScreen } from './screens/PlaceholderScreen';

export default function App() {
  const [activeScreen, setActiveScreen] = useState('portal');
  const [workspaces, setWorkspaces] = useState([]);
  const [activeWorkspaceId, setActiveWorkspaceId] = useState('');
  const [features, setFeatures] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [selectedFeatureId, setSelectedFeatureId] = useState(null);
  const [authOpen, setAuthOpen] = useState(false);

  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem('roadpulse_user');
      return saved ? JSON.parse(saved) : null;
    } catch (_e) {
      return null;
    }
  });

  const loadData = useCallback(async () => {
    try {
      const [wsList, featList, metrics] = await Promise.all([
        api.getWorkspaces(),
        api.getFeatures(activeWorkspaceId ? { workspace_id: activeWorkspaceId } : {}),
        api.getMetrics(),
      ]);
      setWorkspaces(wsList);
      setFeatures(featList);
      setNotifications(metrics.notifications || []);
      if (!selectedFeatureId && featList.length > 0) {
        setSelectedFeatureId(featList[0].id);
      }
    } catch (err) {
      console.error('Erro ao carregar dados:', err);
    }
  }, [activeWorkspaceId, selectedFeatureId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Auto-login default demo PO on first load if no user is set
  useEffect(() => {
    if (!currentUser) {
      api
        .login('sofia@roadpulse.io', '123456')
        .then((data) => {
          setAuthToken(data.token);
          setCurrentUser(data.user);
          localStorage.setItem('roadpulse_user', JSON.stringify(data.user));
        })
        .catch(() => {});
    }
  }, [currentUser]);

  function handleAuthSuccess(data) {
    setAuthToken(data.token);
    setCurrentUser(data.user);
    localStorage.setItem('roadpulse_user', JSON.stringify(data.user));
  }

  async function handleQuickSwitchUser(email) {
    try {
      const data = await api.login(email, '123456');
      handleAuthSuccess(data);
    } catch (err) {
      alert(err.message);
    }
  }

  function openFeatureDetail(featureId) {
    setSelectedFeatureId(featureId);
    setActiveScreen('detail');
  }

  return (
    <Layout
      activeScreen={activeScreen}
      onSelectScreen={setActiveScreen}
      workspaces={workspaces}
      activeWorkspaceId={activeWorkspaceId}
      onChangeWorkspace={setActiveWorkspaceId}
      notifications={notifications}
      currentUser={currentUser}
      onQuickSwitchUser={handleQuickSwitchUser}
      onOpenAuth={() => setAuthOpen(true)}
      onSelectFeatureFromNotification={openFeatureDetail}
    >
      {activeScreen === 'portal' && (
        <PortalScreen
          features={features}
          activeWorkspaceId={activeWorkspaceId}
          workspaces={workspaces}
          currentUser={currentUser}
          onRefresh={loadData}
          onOpenDetail={openFeatureDetail}
        />
      )}

      {activeScreen === 'detail' && (
        <DetailScreen
          features={features}
          selectedFeatureId={selectedFeatureId}
          onSelectFeatureId={setSelectedFeatureId}
          currentUser={currentUser}
          onRefreshList={loadData}
        />
      )}

      {activeScreen === 'matrix' && (
        <MatrixScreen
          features={features}
          onRefresh={loadData}
          onOpenBacklog={() => setActiveScreen('backlog')}
        />
      )}

      {activeScreen === 'backlog' && (
        <BacklogScreen features={features} onRefresh={loadData} />
      )}

      {activeScreen === 'sprints' && (
        <PlaceholderScreen
          number={5}
          title="Planeamento de Sprints & Carga"
          description="Alocação de funcionalidades a Sprints e distribuição de carga pelas equipas."
        />
      )}

      {activeScreen === 'roadmap' && (
        <PlaceholderScreen
          number={6}
          title="Product Roadmap Visual"
          description="Linha temporal de entregas, milestones e mapeamento de dependências."
        />
      )}

      {activeScreen === 'releases' && (
        <PlaceholderScreen
          number={7}
          title="Gestão de Releases"
          description="Agrupamento de funcionalidades por versão e acompanhamento da percentagem de conclusão."
        />
      )}

      {activeScreen === 'metrics' && (
        <PlaceholderScreen
          number={8}
          title="Dashboard de Métricas"
          description="Lead Time, Cycle Time, taxa de aprovação/rejeição e progresso do roadmap."
        />
      )}

      {authOpen && (
        <AuthModal onClose={() => setAuthOpen(false)} onSuccess={handleAuthSuccess} />
      )}
    </Layout>
  );
}
