import React from 'react';

export default function Message({ role, content }) {
  const isUser = role === 'user';

  return (
    <div className={`message ${isUser ? 'message-user' : 'message-ai'}`}>
      <div className="message-avatar">
        {isUser ? '👤' : '🤖'}
      </div>
      <div className="message-bubble">
        {typeof content === 'string' ? content : content}
      </div>
    </div>
  );
}