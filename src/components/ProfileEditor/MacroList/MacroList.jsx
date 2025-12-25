import React from 'react';
import MacroButton from '../MacroButton/MacroButton';
import './MacroList.css';

const MacroList = ({ macros, selectedMacroId, onMacroClick }) => {
  const macroArray = Object.values(macros);

  if (macroArray.length === 0) {
    return (
      <div className="macro-list-empty">
        No macros available
      </div>
    );
  }

  return (
    <div className="macro-list">
      {macroArray.map((macro) => (
        <MacroButton
          key={macro._id}
          macro={macro}
          isSelected={selectedMacroId === macro._id}
          onClick={() => onMacroClick(macro._id)}
        />
      ))}
    </div>
  );
};

export default MacroList;
