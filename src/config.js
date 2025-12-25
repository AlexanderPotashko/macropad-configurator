// Storage configuration for dev/prod environments

const isDev = import.meta.env.DEV;

export const storageConfig = {
  mode: isDev ? 'local' : 'device',
  paths: {
    local: './data',
    device: null  // Auto-detected at runtime
  }
};

export async function getDataPath() {
  if (storageConfig.mode === 'local') {
    console.log('[Config] Dev mode: using local data');
    return storageConfig.paths.local;
  }
  
  try {
    const devicePath = await window.__TAURI__.invoke('get_device_data_path');
    console.log('[Config] Prod mode: device at', devicePath);
    return devicePath;
  } catch (error) {
    console.error('[Config] Device not found:', error);
    throw new Error('MacroPad not found. Please connect device.');
  }
}

export async function getProfilesPath() {
  const dataPath = await getDataPath();
  return `${dataPath}/profiles`;
}

export default storageConfig;
