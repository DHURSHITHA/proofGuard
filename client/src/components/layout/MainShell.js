import React from 'react';
import TopBar from './TopBar';

function MainShell({ children, onSearch }) {
  return (
    <div className="pg-app-shell">
      <TopBar onSearch={onSearch} />
      <main className="pg-main">{children}</main>
    </div>
  );
}

export default MainShell;

