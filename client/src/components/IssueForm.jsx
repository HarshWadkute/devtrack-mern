import React, { useState } from 'react';

const CATEGORIES = ['Bug', 'Feature', 'Improvement'];
const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];

export default function IssueForm({
  mode = 'create',
  initialValues = null,
  onSubmit,
  onCancel,
  submitting = false
}) {
  const [form, setForm] = useState({
    title: initialValues?.title || '',
    description: initialValues?.description || '',
    category: initialValues?.category || 'Bug',
    priority: initialValues?.priority || 'Medium',
    reporterName: initialValues?.reporterName || '',
    assignedTo: initialValues?.assignedTo || '',
    stepsToReproduce: initialValues?.stepsToReproduce || '',
    expectedBehaviour: initialValues?.expectedBehaviour || '',
    actualBehaviour: initialValues?.actualBehaviour || '',
    actorName: initialValues?.assignedTo || initialValues?.reporterName || ''
  });

  const [validationError, setValidationError] = useState('');

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  function handleFormSubmit(e) {
    e.preventDefault();
    setValidationError('');

    if (form.title.trim().length < 3) {
      setValidationError('Title must be at least 3 characters.');
      return;
    }
    if (form.description.trim().length < 10) {
      setValidationError('Description must be at least 10 characters.');
      return;
    }
    if (mode === 'create' && form.reporterName.trim().length < 2) {
      setValidationError('Reporter name must be at least 2 characters.');
      return;
    }

    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      category: form.category,
      priority: form.priority,
      assignedTo: form.assignedTo.trim(),
      stepsToReproduce: form.stepsToReproduce.trim(),
      expectedBehaviour: form.expectedBehaviour.trim(),
      actualBehaviour: form.actualBehaviour.trim()
    };

    if (mode === 'create') {
      payload.reporterName = form.reporterName.trim();
    } else if (form.actorName.trim()) {
      payload.actorName = form.actorName.trim();
    }

    onSubmit(payload);
  }

  return (
    <form className="form-stack" onSubmit={handleFormSubmit} noValidate>
      {validationError && <div className="alert alert-error">{validationError}</div>}

      <div className="form-group">
        <label htmlFor="issue-title">
          Issue Title <span className="required">*</span>
        </label>
        <input
          id="issue-title"
          name="title"
          type="text"
          maxLength={150}
          placeholder="Concise summary of the issue"
          value={form.title}
          onChange={handleChange}
          required
        />
      </div>

      <div className="form-row-2">
        <div className="form-group">
          <label htmlFor="issue-category">
            Category <span className="required">*</span>
          </label>
          <select id="issue-category" name="category" value={form.category} onChange={handleChange}>
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="issue-priority">
            Priority <span className="required">*</span>
          </label>
          <select id="issue-priority" name="priority" value={form.priority} onChange={handleChange}>
            {PRIORITIES.map((pri) => (
              <option key={pri} value={pri}>
                {pri}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="form-row-2">
        {mode === 'create' ? (
          <div className="form-group">
            <label htmlFor="issue-reporter">
              Reporter Name <span className="required">*</span>
            </label>
            <input
              id="issue-reporter"
              name="reporterName"
              type="text"
              maxLength={80}
              placeholder="e.g., Harsh Wadkute"
              value={form.reporterName}
              onChange={handleChange}
              required
            />
          </div>
        ) : (
          <div className="form-group">
            <label htmlFor="issue-actor">Edited By (for Activity Log)</label>
            <input
              id="issue-actor"
              name="actorName"
              type="text"
              maxLength={80}
              placeholder="Your name"
              value={form.actorName}
              onChange={handleChange}
            />
          </div>
        )}

        <div className="form-group">
          <label htmlFor="issue-assigned">Assigned Developer</label>
          <input
            id="issue-assigned"
            name="assignedTo"
            type="text"
            maxLength={80}
            placeholder="Optional developer name"
            value={form.assignedTo}
            onChange={handleChange}
          />
        </div>
      </div>

      <div className="form-group">
        <label htmlFor="issue-description">
          Description <span className="required">*</span>
        </label>
        <textarea
          id="issue-description"
          name="description"
          rows={4}
          maxLength={5000}
          placeholder="Detailed technical description of the problem or request"
          value={form.description}
          onChange={handleChange}
          required
        />
      </div>

      <div className="form-group">
        <label htmlFor="issue-steps">Steps to Reproduce</label>
        <textarea
          id="issue-steps"
          name="stepsToReproduce"
          rows={3}
          maxLength={4000}
          placeholder="1. Step one&#10;2. Step two"
          value={form.stepsToReproduce}
          onChange={handleChange}
        />
      </div>

      <div className="form-row-2">
        <div className="form-group">
          <label htmlFor="issue-expected">Expected Behaviour</label>
          <textarea
            id="issue-expected"
            name="expectedBehaviour"
            rows={3}
            maxLength={2000}
            placeholder="What should happen"
            value={form.expectedBehaviour}
            onChange={handleChange}
          />
        </div>

        <div className="form-group">
          <label htmlFor="issue-actual">Actual Behaviour</label>
          <textarea
            id="issue-actual"
            name="actualBehaviour"
            rows={3}
            maxLength={2000}
            placeholder="What actually happened"
            value={form.actualBehaviour}
            onChange={handleChange}
          />
        </div>
      </div>

      <div className="form-actions">
        {onCancel && (
          <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={submitting}>
            Cancel
          </button>
        )}
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting
            ? mode === 'create'
              ? 'Submitting Issue...'
              : 'Saving Changes...'
            : mode === 'create'
              ? 'Submit Issue'
              : 'Save Changes'}
        </button>
      </div>
    </form>
  );
}
