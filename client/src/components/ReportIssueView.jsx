import React, { useRef, useState } from 'react';
import { createIssue } from '../api.js';
import IssueForm from './IssueForm.jsx';

export default function ReportIssueView({ onCreated, onCancel, onNotify }) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const submissionLock = useRef(false);

  async function handleSubmit(payload) {
    if (submissionLock.current) return;
    submissionLock.current = true;
    setSubmitting(true);
    setError('');
    try {
      const data = await createIssue(payload);
      onNotify('success', 'Issue reported successfully with Open status.');
      onCreated(data.issue._id);
    } catch (err) {
      setError(err.message || 'Failed to create issue.');
    } finally {
      submissionLock.current = false;
      setSubmitting(false);
    }
  }

  return (
    <div className="view-stack">
      <div className="page-header">
        <div>
          <h1 className="page-title">Report Issue</h1>
          <p className="page-subtitle">
            Log a new bug, feature request, or improvement (created with Open status)
          </p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <section className="panel">
        <IssueForm
          mode="create"
          onSubmit={handleSubmit}
          onCancel={onCancel}
          submitting={submitting}
        />
      </section>
    </div>
  );
}
