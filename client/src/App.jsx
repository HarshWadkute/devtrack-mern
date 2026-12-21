import React, { useEffect, useState } from 'react';
import Sidebar from './components/Sidebar.jsx';
import DashboardView from './components/DashboardView.jsx';
import IssueListView from './components/IssueListView.jsx';
import ReportIssueView from './components/ReportIssueView.jsx';
import IssueDetailsView from './components/IssueDetailsView.jsx';
import KnowledgeBaseView from './components/KnowledgeBaseView.jsx';

export default function App() {
  const [activeView, setActiveView] = useState('dashboard');
  const [selectedIssueId, setSelectedIssueId] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notification, setNotification] = useState(null);

  useEffect(() => {
    if (!notification) return undefined;
    const timer = setTimeout(() => setNotification(null), 4000);
    return () => clearTimeout(timer);
  }, [notification]);

  function notify(type, message) {
    setNotification({ type, message });
  }

  function handleNavigate(view) {
    setActiveView(view);
    if (view !== 'details') {
      setSelectedIssueId(null);
    }
  }

  function handleSelectIssue(id) {
    setSelectedIssueId(id);
    setActiveView('details');
  }

  return (
    <div className="app-shell">
      <Sidebar
        activeView={activeView}
        onNavigate={handleNavigate}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="app-main">
        <header className="mobile-header">
          <button
            type="button"
            className="menu-toggle"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open navigation menu"
          >
            &#9776;
          </button>
          <span className="mobile-brand">DevTrack</span>
        </header>

        <main className="main-content">
          {notification && (
            <div
              className={`toast ${notification.type === 'error' ? 'alert-error' : 'alert-success'}`}
              role="status"
            >
              <span>{notification.message}</span>
              <button
                type="button"
                className="toast-close"
                onClick={() => setNotification(null)}
                aria-label="Dismiss notification"
              >
                &times;
              </button>
            </div>
          )}

          {activeView === 'dashboard' && (
            <DashboardView onSelectIssue={handleSelectIssue} onNavigate={handleNavigate} />
          )}

          {activeView === 'issues' && (
            <IssueListView onSelectIssue={handleSelectIssue} onNavigate={handleNavigate} />
          )}

          {activeView === 'report' && (
            <ReportIssueView
              onCreated={handleSelectIssue}
              onCancel={() => handleNavigate('issues')}
              onNotify={notify}
            />
          )}

          {activeView === 'details' && selectedIssueId && (
            <IssueDetailsView
              issueId={selectedIssueId}
              onBack={() => handleNavigate('issues')}
              onDeleted={() => handleNavigate('issues')}
              onNotify={notify}
            />
          )}

          {activeView === 'knowledge-base' && (
            <KnowledgeBaseView onSelectIssue={handleSelectIssue} />
          )}
        </main>
      </div>
    </div>
  );
}
