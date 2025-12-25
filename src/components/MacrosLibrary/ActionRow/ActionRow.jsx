import React, { useRef } from 'react';
import './ActionRow.css';

const ActionRow = ({ 
  action, 
  index, 
  totalActions, 
  onUpdate, 
  onMove, 
  onRemove 
}) => {
  const keyInputRef = useRef(null);

  // Detect action format (old: type="press", new: type="key")
  const isOldFormat = action.type === 'press' || action.type === 'wait';
  
  // Normalize action type for display
  const getActionType = () => {
    if (action.type === 'press') return 'key';
    if (action.type === 'wait') return 'delay';
    if (action.type === 'type') return 'text';
    if (action.type === 'mouse_click') return 'mouse';
    return action.type;
  };

  // Get key value from either format
  const getKeyValue = () => {
    if (action.keys) return action.keys; // Old format
    if (action.key) return action.key;   // New format
    return '';
  };

  // Get duration from either format
  const getDuration = () => {
    if (action.ms !== undefined) return action.ms;
    if (action.wait !== undefined) return action.wait;
    if (action.duration !== undefined) return action.duration;
    return 100;
  };

  const handleTypeChange = (e) => {
    const newType = e.target.value;
    // Convert to old format types
    const typeMap = {
      'key': 'press',
      'delay': 'wait',
      'text': 'type',
      'mouse': 'mouse_click'
    };
    onUpdate(index, 'type', typeMap[newType] || newType);
  };

  const handleFieldChange = (field, value) => {
    onUpdate(index, field, value);
  };

  const handleKeyCapture = (e) => {
    e.preventDefault();
    
    const modifiers = [];
    if (e.ctrlKey) modifiers.push('Ctrl');
    if (e.shiftKey) modifiers.push('Shift');
    if (e.altKey) modifiers.push('Alt');
    if (e.metaKey) modifiers.push('Win');
    
    let key = e.key;
    
    // Normalize special keys
    const keyMap = {
      'Control': '',
      'Shift': '',
      'Alt': '',
      'Meta': '',
      'Enter': 'ENTER',
      'Escape': 'ESC',
      'Backspace': 'BACKSPACE',
      'Tab': 'TAB',
      'ArrowUp': 'UP',
      'ArrowDown': 'DOWN',
      'ArrowLeft': 'LEFT',
      'ArrowRight': 'RIGHT',
      ' ': 'SPACE'
    };
    
    if (keyMap.hasOwnProperty(key)) {
      key = keyMap[key];
    } else if (key.length === 1) {
      key = key.toUpperCase();
    } else if (key.startsWith('F') && !isNaN(key.slice(1))) {
      key = key.toUpperCase(); // F1, F2, etc.
    }
    
    if (!key) return; // Ignore modifier-only presses
    
    // Build keys string in old format (e.g., "Ctrl+Shift+A")
    const keysString = [...modifiers, key].join('+');
    handleFieldChange('keys', keysString);
  };

  const handleToggleModifier = (modifier) => {
    const modifiers = action.modifiers || [];
    const newModifiers = modifiers.includes(modifier)
      ? modifiers.filter(m => m !== modifier)
      : [...modifiers, modifier];
    onUpdate(index, 'modifiers', newModifiers);
  };

  return (
    <div className="action-row">
      <div className="action-row-controls">
        <button
          onClick={() => onMove(index, 'up')}
          disabled={index === 0}
          title="Move up"
        >
          ▲
        </button>
        <button
          onClick={() => onMove(index, 'down')}
          disabled={index === totalActions - 1}
          title="Move down"
        >
          ▼
        </button>
      </div>

      <div className="action-row-fields">
        <select
          className="action-row-type"
          value={getActionType()}
          onChange={handleTypeChange}
        >
          <option value="key">Key Press</option>
          <option value="delay">Delay</option>
          <option value="text">Type Text</option>
          <option value="mouse">Mouse Button</option>
        </select>

        {(action.type === 'key' || action.type === 'press') && (
          <>
            <input
              ref={keyInputRef}
              type="text"
              value={getKeyValue()}
              onKeyDown={handleKeyCapture}
              onChange={(e) => handleFieldChange('keys', e.target.value)}
              placeholder="Press any key or key combo..."
              title="Click and press any key combination"
            />
            {action.wait !== undefined && (
              <input
                type="number"
                value={action.wait || 0}
                onChange={(e) => handleFieldChange('wait', parseInt(e.target.value))}
                placeholder="Wait after (ms)"
                min="0"
                style={{ width: '120px', marginLeft: '8px' }}
              />
            )}
          </>
        )}

        {(action.type === 'delay' || action.type === 'wait') && (
          <input
            type="number"
            value={getDuration()}
            onChange={(e) => handleFieldChange('ms', parseInt(e.target.value))}
            placeholder="Duration (ms)"
            min="0"
          />
        )}

        {(action.type === 'text' || action.type === 'type') && (
          <input
            type="text"
            value={action.text || ''}
            onChange={(e) => handleFieldChange('text', e.target.value)}
            placeholder="Text to type"
          />
        )}

        {(action.type === 'mouse' || action.type === 'mouse_click') && (
          <select
            value={action.button || 'left'}
            onChange={(e) => handleFieldChange('button', e.target.value)}
          >
            <option value="left">Left Click</option>
            <option value="right">Right Click</option>
            <option value="middle">Middle Click</option>
          </select>
        )}
      </div>

      <div className="action-row-remove">
        <button onClick={() => onRemove(index)} title="Remove action">
          ×
        </button>
      </div>
    </div>
  );
};

export default ActionRow;
