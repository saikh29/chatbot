import { useState, useCallback, useRef, useEffect } from 'react';
import ChatContainer from './components/ChatContainer';
import Message from './components/Message';
import ChatInput from './components/ChatInput';
import Loader from './components/Loader';

const SYSTEM_PROMPT = {
  role: 'system',
  content:
    'You are a helpful, friendly AI assistant. Keep your responses concise and clear.',
};

function App() {
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = useCallback(async (text) => {
    if (!text.trim()) return;

    const userMessage = { id: Date.now().toString(), role: 'user', content: text };
    setMessages((prev) => [...prev, userMessage]);
    setError(null);
    setIsLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [SYSTEM_PROMPT, ...messages, userMessage],
        }),
      });

      if (!response.ok) {
        // Try to read the actual error message from the server
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `Server error (${response.status})`);
      }

      const data = await response.json();

      const aiMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: data.reply,
      };

      setMessages((prev) => [...prev, aiMessage]);
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, [messages]);

  return (
    <div className="app">
      <header className="app-header">
        <h1>AI Chatbot</h1>
        <p>Secure React + Vite chatbot</p>
      </header>

      <main className="app-main">
        <ChatContainer>
          {messages.map((msg) => (
            <Message key={msg.id} role={msg.role} content={msg.content} />
          ))}
          {isLoading && (
            <div className="message message-ai">
              <div className="message-avatar">🤖</div>
              <Loader text="AI is typing..." />
            </div>
          )}
          {error && <div className="error-banner">{error}</div>}
          <div ref={messagesEndRef} />
        </ChatContainer>

        <ChatInput onSend={handleSend} disabled={isLoading} />
      </main>
    </div>
  );
}

export default App;