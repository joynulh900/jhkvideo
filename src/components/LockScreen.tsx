import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Lock, Unlock, Eye, EyeOff, KeyRound, ShieldCheck, Languages, 
  RefreshCw, AlertCircle, Users, UserPlus, Sparkles, ChevronLeft, Check, Trash2 
} from 'lucide-react';
import { Settings, Profile } from '../types';
import { translations } from '../utils/translations';

interface LockScreenProps {
  settings: Settings | null;
  profiles: Profile[];
  onUnlockProfile: (profile: Profile) => void;
  onAddProfile: (newProfile: Profile) => Promise<void>;
  onDeleteProfile?: (id: string) => Promise<void>;
  lang: 'en' | 'bn';
  setLang: (lang: 'en' | 'bn') => void;
}

const AVATAR_COLORS = [
  'bg-indigo-600',
  'bg-emerald-600',
  'bg-pink-600',
  'bg-cyan-600',
  'bg-amber-600',
  'bg-purple-600',
  'bg-rose-600',
];

export default function LockScreen({
  settings,
  profiles,
  onUnlockProfile,
  onAddProfile,
  onDeleteProfile,
  lang,
  setLang,
}: LockScreenProps) {
  const t = translations[lang];

  // Screen States: 'list' (if profiles exist) | 'unlock' (entering PIN for profile) | 'setup' (creating first / new profile) | 'recovery' (recovering PIN)
  const [screen, setScreen] = useState<'list' | 'unlock' | 'setup' | 'recovery'>('list');
  
  // Selected profile to unlock / recover
  const [selectedProfile, setSelectedProfile] = useState<Profile | null>(null);

  // Form input states
  const [profileName, setProfileName] = useState('');
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [securityQ, setSecurityQ] = useState('');
  const [securityA, setSecurityA] = useState('');
  const [selectedColor, setSelectedColor] = useState(AVATAR_COLORS[0]);
  
  // Recovery Mode fields
  const [recoveryAnswerInput, setRecoveryAnswerInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Initialize screen state based on presence of profiles
  useEffect(() => {
    if (profiles.length === 0) {
      setScreen('setup');
    } else {
      if (!selectedProfile) {
        // If there's exactly 1 profile, we can auto-select it for convenient unlocking!
        if (profiles.length === 1) {
          setSelectedProfile(profiles[0]);
          setScreen('unlock');
        } else {
          setScreen('list');
        }
      }
    }
    setError(null);
  }, [profiles]);

  // Tactile Keypad Number Clicks
  const handleNumberClick = (num: string) => {
    setError(null);
    if (screen === 'unlock') {
      if (pin.length < 4) {
        const nextPin = pin + num;
        setPin(nextPin);
        if (nextPin.length === 4) {
          // Auto submit PIN verification
          handleVerifyPin(nextPin);
        }
      }
    } else if (screen === 'setup') {
      if (pin.length < 4) {
        setPin(pin + num);
      } else if (confirmPin.length < 4) {
        setConfirmPin(confirmPin + num);
      }
    }
  };

  const handleBackspace = () => {
    setError(null);
    if (screen === 'unlock') {
      setPin(pin.slice(0, -1));
    } else if (screen === 'setup') {
      if (confirmPin.length > 0) {
        setConfirmPin(confirmPin.slice(0, -1));
      } else {
        setPin(pin.slice(0, -1));
      }
    }
  };

  const handleClear = () => {
    setError(null);
    setPin('');
    setConfirmPin('');
  };

  // Physical keyboard hotkeys support
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (screen === 'recovery') return;
      if (e.key >= '0' && e.key <= '9') {
        handleNumberClick(e.key);
      } else if (e.key === 'Backspace') {
        handleBackspace();
      } else if (e.key === 'Escape') {
        handleClear();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [pin, confirmPin, screen, selectedProfile]);

  // Verify PIN & Unlock
  const handleVerifyPin = (enteredPin: string) => {
    if (selectedProfile && selectedProfile.passcode === enteredPin) {
      onUnlockProfile(selectedProfile);
    } else {
      setError(t.wrongPin);
      setPin('');
    }
  };

  // Create Profile Submission
  const handleSetupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!profileName.trim()) {
      setError(lang === 'bn' ? 'ইউজার আইডির নাম দেওয়া আবশ্যক।' : 'Profile Name is required.');
      return;
    }
    if (pin.length !== 4) {
      setError(lang === 'bn' ? 'পিন অবশ্যই ৪ সংখ্যা হতে হবে।' : 'PIN must be exactly 4 digits.');
      return;
    }
    if (pin !== confirmPin) {
      setError(t.pinMismatch);
      setConfirmPin('');
      return;
    }
    if (!securityQ.trim() || !securityA.trim()) {
      setError(lang === 'bn' ? 'সিকিউরিটি প্রশ্ন এবং উত্তর প্রদান করুন।' : 'Security question and answer are required.');
      return;
    }

    const newProfile: Profile = {
      id: 'profile_' + Date.now(),
      name: profileName.trim(),
      passcode: pin,
      securityQuestion: securityQ.trim(),
      securityAnswer: securityA.trim().toLowerCase(),
      avatarColor: selectedColor,
      createdAt: Date.now(),
    };

    try {
      await onAddProfile(newProfile);
      setSuccess(t.profileCreated);
      
      // Clear inputs
      setProfileName('');
      setPin('');
      setConfirmPin('');
      setSecurityQ('');
      setSecurityA('');
      
      // Select newly created profile and open unlock screen
      setSelectedProfile(newProfile);
      setScreen('unlock');
    } catch (err) {
      console.error(err);
      setError(lang === 'bn' ? 'নতুন আইডি সেভ করতে ব্যর্থ হয়েছে।' : 'Failed to save new profile ID.');
    }
  };

  // Recover Security Answer
  const handleRecoverySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProfile) return;

    if (recoveryAnswerInput.trim().toLowerCase() === selectedProfile.securityAnswer?.toLowerCase()) {
      // Allow user to reset passcode, transition to setup with profile name prefilled
      setProfileName(selectedProfile.name);
      setSecurityQ(selectedProfile.securityQuestion || '');
      setSecurityA(selectedProfile.securityAnswer || '');
      setSelectedColor(selectedProfile.avatarColor);
      setPin('');
      setConfirmPin('');
      setScreen('setup');
      setError(null);
      setRecoveryAnswerInput('');
    } else {
      setError(lang === 'bn' ? 'ভুল সিকিউরিটি উত্তর! দয়া করে সঠিক উত্তরটি লিখুন।' : 'Incorrect security answer! Please try again.');
    }
  };

  const toggleLanguage = () => {
    setLang(lang === 'en' ? 'bn' : 'en');
  };

  return (
    <div id="lock-screen-container" className="min-h-screen bg-slate-950 text-white flex flex-col justify-between p-4 selection:bg-emerald-500 selection:text-black">
      {/* Top bar header */}
      <header className="w-full flex justify-between items-center max-w-md mx-auto py-2">
        <div className="flex items-center gap-2">
          <div className="bg-emerald-500/10 p-2 rounded-lg border border-emerald-500/20 text-emerald-400 animate-pulse">
            <ShieldCheck size={18} />
          </div>
          <span className="font-sans font-semibold text-xs tracking-wide text-emerald-400 uppercase">
            {lang === 'bn' ? 'ডিভাইস অফলাইন স্টোরেজ অ্যাক্টিভ' : 'OFFLINE SAFE ACTIVE'}
          </span>
        </div>
        <button
          onClick={toggleLanguage}
          className="flex items-center gap-1.2 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-full px-3 py-1.5 text-xs text-slate-300 transition-colors cursor-pointer"
          id="toggle-lang-btn"
        >
          <Languages size={13} className="text-emerald-400" />
          <span>{lang === 'en' ? 'বাংলা' : 'English'}</span>
        </button>
      </header>

      {/* Primary body screen */}
      <div className="flex-1 flex flex-col justify-center items-center max-w-md w-full mx-auto my-6">
        <AnimatePresence mode="wait">
          
          {/* PROFILE SELECTION LIST GRID */}
          {screen === 'list' && (
            <motion.div
              key="profile-list"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="w-full bg-slate-900/40 backdrop-blur-md rounded-2xl p-6 border border-slate-800 flex flex-col space-y-6 shadow-xl"
            >
              <div className="text-center space-y-1.5">
                <div className="p-3 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 rounded-full inline-flex mb-1">
                  <Users size={28} />
                </div>
                <h2 className="text-lg font-sans font-extrabold tracking-tight text-slate-100">
                  {t.profilesTitle}
                </h2>
                <p className="text-xs text-slate-400">
                  {lang === 'bn' ? 'প্রবেশ করতে আপনার ইউজার আইডি সিলেক্ট করুন' : 'Select your customized profile ID to unlock your secure vault'}
                </p>
              </div>

              {/* Profiles Grid */}
              <div className="grid grid-cols-2 gap-4 max-h-[280px] overflow-y-auto pr-1">
                {profiles.map((profile) => (
                  <button
                    key={profile.id}
                    onClick={() => {
                      setSelectedProfile(profile);
                      setPin(''); // Reset entered PIN state
                      setScreen('unlock');
                    }}
                    className="flex flex-col items-center p-4 bg-slate-950 border border-slate-850 hover:border-emerald-500/40 hover:bg-slate-900/60 rounded-xl transition-all cursor-pointer group relative"
                  >
                    {/* Circle Avatar */}
                    <div className={`w-14 h-14 rounded-full ${profile.avatarColor} flex items-center justify-center text-white font-black text-xl shadow-lg ring-2 ring-slate-900 group-hover:ring-emerald-500/20 transition-all`}>
                      {profile.name.substring(0, 1).toUpperCase()}
                    </div>
                    
                    <span className="mt-2.5 text-xs font-bold text-slate-200 group-hover:text-emerald-400 transition-colors line-clamp-1">
                      {profile.name}
                    </span>

                    <Lock size={10} className="absolute top-2.5 right-2.5 text-slate-600" />
                  </button>
                ))}
              </div>

              {/* Action Button: Create New Portfolio Profile */}
              <button
                onClick={() => {
                  setProfileName('');
                  setPin('');
                  setConfirmPin('');
                  setSecurityQ('');
                  setSecurityA('');
                  setScreen('setup');
                }}
                className="w-full flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-black font-extrabold text-xs py-3.5 px-4 rounded-xl transition-all shadow-md cursor-pointer"
              >
                <UserPlus size={15} />
                <span>{t.createProfileBtn}</span>
              </button>
            </motion.div>
          )}

          {/* DYNAMIC PASSCODE PIN UNLOCK COVER */}
          {screen === 'unlock' && selectedProfile && (
            <motion.div
              key="unlock-pin"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full flex flex-col items-center space-y-5"
            >
              {/* Back to Profiles selection if multiple profiles exist */}
              {profiles.length > 1 && (
                <button
                  onClick={() => {
                    setSelectedProfile(null);
                    setScreen('list');
                  }}
                  className="flex items-center gap-1.5 self-start text-xs text-slate-450 hover:text-white transition-colors cursor-pointer"
                >
                  <ChevronLeft size={16} />
                  <span>{lang === 'bn' ? 'সব আইডিতে ফিরে যান' : 'Back to Profiles'}</span>
                </button>
              )}

              {/* Profile Avatar Accent */}
              <div className="flex flex-col items-center text-center space-y-2">
                <div className="relative mb-1">
                  <div className={`w-16 h-16 rounded-full ${selectedProfile.avatarColor} flex items-center justify-center text-white font-black text-2xl shadow-xl ring-4 ring-emerald-500/15 animate-pulse`}>
                    {selectedProfile.name.substring(0, 1).toUpperCase()}
                  </div>
                  <div className="absolute -bottom-1 -right-1 bg-slate-950 p-1.5 rounded-full border border-slate-800 text-slate-400">
                    <Lock size={12} />
                  </div>
                </div>
                <h1 className="text-xl font-sans font-extrabold text-slate-100 flex items-center gap-1.5">
                  <span>{lang === 'bn' ? `${selectedProfile.name} ভল্ট` : `${selectedProfile.name}'s Vault`}</span>
                </h1>
                <p className="text-[11px] text-slate-450">
                  {lang === 'bn' ? '৪-সংখ্যার গোপন পিন কোডটি টাইপ করুন' : 'Verify passcode credentials to proceed'}
                </p>
              </div>

              {/* Dialpad indicators dots */}
              <div className="flex items-center justify-center gap-3 py-1">
                {[0, 1, 2, 3].map((index) => (
                  <motion.div
                    key={index}
                    animate={{
                      scale: pin.length > index ? 1.3 : 1,
                      backgroundColor: pin.length > index ? '#10b981' : '#334155',
                      boxShadow: pin.length > index ? '0 0 8px #10b981' : 'none',
                    }}
                    transition={{ type: 'spring', stiffness: 350, damping: 20 }}
                    className="w-3.5 h-3.5 rounded-full"
                  />
                ))}
              </div>

              {/* Action output validation error handler */}
              {error && (
                <div className="text-rose-450 text-xs bg-rose-500/10 rounded-xl py-2 px-4 border border-rose-500/20 text-center animate-bounce">
                  {error}
                </div>
              )}

              {/* Keypad dial board */}
              <div className="w-full max-w-[280px]">
                <div className="grid grid-cols-3 gap-3">
                  {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => handleNumberClick(num)}
                      className="aspect-square flex flex-col items-center justify-center rounded-2xl bg-slate-900 hover:bg-slate-850 active:scale-95 text-xl font-bold border border-slate-850 hover:border-slate-800 active:border-emerald-500/40 text-slate-200 hover:text-white transition-all cursor-pointer"
                    >
                      {num}
                    </button>
                  ))}
                  
                  {/* Security Reset Link option */}
                  <button
                    type="button"
                    onClick={() => {
                      setScreen('recovery');
                      setError(null);
                    }}
                    className="aspect-square text-[10px] text-slate-500 hover:text-slate-350 font-sans font-semibold tracking-wide flex flex-col justify-center items-center gap-0.5 rounded-2xl hover:bg-slate-900/40 transition-all text-center leading-tight p-0.5"
                  >
                    <span>{t.forgotPn}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleNumberClick('0')}
                    className="aspect-square flex items-center justify-center rounded-2xl bg-slate-900 hover:bg-slate-850 active:scale-95 text-xl font-bold border border-slate-850 text-slate-200 transition-all cursor-pointer"
                  >
                    0
                  </button>

                  {/* Backspace delete entry */}
                  <button
                    type="button"
                    onClick={handleBackspace}
                    className="aspect-square flex items-center justify-center rounded-2xl bg-slate-900 hover:bg-slate-850 active:scale-95 text-sm font-semibold border border-slate-850 text-slate-400 hover:text-slate-200 transition-all cursor-pointer"
                  >
                    ⌫
                  </button>
                </div>
              </div>

              {/* Create new ID shortcut if they want to escape */}
              <button
                onClick={() => {
                  setSelectedProfile(null);
                  setProfileName('');
                  setPin('');
                  setConfirmPin('');
                  setScreen('setup');
                }}
                className="mt-4 text-[11px] text-emerald-400 hover:underline cursor-pointer flex items-center gap-1 bg-slate-900/40 py-1.5 px-3 rounded-full border border-slate-850"
              >
                <UserPlus size={11} />
                <span>{lang === 'bn' ? 'আরেকটি নতুন আইডি খুলুন' : 'Create Another Profile ID'}</span>
              </button>
            </motion.div>
          )}

          {/* SETUP / REGISTRATION CREATOR MODE */}
          {screen === 'setup' && (
            <motion.div
              key="setup-new-profile"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full bg-slate-900/60 backdrop-blur-md rounded-2xl p-6 border border-slate-800 shadow-xl space-y-4"
            >
              {/* Back option to select lists */}
              {profiles.length > 0 && (
                <button
                  onClick={() => {
                    setError(null);
                    setScreen('list');
                  }}
                  className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition-all cursor-pointer"
                >
                  <ChevronLeft size={16} />
                  <span>{lang === 'bn' ? 'বাতিল করুন' : 'Cancel / Go Back'}</span>
                </button>
              )}

              <div className="flex flex-col items-center space-y-1.5 text-center">
                <div className="p-3 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-full inline-flex mb-0.5">
                  <Sparkles size={24} />
                </div>
                <h2 className="text-base font-sans font-black text-slate-50">{t.createProfileBtn}</h2>
                <p className="text-[11px] text-slate-400 max-w-xs">{lang === 'bn' ? 'ব্যক্তিগত প্লেলিস্ট ও ভিডিও আলাদা রাখতে নিজের পিন কোড দিয়ে আইডি খুলুন।' : 'Establish a separate workspace locked securely behind its own credentials.'}</p>
              </div>

              <form onSubmit={handleSetupSubmit} className="space-y-3.5">
                
                {/* Profile User ID Name */}
                <div className="space-y-1">
                  <label className="text-xs text-slate-400 font-bold uppercase block">{lang === 'bn' ? 'ইউজার আইডি / প্রোফাইলের নাম' : 'User ID / Name'}</label>
                  <input
                    type="text"
                    required
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                    placeholder={t.profileNamePlaceholder}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3.5 py-2.5 text-xs outline-none transition-colors text-white"
                  />
                </div>

                {/* Avatar Color Swatches Selector */}
                <div className="space-y-1.5">
                  <label className="text-xs text-slate-400 font-bold uppercase block">{lang === 'bn' ? 'প্রিয় প্রোফাইল রঙ' : 'Choose Profile Theme Avatar Color'}</label>
                  <div className="flex gap-2.5 items-center">
                    {AVATAR_COLORS.map((color) => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setSelectedColor(color)}
                        className={`w-7.5 h-7.5 rounded-full ${color} flex items-center justify-center transition-transform hover:scale-110 cursor-pointer text-black font-extrabold text-xs ring-2 ${
                          selectedColor === color ? 'ring-emerald-400 scale-110' : 'ring-transparent'
                        }`}
                      >
                        {selectedColor === color && <Check size={12} className="text-white" />}
                      </button>
                    ))}
                  </div>
                </div>

                {/* PIN Code Setup Inputs */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] text-slate-400 font-bold uppercase">{t.enterPin}</label>
                    <input
                      type={showPin ? 'text' : 'password'}
                      maxLength={4}
                      readOnly
                      value={pin}
                      placeholder="••••"
                      className="w-full text-center bg-slate-950 border border-slate-800 rounded-xl py-2 text-sm font-semibold tracking-widest outline-none text-white"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] text-slate-400 font-bold uppercase">{t.confirmPin}</label>
                    <input
                      type={showPin ? 'text' : 'password'}
                      maxLength={4}
                      readOnly
                      value={confirmPin}
                      placeholder="••••"
                      className="w-full text-center bg-slate-950 border border-slate-800 rounded-xl py-2 text-sm font-semibold tracking-widest outline-none text-white"
                    />
                  </div>
                </div>

                {/* Tactile keypad inside Setup Form */}
                <div className="bg-slate-950/90 p-3 rounded-xl border border-slate-850">
                  <div className="grid grid-cols-3 gap-1.5 max-w-[210px] mx-auto">
                    {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => handleNumberClick(num)}
                        className="aspect-square flex items-center justify-center rounded-lg bg-slate-900 hover:bg-slate-800 font-bold text-xs transition-colors cursor-pointer text-slate-200"
                      >
                        {num}
                      </button>
                    ))}
                    <button
                      key="clear"
                      type="button"
                      onClick={handleClear}
                      className="text-[10px] text-slate-400 hover:text-white font-semibold py-1.5"
                    >
                      CLEAR
                    </button>
                    <button
                      key="0"
                      type="button"
                      onClick={() => handleNumberClick('0')}
                      className="aspect-square flex items-center justify-center rounded-lg bg-slate-900 hover:bg-slate-800 font-bold text-xs transition-colors cursor-pointer text-slate-200"
                    >
                      0
                    </button>
                    <button
                      key="back"
                      type="button"
                      onClick={handleBackspace}
                      className="text-[10px] text-slate-400 hover:text-white font-semibold py-1.5"
                    >
                      DEL
                    </button>
                  </div>
                  <div className="flex justify-center mt-2.5">
                    <button
                      type="button"
                      onClick={() => setShowPin(!showPin)}
                      className="flex items-center gap-1.5 text-slate-500 hover:text-slate-350 text-[10px] transition-all cursor-pointer"
                    >
                      {showPin ? <EyeOff size={11} /> : <Eye size={11} />}
                      <span>{showPin ? (lang === 'bn' ? 'লুকান' : 'Hide password') : (lang === 'bn' ? 'পিন দেখুন' : 'Show PIN input')}</span>
                    </button>
                  </div>
                </div>

                {/* Security Question Section */}
                <div className="space-y-3.5 pt-1">
                  <div className="space-y-1">
                    <label className="text-xs text-slate-400 font-bold uppercase">{t.securityQuestionLabel}</label>
                    <input
                      type="text"
                      required
                      value={securityQ}
                      onChange={(e) => setSecurityQ(e.target.value)}
                      placeholder={t.securityQuestionPlaceholder}
                      className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs outline-none transition-colors text-white"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs text-slate-400 font-bold uppercase">{t.securityAnswerLabel}</label>
                    <input
                      type="text"
                      required
                      value={securityA}
                      onChange={(e) => setSecurityA(e.target.value)}
                      placeholder={t.securityAnswerPlaceholder}
                      className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs outline-none transition-colors text-white"
                    />
                  </div>
                </div>

                {error && (
                  <div className="flex items-center gap-2 text-rose-450 text-xs bg-rose-500/10 rounded-lg p-2.5 border border-rose-500/20">
                    <AlertCircle size={14} className="shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={pin.length !== 4 || confirmPin.length !== 4 || !profileName.trim()}
                  className="w-full disabled:opacity-50 disabled:cursor-not-allowed bg-emerald-500 hover:bg-emerald-400 text-black font-extrabold rounded-xl py-3 transition-colors text-xs tracking-wide shadow-md cursor-pointer mt-1"
                >
                  {profiles.length === 0 ? t.setPasscodeBtn : (lang === 'bn' ? 'আইডি তৈরি করুন' : 'Confirm & Create ID')}
                </button>
              </form>
            </motion.div>
          )}

          {/* PASSWORD RECOVERY SCREEN */}
          {screen === 'recovery' && selectedProfile && (
            <motion.div
              key="recovery-pin"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="w-full bg-slate-900/60 backdrop-blur-md rounded-2xl p-6 border border-slate-805 flex flex-col items-center shadow-xl space-y-5"
            >
              <div className="p-3 bg-amber-500/10 text-amber-400 border border-amber-500/20 rounded-full">
                <RefreshCw size={28} className="animate-spin" style={{ animationDuration: '6s' }} />
              </div>

              <div className="text-center space-y-1">
                <h2 className="text-lg font-sans font-extrabold tracking-tight text-slate-50">{t.resetTitle}</h2>
                <p className="text-xs text-slate-400">{t.resetSubtitle}</p>
              </div>

              <form onSubmit={handleRecoverySubmit} className="w-full space-y-4">
                <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-850">
                  <span className="text-[10px] text-slate-500 uppercase font-black block mb-1">
                    {lang === 'bn' ? 'সিকিউরিটি প্রশ্ন' : 'Security Question'}
                  </span>
                  <p className="text-xs font-semibold text-emerald-400">{selectedProfile.securityQuestion || (lang === 'bn' ? 'কোনো প্রশ্ন আগে দেয়া হয়নি।' : 'No custom question was set.')}</p>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs text-slate-400 font-medium">{t.securityAnswerLabel}</label>
                  <input
                    type="text"
                    required
                    value={recoveryAnswerInput}
                    onChange={(e) => setRecoveryAnswerInput(e.target.value)}
                    placeholder={t.securityAnswerPlaceholder}
                    className="w-full bg-slate-950 border border-slate-850 focus:border-emerald-500 rounded-xl px-3.5 py-2.5 text-xs outline-none transition-colors text-white"
                  />
                </div>

                {error && (
                  <div className="flex items-center gap-2 text-rose-450 text-xs bg-rose-500/10 rounded-lg p-2.5 border border-rose-500/20">
                    <AlertCircle size={14} className="shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <div className="pt-1.5 space-y-2">
                  <button
                    type="submit"
                    className="w-full bg-emerald-500 hover:bg-emerald-400 text-black font-extrabold rounded-xl py-3.5 transition-colors text-xs shadow-md cursor-pointer"
                  >
                    {t.resetBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setScreen('unlock');
                      setRecoveryAnswerInput('');
                      setError(null);
                    }}
                    className="w-full bg-transparent hover:bg-slate-800 text-slate-400 hover:text-white text-[11px] font-bold py-2 rounded-xl transition-all"
                  >
                    {t.backToLogin}
                  </button>
                </div>
              </form>
            </motion.div>
          )}

        </AnimatePresence>
      </div>

      <footer className="w-full text-center py-4 text-[10px] text-slate-600 font-mono tracking-widest max-w-md mx-auto">
        LOCAL_VAULT_SANDBOX // REFL_P
      </footer>
    </div>
  );
}
