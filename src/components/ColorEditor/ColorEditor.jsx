import React, { useState } from 'react';
import { invoke } from '@tauri-apps/api/tauri';
import Button from '../common/Button/Button';
import './ColorEditor.css';

const ColorEditor = ({ colors: initialColors, onColorsChange }) => {
  const [colors, setColors] = useState(initialColors || {
    ready: { r: 0, g: 80, b: 0 },
    active: { r: 60, g: 30, b: 0 },
    loop: { r: 0, g: 0, b: 80 },
    wait: { r: 80, g: 80, b: 0 },
    queued: { r: 60, g: 0, b: 60 },
    executing: { r: 0, g: 60, b: 60 },
    no_macro: { r: 20, g: 20, b: 20 },
    error: { r: 255, g: 0, b: 0 }
  });

  const colorStates = [
    { key: 'ready', label: 'Ready', description: 'Macro configured but not active' },
    { key: 'active', label: 'Active', description: 'Macro is executing' },
    { key: 'loop', label: 'Loop', description: 'Loop macro is running' },
    { key: 'wait', label: 'Wait', description: 'Macro in wait state' },
    { key: 'queued', label: 'Queued', description: 'Waiting in queue' },
    { key: 'executing', label: 'Executing', description: 'Currently executing' },
    { key: 'no_macro', label: 'No Macro', description: 'No macro configured' },
    { key: 'error', label: 'Error', description: 'Error state' }
  ];

  const handleColorChange = (state, component, value) => {
    const numValue = Math.max(0, Math.min(255, parseInt(value) || 0));
    const newColors = {
      ...colors,
      [state]: {
        ...colors[state],
        [component]: numValue
      }
    };
    setColors(newColors);
  };

  const handleApply = async () => {
    try {
      // Convert {r, g, b} format to [r, g, b] format for Rust
      const convertedColors = {
        ready: [colors.ready.r, colors.ready.g, colors.ready.b],
        active: [colors.active.r, colors.active.g, colors.active.b],
        loop: [colors.loop.r, colors.loop.g, colors.loop.b],
        wait: [colors.wait.r, colors.wait.g, colors.wait.b],
        queued: [colors.queued.r, colors.queued.g, colors.queued.b],
        executing: [colors.executing.r, colors.executing.g, colors.executing.b],
        no_macro: [colors.no_macro.r, colors.no_macro.g, colors.no_macro.b],
        error: [colors.error.r, colors.error.g, colors.error.b]
      };

      // Save locally to data/button_colors.json
      await invoke('save_local_colors', { config: convertedColors });

      // Try to save to device (if connected)
      try {
        const device = await invoke('detect_macropad');
        if (device && device.connected) {
          await invoke('save_colors', {
            devicePath: device.path,
            config: convertedColors
          });
          alert('Colors saved locally and to device!');
        } else {
          alert('Colors saved locally. Connect MacroPad to apply to device.');
        }
      } catch (deviceError) {
        console.warn('Device save failed:', deviceError);
        alert('Colors saved locally. Device not detected.');
      }

      // Update parent state
      onColorsChange(colors);
    } catch (error) {
      console.error('Failed to save colors:', error);
      alert(`Error saving colors: ${error}`);
    }
  };

  const toHex = (color) => {
    return `#${color.r.toString(16).padStart(2, '0')}${color.g.toString(16).padStart(2, '0')}${color.b.toString(16).padStart(2, '0')}`;
  };

  return (
    <div className="section-left colors-section" style={{ maxWidth: '800px', margin: '0 auto' }}>
      <div style={{ marginBottom: '16px' }}>
        <h2 style={{ marginBottom: '8px' }}>LED Colors</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>
          Configure RGB values for button states
        </p>
      </div>

      <div style={{ marginBottom: '16px' }}>
        {colorStates.map(({ key, label, description }) => {
          const color = colors[key];
          const hex = toHex(color);

          return (
            <div
              key={key}
              style={{
                padding: '12px',
                background: 'var(--bg-secondary)',
                border: '1px solid var(--border-color)',
                borderRadius: '6px',
                marginBottom: '8px'
              }}
            >
              <div style={{ 
                display: 'flex', 
                alignItems: 'center', 
                gap: '12px',
                marginBottom: '8px'
              }}>
                <div
                  style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '6px',
                    backgroundColor: hex,
                    border: '2px solid var(--border-color)',
                    flexShrink: 0
                  }}
                />
                <div style={{ flex: 1 }}>
                  <div style={{ color: 'var(--text-primary)', fontWeight: '500', marginBottom: '2px' }}>
                    {label}
                  </div>
                  <div style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>
                    {description}
                  </div>
                </div>
                <code style={{ color: 'var(--text-muted)', fontSize: '12px' }}>
                  {hex.toUpperCase()}
                </code>
              </div>

              <div style={{ display: 'flex', gap: '8px' }}>
                <div style={{ flex: 1 }}>
                  <label style={{ display: 'block', color: 'var(--text-secondary)', fontSize: '12px', marginBottom: '4px' }}>
                    R
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="255"
                    value={color.r}
                    onChange={(e) => handleColorChange(key, 'r', e.target.value)}
                    style={{ width: '100%' }}
                  />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ display: 'block', color: 'var(--text-secondary)', fontSize: '12px', marginBottom: '4px' }}>
                    G
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="255"
                    value={color.g}
                    onChange={(e) => handleColorChange(key, 'g', e.target.value)}
                    style={{ width: '100%' }}
                  />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ display: 'block', color: 'var(--text-secondary)', fontSize: '12px', marginBottom: '4px' }}>
                    B
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="255"
                    value={color.b}
                    onChange={(e) => handleColorChange(key, 'b', e.target.value)}
                    style={{ width: '100%' }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <Button variant="primary" onClick={handleApply} style={{ width: '100%' }}>
        Apply Colors
      </Button>
    </div>
  );
};

export default ColorEditor;
