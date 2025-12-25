import React from 'react';
import KeyButton from '../KeyButton/KeyButton';
import Button from '../../common/Button/Button';
import './VirtualKeyboard.css';

const VirtualKeyboard = ({ 
  buttons, 
  selectedButton, 
  onButtonClick, 
  onApply,
  macros 
}) => {
  const getButtonMacro = (index) => {
    const macroId = buttons[index];
    console.log(`Button ${index}: macroId=${macroId}, macro=`, macros[macroId]);
    return macroId ? macros[macroId] : null;
  };

  console.log('VirtualKeyboard - buttons:', buttons);
  console.log('VirtualKeyboard - macros:', macros);

  return (
    <div className="virtual-keyboard">
      <div className="virtual-keyboard-grid">
        {Array.from({ length: 12 }, (_, i) => {
          const macro = getButtonMacro(i);
          const isAssigned = macro !== null;
          const color = isAssigned ? 'var(--color-ready)' : 'var(--color-no-macro)';
          
          return (
            <KeyButton
              key={i}
              index={i}
              isSelected={selectedButton === i}
              isAssigned={isAssigned}
              color={color}
              onClick={() => onButtonClick(i)}
            />
          );
        })}
      </div>
      <Button variant="primary" onClick={onApply} className="virtual-keyboard-apply">
        APPLY
      </Button>
    </div>
  );
};

export default VirtualKeyboard;
