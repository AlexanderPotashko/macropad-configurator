import React, { useState, useEffect } from 'react';
import { invoke } from '@tauri-apps/api/tauri';
import './TransferTab.css';

const TransferTab = () => {
  const [deviceStatus, setDeviceStatus] = useState({ connected: false, path: null, profile_name: null });
  const [pythonMessage, setPythonMessage] = useState(null);
  const [dataMessage, setDataMessage] = useState(null);
  const [loading, setLoading] = useState({ python: false, data: false });

  const pythonFiles = [
    'code.py',
    'profile_manager.py',
    'color_manager.py',
    'display_manager.py',
    'key_mapping.py',
    'logger.py',
    'macro_engine.py',
    'macro_parser.py',
  ];

  const dataFiles = [
    'data/button_colors.json',
    'data/current_profile.txt',
    'data/profiles/*.json',
  ];

  useEffect(() => {
    checkDevice();
    const interval = setInterval(checkDevice, 2000);
    return () => clearInterval(interval);
  }, []);

  const checkDevice = async () => {
    try {
      const status = await invoke('detect_macropad');
      setDeviceStatus(status);
    } catch (error) {
      setDeviceStatus({ connected: false, path: null, profile_name: null });
    }
  };

  const handleTransferPython = async () => {
    if (!deviceStatus.connected) return;
    
    setLoading({ ...loading, python: true });
    setPythonMessage(null);
    
    try {
      const result = await invoke('transfer_python_files', { 
        devicePath: deviceStatus.path 
      });
      setPythonMessage({ type: 'success', text: result });
    } catch (error) {
      setPythonMessage({ type: 'error', text: error });
    } finally {
      setLoading({ ...loading, python: false });
    }
  };

  const handleTransferData = async () => {
    if (!deviceStatus.connected) return;
    
    setLoading({ ...loading, data: true });
    setDataMessage(null);
    
    try {
      const result = await invoke('transfer_data_files', { 
        devicePath: deviceStatus.path 
      });
      setDataMessage({ type: 'success', text: result });
    } catch (error) {
      setDataMessage({ type: 'error', text: error });
    } finally {
      setLoading({ ...loading, data: false });
    }
  };

  return (
    <div className="transfer-tab">
      <div className="device-status">
        <div className={`status-indicator ${deviceStatus.connected ? 'connected' : 'disconnected'}`}></div>
        <div className="device-info">
          <div className="label">Device Status</div>
          <div className="value">
            {deviceStatus.connected 
              ? `Connected: ${deviceStatus.path}${deviceStatus.profile_name ? ` (${deviceStatus.profile_name})` : ''}`
              : 'Disconnected - Please connect MacroPad'}
          </div>
        </div>
      </div>

      <div className="transfer-section">
        <h2>🐍 Transfer Python Code</h2>
        <p>Copy Python program files (.py) to the device. This updates the MacroPad firmware logic.</p>
        
        <div className="file-list">
          <strong>Files to transfer:</strong>
          <ul>
            {pythonFiles.map(file => <li key={file}>{file}</li>)}
          </ul>
        </div>

        <button 
          className="transfer-button" 
          onClick={handleTransferPython}
          disabled={!deviceStatus.connected || loading.python}
        >
          {loading.python ? 'Transferring...' : 'Transfer Python Files'}
        </button>

        {pythonMessage && (
          <div className={`transfer-message ${pythonMessage.type}`}>
            {pythonMessage.text}
          </div>
        )}
      </div>

      <div className="transfer-section">
        <h2>📁 Transfer Data Files</h2>
        <p>Copy profiles, settings, and colors to the device. This updates your macro configurations.</p>
        
        <div className="file-list">
          <strong>Files to transfer:</strong>
          <ul>
            {dataFiles.map(file => <li key={file}>{file}</li>)}
          </ul>
        </div>

        <button 
          className="transfer-button" 
          onClick={handleTransferData}
          disabled={!deviceStatus.connected || loading.data}
        >
          {loading.data ? 'Transferring...' : 'Transfer Data Files'}
        </button>

        {dataMessage && (
          <div className={`transfer-message ${dataMessage.type}`}>
            {dataMessage.text}
          </div>
        )}
      </div>
    </div>
  );
};

export default TransferTab;
