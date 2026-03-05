import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import TradeFlowMapPage from './pages/TradeFlowMapPage';
import RiskAnalyticsPage from './pages/RiskAnalyticsPage';
import HighRiskTransactionsPage from './pages/HighRiskTransactionsPage';
import TransactionDetailPage from './pages/TransactionDetailPage';
import CountryDetailPage from './pages/CountryDetailPage';
import ChatbotPage from './pages/ChatbotPage';
import FeedbackPage from './pages/FeedbackPage';
import ReportsPage from './pages/ReportsPage';
import { ProtectedRoute } from './components/routing/ProtectedRoute';
import FloatingAssistant from './components/chat/FloatingAssistant';

function App() {
  return (
    <>
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        <Route
          path="/"
          element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/trade-flow-map"
          element={
            <ProtectedRoute>
              <TradeFlowMapPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/risk-analytics"
          element={
            <ProtectedRoute>
              <RiskAnalyticsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/high-risk-transactions"
          element={
            <ProtectedRoute>
              <HighRiskTransactionsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/transactions/:id"
          element={
            <ProtectedRoute>
              <TransactionDetailPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/countries/:code"
          element={
            <ProtectedRoute>
              <CountryDetailPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/chat"
          element={
            <ProtectedRoute>
              <ChatbotPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/feedback"
          element={
            <ProtectedRoute>
              <FeedbackPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/reports"
          element={
            <ProtectedRoute>
              <ReportsPage />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
      <FloatingAssistant />
    </>
  );
}

export default App;

