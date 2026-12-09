import React from 'react';

export default function Loader({ text = 'Loading...' }) {
  return (
    <div className="loader-wrapper">
      <div className="loader">
        <span></span>
        <span></span>
        <span></span>
      </div>
      <span className="loader-text">{text}</span>
    </div>
  );
}