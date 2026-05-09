// أضف هذا المكون frontend/src/components/Settings.jsx
import React, { useState, useEffect } from 'react';

function Settings({ user }) {
  const [settings, setSettings] = useState({
    lowStockThreshold: 5,
    currency: 'DH',
    notifications: true,
    language: 'ar'
  });
  
  const [loading, setLoading] = useState(false);
  
  useEffect(() => {
    const savedSettings = localStorage.getItem('app_settings');
    if (savedSettings) {
      setSettings(JSON.parse(savedSettings));
    }
  }, []);
  
  const saveSettings = () => {
    setLoading(true);
    localStorage.setItem('app_settings', JSON.stringify(settings));
    setTimeout(() => {
      setLoading(false);
      alert('تم حفظ الإعدادات بنجاح!');
    }, 500);
  };
  
  return (
    <div className="settings-container">
      <h2>⚙️ الإعدادات</h2>
      
      <div className="settings-card">
        <div className="setting-group">
          <label>حد التنبيه للمخزون المنخفض</label>
          <div className="setting-control">
            <input
              type="number"
              value={settings.lowStockThreshold}
              onChange={(e) => setSettings({...settings, lowStockThreshold: Number(e.target.value)})}
              className="setting-input"
            />
            <span>قطع</span>
          </div>
          <p className="setting-desc">عند وصول المخزون لهذا الرقم، يظهر تنبيه أحمر</p>
        </div>
        
        <div className="setting-group">
          <label>عملة المتجر</label>
          <select
            value={settings.currency}
            onChange={(e) => setSettings({...settings, currency: e.target.value})}
            className="setting-select"
          >
            <option value="DH">درهم مغربي (DH)</option>
            <option value="$">دولار أمريكي ($)</option>
            <option value="€">يورو (€)</option>
          </select>
        </div>
        
        <div className="setting-group">
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={settings.notifications}
              onChange={(e) => setSettings({...settings, notifications: e.target.checked})}
            />
            تفعيل الإشعارات عند انخفاض المخزون
          </label>
        </div>
        
        <button onClick={saveSettings} className="btn-save" disabled={loading}>
          {loading ? 'جاري الحفظ...' : '💾 حفظ الإعدادات'}
        </button>
      </div>
      
      <div className="info-card">
        <h3>ℹ️ معلومات الحساب</h3>
        <p><strong>اسم المستخدم:</strong> {user?.username}</p>
        <p><strong>البريد الإلكتروني:</strong> {user?.email}</p>
        <p><strong>نوع الحساب:</strong> {user?.role === 'admin' ? 'مدير' : user?.role === 'employee' ? 'موظف' : 'عميل'}</p>
      </div>
    </div>
  );
}

export default Settings;