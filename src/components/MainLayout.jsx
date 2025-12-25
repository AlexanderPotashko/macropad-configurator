import React, { useState, useEffect } from 'react';
import { invoke } from '@tauri-apps/api/tauri';
import Header from './Header/Header';
import ProfileEditor from './ProfileEditor/ProfileEditor';
import MacrosLibrary from './MacrosLibrary/MacrosLibrary';
import ColorEditor from './ColorEditor/ColorEditor';
import TransferTab from './TransferTab/TransferTab';

const MainLayout = () => {
  const [activeView, setActiveView] = useState('profiles');
  const [profiles, setProfiles] = useState({});
  const [macros, setMacros] = useState({});
  const [colors, setColors] = useState(null);
  const [currentProfile, setCurrentProfile] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [loadedProfiles, loadedMacros, loadedColors] = await Promise.all([
        invoke('list_profiles'),
        invoke('list_macroses'),
        invoke('load_local_colors').catch(() => null)
      ]);
      
      console.log('Loaded profiles:', loadedProfiles);
      console.log('Loaded macros:', loadedMacros);
      console.log('Loaded colors:', loadedColors);
      
      const profilesObj = {};
      const macrosObj = {};
      
      // Add macros from library
      loadedMacros.forEach(m => {
        macrosObj[m._id] = m;
      });
      
      // Process profiles and extract their macros
      loadedProfiles.forEach(p => {
        // Extract macros from buttons and convert buttons to IDs
        const buttonsWithIds = (p.buttons || []).map(btn => {
          if (btn && btn._id) {
            // Add macro to global macros object
            macrosObj[btn._id] = btn;
            // Return just the ID for ProfileEditor
            return btn._id;
          }
          return null;
        });
        
        profilesObj[p.name] = {
          name: p.name,
          buttons: buttonsWithIds
        };
      });
      
      console.log('Profiles object:', profilesObj);
      console.log('Macros object:', macrosObj);
      
      setProfiles(profilesObj);
      setMacros(macrosObj);
      
      // Convert colors from [r, g, b] to {r, g, b} format
      if (loadedColors) {
        const convertedColors = {};
        Object.keys(loadedColors).forEach(key => {
          const colorArray = loadedColors[key];
          convertedColors[key] = {
            r: colorArray[0],
            g: colorArray[1],
            b: colorArray[2]
          };
        });
        setColors(convertedColors);
      }
      
      if (loadedProfiles.length > 0 && !currentProfile) {
        setCurrentProfile(loadedProfiles[0].name);
      }
    } catch (error) {
      console.error('Load error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleReload = () => {
    loadData();
  };

  const handleViewChange = (view) => {
    setActiveView(view);
  };

  const handleProfileChange = (profileName) => {
    setCurrentProfile(profileName);
  };

  const handleProfileUpdate = (updatedProfile) => {
    setProfiles({
      ...profiles,
      [updatedProfile.name]: updatedProfile
    });
  };

  const handleApply = async () => {
    try {
      const profile = profiles[currentProfile];
      
      // Convert button IDs back to full macro objects for saving
      const buttonsWithMacros = (profile.buttons || []).map(btnId => {
        if (btnId && macros[btnId]) {
          return macros[btnId];
        }
        return null;
      });
      
      const profileToSave = {
        name: profile.name,
        buttons: buttonsWithMacros
      };
      
      await invoke('save_profile', { profile: profileToSave });
      alert('Profile saved!');
    } catch (error) {
      console.error('Save error:', error);
      alert(`Error: ${error}`);
    }
  };

  const handleMacrosChange = (updatedMacros) => {
    setMacros(updatedMacros);
  };

  const handleColorsChange = (updatedColors) => {
    setColors(updatedColors);
  };

  const profileArray = Object.values(profiles);
  const currentProfileData = profiles[currentProfile];

  if (isLoading) {
    return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}>
      Loading...
    </div>;
  }

  return (
    <div className="app">
      <Header
        activeView={activeView}
        onViewChange={handleViewChange}
        profiles={profileArray}
        activeProfile={currentProfile}
        onProfileChange={handleProfileChange}
        onReload={handleReload}
      />
      {activeView === 'colors' ? (
        <div style={{ flex: 1, overflow: 'auto' }}>
          <ColorEditor
            colors={colors}
            onColorsChange={handleColorsChange}
          />
        </div>
      ) : activeView === 'transfer' ? (
        <div style={{ flex: 1, overflow: 'auto' }}>
          <TransferTab />
        </div>
      ) : (
        <div className="content">
          {activeView === 'profiles' && currentProfileData && (
            <ProfileEditor
              profile={currentProfileData}
              macros={macros}
              onProfileChange={handleProfileUpdate}
              onApply={handleApply}
            />
          )}
          {activeView === 'macros' && (
            <MacrosLibrary
              macros={macros}
              onMacrosChange={handleMacrosChange}
            />
          )}
        </div>
      )}
    </div>
  );
};

export default MainLayout;

