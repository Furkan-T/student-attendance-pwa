import React from 'react';
import type { TabKey } from '../types';

interface BottomNavProps {
  activeTab: TabKey;
  setActiveTab: (tab: TabKey) => void;
}

const BottomNav: React.FC<BottomNavProps> = ({ activeTab, setActiveTab }) => {
  return (
    <div className="absolute bottom-0 left-0 w-full bg-dark-950/90 backdrop-blur-xl border-t border-white/5 pb-8 pt-2 px-6 z-50 flex justify-between items-end shadow-[0_-10px_40px_rgba(0,0,0,0.5)]">
      <button onClick={() => setActiveTab('dashboard')} className="flex flex-col items-center gap-1.5 p-2 w-16 group outline-none">
        <i className={`fa-solid fa-house text-xl transition-all duration-300 ${activeTab === 'dashboard' ? 'text-primary-400 -translate-y-1' : 'text-gray-600 group-hover:text-gray-400'}`}></i>
        <span className={`text-[9px] font-bold tracking-wide transition-colors whitespace-nowrap ${activeTab === 'dashboard' ? 'text-primary-400' : 'text-gray-600'}`}>Ana Ekran</span>
      </button>
      
      <button onClick={() => setActiveTab('attendance')} className="flex flex-col items-center gap-1.5 p-2 w-16 group outline-none">
        <i className={`fa-solid fa-clipboard-list text-xl transition-all duration-300 ${activeTab === 'attendance' ? 'text-primary-400 -translate-y-1' : 'text-gray-600 group-hover:text-gray-400'}`}></i>
        <span className={`text-[9px] font-bold tracking-wide transition-colors whitespace-nowrap ${activeTab === 'attendance' ? 'text-primary-400' : 'text-gray-600'}`}>Yoklama</span>
      </button>
      
      <div className="relative w-16 flex justify-center z-50">
        <button onClick={() => setActiveTab('students')} className="absolute -top-12 w-16 h-16 rounded-full bg-gradient-to-tr from-primary-600 to-primary-400 text-dark-950 flex items-center justify-center shadow-lg shadow-primary-500/30 border-4 border-dark-950 transform transition-transform active:scale-95 outline-none">
          <i className="fa-solid fa-users text-2xl"></i>
        </button>
      </div>

      <button onClick={() => setActiveTab('records')} className="flex flex-col items-center gap-1.5 p-2 w-16 group outline-none">
        <i className={`fa-solid fa-clock-rotate-left text-xl transition-all duration-300 ${activeTab === 'records' ? 'text-primary-400 -translate-y-1' : 'text-gray-600 group-hover:text-gray-400'}`}></i>
        <span className={`text-[9px] font-bold tracking-wide transition-colors whitespace-nowrap ${activeTab === 'records' ? 'text-primary-400' : 'text-gray-600'}`}>Geçmiş</span>
      </button>
      
      <button onClick={() => setActiveTab('settings')} className="flex flex-col items-center gap-1.5 p-2 w-16 group outline-none">
        <i className={`fa-solid fa-gear text-xl transition-all duration-300 ${activeTab === 'settings' ? 'text-primary-400 -translate-y-1' : 'text-gray-600 group-hover:text-gray-400'}`}></i>
        <span className={`text-[9px] font-bold tracking-wide transition-colors whitespace-nowrap ${activeTab === 'settings' ? 'text-primary-400' : 'text-gray-600'}`}>Ayarlar</span>
      </button>
    </div>
  );
};

export default BottomNav;