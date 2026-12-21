import React from 'react';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', short: 'DB' },
  { id: 'issues', label: 'All Issues', short: 'IS' },
  { id: 'report', label: 'Report Issue', short: '+' },
  { id: 'knowledge-base', label: 'Knowledge Base', short: 'KB' }
];

export default function Sidebar({ activeView, onNavigate, isOpen, onClose }) {
  return (
    <>
      {isOpen && <div className="sidebar-backdrop" onClick={onClose} aria-hidden="true" />}
      <aside className={`sidebar ${isOpen ? 'sidebar-open' : ''}`} aria-label="Primary navigation">
        <div className="sidebar-brand">
          <div className="brand-mark">DT</div>
          <div>
            <div className="brand-title">DevTrack</div>
            <div className="brand-subtitle">Issue &amp; Resolution</div>
          </div>
        </div>

        <nav className="sidebar-nav">
          {NAV_ITEMS.map((item) => {
            const isActive =
              activeView === item.id || (activeView === 'details' && item.id === 'issues');
            return (
              <button
                key={item.id}
                type="button"
                className={`nav-item ${isActive ? 'nav-item-active' : ''}`}
                onClick={() => {
                  onNavigate(item.id);
                  onClose();
                }}
              >
                <span className="nav-icon" aria-hidden="true">
                  {item.short}
                </span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-meta">MERN Stack Assessment</div>
          <div className="sidebar-meta-sub">Workflow-Enforced Tracker</div>
        </div>
      </aside>
    </>
  );
}
