import React from 'react';
import './MacroButton.css';

const MacroButton = ({ macro, isSelected, onClick }) => {
  const style = isSelected ? {
    backgroundColor: 'var(--color-ready)'
  } : {};

  return (
    <button
      className={`macro-button ${isSelected ? 'selected' : ''}`}
      style={style}
      onClick={onClick}
    >
      <div className="macro-button-content">
        <div className="macro-button-name">{macro.name}</div>
        <div className="macro-button-meta">
          {macro.type} • {macro.actions?.length || 0} actions
        </div>
      </div>
    </button>
  );
};

export default MacroButton;
