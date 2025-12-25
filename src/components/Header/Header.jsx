import React from 'react';
import Button from '../common/Button/Button';
import './Header.css';

const Header = ({ 
  activeView, 
  onViewChange, 
  profiles, 
  activeProfile, 
  onProfileChange, 
  onReload
}) => {
  return (
    <div className="header">
      <div className="header-tabs">
        <button
          className={`header-tab ${activeView === 'profiles' ? 'active' : ''}`}
          onClick={() => onViewChange('profiles')}
        >
          Profiles
        </button>
        <button
          className={`header-tab ${activeView === 'macros' ? 'active' : ''}`}
          onClick={() => onViewChange('macros')}
        >
          Macros
        </button>
        <button
          className={`header-tab ${activeView === 'colors' ? 'active' : ''}`}
          onClick={() => onViewChange('colors')}
        >
          Colors
        </button>
        <button
          className={`header-tab ${activeView === 'transfer' ? 'active' : ''}`}
          onClick={() => onViewChange('transfer')}
        >
          Transfer
        </button>
      </div>
      
      <div className="header-spacer"></div>
      
      {activeView === 'profiles' && profiles.length > 0 && (
        <div className="header-profile-selector">
          <label>Profile:</label>
          <select 
            value={activeProfile} 
            onChange={(e) => onProfileChange(e.target.value)}
          >
            {profiles.map((profile) => (
              <option key={profile.name} value={profile.name}>
                {profile.name}
              </option>
            ))}
          </select>
        </div>
      )}
      
      <div className="header-actions">
        <Button icon onClick={onReload} title="Reload">
          ⟳
        </Button>
      </div>
    </div>
  );
};

export default Header;
