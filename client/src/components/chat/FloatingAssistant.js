import React, { useMemo, useRef, useState } from 'react';
import SmartToyRoundedIcon from '@mui/icons-material/SmartToyRounded';
import api from '../../utils/api';

function FloatingAssistant() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: 1,
      from: 'ai',
      text: 'Hello! I am the ProofGuard AI Assistant. How can I help you today?',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const nextId = useRef(2);

  const canSend = useMemo(() => input.trim().length > 0 && !loading, [input, loading]);

  const pushMessage = (from, text) => {
    setMessages((prev) => [...prev, { id: nextId.current++, from, text }]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canSend) return;

    const prompt = input.trim();
    pushMessage('user', prompt);
    setInput('');
    setLoading(true);
    try {
      const res = await api.post('/api/chat', { prompt });
      pushMessage('ai', res?.data?.answer || 'I could not find an answer right now.');
    } catch (err) {
      pushMessage(
        'ai',
        err?.response?.data?.message || 'I am unable to process that request right now.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="pg-assistant-wrap" aria-live="polite">
      {isOpen && (
        <section className="pg-assistant-panel" role="dialog" aria-label="ProofGuard AI Assistant">
          <header className="pg-assistant-header">
            <div className="pg-assistant-title">
              <span className="pg-assistant-title-dot" />
              ProofGuard AI Assistant
            </div>
            <button
              type="button"
              className="pg-assistant-close"
              onClick={() => setIsOpen(false)}
              aria-label="Close assistant"
            >
              X
            </button>
          </header>

          <div className="pg-assistant-messages">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`pg-assistant-message ${
                  message.from === 'user'
                    ? 'pg-assistant-message-user'
                    : 'pg-assistant-message-ai'
                }`}
              >
                {message.text}
              </div>
            ))}
            {loading && (
              <div className="pg-assistant-message pg-assistant-message-ai">
                <span className="pg-typing-dot" />
                <span className="pg-typing-dot" />
                <span className="pg-typing-dot" />
              </div>
            )}
          </div>

          <form className="pg-assistant-form" onSubmit={handleSubmit}>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className="pg-input"
              placeholder="Type message..."
              aria-label="Type message"
            />
            <button type="submit" className="pg-primary-button" disabled={!canSend}>
              Send
            </button>
          </form>
        </section>
      )}

      <button
        type="button"
        className="pg-assistant-trigger"
        onClick={() => setIsOpen((open) => !open)}
        aria-label={isOpen ? 'Close chatbot' : 'Open chatbot'}
      >
        <SmartToyRoundedIcon className="pg-assistant-trigger-icon" aria-hidden="true" />
      </button>
    </div>
  );
}

export default FloatingAssistant;
