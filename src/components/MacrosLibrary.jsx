import { useState } from 'react';
import { invoke } from '@tauri-apps/api/tauri';

const MacrosLibrary = ({ macros, onMacrosChange, isDirty, setIsDirty }) => {
  const [selectedMacroId, setSelectedMacroId] = useState(null);
  const [editingMacro, setEditingMacro] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  const handleSelectMacro = (macroId) => {
    if (macroId === selectedMacroId) {
      setSelectedMacroId(null);
      setEditingMacro(null);
    } else {
      setSelectedMacroId(macroId);
      const macro = macros[macroId];
      setEditingMacro(JSON.parse(JSON.stringify(macro)));
    }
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

  const handleSave = async () => {
    if (!editingMacro) return;
    
    setIsSaving(true);
    try {
      await invoke('save_macro_to_library', { macro: editingMacro });
      
      const updatedMacros = { ...macros, [editingMacro._id]: editingMacro };
      onMacrosChange(updatedMacros);
      setSelectedMacroId(null);
      setEditingMacro(null);
    } catch (error) {
      console.error('Save error:', error);
      alert(`Error: ${error}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    setSelectedMacroId(null);
    setEditingMacro(null);
  };

  const handleAddAction = () => {
    if (!editingMacro) return;
    const newAction = { type: 'key', key: 'A', modifiers: [] };
    setEditingMacro({
      ...editingMacro,
      actions: [...editingMacro.actions, newAction]
    });
  };

  const handleRemoveAction = (index) => {
    if (!editingMacro) return;
    const actions = editingMacro.actions.filter((_, i) => i !== index);
    setEditingMacro({ ...editingMacro, actions });
  };

  const handleMoveAction = (index, direction) => {
    if (!editingMacro) return;
    const actions = [...editingMacro.actions];
    const newIndex = direction === 'up' ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= actions.length) return;
    [actions[index], actions[newIndex]] = [actions[newIndex], actions[index]];
    setEditingMacro({ ...editingMacro, actions });
  };

  const handleUpdateAction = (index, field, value) => {
    if (!editingMacro) return;
    const actions = [...editingMacro.actions];
    actions[index] = { ...actions[index], [field]: value };
    setEditingMacro({ ...editingMacro, actions });
  };

  const handleToggleModifier = (index, modifier) => {
    if (!editingMacro) return;
    const actions = [...editingMacro.actions];
    const action = actions[index];
    const modifiers = action.modifiers || [];
    const newModifiers = modifiers.includes(modifier)
      ? modifiers.filter(m => m !== modifier)
      : [...modifiers, modifier];
    actions[index] = { ...action, modifiers: newModifiers };
    setEditingMacro({ ...editingMacro, actions });
  };

  const macroList = Object.values(macros).sort((a, b) => 
    (a.name || '').localeCompare(b.name || '')
  );

  return (
    <div className="flex gap-6 h-full">
      {/* LEFT: Macro List */}
      <div className="w-80 flex flex-col gap-4">
        <div className="bg-white/10 backdrop-blur-sm rounded-xl shadow-xl border border-white/20 overflow-hidden">
          <div className="p-4 bg-gradient-to-r from-blue-500/20 to-purple-500/20 border-b border-white/10">
            <h3 className="text-lg font-semibold text-white">Macro Library</h3>
            <p className="text-sm text-gray-300 mt-1">{macroList.length} macros</p>
          </div>
          
          <div className="max-h-[calc(100vh-300px)] overflow-y-auto">
            <table className="w-full">
              <thead className="bg-white/5 sticky top-0">
                <tr className="text-left text-xs text-gray-400 uppercase tracking-wider">
                  <th className="px-4 py-3 font-medium">Name</th>
                  <th className="px-4 py-3 font-medium text-center">Type</th>
                  <th className="px-4 py-3 font-medium text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {macroList.map((macro) => (
                  <tr
                    key={macro._id}
                    onClick={() => handleSelectMacro(macro._id)}
                    className={`cursor-pointer transition-colors ${
                      selectedMacroId === macro._id
                        ? 'bg-blue-500/20'
                        : 'hover:bg-white/5'
                    }`}
                  >
                    <td className="px-4 py-3 text-white font-medium">{macro.name}</td>
                    <td className="px-4 py-3 text-center">
                      <span className="inline-block px-2 py-1 text-xs rounded-md bg-blue-500/20 text-blue-300">
                        {macro.type}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center text-gray-400 text-sm">
                      {macro.actions?.length || 0}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <button
          onClick={handleCreateNew}
          className="w-full py-3 bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 
                   text-white font-medium rounded-lg shadow-lg transition-all"
        >
          + Create New Macro
        </button>
      </div>

      {/* RIGHT: Editor */}
      <div className="flex-1 bg-white/10 backdrop-blur-sm rounded-xl shadow-xl border border-white/20 overflow-hidden">
        {editingMacro ? (
          <div className="flex flex-col h-full">
            <div className="p-6 bg-gradient-to-r from-purple-500/20 to-pink-500/20 border-b border-white/10">
              <input
                type="text"
                value={editingMacro.name}
                onChange={(e) => setEditingMacro({ ...editingMacro, name: e.target.value })}
                className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white text-lg font-semibold
                         focus:outline-none focus:ring-2 focus:ring-purple-400"
                placeholder="Macro Name"
              />
              <div className="flex gap-3 mt-3">
                <select
                  value={editingMacro.type}
                  onChange={(e) => setEditingMacro({ ...editingMacro, type: e.target.value })}
                  className="px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white
                           focus:outline-none focus:ring-2 focus:ring-purple-400"
                >
                  <option value="sequence">Sequence</option>
                  <option value="hotkey">Hotkey</option>
                  <option value="text">Text</option>
                </select>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              <div className="flex justify-between items-center mb-4">
                <h4 className="text-white font-medium">Actions ({editingMacro.actions.length})</h4>
                <button
                  onClick={handleAddAction}
                  className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-sm transition-colors"
                >
                  + Add Action
                </button>
              </div>

              <div className="space-y-3">
                {editingMacro.actions.map((action, index) => (
                  <div key={index} className="bg-white/5 rounded-lg p-4 border border-white/10">
                    <div className="flex gap-3 items-start">
                      <div className="flex flex-col gap-1">
                        <button
                          onClick={() => handleMoveAction(index, 'up')}
                          disabled={index === 0}
                          className="w-8 h-8 bg-white/10 hover:bg-white/20 disabled:opacity-30 disabled:cursor-not-allowed
                                   rounded text-white text-sm transition-colors"
                        >
                          ▲
                        </button>
                        <button
                          onClick={() => handleMoveAction(index, 'down')}
                          disabled={index === editingMacro.actions.length - 1}
                          className="w-8 h-8 bg-white/10 hover:bg-white/20 disabled:opacity-30 disabled:cursor-not-allowed
                                   rounded text-white text-sm transition-colors"
                        >
                          ▼
                        </button>
                      </div>

                      <div className="flex-1 space-y-3">
                        <select
                          value={action.type}
                          onChange={(e) => handleUpdateAction(index, 'type', e.target.value)}
                          className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white
                                   focus:outline-none focus:ring-2 focus:ring-blue-400"
                        >
                          <option value="key">Key Press</option>
                          <option value="delay">Delay</option>
                          <option value="text">Type Text</option>
                        </select>

                        {action.type === 'key' && (
                          <>
                            <input
                              type="text"
                              value={action.key || ''}
                              onChange={(e) => handleUpdateAction(index, 'key', e.target.value)}
                              className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white
                                       focus:outline-none focus:ring-2 focus:ring-blue-400"
                              placeholder="Key (e.g., A, ENTER)"
                            />
                            <div className="flex gap-2">
                              {['CTRL', 'SHIFT', 'ALT', 'GUI'].map((mod) => (
                                <button
                                  key={mod}
                                  onClick={() => handleToggleModifier(index, mod)}
                                  className={`px-3 py-1 rounded-md text-sm transition-colors ${
                                    (action.modifiers || []).includes(mod)
                                      ? 'bg-blue-500 text-white'
                                      : 'bg-white/10 text-gray-300 hover:bg-white/20'
                                  }`}
                                >
                                  {mod}
                                </button>
                              ))}
                            </div>
                          </>
                        )}

                        {action.type === 'delay' && (
                          <input
                            type="number"
                            value={action.duration || 100}
                            onChange={(e) => handleUpdateAction(index, 'duration', parseInt(e.target.value))}
                            className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white
                                     focus:outline-none focus:ring-2 focus:ring-blue-400"
                            placeholder="Duration (ms)"
                          />
                        )}

                        {action.type === 'text' && (
                          <input
                            type="text"
                            value={action.text || ''}
                            onChange={(e) => handleUpdateAction(index, 'text', e.target.value)}
                            className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white
                                     focus:outline-none focus:ring-2 focus:ring-blue-400"
                            placeholder="Text to type"
                          />
                        )}
                      </div>

                      <button
                        onClick={() => handleRemoveAction(index)}
                        className="w-8 h-8 bg-red-500/20 hover:bg-red-500/30 text-red-300 rounded transition-colors"
                      >
                        ×
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-4 bg-white/5 border-t border-white/10 flex gap-3">
              <button
                onClick={handleSave}
                disabled={isSaving}
                className="flex-1 py-3 bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600
                         disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium rounded-lg shadow-lg transition-all"
              >
                {isSaving ? 'Saving...' : 'Save to Library'}
              </button>
              <button
                onClick={handleCancel}
                className="px-6 py-3 bg-white/10 hover:bg-white/20 text-white font-medium rounded-lg transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <div className="h-full flex items-center justify-center text-gray-400">
            <div className="text-center">
              <div className="text-6xl mb-4">⌨️</div>
              <p className="text-lg">Select a macro to edit</p>
              <p className="text-sm mt-2">or create a new one</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default MacrosLibrary;
