import React, { useState } from 'react';
import VirtualKeyboard from './VirtualKeyboard/VirtualKeyboard';
import MacroList from './MacroList/MacroList';
import './ProfileEditor.css';

const ProfileEditor = ({ profile, macros, onProfileChange, onApply }) => {
  const [selectedButton, setSelectedButton] = useState(null);
  const buttons = Array(12).fill(null).map((_, i) => profile?.buttons?.[i] || null);

  const handleButtonClick = (index) => {
    setSelectedButton(index);
  };

  const handleMacroClick = (macroId) => {
    if (selectedButton === null) return;
    
    const currentMacroId = buttons[selectedButton];
    
    // Toggle: если тот же макрос - убрать назначение
    if (currentMacroId === macroId) {
      const newButtons = [...buttons];
      newButtons[selectedButton] = null;
      onProfileChange({ ...profile, buttons: newButtons });
    } else {
      // Назначить новый макрос
      const newButtons = [...buttons];
      newButtons[selectedButton] = macroId;
      onProfileChange({ ...profile, buttons: newButtons });
    }
  };

  const currentMacroId = selectedButton !== null ? buttons[selectedButton] : null;

  return (
    <>
      <div className="section-left">
        <VirtualKeyboard
          buttons={buttons}
          selectedButton={selectedButton}
          onButtonClick={handleButtonClick}
          onApply={onApply}
          macros={macros}
        />
      </div>
      <div className="divider"></div>
      <div className="section-right">
        {selectedButton !== null ? (
          <MacroList
            macros={macros}
            selectedMacroId={currentMacroId}
            onMacroClick={handleMacroClick}
          />
        ) : (
          <div style={{ textAlign: 'center', padding: '48px', color: 'var(--text-muted)' }}>
            Select a button
          </div>
        )}
      </div>
    </>
  );
};

export default ProfileEditor;
