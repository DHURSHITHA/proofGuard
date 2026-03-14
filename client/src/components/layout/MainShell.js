import React from 'react';
import TopBar from './TopBar';

function MainShell({ children, onSearch, onDashboardUpdate }) {
  return (
    <div className="pg-app-shell">
      <TopBar onSearch={onSearch} onDashboardUpdate={onDashboardUpdate} />
      <main className="pg-main">{children}</main>
    </div>
  );
}

export default MainShell;

