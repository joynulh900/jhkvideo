import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Film, Search, Lock, Heart, Trash2, Plus, Languages, 
  Video, Info, LogOut, Settings, Trash, Shield, FileVideo, 
  HardDrive, Menu, X, Play, Clock, Inbox, AlertOctagon, HelpCircle
} from 'lucide-react';

import { VideoItem, Category, Settings as AppSettings } from './types';
import { getAllVideos, saveVideo, deleteVideoFromDb, getAppSettings, saveAppSettings, requestPersistentStorage } from './utils/db';
import { translations } from './utils/translations';

// Components
import LockScreen from './components/LockScreen';
import AddVideoModal from './components/AddVideoModal';
import VideoPlayer from './components/VideoPlayer';

// Default playlists / categories
const DEFAULT_CATEGORIES: Category[] = [
  { id: 'personal', name: 'Personal', nameBn: 'ব্যক্তিগত', color: 'bg-purple-500' },
  { id: 'family', name: 'Family', nameBn: 'পরিবার', color: 'bg-pink-500' },
  { id: 'travel', name: 'Travel', nameBn: 'ভ্রমণ', color: 'bg-emerald-500' },
  { id: 'friends', name: 'Friends', nameBn: 'বন্ধু', color: 'bg-blue-500' },
  { id: 'others', name: 'Others', nameBn: 'অন্যান্য', color: 'bg-amber-500' },
];

export default function App() {
  // App-wide configuration
  const [lang, setLang] = useState<'en' | 'bn'>('bn'); // default to bn since user requested in bn
  const t = translations[lang];

  // Database states
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  
  // App UI states
  const [isDbLoading, setIsDbLoading] = useState(true);
  const [isLocked, setIsLocked] = useState(true);
  
  // Filter and search states
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [showOnlyFavorites, setShowOnlyFavorites] = useState(false);

  // Modals / active viewing items
  const [activePlayingVideo, setActivePlayingVideo] = useState<VideoItem | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [videoToDelete, setVideoToDelete] = useState<VideoItem | null>(null);

  // Sidebar mobile toggle
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // Settings modification fields
  const [currentPinInput, setCurrentPinInput] = useState('');
  const [newPinInput, setNewPinInput] = useState('');
  const [settingsError, setSettingsError] = useState<string | null>(null);
  const [settingsSuccess, setSettingsSuccess] = useState<string | null>(null);
  const [factoryResetConfirm, setFactoryResetConfirm] = useState('');

  // Load Initial Database configuration
  const loadDatabase = async () => {
    try {
      setIsDbLoading(true);
      
      // Request device persistence so browser doesn't prune data on low-space events
      await requestPersistentStorage();
      
      const savedSettings = await getAppSettings();
      setSettings(savedSettings);

      // If passcode is not set, we force setup, which translates to isLocked is true,
      // and LockScreen component handles setup mode.
      if (savedSettings && savedSettings.isLockEnabled) {
        setIsLocked(true);
      } else {
        // No security set yet, force setup
        setIsLocked(true);
      }

      const savedVideos = await getAllVideos();
      setVideos(savedVideos);
    } catch (err) {
      console.error('Error loading database', err);
    } finally {
      setIsDbLoading(false);
    }
  };

  useEffect(() => {
    loadDatabase();
  }, []);

  // Sync settings when they are updated in lock screen
  const handleSettingsSaved = (newSettings: AppSettings) => {
    setSettings(newSettings);
  };

  // Video operations
  const handleSaveVideo = async (newVideo: VideoItem) => {
    await saveVideo(newVideo);
    
    // Revoke previous URLs to avoid leak
    videos.forEach(v => {
      if (v.type === 'file' && v.source && v.source.startsWith('blob:')) {
        URL.revokeObjectURL(v.source);
      }
    });

    const refreshedVideos = await getAllVideos();
    setVideos(refreshedVideos);
    setIsAddModalOpen(false);
  };

  const handleDeleteVideo = async (id: string) => {
    // Revoke URL if exists
    const target = videos.find(v => v.id === id);
    if (target && target.type === 'file' && target.source) {
      URL.revokeObjectURL(target.source);
    }

    await deleteVideoFromDb(id);
    const refreshedVideos = await getAllVideos();
    setVideos(refreshedVideos);
    setVideoToDelete(null);
  };

  const handleToggleFavorite = async (event: React.MouseEvent, video: VideoItem) => {
    event.stopPropagation(); // prevent playing video when clicking star
    
    const updated: VideoItem = {
      ...video,
      isFavorite: !video.isFavorite
    };

    await saveVideo(updated);
    
    // Quick local state update to prevent flashing entire list reload
    setVideos(prev => prev.map(v => v.id === video.id ? updated : v));
  };

  // Lock Vault
  const handleLockVault = () => {
    setIsLocked(true);
    setActivePlayingVideo(null);
    setIsAddModalOpen(false);
    setIsSettingsOpen(false);
  };

  // Update Passcode settings
  const handleUpdatePasscode = async (e: React.FormEvent) => {
    e.preventDefault();
    setSettingsError(null);
    setSettingsSuccess(null);

    if (!settings) return;

    if (currentPinInput !== settings.passcode) {
      setSettingsError(lang === 'bn' ? 'বর্তমান পিনটি সঠিক নয়।' : 'Current PIN is incorrect.');
      return;
    }

    if (newPinInput.length !== 4 || isNaN(Number(newPinInput))) {
      setSettingsError(lang === 'bn' ? 'নতুন পিন অবশ্যই ৪ ডিজিটের সংখ্যা হতে হবে।' : 'New PIN must be exactly 4 digits.');
      return;
    }

    const updatedSettings: AppSettings = {
      ...settings,
      passcode: newPinInput,
    };

    try {
      await saveAppSettings(updatedSettings);
      setSettings(updatedSettings);
      setSettingsSuccess(lang === 'bn' ? 'পিন সফলভাবে আপডেট করা হয়েছে!' : 'PIN updated successfully!');
      setCurrentPinInput('');
      setNewPinInput('');
    } catch (err) {
      setSettingsError(lang === 'bn' ? 'সংরক্ষণ ব্যর্থ হয়েছে।' : 'Failed to save updated settings.');
    }
  };

  // Factory Reset Database
  const handleFactoryReset = () => {
    if (factoryResetConfirm !== 'DELETE') {
      alert(lang === 'bn' ? "বাছাই শব্দ 'DELETE' লিখুন।" : "Please type 'DELETE' precisely to reset.");
      return;
    }

    // Clear IndexedDB completely
    const req = indexedDB.deleteDatabase('PrivateVideoVaultDB');
    req.onsuccess = () => {
      // Clear localStorage if any and reload
      localStorage.clear();
      alert(t.resetVaultSuccess);
      window.location.reload();
    };
    req.onerror = () => {
      alert(lang === 'bn' ? 'মুছে ফেলা ব্যর্থ হয়েছে।' : 'Purge transaction aborted.');
    };
  };

  // Filter videos using search and categories
  const filteredVideos = useMemo(() => {
    return videos.filter((video) => {
      const matchesSearch = 
        video.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        video.description.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchesCategory = selectedCategory === 'all' || video.category === selectedCategory;
      const matchesFav = !showOnlyFavorites || video.isFavorite;

      return matchesSearch && matchesCategory && matchesFav;
    });
  }, [videos, searchQuery, selectedCategory, showOnlyFavorites]);

  // Counting videos in each category
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: videos.length, favorites: videos.filter(v => v.isFavorite).length };
    DEFAULT_CATEGORIES.forEach((cat) => {
      counts[cat.id] = videos.filter((v) => v.category === cat.id).length;
    });
    return counts;
  }, [videos]);

  // Dynamic preview handlers (playing/pausing on hover)
  const videoRefsMap = useRef<Record<string, HTMLVideoElement | null>>({});
  
  const handleMouseEnter = (id: string, type: string) => {
    if (type !== 'file') return;
    const el = videoRefsMap.current[id];
    if (el) {
    // Play soundless on hover
      el.muted = true;
      el.play().catch(() => {});
    }
  };

  const handleMouseLeave = (id: string, type: string) => {
    if (type !== 'file') return;
    const el = videoRefsMap.current[id];
    if (el) {
      el.pause();
      el.currentTime = 0; // reset to first frame
    }
  };

  // Quick helper size formats
  const formatMegaBytes = (bytes?: number): string => {
    if (!bytes) return '';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  if (isDbLoading) {
    return (
      <div id="loading" className="min-h-screen bg-slate-950 flex flex-col items-center justify-center space-y-4">
        <div className="w-10 h-10 border-4 border-emerald-500/10 border-t-emerald-400 rounded-full animate-spin" />
        <span className="text-xs font-mono text-slate-500 uppercase tracking-widest">LOADING PRIVATE_DATA...</span>
      </div>
    );
  }

  if (isLocked) {
    return (
      <LockScreen
        settings={settings}
        onUnlock={() => setIsLocked(false)}
        onSettingsSaved={handleSettingsSaved}
        lang={lang}
        setLang={setLang}
      />
    );
  }

  return (
    <div id="app-root-container" className="min-h-screen bg-slate-950 text-slate-100 flex flex-col selection:bg-emerald-500 selection:text-black">
      
      {/* Primary Top Header Navigation Bar */}
      <header className="sticky top-0 z-30 bg-slate-900/90 backdrop-blur-md border-b border-slate-900 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          {/* Mobile hamburger menu toggle */}
          <button
            onClick={() => setIsMobileSidebarOpen(!isMobileSidebarOpen)}
            className="p-1.5 hover:bg-slate-800 text-slate-400 hover:text-white rounded-lg lg:hidden transition-all cursor-pointer"
          >
            {isMobileSidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>

          <div className="flex items-center gap-2">
            <div className="bg-emerald-500 text-black p-2 rounded-xl shadow-lg shadow-emerald-500/10">
              <Film size={20} className="animate-pulse" />
            </div>
            <div>
              <h1 className="text-base font-sans font-extrabold tracking-tight text-slate-50">
                {t.appTitle}
              </h1>
              <p className="text-[10px] text-emerald-400 font-mono hidden md:block">
                SECURE_ENCRYPTED_VAULT_ACTIVE
              </p>
            </div>
          </div>
        </div>

        {/* Global Toolbar and controls */}
        <div className="flex items-center gap-3">
          {/* Language toggle trigger */}
          <button
            onClick={() => setLang(lang === 'en' ? 'bn' : 'en')}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-950/80 hover:bg-slate-800 text-xs text-slate-300 font-medium rounded-xl border border-slate-850 cursor-pointer transition-all"
          >
            <Languages size={14} className="text-emerald-400 font-bold" />
            <span className="hidden sm:inline">{lang === 'en' ? 'বাংলা' : 'English'}</span>
          </button>

          {/* Settings Trigger */}
          <button
            onClick={() => setIsSettingsOpen(!isSettingsOpen)}
            className={`p-2 rounded-xl border transition-all cursor-pointer ${
              isSettingsOpen 
                ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' 
                : 'bg-slate-950/80 hover:bg-slate-800 text-slate-300 border-slate-850'
            }`}
          >
            <Settings size={16} />
          </button>

          {/* Secure Lockout toggle */}
          <button
            onClick={handleLockVault}
            className="flex items-center gap-2 bg-rose-500/10 hover:bg-rose-500/15 text-rose-400 border border-rose-500/20 px-4 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer active:scale-95 shadow-md"
          >
            <Lock size={12} />
            <span>{t.lockNow}</span>
          </button>
        </div>
      </header>

      {/* Main layout view split */}
      {activePlayingVideo ? (
        /* Render Immersive Video Player mode */
        <VideoPlayer
          video={activePlayingVideo}
          onClose={() => setActivePlayingVideo(null)}
          lang={lang}
        />
      ) : (
        /* Workspace Gallery Index Mode */
        <div className="flex-1 flex flex-col lg:grid lg:grid-cols-5 relative">
          
          {/* Sidebar drawer containing categorization lists */}
          {/* Desktop & Mobile drawer overlays */}
          <aside
            className={`fixed inset-y-0 left-0 top-[61px] bottom-0 z-25 w-64 bg-slate-950 border-r border-slate-900 p-6 flex flex-col justify-between transform transition-transform duration-200 lg:relative lg:transform-none lg:w-auto lg:col-span-1 lg:p-6 ${
              isMobileSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
            }`}
          >
            <div className="space-y-6">
              {/* Add Video Button */}
              <button
                onClick={() => {
                  setIsAddModalOpen(true);
                  setIsMobileSidebarOpen(false);
                }}
                className="w-full flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-black font-extrabold text-xs py-3.5 px-4 rounded-xl transition-all shadow-md shadow-emerald-500/5 cursor-pointer active:scale-98"
              >
                <Plus size={16} />
                <span>{t.addBtn}</span>
              </button>

              {/* Filters list tree representation */}
              <div className="space-y-3">
                <span className="text-[10px] font-extrabold text-slate-500 uppercase tracking-widest block pl-2">
                  {t.categoriesTitle}
                </span>

                <nav className="space-y-1">
                  {/* Filter: All */}
                  <button
                    onClick={() => {
                      setSelectedCategory('all');
                      setShowOnlyFavorites(false);
                      setIsMobileSidebarOpen(false);
                    }}
                    className={`w-full flex justify-between items-center text-xs font-semibold px-3.5 py-2.5 rounded-xl transition-all cursor-pointer ${
                      selectedCategory === 'all' && !showOnlyFavorites
                        ? 'bg-slate-900 text-emerald-400'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/50'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Inbox size={14} />
                      <span>{t.allVideos}</span>
                    </div>
                    <span className="font-mono text-[10px] bg-slate-955 px-2 py-0.5 rounded-md border border-slate-800">
                      {categoryCounts.all}
                    </span>
                  </button>

                  {/* Filter: Favorites */}
                  <button
                    onClick={() => {
                      setShowOnlyFavorites(true);
                      setSelectedCategory('all');
                      setIsMobileSidebarOpen(false);
                    }}
                    className={`w-full flex justify-between items-center text-xs font-semibold px-3.5 py-2.5 rounded-xl transition-all cursor-pointer ${
                      showOnlyFavorites
                        ? 'bg-slate-900 text-emerald-400'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/50'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Heart size={14} className={showOnlyFavorites ? "fill-rose-500 text-rose-500" : ""} />
                      <span>{t.favorites}</span>
                    </div>
                    <span className="font-mono text-[10px] bg-slate-955 px-2 py-0.5 rounded-md border border-slate-800">
                      {categoryCounts.favorites}
                    </span>
                  </button>

                  <div className="my-2 border-t border-slate-900/80" />

                  {/* Predefined Categories */}
                  {DEFAULT_CATEGORIES.map((cat) => {
                    const isActive = selectedCategory === cat.id && !showOnlyFavorites;
                    return (
                      <button
                        key={cat.id}
                        onClick={() => {
                          setSelectedCategory(cat.id);
                          setShowOnlyFavorites(false);
                          setIsMobileSidebarOpen(false);
                        }}
                        className={`w-full flex justify-between items-center text-xs font-semibold px-3.5 py-2.5 rounded-xl transition-all cursor-pointer ${
                          isActive
                            ? 'bg-slate-900 text-emerald-400'
                            : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/50'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className={`w-2 h-2 rounded-full ${cat.color}`} />
                          <span>{lang === 'bn' ? cat.nameBn : cat.name}</span>
                        </div>
                        <span className="font-mono text-[10px] bg-slate-955 px-2 py-0.5 rounded-md border border-slate-800">
                          {categoryCounts[cat.id] || 0}
                        </span>
                      </button>
                    );
                  })}
                </nav>
              </div>
            </div>

            {/* Offline status stamp and details */}
            <div className="pt-6 border-t border-slate-900/80 text-[11px] text-slate-500 font-mono space-y-1">
              <div className="flex items-center gap-1.5 text-emerald-500">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-[10px] uppercase font-bold tracking-wider">{lang === 'bn' ? 'অফলাইন সুরক্ষিত' : 'LOCAL PRIVATE'}</span>
              </div>
              <p className="leading-relaxed text-[10px]">
                {lang === 'bn' 
                  ? 'ভিডিওসমূহ ডিভাইস মেমোরিতে নিরাপদে রাখা হয়। ইন্টারনেটে কোথাও যায় না।' 
                  : 'Videos are safely stored inside your IndexedDB sandbox. Clean & private.'}
              </p>
            </div>
          </aside>

          {/* Main Content Area: Column span 4 */}
          <main className="lg:col-span-4 p-6 space-y-6 flex flex-col justify-start min-h-[calc(100vh-61px)]">
            
            {/* Header / Subdued Hero & Search layout */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <h2 className="text-xl font-sans font-extrabold tracking-tight text-slate-100 flex items-center gap-2">
                  <span>
                    {showOnlyFavorites 
                      ? t.favorites 
                      : selectedCategory === 'all' 
                        ? t.allVideos 
                        : (lang === 'bn' 
                          ? DEFAULT_CATEGORIES.find(c => c.id === selectedCategory)?.nameBn 
                          : DEFAULT_CATEGORIES.find(c => c.id === selectedCategory)?.name)}
                  </span>
                  <span className="text-xs text-slate-500 bg-slate-900 font-normal px-2.5 py-1 rounded-md border border-slate-850">
                    {filteredVideos.length} {lang === 'bn' ? 'টি ভিডিও' : 'videos'}
                  </span>
                </h2>
                <p className="text-xs text-slate-400 max-w-xl">
                  {t.appSubtitle}
                </p>
              </div>

              {/* Dynamic search bar */}
              <div className="relative w-full md:max-w-xs flex items-center">
                <div className="absolute left-3.5 text-slate-550">
                  <Search size={14} />
                </div>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t.searchPlaceholder}
                  className="w-full bg-slate-900 border border-slate-850 focus:border-emerald-500 focus:bg-slate-950/40 rounded-xl pl-10 pr-4 py-2 text-xs outline-none transition-all placeholder:text-slate-550"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 p-1 text-slate-500 hover:text-white text-xs"
                  >
                    ×
                  </button>
                )}
              </div>
            </div>

            {/* Configured Settings Tab panel embedded directly into layout */}
            <AnimatePresence>
              {isSettingsOpen && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden bg-slate-900/40 rounded-2xl border border-slate-850"
                >
                  <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Passcode Reset Settings */}
                    <div className="space-y-4">
                      <div className="flex items-center gap-2">
                        <Shield size={16} className="text-emerald-400" />
                        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">{lang === 'bn' ? 'সিকিউরিটি পিন আপডেট' : 'Update Security Passcode'}</h3>
                      </div>

                      <form onSubmit={handleUpdatePasscode} className="space-y-3">
                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <label className="text-[10px] text-slate-450 uppercase font-semibold">{lang === 'bn' ? 'বর্তমান পিন (PIN)' : 'Current PIN'}</label>
                            <input
                              type="password"
                              maxLength={4}
                              required
                              value={currentPinInput}
                              onChange={(e) => setCurrentPinInput(e.target.value)}
                              placeholder="••••"
                              className="w-full text-center bg-slate-950 border border-slate-850 rounded-xl py-2 text-sm font-semibold tracking-widest outline-none"
                            />
                          </div>

                          <div className="space-y-1">
                            <label className="text-[10px] text-slate-455 uppercase font-semibold">{lang === 'bn' ? 'নতুন পিন (PIN)' : 'New PIN'}</label>
                            <input
                              type="password"
                              maxLength={4}
                              required
                              value={newPinInput}
                              onChange={(e) => setNewPinInput(e.target.value)}
                              placeholder="••••"
                              className="w-full text-center bg-slate-950 border border-slate-850 rounded-xl py-2 text-sm font-semibold tracking-widest outline-none"
                            />
                          </div>
                        </div>

                        {settingsError && <p className="text-[10px] text-rose-450">{settingsError}</p>}
                        {settingsSuccess && <p className="text-[10px] text-emerald-450">{settingsSuccess}</p>}

                        <button
                          type="submit"
                          className="px-4 py-2 bg-slate-950 hover:bg-slate-800 text-slate-300 hover:text-white rounded-lg text-xs border border-slate-850 font-semibold transition-all cursor-pointer"
                        >
                          {lang === 'bn' ? 'পিন আপডেট করুন' : 'Change PIN'}
                        </button>
                      </form>
                    </div>

                    {/* Industrial PURGE and Clean reset section */}
                    <div className="space-y-4 border-t border-slate-850 md:border-t-0 md:border-l md:pl-6 pt-6 md:pt-0">
                      <div className="flex items-center gap-2">
                        <AlertOctagon size={16} className="text-rose-400 animate-spin" style={{ animationDuration: '4s' }} />
                        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">{t.resetVault}</h3>
                      </div>
                      
                      <div className="space-y-3">
                        <p className="text-[10px] text-slate-450 leading-relaxed">
                          ⚠️ {t.resetVaultConfirm}
                        </p>

                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={factoryResetConfirm}
                            onChange={(e) => setFactoryResetConfirm(e.target.value)}
                            placeholder={lang === 'bn' ? "'DELETE' লিখুন" : "Type 'DELETE'"}
                            className="bg-slate-950 border border-slate-850 focus:border-rose-500 rounded-xl px-3 py-1.5 text-xs outline-none font-mono"
                          />
                          <button
                            onClick={handleFactoryReset}
                            disabled={factoryResetConfirm !== 'DELETE'}
                            className="px-4 py-1.5 bg-rose-500/15 hover:bg-rose-500/20 text-rose-400 border border-rose-500/25 rounded-xl text-xs font-bold transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                          >
                            {lang === 'bn' ? 'সব মুছে ফেলুন' : 'Wipe Vault'}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Video inventory index grid rendering */}
            {filteredVideos.length === 0 ? (
              /* Beautiful Empty state representation */
              <div className="flex-1 flex flex-col justify-center items-center py-16 px-4 text-center space-y-5">
                <div className="p-4 bg-slate-900 border border-slate-850 rounded-full inline-flex text-slate-500 shadow-xl">
                  <Inbox size={44} className="stroke-1 text-slate-600" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-base font-sans font-bold text-slate-200">
                    {t.noVideos}
                  </h3>
                  <p className="text-xs text-slate-400 max-w-sm px-6 leading-relaxed">
                    {t.noVideosSub}
                  </p>
                </div>
                <button
                  onClick={() => setIsAddModalOpen(true)}
                  className="flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-black font-extrabold text-xs py-2.5 px-5 rounded-xl transition-all shadow-md cursor-pointer"
                >
                  <Plus size={14} />
                  <span>{t.addBtn}</span>
                </button>
              </div>
            ) : (
              /* Dynamic grid rendering blocks */
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-6">
                {filteredVideos.map((video) => {
                  const catColor = DEFAULT_CATEGORIES.find(c => c.id === video.category)?.color || 'bg-slate-500';
                  const catName = lang === 'bn' 
                    ? (DEFAULT_CATEGORIES.find(c => c.id === video.category)?.nameBn ?? t.noCategory)
                    : (DEFAULT_CATEGORIES.find(c => c.id === video.category)?.name ?? t.noCategory);

                  return (
                    <motion.div
                      key={video.id}
                      layoutId={`video-card-${video.id}`}
                      onMouseEnter={() => handleMouseEnter(video.id, video.type)}
                      onMouseLeave={() => handleMouseLeave(video.id, video.type)}
                      onClick={() => setActivePlayingVideo(video)}
                      className="bg-slate-900 border border-slate-850 hover:border-slate-800 rounded-2xl overflow-hidden shadow-md hover:shadow-xl transition-all duration-300 group cursor-pointer flex flex-col"
                    >
                      {/* Video Player/Thumbnail Box */}
                      <div className="aspect-video bg-black relative overflow-hidden flex items-center justify-center">
                        
                        {video.type === 'file' ? (
                          /* Hover Playing HTML5 native pre-viewer (Immersive & Premium!) */
                          <video
                            ref={(el) => { videoRefsMap.current[video.id] = el; }}
                            src={video.source}
                            preload="metadata"
                            muted
                            loop
                            className="w-full h-full object-cover select-none pointer-events-none"
                          />
                        ) : (
                          /* Link based static image preview representation */
                          <div className="w-full h-full relative">
                            {video.source.includes('youtube.com') || video.source.includes('youtu.be') || video.source.includes('vimeo') ? (
                              <img
                                src={
                                  video.source.includes('youtube') 
                                    ? `https://img.youtube.com/vi/${video.source.split('embed/')[1]?.split('?')[0]}/mqdefault.jpg`
                                    : `https://vumbnail.com/${video.source.split('video/')[1]?.split('?')[0]}.jpg`
                                }
                                onError={(e) => {
                                  // Fallback placeholder if thumbnail fails to load
                                  (e.target as HTMLImageElement).style.display = 'none';
                                }}
                                referrerPolicy="no-referrer"
                                alt={video.title}
                                className="w-full h-full object-cover opacity-80"
                              />
                            ) : null}
                            {/* Visual decorative graphic backup if image isn't loaded */}
                            <div className="absolute inset-0 bg-gradient-to-br from-slate-900 to-slate-950 flex items-center justify-center group-hover:scale-105 transition-transform duration-500">
                              <Play size={24} className="text-emerald-400 group-hover:scale-125 transition-all text-opacity-80" />
                            </div>
                          </div>
                        )}

                        {/* Top corner category tag indicator bubble */}
                        <div className="absolute top-3 left-3 flex gap-1.5">
                          <span className={`text-[9px] font-extrabold text-black uppercase tracking-wider px-2 py-0.5 rounded-full shadow-md ${catColor}`}>
                            {catName}
                          </span>
                        </div>

                        {/* File Format Indicator Pill */}
                        <div className="absolute top-3 right-3">
                          <span className="text-[9px] font-mono text-slate-300 bg-black/80 backdrop-blur-md px-2 py-0.5 rounded-md border border-slate-800 uppercase">
                            {video.type === 'file' ? (lang === 'bn' ? 'ফাইল' : 'FILE') : 'WEB'}
                          </span>
                        </div>

                        {/* Duration Indicator Pill on right-bottom side */}
                        {video.duration && (
                          <div className="absolute bottom-3 right-3 flex items-center gap-1.5 text-[10px] bg-black/80 backdrop-blur-md px-2 py-0.5 rounded-md border border-slate-800 text-slate-200 font-mono">
                            <Clock size={10} className="text-emerald-400" />
                            <span>{video.duration}</span>
                          </div>
                        )}

                        {/* Center Hover Overlay HUD */}
                        <div className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center pointer-events-none">
                          <div className="p-3 bg-emerald-500 text-black rounded-full scale-0.9 group-hover:scale-100 transition-transform duration-300 shadow-lg shadow-emerald-500/20 pointer-events-auto">
                            <Play size={20} className="fill-black pl-0.5" />
                          </div>
                        </div>
                      </div>

                      {/* Card Bottom Description Block */}
                      <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                        <div className="space-y-1">
                          <h4 className="text-xs font-bold line-clamp-1 text-slate-100 group-hover:text-emerald-400 transition-colors tracking-tight">
                            {video.title}
                          </h4>
                          <p className="text-[11px] text-slate-450 line-clamp-2 leading-relaxed font-sans">
                            {video.description || (lang === 'bn' ? 'কোনো বিবরণ নেই।' : 'No custom description provided.')}
                          </p>
                        </div>

                        {/* Utilities row (Favorite, Size, Purge etc) */}
                        <div className="flex items-center justify-between pt-2.5 border-t border-slate-850/60 text-[10px] text-slate-500 font-mono">
                          {/* Left side actions (Favorites toggler / Dates / Size) */}
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={(e) => handleToggleFavorite(e, video)}
                              className="p-1 rounded-md text-slate-500 hover:text-rose-500 hover:bg-slate-800 transition-all cursor-pointer"
                              title={t.favoriteMarked}
                              id={`toggle-fav-btn-${video.id}`}
                            >
                              <Heart size={14} className={video.isFavorite ? "fill-rose-500 text-rose-500 stroke-rose-500" : ""} />
                            </button>
                            <span className="truncate max-w-[80px]">
                              {video.size ? formatMegaBytes(video.size) : new Date(video.createdAt).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-US')}
                            </span>
                          </div>

                          {/* Right side delete control button */}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation(); // prevent playing video
                              setVideoToDelete(video);
                            }}
                            className="p-1 rounded-md text-slate-500 hover:text-rose-400 hover:bg-slate-800/60 transition-all cursor-pointer"
                            id={`delete-vid-btn-${video.id}`}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </main>
        </div>
      )}

      {/* Add Video Dialog Container Overlay */}
      <AnimatePresence>
        {isAddModalOpen && (
          <AddVideoModal
            categories={DEFAULT_CATEGORIES}
            onClose={() => setIsAddModalOpen(false)}
            onSave={handleSaveVideo}
            lang={lang}
          />
        )}
      </AnimatePresence>

      {/* Video Delete Dialog Confirmation Modal (Accident safeguard) */}
      <AnimatePresence>
        {videoToDelete && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl relative"
            >
              <div className="flex flex-col items-center text-center space-y-3.5">
                <div className="p-3 bg-rose-500/10 text-rose-450 border border-rose-500/20 rounded-full">
                  <Trash2 size={24} />
                </div>
                <div className="space-y-1.5">
                  <h4 className="text-sm font-bold text-slate-100">{lang === 'bn' ? 'ভিডিও মুছে ফেলবেন?' : 'Confirm Deletion'}</h4>
                  <p className="text-xs text-slate-400 leading-normal">
                    {t.deleteConfirm}
                  </p>
                </div>
              </div>

              <div className="flex gap-3 justify-end items-center mt-5">
                <button
                  onClick={() => setVideoToDelete(null)}
                  className="px-4 py-2 bg-slate-950 hover:bg-slate-850 rounded-xl text-slate-300 hover:text-white text-xs font-semibold cursor-pointer transition-colors"
                >
                  {t.cancelBtn}
                </button>
                <button
                  onClick={() => handleDeleteVideo(videoToDelete.id)}
                  className="px-4 py-2 bg-rose-500 hover:bg-rose-400 text-black rounded-xl text-xs font-bold cursor-pointer transition-colors shadow-md"
                >
                  {t.deleteBtn}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
