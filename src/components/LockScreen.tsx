import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Lock, Unlock, Eye, EyeOff, KeyRound, ShieldCheck, Languages, RefreshCw, AlertCircle } from 'lucide-react';
import { Settings } from '../types';
import { saveAppSettings } from '../utils/db';
import { translations } from '../utils/translations';

interface LockScreenProps {
  settings: Settings | null;
  onUnlock: () => void;
  onSettingsSaved: (newSettings: Settings) => void;
  lang: 'en' | 'bn';
  setLang: (lang: 'en' | 'bn') => void;
}

export default function LockScreen({
  settings,
  onUnlock,
  onSettingsSaved,
  lang,
  setLang,
}: LockScreenProps) {
  const t = translations[lang];

  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Setup fields
  const [isSetupMode, setIsSetupMode] = useState(!settings || !settings.isLockEnabled);
  const [securityQ, setSecurityQ] = useState('');
  const [securityA, setSecurityA] = useState('');
  
  // Recovery Mode fields
  const [isRecoveryMode, setIsRecoveryMode] = useState(false);
  const [recoveryAnswerInput, setRecoveryAnswerInput] = useState('');

  useEffect(() => {
    // If settings has lock enabled, then lock is active. Otherwise, let's show setup.
    if (settings && settings.isLockEnabled) {
      setIsSetupMode(false);
    } else {
      setIsSetupMode(true);
    }
    setError(null);
  }, [settings]);

  // Handlers for PIN dialpad/keyboard
  const handleNumberClick = (num: string) => {
    setError(null);
    if (!isSetupMode) {
      if (pin.length < 4) {
        const nextPin = pin + num;
        setPin(nextPin);
        if (nextPin.length === 4) {
          // Auto-submit for unlocking
          handleUnlock(nextPin);
        }
      }
    } else {
      // In setup mode, determine which pin is active
      if (pin.length < 4) {
        setPin(pin + num);
      } else if (confirmPin.length < 4) {
        setConfirmPin(confirmPin + num);
      }
    }
  };

  const handleBackspace = () => {
    setError(null);
    if (!isSetupMode) {
      setPin(pin.slice(0, -1));
    } else {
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

  // Keyboard support for entry
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isRecoveryMode) return;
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
  }, [pin, confirmPin, isSetupMode, isRecoveryMode]);

  const handleUnlock = (enteredPin: string) => {
    if (settings && settings.passcode === enteredPin) {
      onUnlock();
    } else {
      setError(t.wrongPin);
      setPin('');
    }
  };

  const handleSetupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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

    const newSettings: Settings = {
      passcode: pin,
      securityQuestion: securityQ.trim(),
      securityAnswer: securityA.trim().toLowerCase(),
      isLockEnabled: true,
    };

    try {
      await saveAppSettings(newSettings);
      onSettingsSaved(newSettings);
      onUnlock();
    } catch (err) {
      console.error(err);
      setError(lang === 'bn' ? 'সেটিংস সেভ করতে ব্যর্থ হয়েছে।' : 'Failed to save settings to on-device storage.');
    }
  };

  const handleRecoverySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;

    if (recoveryAnswerInput.trim().toLowerCase() === settings.securityAnswer?.toLowerCase()) {
      // Trigger reset setup
      setIsSetupMode(true);
      setIsRecoveryMode(false);
      setPin('');
      setConfirmPin('');
      setSecurityQ(settings.securityQuestion || '');
      setSecurityA(settings.securityAnswer || '');
      setError(null);
    } else {
      setError(lang === 'bn' ? 'ভুল সিকিউরিটি উত্তর! দয়া করে সঠিক উত্তরটি লিখুন।' : 'Incorrect security answer! Please try again.');
    }
  };

  const toggleLanguage = () => {
    setLang(lang === 'en' ? 'bn' : 'en');
  };

  return (
    <div id="lock-screen-container" className="min-h-screen bg-slate-950 text-white flex flex-col justify-between p-4 selection:bg-emerald-500 selection:text-black">
      {/* Header Bar */}
      <header className="w-full flex justify-between items-center max-w-md mx-auto py-2">
        <div className="flex items-center gap-2">
          <div className="bg-emerald-500/10 p-2 rounded-lg border border-emerald-500/20 text-emerald-400">
            <ShieldCheck size={20} />
          </div>
          <span className="font-sans font-semibold text-sm tracking-wide text-emerald-400 uppercase">
            {t.localVaultActive}
          </span>
        </div>
        <button
          onClick={toggleLanguage}
          className="flex items-center gap-1 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-full px-3 py-1.5 text-xs text-slate-300 transition-colors"
          id="toggle-lang-btn"
        >
          <Languages size={14} className="text-emerald-400" />
          <span>{lang === 'en' ? 'বাংলা' : 'English'}</span>
        </button>
      </header>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col justify-center items-center max-w-md w-full mx-auto my-6">
        <AnimatePresence mode="wait">
          {/* Recovery Screen */}
          {isRecoveryMode && settings ? (
            <motion.div
              key="recovery-mode"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="w-full bg-slate-900/60 backdrop-blur-md rounded-2xl p-6 border border-slate-800 flex flex-col items-center shadow-xl space-y-6"
            >
              <div className="p-4 bg-amber-500/10 text-amber-400 border border-amber-500/20 rounded-full">
                <RefreshCw size={36} className="animate-spin" style={{ animationDuration: '6s' }} />
              </div>

              <div className="text-center space-y-2">
                <h2 className="text-xl font-sans font-bold tracking-tight text-slate-100">{t.resetTitle}</h2>
                <p className="text-xs text-slate-400">{t.resetSubtitle}</p>
              </div>

              <form onSubmit={handleRecoverySubmit} className="w-full space-y-4">
                <div className="bg-slate-950 p-4 rounded-xl border border-slate-800/80">
                  <span className="text-xs text-slate-500 uppercase font-semibold block mb-1">
                    {t.securityQuestionLabel}
                  </span>
                  <p className="text-sm font-semibold text-emerald-400">{settings.securityQuestion}</p>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs text-slate-400 font-medium">{t.securityAnswerLabel}</label>
                  <input
                    type="text"
                    required
                    value={recoveryAnswerInput}
                    onChange={(e) => setRecoveryAnswerInput(e.target.value)}
                    placeholder={t.securityAnswerPlaceholder}
                    className="w-full bg-slate-950 border border-slate-850 focus:border-emerald-500 rounded-xl px-4 py-3 text-sm outline-none transition-colors"
                  />
                </div>

                {error && (
                  <div className="flex items-center gap-2 text-rose-400 text-xs bg-rose-500/10 rounded-lg p-3 border border-rose-500/20">
                    <AlertCircle size={14} className="shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <div className="pt-2 space-y-2">
                  <button
                    type="submit"
                    className="w-full bg-emerald-500 hover:bg-emerald-400 text-black font-semibold rounded-xl py-3 transition-colors text-sm shadow-md cursor-pointer"
                  >
                    {t.resetBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsRecoveryMode(false);
                      setRecoveryAnswerInput('');
                      setError(null);
                    }}
                    className="w-full bg-transparent hover:bg-slate-800 text-slate-400 hover:text-white text-xs font-semibold py-2 rounded-xl transition-all"
                  >
                    {t.backToLogin}
                  </button>
                </div>
              </form>
            </motion.div>
          ) : isSetupMode ? (
            /* Setup Screen */
            <motion.div
              key="setup-mode"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full bg-slate-900/60 backdrop-blur-md rounded-2xl p-6 border border-slate-800 shadow-xl space-y-5"
            >
              <div className="flex flex-col items-center space-y-2 text-center">
                <div className="p-3 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-full mb-1">
                  <KeyRound size={28} />
                </div>
                <h2 className="text-lg font-sans font-bold text-slate-100">{t.setupTitle}</h2>
                <p className="text-xs text-slate-400 max-w-sm">{t.setupSubtitle}</p>
              </div>

              <form onSubmit={handleSetupSubmit} className="space-y-4">
                {/* PIN input fields */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs text-slate-400 font-semibold uppercase">{t.enterPin}</label>
                    <div className="relative">
                      <input
                        type={showPin ? 'text' : 'password'}
                        maxLength={4}
                        readOnly
                        value={pin}
                        placeholder="••••"
                        className="w-full text-center bg-slate-950 border border-slate-800 rounded-xl py-2.5 text-lg font-semibold tracking-widest outline-none"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs text-slate-400 font-semibold uppercase">{t.confirmPin}</label>
                    <div className="relative">
                      <input
                        type={showPin ? 'text' : 'password'}
                        maxLength={4}
                        readOnly
                        value={confirmPin}
                        placeholder="••••"
                        className="w-full text-center bg-slate-950 border border-slate-800 rounded-xl py-2.5 text-lg font-semibold tracking-widest outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* Tactile Keypad embedded for PIN setup */}
                <div className="bg-slate-950/80 p-3 rounded-xl border border-slate-900">
                  <div className="grid grid-cols-3 gap-1.5 max-w-[240px] mx-auto">
                    {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => handleNumberClick(num)}
                        className="aspect-square flex items-center justify-center rounded-lg bg-slate-900 hover:bg-slate-800 font-semibold text-sm transition-colors cursor-pointer"
                      >
                        {num}
                      </button>
                    ))}
                    <button
                      key="clear"
                      type="button"
                      onClick={handleClear}
                      className="text-xs text-slate-500 hover:text-slate-300 font-semibold py-2"
                    >
                      CLEAR
                    </button>
                    <button
                      key="0"
                      type="button"
                      onClick={() => handleNumberClick('0')}
                      className="aspect-square flex items-center justify-center rounded-lg bg-slate-900 hover:bg-slate-800 font-semibold text-sm transition-colors cursor-pointer"
                    >
                      0
                    </button>
                    <button
                      key="back"
                      type="button"
                      onClick={handleBackspace}
                      className="text-xs text-slate-500 hover:text-slate-300 font-semibold py-2"
                    >
                      BACK
                    </button>
                  </div>
                  <div className="flex justify-center mt-2.5">
                    <button
                      type="button"
                      onClick={() => setShowPin(!showPin)}
                      className="flex items-center gap-1 text-slate-500 hover:text-slate-300 text-[11px] transition-all"
                    >
                      {showPin ? <EyeOff size={11} /> : <Eye size={11} />}
                      <span>{showPin ? (lang === 'bn' ? 'লুকান' : 'Hide PIN') : (lang === 'bn' ? 'পিন দেখুন' : 'Show PIN')}</span>
                    </button>
                  </div>
                </div>

                {/* Security Recovery details */}
                <div className="space-y-3 pt-1">
                  <div className="space-y-1">
                    <label className="text-xs text-slate-400 font-semibold uppercase">{t.securityQuestionLabel}</label>
                    <input
                      type="text"
                      required
                      value={securityQ}
                      onChange={(e) => setSecurityQ(e.target.value)}
                      placeholder={t.securityQuestionPlaceholder}
                      className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs outline-none transition-colors"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs text-slate-400 font-semibold uppercase">{t.securityAnswerLabel}</label>
                    <input
                      type="text"
                      required
                      value={securityA}
                      onChange={(e) => setSecurityA(e.target.value)}
                      placeholder={t.securityAnswerPlaceholder}
                      className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs outline-none transition-colors"
                    />
                  </div>
                </div>

                {error && (
                  <div className="flex items-center gap-2 text-rose-400 text-xs bg-rose-500/10 rounded-lg p-3 border border-rose-500/20">
                    <AlertCircle size={14} className="shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={pin.length !== 4 || confirmPin.length !== 4}
                  className="w-full disabled:opacity-50 disabled:cursor-not-allowed bg-emerald-500 hover:bg-emerald-400 text-black font-semibold rounded-xl py-3 transition-colors text-sm shadow-md cursor-pointer mt-2"
                  id="lock-screen-setup-submit"
                >
                  {t.setPasscodeBtn}
                </button>
              </form>
            </motion.div>
          ) : (
            /* Unlock Login screen with Tactile Keypad */
            <motion.div
              key="login-mode"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full flex flex-col items-center space-y-6"
            >
              <div className="flex flex-col items-center text-center space-y-2">
                <div className="relative mb-2">
                  <div className="p-4 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-full animate-pulse">
                    <Lock size={36} />
                  </div>
                  <div className="absolute -bottom-1 -right-1 bg-slate-950 p-1.5 rounded-full border border-slate-800">
                    <KeyRound size={12} className="text-slate-400" />
                  </div>
                </div>
                <h1 className="text-2xl font-sans font-bold tracking-tight text-slate-100">{t.lockTitle}</h1>
                <p className="text-xs text-slate-400 max-w-sm px-4">
                  {t.lockSubtitle}
                </p>
              </div>

              {/* Dots indicating character counts typed */}
              <div className="flex items-center justify-center gap-3 py-4">
                {[0, 1, 2, 3].map((index) => (
                  <motion.div
                    key={index}
                    animate={{
                      scale: pin.length > index ? 1.25 : 1,
                      backgroundColor: pin.length > index ? '#10b981' : '#334155',
                      boxShadow: pin.length > index ? '0 0 8px #10b981' : 'none',
                    }}
                    transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                    className="w-3.5 h-3.5 rounded-full"
                  />
                ))}
              </div>

              {/* Display error message */}
              {error && (
                <div className="text-rose-400 text-xs bg-rose-500/10 rounded-lg py-2 px-4 border border-rose-500/20 text-center">
                  {error}
                </div>
              )}

              {/* Beautiful Tactile Keypad */}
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
                  
                  {/* Forgot PIN / Reset option */}
                  <button
                    type="button"
                    onClick={() => {
                      setIsRecoveryMode(true);
                      setError(null);
                    }}
                    className="aspect-square text-[10px] text-slate-500 hover:text-slate-300 font-sans font-semibold tracking-wide flex flex-col justify-center items-center gap-1 rounded-2xl hover:bg-slate-905 transition-all text-center whitespace-normal p-1 leading-tight"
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

                  {/* Backspace button */}
                  <button
                    type="button"
                    onClick={handleBackspace}
                    className="aspect-square flex items-center justify-center rounded-2xl bg-slate-900 hover:bg-slate-850 active:scale-95 text-sm font-semibold border border-slate-850 text-slate-400 hover:text-slate-200 transition-all cursor-pointer"
                  >
                    ⌫
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Footer Branding, strictly authentic and compliant with guidelines */}
      <footer className="w-full text-center py-4 text-[10px] text-slate-600 font-mono tracking-widest max-w-md mx-auto">
        LOCAL_STORAGE_MODE // NO_CLOUD_ACCESS_DETECTOR
      </footer>
    </div>
  );
}
