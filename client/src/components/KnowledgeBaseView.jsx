import React, { useEffect, useRef, useState } from 'react';
import { fetchKnowledgeBase } from '../api.js';
import { CategoryBadge, PriorityBadge, StatusBadge, formatDateTime } from './Badges.jsx';

const CATEGORY_OPTIONS = ['', 'Bug', 'Feature', 'Improvement'];

export default function KnowledgeBaseView({ onSelectIssue }) {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const searchInputRef = useRef(null);

  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    const timer = setTimeout(async () => {
      setLoading(true);
      setError('');
      try {
        const data = await fetchKnowledgeBase({ search, category });
        setEntries(data.issues || []);
      } catch (err) {
        setError(err.message || 'Failed to load knowledge base.');
      } finally {
        setLoading(false);
      }
    }, 180);

    return () => clearTimeout(timer);
  }, [search, category]);

  return (
    <div className="view-stack">
      <div className="page-header">
        <div>
          <h1 className="page-title">Knowledge Base</h1>
          <p className="page-subtitle">
            Searchable archive of closed issues with verified root causes and solutions
          </p>
        </div>
      </div>

      <section className="panel filter-panel">
        <div className="kb-filter-row">
          <div className="filter-field filter-search">
            <label htmlFor="kb-search">Search Verified Solutions (press &quot;/&quot; to focus)</label>
            <input
              ref={searchInputRef}
              id="kb-search"
              type="text"
              placeholder="Search by issue title, description, root cause, or solution..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="filter-field">
            <label htmlFor="kb-category">Category</label>
            <select
              id="kb-category"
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
        </div>
      </section>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="panel">
          <div className="loading-state">Searching verified knowledge base...</div>
        </div>
      ) : entries.length === 0 ? (
        <div className="panel">
          <div className="empty-state">
            No verified closed issues match your search. Only currently Closed issues appear here.
          </div>
        </div>
      ) : (
        <div className="kb-grid">
          {entries.map((issue) => {
            const latestResolution = issue.resolutions?.[issue.resolutions.length - 1];
            return (
              <article key={issue._id} className="panel kb-card">
                <div className="kb-card-header">
                  <div className="kb-badges">
                    <StatusBadge status={issue.status} />
                    <CategoryBadge category={issue.category} />
                    <PriorityBadge priority={issue.priority} />
                  </div>
                  <span className="meta-text">
                    {issue.resolutions.length} resolution{issue.resolutions.length === 1 ? '' : 's'}
                  </span>
                </div>

                <h2 className="kb-title">{issue.title}</h2>
                <p className="kb-desc">{issue.description}</p>

                {latestResolution && (
                  <div className="kb-resolution-preview">
                    <div className="kb-res-block">
                      <strong>Root Cause:</strong>
                      <p>{latestResolution.rootCause}</p>
                    </div>
                    <div className="kb-res-block">
                      <strong>Verified Solution:</strong>
                      <p>{latestResolution.solutionExplanation}</p>
                    </div>
                    {latestResolution.codeSnippet && (
                      <div className="kb-res-block">
                        <strong>Code Snippet:</strong>
                        <pre className="code-block">
                          <code>{latestResolution.codeSnippet}</code>
                        </pre>
                      </div>
                    )}
                    <div className="kb-res-meta">
                      <span>Resolved by {latestResolution.resolverName}</span>
                      {latestResolution.verification?.verifierName && (
                        <span>
                          Verified by {latestResolution.verification.verifierName} on{' '}
                          {formatDateTime(latestResolution.verification.verifiedAt)}
                        </span>
                      )}
                    </div>
                  </div>
                )}

                <div className="kb-card-footer">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => onSelectIssue(issue._id)}
                  >
                    View Full Issue &amp; Resolution History
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
