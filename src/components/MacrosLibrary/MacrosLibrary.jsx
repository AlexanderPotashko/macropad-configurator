import React, { useState } from 'react';
import { invoke } from '@tauri-apps/api/tauri';
import MacroEditor from './MacroEditor/MacroEditor';
import Button from '../common/Button/Button';
import './MacrosLibrary.css';

const MacrosLibrary = ({ macros, onMacrosChange }) => {
  const [selectedMacroId, setSelectedMacroId] = useState(null);
  const [editingMacro, setEditingMacro] = useState(null);

  const macroArray = Object.values(macros);

  const handleSelectMacro = (macroId) => {
    const macro = macros[macroId];
    setSelectedMacroId(macroId);
    setEditingMacro(JSON.parse(JSON.stringify(macro)));
  };

  const handleCreateNew = () => {
    const newId = `m_${Date.now()}`;
    const newMacro = {
      _id: newId,
      name: 'New Macro',
      type: 'sequence',
      actions: []
    };
    setSelectedMacroId(newId);
    setEditingMacro(newMacro);
  };

  const handleUpdate = (updatedMacro) => {
    setEditingMacro(updatedMacro);
  };

  const handleSave = async () => {
    try {
      await invoke('save_macro_to_library', { macroData: editingMacro });
      const updatedMacros = { ...macros, [editingMacro._id]: editingMacro };
      onMacrosChange(updatedMacros);
      setSelectedMacroId(null);
      setEditingMacro(null);
    } catch (error) {
      console.error('Save error:', error);
      alert(`Error: ${error}`);
    }
  };

  const handleCancel = () => {
    setSelectedMacroId(null);
    setEditingMacro(null);
  };

  const handleDelete = async (macroId) => {
    if (!confirm('Are you sure you want to delete this macro?')) {
      return;
    }
    
    try {
      await invoke('delete_macro_from_library', { macroId });
      const updatedMacros = { ...macros };
      delete updatedMacros[macroId];
      onMacrosChange(updatedMacros);
      
      if (selectedMacroId === macroId) {
        setSelectedMacroId(null);
        setEditingMacro(null);
      }
    } catch (error) {
      console.error('Delete error:', error);
      alert(`Error: ${error}`);
    }
  };

  return (
    <>
      <div className="section-left macros-section">
        <div style={{ marginBottom: '16px' }}>
          <h2 style={{ marginBottom: '8px' }}>Macro Library</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>
            {macroArray.length} macros
          </p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '16px' }}>
          {macroArray.map((macro) => (
            <div
              key={macro._id}
              style={{
                position: 'relative',
                display: 'flex',
                gap: '8px'
              }}
            >
              <button
                onClick={() => handleSelectMacro(macro._id)}
                style={{
                  flex: 1,
                  padding: '12px',
                  background: selectedMacroId === macro._id ? 'var(--bg-tertiary)' : 'var(--bg-secondary)',
                  border: selectedMacroId === macro._id ? '1px solid var(--border-light)' : '1px solid var(--border-color)',
                  borderRadius: '6px',
                  textAlign: 'left',
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
              >
                <div style={{ color: 'var(--text-primary)', fontWeight: '500', marginBottom: '4px' }}>
                  {macro.name}
                </div>
                <div style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>
                  {macro.type} • {macro.actions?.length || 0} actions
                </div>
              </button>
              <button
                onClick={() => handleDelete(macro._id)}
                style={{
                  padding: '8px 12px',
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '6px',
                  color: 'var(--error)',
                  cursor: 'pointer',
                  fontSize: '18px',
                  fontWeight: 'bold',
                  transition: 'all 0.2s'
                }}
                title="Delete macro"
              >
                ×
              </button>
            </div>
          ))}
        </div>

        <Button variant="primary" onClick={handleCreateNew} style={{ width: '100%' }}>
          + Create New Macro
        </Button>
      </div>

      <div className="divider"></div>

      <div className="section-right macros-section" style={{ padding: 0 }}>
        {editingMacro ? (
          <MacroEditor
            macro={editingMacro}
            onUpdate={handleUpdate}
            onSave={handleSave}
            onCancel={handleCancel}
          />
        ) : (
          <div style={{ 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center', 
            height: '100%',
            color: 'var(--text-muted)'
          }}>
            Select macro to edit or create new
          </div>
        )}
      </div>
    </>
  );
};

export default MacrosLibrary;
