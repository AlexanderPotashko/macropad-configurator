import React from 'react';
import './KeyButton.css';

const KeyButton = ({ index, isSelected, isAssigned, color, onClick }) => {
  const style = {
    backgroundColor: isAssigned ? color : 'var(--color-no-macro)'
  };

  return (
    <button
      className={`key-button ${isSelected ? 'selected' : ''}`}
      style={style}
      onClick={onClick}
    >
      <div className="key-button-inner">
        <div className="key-button-icon">+</div>
      </div>
    </button>
  );
};

export default KeyButton;
