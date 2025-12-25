import { useState, useEffect } from 'react';

const ColorEditor = ({ colors: initialColors, onColorsChange, isDirty, setIsDirty }) => {
  const [colors, setColors] = useState(initialColors || {
    default: { r: 255, g: 255, b: 255 },
    pressed: { r: 0, g: 255, b: 0 },
    holding: { r: 255, g: 165, b: 0 }
  });

  useEffect(() => {
    if (initialColors) {
      setColors(initialColors);
    }
  }, [initialColors]);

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
    onColorsChange(newColors);
    setIsDirty(true);
  };

  const handleApply = () => {
    onColorsChange(colors);
    setIsDirty(false);
  };

  const colorStates = [
    { key: 'default', label: 'Default', description: 'Button idle state' },
    { key: 'pressed', label: 'Pressed', description: 'Single press' },
    { key: 'holding', label: 'Holding', description: 'Long press' }
  ];

  return (
    <div className="flex gap-6 h-full">
      {/* LEFT: Color Table */}
      <div className="flex-1">
        <div className="bg-white/10 backdrop-blur-sm rounded-xl shadow-xl border border-white/20 overflow-hidden">
          <div className="p-4 bg-gradient-to-r from-pink-500/20 to-purple-500/20 border-b border-white/10">
            <h3 className="text-lg font-semibold text-white">LED Colors</h3>
            <p className="text-sm text-gray-300 mt-1">Configure RGB values for button states</p>
          </div>

          <div className="p-6">
            <table className="w-full">
              <thead>
                <tr className="text-left text-xs text-gray-400 uppercase tracking-wider border-b border-white/10">
                  <th className="pb-3 font-medium">State</th>
                  <th className="pb-3 font-medium text-center">Preview</th>
                  <th className="pb-3 font-medium text-center">Red</th>
                  <th className="pb-3 font-medium text-center">Green</th>
                  <th className="pb-3 font-medium text-center">Blue</th>
                  <th className="pb-3 font-medium">Hex</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {colorStates.map(({ key, label, description }) => {
                  const color = colors[key];
                  const hex = `#${color.r.toString(16).padStart(2, '0')}${color.g.toString(16).padStart(2, '0')}${color.b.toString(16).padStart(2, '0')}`;
                  
                  return (
                    <tr key={key} className="group">
                      <td className="py-4">
                        <div>
                          <div className="text-white font-medium">{label}</div>
                          <div className="text-xs text-gray-400 mt-0.5">{description}</div>
                        </div>
                      </td>
                      <td className="py-4">
                        <div className="flex justify-center">
                          <div
                            className="w-12 h-12 rounded-lg shadow-lg border-2 border-white/20"
                            style={{ backgroundColor: hex }}
                          />
                        </div>
                      </td>
                      <td className="py-4">
                        <div className="flex justify-center">
                          <input
                            type="number"
                            min="0"
                            max="255"
                            value={color.r}
                            onChange={(e) => handleColorChange(key, 'r', e.target.value)}
                            className="w-20 px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white text-center
                                     focus:outline-none focus:ring-2 focus:ring-red-400 transition-all"
                          />
                        </div>
                      </td>
                      <td className="py-4">
                        <div className="flex justify-center">
                          <input
                            type="number"
                            min="0"
                            max="255"
                            value={color.g}
                            onChange={(e) => handleColorChange(key, 'g', e.target.value)}
                            className="w-20 px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white text-center
                                     focus:outline-none focus:ring-2 focus:ring-green-400 transition-all"
                          />
                        </div>
                      </td>
                      <td className="py-4">
                        <div className="flex justify-center">
                          <input
                            type="number"
                            min="0"
                            max="255"
                            value={color.b}
                            onChange={(e) => handleColorChange(key, 'b', e.target.value)}
                            className="w-20 px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white text-center
                                     focus:outline-none focus:ring-2 focus:ring-blue-400 transition-all"
                          />
                        </div>
                      </td>
                      <td className="py-4">
                        <code className="text-gray-300 font-mono text-sm">{hex.toUpperCase()}</code>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="p-4 bg-white/5 border-t border-white/10">
            <button
              onClick={handleApply}
              disabled={!isDirty}
              className="w-full py-3 bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600
                       disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium rounded-lg shadow-lg transition-all"
            >
              Apply Color Changes
            </button>
          </div>
        </div>
      </div>

      {/* RIGHT: Preview Panel */}
      <div className="w-80">
        <div className="bg-white/10 backdrop-blur-sm rounded-xl shadow-xl border border-white/20 overflow-hidden">
          <div className="p-4 bg-gradient-to-r from-purple-500/20 to-pink-500/20 border-b border-white/10">
            <h3 className="text-lg font-semibold text-white">Live Preview</h3>
            <p className="text-sm text-gray-300 mt-1">3×4 Button Grid</p>
          </div>

          <div className="p-6">
            <div className="grid grid-cols-3 gap-3">
              {Array.from({ length: 12 }, (_, i) => {
                // Rotate through states for preview
                const stateIndex = i % 3;
                const stateKey = colorStates[stateIndex].key;
                const color = colors[stateKey];
                const hex = `#${color.r.toString(16).padStart(2, '0')}${color.g.toString(16).padStart(2, '0')}${color.b.toString(16).padStart(2, '0')}`;
                
                return (
                  <div
                    key={i}
                    className="aspect-square rounded-xl shadow-lg border-2 border-white/20 flex items-center justify-center relative overflow-hidden"
                    style={{ backgroundColor: hex }}
                  >
                    <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent" />
                    <span className="relative text-white/80 font-bold text-lg">{i + 1}</span>
                  </div>
                );
              })}
            </div>

            <div className="mt-6 space-y-2">
              {colorStates.map(({ key, label }) => {
                const color = colors[key];
                const hex = `#${color.r.toString(16).padStart(2, '0')}${color.g.toString(16).padStart(2, '0')}${color.b.toString(16).padStart(2, '0')}`;
                
                return (
                  <div key={key} className="flex items-center gap-3 text-sm">
                    <div
                      className="w-6 h-6 rounded border-2 border-white/20"
                      style={{ backgroundColor: hex }}
                    />
                    <span className="text-gray-300">{label}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="mt-4 bg-blue-500/10 border border-blue-500/20 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <div className="text-blue-400 text-xl">💡</div>
            <div className="text-sm text-blue-200">
              <p className="font-medium mb-1">RGB Range</p>
              <p className="text-blue-300/80">Each color component accepts values from 0 to 255</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ColorEditor;
