import React, { useEffect, useRef, useState } from 'react';
import {
  addComment,
  closeIssue,
  deleteIssue,
  fetchIssueById,
  reopenIssue,
  resolveIssue,
  startInvestigation,
  updateIssue
} from '../api.js';
import { CategoryBadge, PriorityBadge, StatusBadge, formatDateTime } from './Badges.jsx';
import IssueForm from './IssueForm.jsx';

const ACTION_LABELS = {
  CREATED: 'Issue Created',
  UPDATED: 'Details Updated',
  ASSIGNED: 'Assignment Changed',
  INVESTIGATION_STARTED: 'Investigation Started',
  COMMENT_ADDED: 'Comment Added',
  RESOLUTION_SUBMITTED: 'Resolution Submitted',
  VERIFIED_AND_CLOSED: 'Verified & Closed',
  REOPENED: 'Issue Reopened'
};

export default function IssueDetailsView({ issueId, onBack, onDeleted, onNotify }) {
  const [issue, setIssue] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [isEditing, setIsEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [activeAction, setActiveAction] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState('');
  const resolutionSubmissionLock = useRef(false);

  // Workflow form states
  const [actorName, setActorName] = useState('');
  const [resolutionForm, setResolutionForm] = useState({
    resolverName: '',
    rootCause: '',
    solutionExplanation: '',
    codeSnippet: '',
    referenceUrl: ''
  });
  const [closeForm, setCloseForm] = useState({
    verifierName: '',
    verificationNotes: ''
  });
  const [reopenForm, setReopenForm] = useState({
    reopenedBy: '',
    reason: ''
  });
  const [commentForm, setCommentForm] = useState({
    authorName: '',
    text: ''
  });
  const [commentSubmitting, setCommentSubmitting] = useState(false);
  const [commentError, setCommentError] = useState('');

  async function loadIssue() {
    setLoading(true);
    setError('');
    try {
      const data = await fetchIssueById(issueId);
      setIssue(data.issue);
    } catch (err) {
      setError(err.message || 'Failed to load issue details.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadIssue();
  }, [issueId]);

  function openActionPanel(action) {
    setActionError('');
    setActiveAction((prev) => (prev === action ? '' : action));
  }

  async function handleEditSubmit(payload) {
    setSubmitting(true);
    setActionError('');
    try {
      const data = await updateIssue(issue._id, payload);
      setIssue(data.issue);
      setIsEditing(false);
      onNotify('success', 'Issue details updated.');
    } catch (err) {
      setActionError(err.message || 'Failed to update issue.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteConfirm() {
    setSubmitting(true);
    setActionError('');
    try {
      await deleteIssue(issue._id);
      onNotify('success', 'Issue deleted permanently.');
      onDeleted();
    } catch (err) {
      setActionError(err.message || 'Failed to delete issue.');
      setSubmitting(false);
    }
  }

  async function handleStartInvestigation(e) {
    e.preventDefault();
    setSubmitting(true);
    setActionError('');
    try {
      const data = await startInvestigation(issue._id, actorName);
      setIssue(data.issue);
      setActiveAction('');
      setActorName('');
      onNotify('success', 'Investigation started. Status is now In Progress.');
    } catch (err) {
      setActionError(err.message || 'Failed to start investigation.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResolveSubmit(e) {
    e.preventDefault();
    if (resolutionSubmissionLock.current) return;
    resolutionSubmissionLock.current = true;
    setSubmitting(true);
    setActionError('');
    try {
      const data = await resolveIssue(issue._id, resolutionForm);
      setIssue(data.issue);
      setActiveAction('');
      setResolutionForm({
        resolverName: '',
        rootCause: '',
        solutionExplanation: '',
        codeSnippet: '',
        referenceUrl: ''
      });
      onNotify('success', 'Resolution submitted. Issue is now Resolved.');
    } catch (err) {
      setActionError(err.message || 'Failed to submit resolution.');
    } finally {
      resolutionSubmissionLock.current = false;
      setSubmitting(false);
    }
  }

  async function handleCloseSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setActionError('');
    try {
      const data = await closeIssue(issue._id, closeForm);
      setIssue(data.issue);
      setActiveAction('');
      setCloseForm({ verifierName: '', verificationNotes: '' });
      onNotify('success', 'Issue verified and closed. Added to Knowledge Base.');
    } catch (err) {
      setActionError(err.message || 'Failed to verify and close issue.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleReopenSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setActionError('');
    try {
      const data = await reopenIssue(issue._id, reopenForm);
      setIssue(data.issue);
      setActiveAction('');
      setReopenForm({ reopenedBy: '', reason: '' });
      onNotify('success', 'Issue reopened. Previous resolutions preserved.');
    } catch (err) {
      setActionError(err.message || 'Failed to reopen issue.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCommentSubmit(e) {
    e.preventDefault();
    setCommentError('');
    if (!commentForm.authorName.trim() || !commentForm.text.trim()) {
      setCommentError('Both author name and comment text are required.');
      return;
    }

    setCommentSubmitting(true);
    try {
      const data = await addComment(issue._id, {
        authorName: commentForm.authorName.trim(),
        text: commentForm.text.trim()
      });
      setIssue(data.issue);
      setCommentForm({ authorName: '', text: '' });
      onNotify('success', 'Comment added.');
    } catch (err) {
      setCommentError(err.message || 'Failed to add comment.');
    } finally {
      setCommentSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="panel">
        <div className="loading-state">Loading issue details...</div>
      </div>
    );
  }

  if (error || !issue) {
    return (
      <div className="panel">
        <div className="alert alert-error">{error || 'Issue not found.'}</div>
        <button type="button" className="btn btn-secondary" onClick={onBack}>
          Back to Issues
        </button>
      </div>
    );
  }

  const canStart = issue.status === 'Open' || issue.status === 'Reopened';
  const canResolve = issue.status === 'In Progress';
  const canClose = issue.status === 'Resolved';
  const canReopen = issue.status === 'Resolved' || issue.status === 'Closed';

  return (
    <div className="view-stack">
      <div className="details-topbar">
        <button type="button" className="btn btn-secondary btn-sm" onClick={onBack}>
          &larr; Back to Issues
        </button>
        <div className="details-topbar-actions">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setIsEditing((prev) => !prev);
              setConfirmDelete(false);
              setActionError('');
            }}
          >
            {isEditing ? 'Cancel Edit' : 'Edit Issue'}
          </button>
          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={() => setConfirmDelete((prev) => !prev)}
            disabled={submitting}
          >
            Delete Issue
          </button>
        </div>
      </div>

      {confirmDelete && (
        <div className="panel confirm-banner" role="alert">
          <div>
            <strong>Confirm permanent deletion?</strong>
            <p className="meta-text">
              This will permanently remove the issue, all resolutions, comments, and activity history.
            </p>
          </div>
          <div className="confirm-actions">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setConfirmDelete(false)}
              disabled={submitting}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={handleDeleteConfirm}
              disabled={submitting}
            >
              {submitting ? 'Deleting...' : 'Yes, Delete Issue'}
            </button>
          </div>
        </div>
      )}

      {actionError && <div className="alert alert-error">{actionError}</div>}

      {isEditing ? (
        <section className="panel">
          <h2 className="panel-title">Edit Issue Details</h2>
          <IssueForm
            mode="edit"
            initialValues={issue}
            onSubmit={handleEditSubmit}
            onCancel={() => setIsEditing(false)}
            submitting={submitting}
          />
        </section>
      ) : (
        <section className="panel">
          <div className="issue-header-badges">
            <StatusBadge status={issue.status} />
            <PriorityBadge priority={issue.priority} />
            <CategoryBadge category={issue.category} />
            <span className="issue-id-tag">ID: {issue._id}</span>
          </div>

          <h1 className="details-title">{issue.title}</h1>

          <div className="meta-grid">
            <div>
              <span className="meta-label">Reporter</span>
              <div className="meta-value">{issue.reporterName}</div>
            </div>
            <div>
              <span className="meta-label">Assigned Developer</span>
              <div className="meta-value">{issue.assignedTo || 'Unassigned'}</div>
            </div>
            <div>
              <span className="meta-label">Created</span>
              <div className="meta-value">{formatDateTime(issue.createdAt)}</div>
            </div>
            <div>
              <span className="meta-label">Last Updated</span>
              <div className="meta-value">{formatDateTime(issue.updatedAt)}</div>
            </div>
          </div>

          <div className="workflow-bar">
            <span className="workflow-label">Workflow Actions:</span>
            <div className="workflow-buttons">
              {canStart && (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => openActionPanel('start')}
                >
                  Start Investigation
                </button>
              )}
              {canResolve && (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => openActionPanel('resolve')}
                >
                  Submit Resolution
                </button>
              )}
              {canClose && (
                <button
                  type="button"
                  className="btn btn-success btn-sm"
                  onClick={() => openActionPanel('close')}
                >
                  Verify &amp; Close
                </button>
              )}
              {canReopen && (
                <button
                  type="button"
                  className="btn btn-warning btn-sm"
                  onClick={() => openActionPanel('reopen')}
                >
                  Reopen Issue
                </button>
              )}
            </div>
          </div>

          {activeAction === 'start' && (
            <form className="action-drawer" onSubmit={handleStartInvestigation}>
              <h3>Start Investigation (Move to In Progress)</h3>
              <div className="form-group">
                <label htmlFor="start-actor">Developer Name *</label>
                <input
                  id="start-actor"
                  type="text"
                  required
                  placeholder="Enter your name"
                  value={actorName}
                  onChange={(e) => setActorName(e.target.value)}
                />
              </div>
              <div className="form-actions">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setActiveAction('')}
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary btn-sm" disabled={submitting}>
                  {submitting ? 'Updating...' : 'Confirm Start Investigation'}
                </button>
              </div>
            </form>
          )}

          {activeAction === 'resolve' && (
            <form className="action-drawer" onSubmit={handleResolveSubmit}>
              <h3>Submit Resolution (Move to Resolved)</h3>
              <div className="form-group">
                <label htmlFor="res-name">Resolver Name *</label>
                <input
                  id="res-name"
                  type="text"
                  required
                  placeholder="Developer who resolved the issue"
                  value={resolutionForm.resolverName}
                  onChange={(e) =>
                    setResolutionForm((p) => ({ ...p, resolverName: e.target.value }))
                  }
                />
              </div>
              <div className="form-group">
                <label htmlFor="res-cause">Root Cause *</label>
                <textarea
                  id="res-cause"
                  rows={3}
                  required
                  placeholder="Why did this issue occur?"
                  value={resolutionForm.rootCause}
                  onChange={(e) => setResolutionForm((p) => ({ ...p, rootCause: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label htmlFor="res-solution">Detailed Solution Explanation *</label>
                <textarea
                  id="res-solution"
                  rows={3}
                  required
                  placeholder="Explain the fix and why it resolves the root cause"
                  value={resolutionForm.solutionExplanation}
                  onChange={(e) =>
                    setResolutionForm((p) => ({ ...p, solutionExplanation: e.target.value }))
                  }
                />
              </div>
              <div className="form-group">
                <label htmlFor="res-code">Code Snippet (optional)</label>
                <textarea
                  id="res-code"
                  rows={4}
                  className="mono-textarea"
                  placeholder="Paste relevant code snippet (formatting preserved)"
                  value={resolutionForm.codeSnippet}
                  onChange={(e) =>
                    setResolutionForm((p) => ({ ...p, codeSnippet: e.target.value }))
                  }
                />
              </div>
              <div className="form-group">
                <label htmlFor="res-url">Commit / PR / Documentation URL (optional)</label>
                <input
                  id="res-url"
                  type="url"
                  placeholder="https://github.com/..."
                  value={resolutionForm.referenceUrl}
                  onChange={(e) =>
                    setResolutionForm((p) => ({ ...p, referenceUrl: e.target.value }))
                  }
                />
              </div>
              <div className="form-actions">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setActiveAction('')}
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary btn-sm" disabled={submitting}>
                  {submitting ? 'Submitting...' : 'Submit Resolution'}
                </button>
              </div>
            </form>
          )}

          {activeAction === 'close' && (
            <form className="action-drawer" onSubmit={handleCloseSubmit}>
              <h3>Verify &amp; Close Issue</h3>
              <div className="form-group">
                <label htmlFor="close-verifier">Verifier Name *</label>
                <input
                  id="close-verifier"
                  type="text"
                  required
                  placeholder="Reviewer / QA name"
                  value={closeForm.verifierName}
                  onChange={(e) => setCloseForm((p) => ({ ...p, verifierName: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label htmlFor="close-notes">Verification Notes *</label>
                <textarea
                  id="close-notes"
                  rows={3}
                  required
                  placeholder="Describe how the fix was verified"
                  value={closeForm.verificationNotes}
                  onChange={(e) =>
                    setCloseForm((p) => ({ ...p, verificationNotes: e.target.value }))
                  }
                />
              </div>
              <div className="form-actions">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setActiveAction('')}
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-success btn-sm" disabled={submitting}>
                  {submitting ? 'Closing...' : 'Verify & Close'}
                </button>
              </div>
            </form>
          )}

          {activeAction === 'reopen' && (
            <form className="action-drawer" onSubmit={handleReopenSubmit}>
              <h3>Reopen Issue</h3>
              <div className="form-group">
                <label htmlFor="reopen-by">Reopened By *</label>
                <input
                  id="reopen-by"
                  type="text"
                  required
                  placeholder="Your name"
                  value={reopenForm.reopenedBy}
                  onChange={(e) => setReopenForm((p) => ({ ...p, reopenedBy: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label htmlFor="reopen-reason">Reason for Reopening *</label>
                <textarea
                  id="reopen-reason"
                  rows={3}
                  required
                  placeholder="Explain why the issue needs further work"
                  value={reopenForm.reason}
                  onChange={(e) => setReopenForm((p) => ({ ...p, reason: e.target.value }))}
                />
              </div>
              <div className="form-actions">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setActiveAction('')}
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-warning btn-sm" disabled={submitting}>
                  {submitting ? 'Reopening...' : 'Confirm Reopen'}
                </button>
              </div>
            </form>
          )}

          <div className="detail-sections">
            <div className="detail-block">
              <h3>Description</h3>
              <p className="pre-wrap">{issue.description}</p>
            </div>

            {issue.stepsToReproduce && (
              <div className="detail-block">
                <h3>Steps to Reproduce</h3>
                <p className="pre-wrap">{issue.stepsToReproduce}</p>
              </div>
            )}

            {(issue.expectedBehaviour || issue.actualBehaviour) && (
              <div className="form-row-2">
                {issue.expectedBehaviour && (
                  <div className="detail-block">
                    <h3>Expected Behaviour</h3>
                    <p className="pre-wrap">{issue.expectedBehaviour}</p>
                  </div>
                )}
                {issue.actualBehaviour && (
                  <div className="detail-block">
                    <h3>Actual Behaviour</h3>
                    <p className="pre-wrap">{issue.actualBehaviour}</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      )}

      <section className="panel">
        <div className="panel-header">
          <h2 className="panel-title">Resolution History ({issue.resolutions?.length || 0})</h2>
        </div>
        {!issue.resolutions || issue.resolutions.length === 0 ? (
          <div className="empty-state">No resolutions submitted yet.</div>
        ) : (
          <div className="resolution-list">
            {issue.resolutions.map((res, index) => (
              <div key={res._id || index} className="resolution-card">
                <div className="resolution-card-header">
                  <strong>Resolution #{index + 1}</strong>
                  <span className="meta-text">
                    By {res.resolverName} &middot; {formatDateTime(res.resolvedAt)}
                  </span>
                </div>
                <div className="resolution-body">
                  <div>
                    <span className="meta-label">Root Cause</span>
                    <p className="pre-wrap">{res.rootCause}</p>
                  </div>
                  <div>
                    <span className="meta-label">Solution Explanation</span>
                    <p className="pre-wrap">{res.solutionExplanation}</p>
                  </div>
                  {res.codeSnippet && (
                    <div>
                      <span className="meta-label">Code Snippet</span>
                      <pre className="code-block">
                        <code>{res.codeSnippet}</code>
                      </pre>
                    </div>
                  )}
                  {res.referenceUrl && (
                    <div>
                      <span className="meta-label">Reference</span>
                      <div>
                        <a
                          href={res.referenceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="ext-link"
                        >
                          {res.referenceUrl}
                        </a>
                      </div>
                    </div>
                  )}
                  {res.verification && (
                    <div className="verification-box">
                      <div className="verification-title">Verified &amp; Closed</div>
                      <p>{res.verification.verificationNotes}</p>
                      <span className="meta-text">
                        Verified by {res.verification.verifierName} &middot;{' '}
                        {formatDateTime(res.verification.verifiedAt)}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="details-bottom-grid">
        <section className="panel">
          <div className="panel-header">
            <h2 className="panel-title">Comments ({issue.comments?.length || 0})</h2>
          </div>

          {!issue.comments || issue.comments.length === 0 ? (
            <div className="empty-state">No comments yet. Add a progress update below.</div>
          ) : (
            <div className="comment-list">
              {issue.comments.map((c, idx) => (
                <div key={c._id || idx} className="comment-item">
                  <div className="comment-header">
                    <strong>{c.authorName}</strong>
                    <span className="meta-text">{formatDateTime(c.createdAt)}</span>
                  </div>
                  <p className="pre-wrap">{c.text}</p>
                </div>
              ))}
            </div>
          )}

          <form className="comment-form" onSubmit={handleCommentSubmit}>
            {commentError && <div className="alert alert-error">{commentError}</div>}
            <div className="form-group">
              <label htmlFor="comment-author">Author Name *</label>
              <input
                id="comment-author"
                type="text"
                placeholder="Your name"
                value={commentForm.authorName}
                onChange={(e) => setCommentForm((p) => ({ ...p, authorName: e.target.value }))}
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="comment-text">Comment *</label>
              <textarea
                id="comment-text"
                rows={3}
                placeholder="Share investigation notes or discussion..."
                value={commentForm.text}
                onChange={(e) => setCommentForm((p) => ({ ...p, text: e.target.value }))}
                required
              />
            </div>
            <button type="submit" className="btn btn-primary btn-sm" disabled={commentSubmitting}>
              {commentSubmitting ? 'Posting...' : 'Post Comment'}
            </button>
          </form>
        </section>

        <section className="panel">
          <div className="panel-header">
            <h2 className="panel-title">Activity Timeline</h2>
          </div>
          {!issue.activityHistory || issue.activityHistory.length === 0 ? (
            <div className="empty-state">No activity recorded.</div>
          ) : (
            <ol className="timeline">
              {[...issue.activityHistory].reverse().map((act, idx) => (
                <li key={act._id || idx} className="timeline-item">
                  <div className="timeline-dot" aria-hidden="true" />
                  <div className="timeline-content">
                    <div className="timeline-top">
                      <span className="timeline-action">
                        {ACTION_LABELS[act.actionType] || act.actionType}
                      </span>
                      <span className="meta-text">{formatDateTime(act.createdAt)}</span>
                    </div>
                    <div className="timeline-actor">Actor: {act.actorName}</div>
                    <p className="timeline-details">{act.details}</p>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </div>
  );
}
