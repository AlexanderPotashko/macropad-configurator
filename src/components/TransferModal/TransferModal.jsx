import React, { useState, useEffect } from 'react';
import { invoke } from '@tauri-apps/api/tauri';
import { open } from '@tauri-apps/api/dialog';
import Button from '../common/Button/Button';
import './TransferModal.css';

const TransferModal = ({ isOpen, onClose, currentProfile }) => {
  const [devices, setDevices] = useState([]);
  const [selectedDevice, setSelectedDevice] = useState(null);
  const [customPath, setCustomPath] = useState('');
  const [isTransferring, setIsTransferring] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState(''); // 'success' or 'error'

  useEffect(() => {
    if (isOpen) {
      findDevices();
    }
  }, [isOpen]);

  const findDevices = async () => {
    try {
      const foundDevices = await invoke('find_macropad_devices');
      setDevices(foundDevices);
      if (foundDevices.length > 0) {
        setSelectedDevice(foundDevices[0].path);
      }
    } catch (error) {
      console.error('Error finding devices:', error);
      setMessage('Failed to scan for devices: ' + error);
      setMessageType('error');
    }
  };

  const handleBrowse = async () => {
    try {
      const selected = await open({
        directory: true,
        multiple: false,
        title: 'Select MacroPad Device Folder'
      });
      
      if (selected) {
        setCustomPath(selected);
        setSelectedDevice(selected);
      }
    } catch (error) {
      console.error('Error selecting folder:', error);
    }
  };

  const handleTransfer = async () => {
    if (!selectedDevice) {
      setMessage('Please select a device');
      setMessageType('error');
      return;
    }

    setIsTransferring(true);
    setMessage('');

    try {
      const result = await invoke('transfer_to_device', {
        devicePath: selectedDevice
      });
      
      setMessage(result);
      setMessageType('success');
      
      setTimeout(() => {
        onClose();
      }, 2000);
    } catch (error) {
      console.error('Transfer error:', error);
      setMessage('Transfer failed: ' + error);
      setMessageType('error');
    } finally {
      setIsTransferring(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content transfer-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Transfer to Device</h2>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>

        <div className="modal-body">
          <div className="transfer-info">
            <p className="transfer-note">
              This will copy all profiles, current_profile.txt, and button_colors.json to the device
            </p>
          </div>

          {devices.length > 0 ? (
            <div className="device-selection">
              <h3>Detected Devices:</h3>
              {devices.map((device) => (
                <label key={device.path} className="device-option">
                  <input
                    type="radio"
                    name="device"
                    value={device.path}
                    checked={selectedDevice === device.path}
                    onChange={(e) => setSelectedDevice(e.target.value)}
                  />
                  <span className="device-info">
                    <strong>{device.drive_letter}:\</strong> 
                    {device.has_code_py && <span className="device-badge">✓ code.py found</span>}
                  </span>
                </label>
              ))}
            </div>
          ) : (
            <div className="no-devices">
              <p>⚠️ No MacroPad devices detected automatically</p>
            </div>
          )}

          <div className="custom-path">
            <h3>Or select manually:</h3>
            <div className="path-input-group">
              <input
                type="text"
                value={customPath}
                onChange={(e) => {
                  setCustomPath(e.target.value);
                  setSelectedDevice(e.target.value);
                }}
                placeholder="E:\ or custom path"
              />
              <Button onClick={handleBrowse}>Browse...</Button>
            </div>
          </div>

          {message && (
            <div className={`transfer-message ${messageType}`}>
              {message}
            </div>
          )}
        </div>

        <div className="modal-footer">
          <Button onClick={onClose} disabled={isTransferring}>
            Cancel
          </Button>
          <Button 
            onClick={handleTransfer} 
            disabled={!selectedDevice || isTransferring}
            primary
          >
            {isTransferring ? 'Transferring...' : 'Transfer'}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default TransferModal;
