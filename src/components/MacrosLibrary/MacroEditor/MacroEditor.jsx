import React from 'react';
import ActionRow from '../ActionRow/ActionRow';
import Button from '../../common/Button/Button';
import './MacroEditor.css';

const MacroEditor = ({ macro, onUpdate, onSave, onCancel }) => {
  const handleNameChange = (e) => {
    onUpdate({ ...macro, name: e.target.value });
  };

  const handleTypeChange = (e) => {
    onUpdate({ ...macro, type: e.target.value });
  };

  const handleAddAction = () => {
    // Use old format for consistency with existing macros
    const newAction = { type: 'press', keys: '', wait: 0 };
    onUpdate({ ...macro, actions: [...(macro.actions || []), newAction] });
  };

  const handleUpdateAction = (index, field, value) => {
    const actions = [...macro.actions];
    actions[index] = { ...actions[index], [field]: value };
    onUpdate({ ...macro, actions });
  };

  const handleMoveAction = (index, direction) => {
    const actions = [...macro.actions];
    const newIndex = direction === 'up' ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= actions.length) return;
    [actions[index], actions[newIndex]] = [actions[newIndex], actions[index]];
    onUpdate({ ...macro, actions });
  };

  const handleRemoveAction = (index) => {
    const actions = macro.actions.filter((_, i) => i !== index);
    onUpdate({ ...macro, actions });
  };

  return (
    <div className="macro-editor">
      <div className="macro-editor-header">
        <input
          type="text"
          value={macro.name || ''}
          onChange={handleNameChange}
          placeholder="Macro name"
        />
        <div className="macro-editor-meta">
          <label>Type:</label>
          <select value={macro.type || 'sequence'} onChange={handleTypeChange}>
            <option value="sequence">Sequence</option>
            <option value="hotkey">Hotkey</option>
            <option value="text">Text</option>
          </select>
        </div>
      </div>

      <div className="macro-editor-content">
        <div className="macro-editor-actions-header">
          <h3>Actions ({macro.actions?.length || 0})</h3>
          <Button variant="secondary" onClick={handleAddAction}>
            + Add Action
          </Button>
        </div>
        <div className="macro-editor-actions-list">
          {(macro.actions || []).map((action, index) => (
            <ActionRow
              key={index}
              action={action}
              index={index}
              totalActions={macro.actions.length}
              onUpdate={handleUpdateAction}
              onMove={handleMoveAction}
              onRemove={handleRemoveAction}
            />
          ))}
        </div>
      </div>

      <div className="macro-editor-footer">
        <Button variant="primary" onClick={onSave}>
          Save
        </Button>
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </div>
  );
};

export default MacroEditor;
