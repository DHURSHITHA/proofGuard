import React, { useState } from 'react';
import MainShell from '../components/layout/MainShell';
import api from '../utils/api';
import '../styles/chatbot.css';

function ChatbotPage() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!input.trim()) return;

    const prompt = input.trim();
    setMessages((prev) => [...prev, { from: 'user', text: prompt }]);
    setInput('');
    setLoading(true);
    try {
      const res = await api.post('/api/chat', { prompt });
      setMessages((prev) => [...prev, { from: 'ai', text: res.data.answer }]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          from: 'ai',
          text:
            err?.response?.data?.message ||
            'Unable to process your question right now.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <MainShell>
      <div className="pg-chat-root">
        <section className="pg-panel">
          <h1>Investigations Copilot</h1>
          <p className="pg-panel-subtitle">
            Ask about a transaction, fraud pattern, or shipment and the chatbot will answer
            using stored transaction records, analyst evidence, reports, and attached proof data.
          </p>

          <div className="pg-chat-window">
            {messages.length === 0 && (
              <div className="pg-empty-state">
                Ask why a transaction is suspicious to retrieve stored fraud evidence and proof.
              </div>
            )}
            {messages.map((m, idx) => (
              <div
                // eslint-disable-next-line react/no-array-index-key
                key={idx}
                className={`pg-chat-bubble ${
                  m.from === 'user' ? 'pg-chat-user' : 'pg-chat-ai'
                }`}
              >
                {m.text}
              </div>
            ))}
            {loading && (
              <div className="pg-chat-bubble pg-chat-ai">
                <span className="pg-typing-dot" />
                <span className="pg-typing-dot" />
                <span className="pg-typing-dot" />
              </div>
            )}
          </div>

          <form className="pg-chat-form" onSubmit={sendMessage}>
            <textarea
              className="pg-input pg-textarea"
              rows={3}
              placeholder="Example: Why is transaction #123abc suspicious?"
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            <div className="pg-chat-actions">
              <button
                type="submit"
                className="pg-primary-button"
                disabled={loading}
              >
                Send
              </button>
            </div>
          </form>
        </section>
      </div>
    </MainShell>
  );
}

export default ChatbotPage;

