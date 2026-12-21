import React, { useEffect, useState } from 'react';
import { fetchIssues } from '../api.js';
import { CategoryBadge, PriorityBadge, StatusBadge, formatDateTime } from './Badges.jsx';

const STATUS_OPTIONS = ['', 'Open', 'In Progress', 'Resolved', 'Closed', 'Reopened'];
const PRIORITY_OPTIONS = ['', 'Low', 'Medium', 'High', 'Critical'];
const CATEGORY_OPTIONS = ['', 'Bug', 'Feature', 'Improvement'];

export default function IssueListView({ onSelectIssue, onNavigate }) {
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [category, setCategory] = useState('');
  const [sort, setSort] = useState('newest');

  async function loadIssues() {
    setLoading(true);
    setError('');
    try {
      const data = await fetchIssues({ search, status, priority, category, sort });
      setIssues(data.issues || []);
    } catch (err) {
      setError(err.message || 'Failed to load issues.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      loadIssues();
    }, 180);
    return () => clearTimeout(timer);
  }, [search, status, priority, category, sort]);

  function handleClearFilters() {
    setSearch('');
    setStatus('');
    setPriority('');
    setCategory('');
    setSort('newest');
  }

  const hasActiveFilters = Boolean(search || status || priority || category || sort !== 'newest');

  return (
    <div className="view-stack">
      <div className="page-header">
        <div>
          <h1 className="page-title">All Issues</h1>
          <p className="page-subtitle">
            Search, filter, and manage reported software issues across the lifecycle
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => onNavigate('report')}
        >
          + Report Issue
        </button>
      </div>

      <section className="panel filter-panel">
        <div className="filter-grid">
          <div className="filter-field filter-search">
            <label htmlFor="issue-search">Search</label>
            <input
              id="issue-search"
              type="text"
              placeholder="Search title, description, reporter, or developer..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="filter-field">
            <label htmlFor="filter-status">Status</label>
            <select
              id="filter-status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt || 'all'} value={opt}>
                  {opt || 'All Statuses'}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-field">
            <label htmlFor="filter-priority">Priority</label>
            <select
              id="filter-priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
            >
              {PRIORITY_OPTIONS.map((opt) => (
                <option key={opt || 'all'} value={opt}>
                  {opt || 'All Priorities'}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-field">
            <label htmlFor="filter-category">Category</label>
            <select
              id="filter-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {CATEGORY_OPTIONS.map((opt) => (
                <option key={opt || 'all'} value={opt}>
                  {opt || 'All Categories'}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-field">
            <label htmlFor="filter-sort">Sort by Date</label>
            <select id="filter-sort" value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
            </select>
          </div>
        </div>

        <div className="filter-footer">
          <span className="meta-text">
            {loading ? 'Searching...' : `${issues.length} issue${issues.length === 1 ? '' : 's'} found`}
          </span>
          {hasActiveFilters && (
            <button type="button" className="btn-link" onClick={handleClearFilters}>
              Clear filters
            </button>
          )}
        </div>
      </section>

      {error && <div className="alert alert-error">{error}</div>}

      <section className="panel">
        {loading ? (
          <div className="loading-state">Loading issues...</div>
        ) : issues.length === 0 ? (
          <div className="empty-state">
            <p>No issues match your current filters.</p>
            {hasActiveFilters ? (
              <button type="button" className="btn btn-secondary" onClick={handleClearFilters}>
                Reset Filters
              </button>
            ) : (
              <button type="button" className="btn btn-primary" onClick={() => onNavigate('report')}>
                Report First Issue
              </button>
            )}
          </div>
        ) : (
          <div className="table-responsive">
            <table className="issue-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Category</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Reporter</th>
                  <th>Assigned To</th>
                  <th>Created</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {issues.map((issue) => (
                  <tr key={issue._id}>
                    <td className="cell-title">
                      <button
                        type="button"
                        className="table-title-link"
                        onClick={() => onSelectIssue(issue._id)}
                      >
                        {issue.title}
                      </button>
                    </td>
                    <td>
                      <CategoryBadge category={issue.category} />
                    </td>
                    <td>
                      <PriorityBadge priority={issue.priority} />
                    </td>
                    <td>
                      <StatusBadge status={issue.status} />
                    </td>
                    <td>{issue.reporterName}</td>
                    <td>{issue.assignedTo || <span className="muted">Unassigned</span>}</td>
                    <td className="cell-date">{formatDateTime(issue.createdAt)}</td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => onSelectIssue(issue._id)}
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
