import React, { useState, useEffect } from 'react';

function Settings({ user, settings, setSettings }) {
  const [localSettings, setLocalSettings] = useState(settings);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLocalSettings(settings);
  }, [settings]);

  const saveSettings = () => {
    setLoading(true);
    localStorage.setItem('app_settings', JSON.stringify(localSettings));
    setSettings(localSettings);
    setTimeout(() => {
      setLoading(false);
      alert('✅ Settings saved successfully!');
    }, 500);
  };

  return (
    <div className="settings-container">
      <h2>⚙️ Settings</h2>
      
      <div className="settings-card">
        <div className="setting-group">
          <label>Low Stock Alert Threshold</label>
          <div className="setting-control">
            <input
              type="number"
              value={localSettings.lowStockThreshold}
              onChange={(e) => setLocalSettings({...localSettings, lowStockThreshold: Number(e.target.value)})}
              className="setting-input"
            />
            <span>units</span>
          </div>
          <p className="setting-desc">When stock reaches this number, a red alert will appear</p>
        </div>
        
        <div className="setting-group">
          <label>Store Currency</label>
          <select
            value={localSettings.currency}
            onChange={(e) => setLocalSettings({...localSettings, currency: e.target.value})}
            className="setting-select"
          >
            <option value="DH">Moroccan Dirham (DH)</option>
            <option value="$">US Dollar ($)</option>
            <option value="€">Euro (€)</option>
          </select>
        </div>
        
        <div className="setting-group">
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={localSettings.notifications}
              onChange={(e) => setLocalSettings({...localSettings, notifications: e.target.checked})}
            />
            Enable low stock notifications
          </label>
        </div>
        
        <button onClick={saveSettings} className="btn-save" disabled={loading}>
          {loading ? 'Saving...' : '💾 Save Settings'}
        </button>
      </div>
      
      <div className="info-card">
        <h3>ℹ️ Account Information</h3>
        <p><strong>Username:</strong> {user?.username}</p>
        <p><strong>Email:</strong> {user?.email}</p>
        <p><strong>Account Type:</strong> {user?.role === 'admin' ? '👑 Admin' : user?.role === 'employee' ? '👔 Employee' : '🛒 Customer'}</p>
      </div>
    </div>
  );
}

export default Settings;