import React, { useEffect, useState } from 'react';
import { fetchStats } from '../api.js';
import { CategoryBadge, PriorityBadge, StatusBadge, formatDateTime } from './Badges.jsx';

export default function DashboardView({ onSelectIssue, onNavigate }) {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadStats(signal) {
    setLoading(true);
    setError('');
    try {
      const data = await fetchStats();
      if (!signal?.aborted) {
        setStats(data);
      }
    } catch (err) {
      if (!signal?.aborted) {
        setError(err.message || 'Failed to load dashboard statistics.');
      }
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    loadStats(controller.signal);
    return () => controller.abort();
  }, []);

  if (loading) {
    return (
      <div className="panel">
        <div className="loading-state">Loading dashboard statistics...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="panel">
        <div className="alert alert-error">{error}</div>
        <button type="button" className="btn btn-secondary" onClick={() => loadStats()}>
          Retry
        </button>
      </div>
    );
  }

  const statCards = [
    { label: 'Total Issues', value: stats.totalIssues, tone: 'neutral' },
    { label: 'Open', value: stats.openIssues, tone: 'open' },
    { label: 'In Progress', value: stats.inProgressIssues, tone: 'progress' },
    { label: 'Resolved', value: stats.resolvedIssues, tone: 'resolved' },
    { label: 'Closed', value: stats.closedIssues, tone: 'closed' },
    { label: 'Reopened', value: stats.reopenedIssues, tone: 'reopened' },
    { label: 'Critical Priority', value: stats.criticalIssues, tone: 'critical' }
  ];

  const categories = Object.entries(stats.categoryDistribution || {});
  const totalForPercent = stats.totalIssues || 1;

  return (
    <div className="view-stack">
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Real-time issue metrics and recent engineering activity</p>
        </div>
        <div className="header-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => onNavigate('issues')}
          >
            Browse All Issues
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onNavigate('report')}
          >
            + Report Issue
          </button>
        </div>
      </div>

      <section className="stats-grid" aria-label="Issue statistics">
        {statCards.map((card) => (
          <div key={card.label} className={`stat-card stat-card-${card.tone}`}>
            <div className="stat-label">{card.label}</div>
            <div className="stat-value">{card.value}</div>
          </div>
        ))}
      </section>

      <div className="dashboard-columns">
        <section className="panel">
          <div className="panel-header">
            <h2 className="panel-title">Issue Distribution by Category</h2>
          </div>
          {stats.totalIssues === 0 ? (
            <div className="empty-state">No issues recorded yet.</div>
          ) : (
            <div className="category-bars">
              {categories.map(([name, count]) => {
                const percent = Math.round((count / totalForPercent) * 100);
                return (
                  <div key={name} className="category-bar-row">
                    <div className="category-bar-meta">
                      <span className="category-name">{name}</span>
                      <span className="category-count">
                        {count} ({percent}%)
                      </span>
                    </div>
                    <div className="category-track">
                      <div className="category-fill" style={{ width: `${percent}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="panel">
          <div className="panel-header">
            <h2 className="panel-title">Recent Issues</h2>
            <button
              type="button"
              className="btn-link"
              onClick={() => onNavigate('issues')}
            >
              View all
            </button>
          </div>
          {!stats.recentIssues || stats.recentIssues.length === 0 ? (
            <div className="empty-state">
              No issues found. Report an issue to get started.
            </div>
          ) : (
            <div className="recent-list">
              {stats.recentIssues.map((issue) => (
                <button
                  key={issue._id}
                  type="button"
                  className="recent-item"
                  onClick={() => onSelectIssue(issue._id)}
                >
                  <div className="recent-item-top">
                    <span className="recent-title">{issue.title}</span>
                    <StatusBadge status={issue.status} />
                  </div>
                  <div className="recent-item-meta">
                    <CategoryBadge category={issue.category} />
                    <PriorityBadge priority={issue.priority} />
                    <span className="meta-text">By {issue.reporterName}</span>
                    <span className="meta-text">{formatDateTime(issue.createdAt)}</span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
