import './index.css';
import { VideoItem, Settings, Profile } from './types';
import { 
  getAppSettings, saveAppSettings, getProfiles, saveProfiles, 
  getAllVideos, saveVideo, deleteVideoFromDb, clearAllDatabase, requestPersistentStorage 
} from './utils/vanillaDb';
import { translations } from './utils/vanillaTranslations';

// Global App States
let appSettings: Settings | null = null;
let allVideos: VideoItem[] = [];
let profiles: Profile[] = [];
let activeProfile: Profile | null = null;
let currentLanguage: 'en' | 'bn' = 'en';

// View states
let isLocked = true;
let lockScreenMode: 'list' | 'unlock' | 'setup' | 'recovery' = 'list';
let selectedProfileToUnlock: Profile | null = null;
let showAddVideoModal = false;
let selectedCategoryFilter = 'all';
let searchFilterQuery = '';
let showOnlyFavoritesFilter = false;
let currentVideoPlaying: VideoItem | null = null;
let activeTab: 'dashboard' | 'settings' = 'dashboard';

// Form input buffer states
let inputPinBuffer = '';
let inputConfirmPinBuffer = '';
let showPinPreview = false;
const AVATAR_COLORS = [
  'bg-indigo-600',
  'bg-emerald-600',
  'bg-pink-600',
  'bg-cyan-600',
  'bg-amber-600',
  'bg-purple-600',
  'bg-rose-600',
];
let selectedAvatarColor = AVATAR_COLORS[0];

// Custom SVGs dictionary for ultra-fast, premium icons
const SVG_ICONS = {
  lock: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>`,
  unlock: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 9.9-1"></path></svg>`,
  users: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>`,
  userPlus: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><line x1="19" y1="8" x2="19" y2="14"></line><line x1="16" y1="11" x2="22" y2="11"></line></svg>`,
  heart: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" class="heart-svg" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg>`,
  heartFilled: `<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" class="text-rose-500" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg>`,
  trash: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>`,
  search: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>`,
  plus: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>`,
  languages: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 8 6 6"></path><path d="m4 14 6-6 2-3"></path><path d="M2 5h12"></path><path d="M7 2h1"></path><path d="m22 22-5-10-5 10"></path><path d="M14 18h6"></path></svg>`,
  logout: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>`,
  settings: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>`,
  alert: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polygon points="7.86 2 16.14 2 22 7.86 22 16.14 16.14 22 7.86 22 2 16.14 2 7.86 7.86 2"></polygon><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>`,
  play: `<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" class="text-white"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>`,
  inbox: `<svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="text-slate-700"><polyline points="22 12 16 12 14 15 10 15 8 12 2 12"></polyline><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"></path></svg>`,
  info: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>`,
  shield: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>`,
  chevronLeft: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"></polyline></svg>`,
  eye: `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>`,
  eyeOff: `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line></svg>`,
  fileVideo: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="10" y1="12" x2="14" y2="12"></line><line x1="10" y1="16" x2="14" y2="16"></line></svg>`
};

// UI DOM references
let rootEl: HTMLElement | null = null;

// Initialize App
async function bootstrap() {
  rootEl = document.getElementById('root');
  if (!rootEl) return;

  // Initialize persistence storage permission
  await requestPersistentStorage();

  // Load language settings from storage
  const loadedLang = localStorage.getItem('vault_lang_choice');
  if (loadedLang === 'en' || loadedLang === 'bn') {
    currentLanguage = loadedLang;
  }

  // Load settings and profile databases
  appSettings = await getAppSettings();
  profiles = await getProfiles();

  // Legacy single lock password migration to individual profile account
  if (profiles.length === 0 && appSettings && appSettings.passcode) {
    const defaultAdmin: Profile = {
      id: 'admin_profile',
      name: currentLanguage === 'bn' ? 'প্রধান এডমিন' : 'Main Admin',
      passcode: appSettings.passcode,
      securityQuestion: appSettings.securityQuestion || (currentLanguage === 'bn' ? 'প্রিয় শখ?' : 'Your primary hobby?'),
      securityAnswer: appSettings.securityAnswer || 'secret',
      avatarColor: 'bg-indigo-600',
      createdAt: Date.now()
    };
    profiles = [defaultAdmin];
    await saveProfiles(profiles);

    appSettings.activeProfileId = 'admin_profile';
    await saveAppSettings(appSettings);
  }

  // Choose starting screen representation
  if (profiles.length === 0) {
    lockScreenMode = 'setup';
  } else {
    if (profiles.length === 1) {
      selectedProfileToUnlock = profiles[0];
      lockScreenMode = 'unlock';
    } else {
      lockScreenMode = 'list';
    }
  }

  // Load all videos list
  try {
    allVideos = await getAllVideos();
  } catch (err) {
    console.error(err);
  }

  // Fetch active session profile from settings
  if (appSettings && appSettings.activeProfileId) {
    const matched = profiles.find(p => p.id === appSettings.activeProfileId);
    if (matched) {
      activeProfile = matched;
    }
  }

  // Render original DOM structure
  renderApp();
}

// Language trigger switch
function switchAppLanguage(lang: 'en' | 'bn') {
  currentLanguage = lang;
  localStorage.setItem('vault_lang_choice', lang);
  renderApp();
}

// Primary Render Engine (Wipes and redraws DOM elegantly with Vanilla JS)
function renderApp() {
  if (!rootEl) return;
  rootEl.innerHTML = '';

  const div = document.createElement('div');
  div.className = "min-h-screen bg-slate-950 text-white selection:bg-emerald-500 selection:text-black font-sans";

  if (isLocked) {
    div.appendChild(createLockScreenDOM());
  } else {
    div.appendChild(createDashboardDOM());
  }

  rootEl.appendChild(div);
  bindEventHandlers();
}

// Create Lock Screen Layout Node
function createLockScreenDOM() {
  const t = translations[currentLanguage];
  const container = document.createElement('div');
  container.className = "min-h-screen flex flex-col justify-between p-4";

  // Header lock screen
  const headerHtml = `
    <header class="w-full flex justify-between items-center max-w-md mx-auto py-2">
      <div class="flex items-center gap-2">
        <div class="bg-emerald-500/10 p-2 rounded-lg border border-emerald-500/20 text-emerald-400">
          ${SVG_ICONS.shield}
        </div>
        <span class="font-sans font-semibold text-[10px] sm:text-xs tracking-wide text-emerald-400 uppercase">
          ${currentLanguage === 'bn' ? 'ডিভাইস অফলাইন স্টোরেজ সক্রিয়' : 'OFFLINE SAFE ACTIVE'}
        </span>
      </div>
      <button id="lock-screen-lang-toggle" class="flex items-center gap-1 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-full px-3 py-1.5 text-xs text-slate-300 transition-colors cursor-pointer">
        ${SVG_ICONS.languages}
        <span>${currentLanguage === 'en' ? 'বাংলা' : 'English'}</span>
      </button>
    </header>
  `;

  let mainBodyHtml = '';

  // 1. CHOOSE LIST VIEW - SELECT PROFILE ACCOUNT
  if (lockScreenMode === 'list') {
    const profilesGridHtml = profiles.map(p => `
      <button data-profile-id="${p.id}" class="profile-card-btn flex flex-col items-center p-4 bg-slate-950 border border-slate-850 hover:border-emerald-500/40 hover:bg-slate-900/60 rounded-xl transition-all cursor-pointer group relative">
        <div class="w-14 h-14 rounded-full ${p.avatarColor} flex items-center justify-center text-white font-black text-xl shadow-lg ring-2 ring-slate-900 group-hover:ring-emerald-500/20 transition-all">
          ${p.name.substring(0, 1).toUpperCase()}
        </div>
        <span class="mt-2.5 text-xs font-bold text-slate-200 group-hover:text-emerald-400 transition-colors line-clamp-1 w-full text-center">
          ${p.name}
        </span>
        <span class="absolute top-2.5 right-2.5 text-slate-600">${SVG_ICONS.lock}</span>
      </button>
    `).join('');

    mainBodyHtml = `
      <div class="w-full bg-slate-900/40 backdrop-blur-md rounded-2xl p-6 border border-slate-800 flex flex-col space-y-6 shadow-xl my-6">
        <div class="text-center space-y-1.5">
          <div class="p-3 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 rounded-full inline-flex mb-1">
            ${SVG_ICONS.users}
          </div>
          <h2 class="text-xl font-bold font-sans tracking-tight text-slate-100">${t.profilesTitle}</h2>
          <p class="text-xs text-slate-400">${currentLanguage === 'bn' ? 'প্রবেশ করতে আপনার ইউজার আইডি সিলেক্ট করুন' : 'Select your customized profile ID to unlock your secure vault'}</p>
        </div>

        <div class="grid grid-cols-2 gap-4 max-h-[280px] overflow-y-auto pr-1">
          ${profilesGridHtml}
        </div>

        <button id="lock-create-profile-btn" class="w-full flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-black font-extrabold text-xs py-3.5 px-4 rounded-xl transition-all shadow-md cursor-pointer">
          ${SVG_ICONS.userPlus}
          <span>${t.createProfileBtn}</span>
        </button>
      </div>
    `;
  }

  // 2. UNLOCK VIEW - PROMPT PIN DIALPAD FOR SELECTED PROFILE
  else if (lockScreenMode === 'unlock' && selectedProfileToUnlock) {
    const isSingleProfile = profiles.length === 1;
    const backBtnHtml = !isSingleProfile ? `
      <button id="unlock-back-to-list" class="flex items-center gap-1 text-xs text-slate-400 hover:text-white transition-colors cursor-pointer mb-2 self-start">
        ${SVG_ICONS.chevronLeft}
        <span>${currentLanguage === 'bn' ? 'সব আইডিতে ফিরে যান' : 'Back to Profiles'}</span>
      </button>
    ` : '';

    const dotsHtml = [0, 1, 2, 3].map(index => {
      const active = inputPinBuffer.length > index;
      return `<div class="w-3.5 h-3.5 rounded-full transition-all duration-150 ${active ? 'bg-emerald-400 shadow-[0_0_8px_#10b981] scale-125' : 'bg-slate-750'}" style="background-color: ${active ? '#10b981' : '#334155'}"></div>`;
    }).join('');

    mainBodyHtml = `
      <div class="w-full flex flex-col items-center space-y-5 my-6">
        ${backBtnHtml}

        <div class="flex flex-col items-center text-center space-y-2">
          <div class="relative mb-1">
            <div class="w-16 h-16 rounded-full ${selectedProfileToUnlock.avatarColor} flex items-center justify-center text-white font-black text-2xl shadow-xl ring-4 ring-emerald-500/15">
              ${selectedProfileToUnlock.name.substring(0, 1).toUpperCase()}
            </div>
            <div class="absolute -bottom-1 -right-1 bg-slate-950 p-1.5 rounded-full border border-slate-800 text-slate-400 shadow">
              ${SVG_ICONS.lock}
            </div>
          </div>
          <h1 class="text-xl font-bold text-slate-100">${currentLanguage === 'bn' ? `${selectedProfileToUnlock.name} ভল্ট` : `${selectedProfileToUnlock.name}'s Vault`}</h1>
          <p class="text-[11px] text-slate-400">${currentLanguage === 'bn' ? '৪-সংখ্যার গোপন পিন কোডটি টাইপ করুন' : 'Verify passcode credentials to proceed'}</p>
        </div>

        <div id="unlock-dots-indicator" class="flex items-center justify-center gap-3 py-1">
          ${dotsHtml}
        </div>

        <div id="unlock-error-container" class="hidden text-rose-450 text-xs bg-rose-500/10 rounded-xl py-2 px-4 border border-rose-500/20 text-center animate-bounce"></div>

        <div class="w-full max-w-[285px] py-1">
          <div class="grid grid-cols-3 gap-3">
            ${['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(num => `
              <button data-key="${num}" class="keypad-digit aspect-square flex items-center justify-center rounded-2xl bg-slate-900 hover:bg-slate-850 active:scale-95 text-xl font-bold border border-slate-850 hover:border-slate-800 active:border-emerald-500/40 text-slate-200 hover:text-white transition-all cursor-pointer">${num}</button>
            `).join('')}
            
            <button id="forgot-pin-trigger" class="aspect-square text-[10px] text-slate-550 hover:text-slate-300 font-sans font-semibold tracking-wide flex flex-col justify-center items-center gap-0.5 rounded-2xl hover:bg-slate-900/30 transition-all text-center leading-tight p-0.5 cursor-pointer">
              <span>${t.forgotPn}</span>
            </button>

            <button data-key="0" class="keypad-digit aspect-square flex items-center justify-center rounded-2xl bg-slate-900 hover:bg-slate-850 active:scale-95 text-xl font-bold border border-slate-850 text-slate-200 transition-all cursor-pointer">0</button>

            <button id="keypad-backspace" class="aspect-square flex items-center justify-center rounded-2xl bg-slate-900 hover:bg-slate-850 active:scale-95 text-sm font-semibold border border-slate-850 text-slate-400 hover:text-slate-200 transition-all cursor-pointer">⌫</button>
          </div>
        </div>

        <button id="setup-another-profile-link" class="text-[11px] text-emerald-400 hover:underline cursor-pointer flex items-center gap-1.5 bg-slate-900/40 py-1.5 px-3.5 rounded-full border border-slate-85">
          ${SVG_ICONS.userPlus}
          <span>${currentLanguage === 'bn' ? 'আরেকটি নতুন আইডি খুলুন' : 'Create Another Profile ID'}</span>
        </button>
      </div>
    `;
  }

  // 3. REGISTRATION VIEW - ESTABLISH NEW ACCOUNT
  else if (lockScreenMode === 'setup') {
    const showBack = profiles.length > 0;
    const backBtnHeader = showBack ? `
      <button id="setup-back-btn" class="flex items-center gap-1 text-xs text-slate-400 hover:text-white transition-all cursor-pointer mb-3">
        ${SVG_ICONS.chevronLeft}
        <span>${currentLanguage === 'bn' ? 'বাতিল করুন' : 'Cancel / Go Back'}</span>
      </button>
    ` : '';

    const swatchHtml = AVATAR_COLORS.map(c => `
      <button data-color="${c}" type="button" class="avatar-swatch-btn w-8 h-8 rounded-full ${c} flex items-center justify-center transition-transform hover:scale-110 cursor-pointer text-white font-extrabold text-xs ring-2 ${selectedAvatarColor === c ? 'ring-emerald-400 scale-110' : 'ring-transparent'}">
        ${selectedAvatarColor === c ? '✓' : ''}
      </button>
    `).join('');

    mainBodyHtml = `
      <div class="w-full bg-slate-900/60 backdrop-blur-md rounded-2xl p-6 border border-slate-800 shadow-xl space-y-4 my-6">
        ${backBtnHeader}

        <div class="flex flex-col items-center space-y-1.5 text-center">
          <div class="p-3 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-full inline-flex mb-0.5">
            ${SVG_ICONS.users}
          </div>
          <h2 class="text-base font-sans font-black text-slate-50">${t.createProfileBtn}</h2>
          <p class="text-[11px] text-slate-400 max-w-xs">${currentLanguage === 'bn' ? 'ব্যক্তিগত প্লেলিস্ট ও ভিডিও আলাদা রাখতে নিজের পিন কোড দিয়ে আইডি খুলুন।' : 'Establish a separate workspace locked securely behind its own credentials.'}</p>
        </div>

        <form id="setup-profile-form" class="space-y-4">
          <div class="space-y-1">
            <label class="text-xs text-slate-400 font-bold uppercase block">${t.profileNameLabel}</label>
            <input id="setup-profile-name" type="text" required placeholder="${t.profileNamePlaceholder}" class="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3.5 py-2.5 text-xs outline-none transition-colors text-white" />
          </div>

          <div class="space-y-1.5">
            <label class="text-xs text-slate-400 font-bold uppercase block">${currentLanguage === 'bn' ? 'প্রিয় প্রোফাইল রঙ' : 'Choose Profile Avatar Theme Color'}</label>
            <div class="flex gap-2 items-center flex-wrap">
              ${swatchHtml}
            </div>
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div class="space-y-1 block">
              <label class="text-[11px] text-slate-400 font-bold uppercase">${t.enterPin}</label>
              <input id="setup-pin-display" type="${showPinPreview ? 'text' : 'password'}" maxLength="4" readOnly placeholder="••••" class="w-full text-center bg-slate-950 border border-slate-800 rounded-xl py-2 text-sm font-semibold tracking-widest outline-none text-white font-mono" />
            </div>
            <div class="space-y-1 block">
              <label class="text-[11px] text-slate-400 font-bold uppercase">${t.confirmPin}</label>
              <input id="setup-confirmpin-display" type="${showPinPreview ? 'text' : 'password'}" maxLength="4" readOnly placeholder="••••" class="w-full text-center bg-slate-950 border border-slate-800 rounded-xl py-2 text-sm font-semibold tracking-widest outline-none text-white font-mono" />
            </div>
          </div>

          <!-- Tiny inline keypad -->
          <div class="bg-slate-950/80 p-3 rounded-xl border border-slate-850">
            <div class="grid grid-cols-3 gap-1.5 max-w-[210px] mx-auto">
              ${['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(num => `
                <button type="button" data-num="${num}" class="setup-key-btn aspect-square flex items-center justify-center rounded-lg bg-slate-900 hover:bg-slate-800 active:bg-slate-750 font-bold text-xs transition-colors cursor-pointer text-slate-200">${num}</button>
              `).join('')}
              <button type="button" id="setup-key-clear" class="text-[10px] text-slate-400 hover:text-white font-semibold py-1.5 cursor-pointer">CLEAR</button>
              <button type="button" data-num="0" class="setup-key-btn aspect-square flex items-center justify-center rounded-lg bg-slate-900 hover:bg-slate-800 active:bg-slate-750 font-bold text-xs transition-colors cursor-pointer text-slate-200">0</button>
              <button type="button" id="setup-key-back" class="text-[10px] text-slate-400 hover:text-white font-semibold py-1.5 cursor-pointer">DEL</button>
            </div>
            <div class="flex justify-center mt-2">
              <button type="button" id="setup-toggle-pin-visibility" class="flex items-center gap-1 text-slate-500 hover:text-slate-350 text-[10px] transition-all cursor-pointer">
                <span>${showPinPreview ? (currentLanguage === 'bn' ? 'লুকান' : 'Hide password') : (currentLanguage === 'bn' ? 'পিন দেখুন' : 'Show PIN input')}</span>
              </button>
            </div>
          </div>

          <div class="space-y-3 pt-1">
            <div class="space-y-1">
              <label class="text-xs text-slate-400 font-bold uppercase">${t.securityQuestionLabel}</label>
              <input id="setup-profile-question" type="text" required placeholder="${t.securityQuestionPlaceholder}" class="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs outline-none transition-colors text-white" />
            </div>
            <div class="space-y-1">
              <label class="text-xs text-slate-400 font-bold uppercase">${t.securityAnswerLabel}</label>
              <input id="setup-profile-answer" type="text" required placeholder="${t.securityAnswerPlaceholder}" class="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs outline-none transition-colors text-white" />
            </div>
          </div>

          <div id="setup-error-alert" class="hidden flex items-center gap-2 text-rose-450 text-xs bg-rose-500/10 rounded-lg p-3 border border-rose-500/20"></div>

          <button type="submit" class="w-full bg-emerald-500 hover:bg-emerald-400 text-black font-extrabold rounded-xl py-3 transition-colors text-xs tracking-wide shadow-md cursor-pointer mt-1 font-sans">
            ${profiles.length === 0 ? t.setPasscodeBtn : (currentLanguage === 'bn' ? 'নিশ্চিত করুন ও আইডি খুলুন' : 'Confirm & Create ID')}
          </button>
        </form>
      </div>
    `;
  }

  // 4. SECURITY RECOVERY VIEW
  else if (lockScreenMode === 'recovery' && selectedProfileToUnlock) {
    mainBodyHtml = `
      <div class="w-full bg-slate-900/60 backdrop-blur-md rounded-2xl p-6 border border-slate-805 flex flex-col items-center shadow-xl space-y-5 my-6">
        <div class="p-3 bg-amber-500/10 text-amber-400 border border-amber-500/20 rounded-full animate-bounce">
          ${SVG_ICONS.alert}
        </div>

        <div class="text-center space-y-1">
          <h2 class="text-lg font-black tracking-tight text-slate-50">${t.resetTitle}</h2>
          <p class="text-xs text-slate-400">${t.resetSubtitle}</p>
        </div>

        <form id="recovery-verify-form" class="w-full space-y-4">
          <div class="bg-slate-950 p-3.5 rounded-xl border border-slate-850">
            <span class="text-[10px] text-slate-500 uppercase font-black block mb-1">
              ${currentLanguage === 'bn' ? 'সিকিউরিটি প্রশ্ন' : 'Security Question'}
            </span>
            <p class="text-xs font-semibold text-emerald-400">${selectedProfileToUnlock.securityQuestion || (currentLanguage === 'bn' ? 'কোনো প্রশ্ন দেয়া নেই।' : 'No custom question was set.')}</p>
          </div>

          <div class="space-y-1.5">
            <label class="text-xs text-slate-400 font-medium">${t.securityAnswerLabel}</label>
            <input id="recovery-answer-input" type="text" required placeholder="${t.securityAnswerPlaceholder}" class="w-full bg-slate-950 border border-slate-850 focus:border-emerald-500 rounded-xl px-3.5 py-2.5 text-xs outline-none transition-colors text-white" />
          </div>

          <div id="recovery-error-alert" class="hidden flex items-center gap-2 text-rose-450 text-xs bg-rose-500/10 rounded-lg p-2.5 border border-rose-500/20"></div>

          <div class="pt-1.5 space-y-2">
            <button type="submit" class="w-full bg-emerald-500 hover:bg-emerald-400 text-black font-extrabold rounded-xl py-3.5 transition-colors text-xs shadow-md cursor-pointer">
              ${t.resetBtn}
            </button>
            <button id="recovery-back-login" type="button" class="w-full bg-transparent hover:bg-slate-800 text-slate-400 hover:text-white text-[11px] font-bold py-2 rounded-xl transition-all cursor-pointer">
              ${t.backToLogin}
            </button>
          </div>
        </form>
      </div>
    `;
  }

  // Footer visual credits
  const footerHtml = `
    <footer class="w-full text-center py-4 text-[10px] text-slate-650 font-mono tracking-widest max-w-md mx-auto">
      LOCAL_VAULT_SANDBOX // REFL_P
    </footer>
  `;

  container.innerHTML = `
    ${headerHtml}
    <div class="flex-1 flex flex-col justify-center items-center max-w-md w-full mx-auto">
      ${mainBodyHtml}
    </div>
    ${footerHtml}
  `;

  return container;
}

// Create Cinematic Full Dashboard View
function createDashboardDOM() {
  const t = translations[currentLanguage];
  const container = document.createElement('div');
  container.className = "flex flex-col min-h-screen";

  // Filter video list connected directly to current profile credentials
  const profileVideos = allVideos.filter(v => !v.profileId || v.profileId === activeProfile?.id);

  // Apply Search, Category tags and Favorites filters
  const processedVideos = profileVideos.filter(v => {
    const matchSearch = v.title.toLowerCase().includes(searchFilterQuery.toLowerCase()) || 
                        v.description.toLowerCase().includes(searchFilterQuery.toLowerCase());
    const matchCategory = selectedCategoryFilter === 'all' || v.category === selectedCategoryFilter;
    const matchFav = !showOnlyFavoritesFilter || v.isFavorite;
    return matchSearch && matchCategory && matchFav;
  });

  // Category listing count generators
  const counts: Record<string, number> = {
    all: profileVideos.length,
    favorites: profileVideos.filter(v => v.isFavorite).length,
    personal: profileVideos.filter(v => v.category === 'personal').length,
    family: profileVideos.filter(v => v.category === 'family').length,
    travel: profileVideos.filter(v => v.category === 'travel').length,
    friends: profileVideos.filter(v => v.category === 'friends').length,
    uncategorized: profileVideos.filter(v => v.category === 'uncategorized' || !v.category).length
  };

  // ---------------- HEADER NAVIGATION MARKUP ----------------
  const profileBadgeHtml = activeProfile ? `
    <div class="flex items-center gap-2 bg-slate-950/80 px-2.5 py-1.5 rounded-xl border border-slate-850 shadow-sm">
      <div class="w-5.5 h-5.5 rounded-full ${activeProfile.avatarColor} flex items-center justify-center text-white font-black text-[10px] uppercase shadow">
        ${activeProfile.name.substring(0, 1).toUpperCase()}
      </div>
      <span class="text-[11px] font-bold text-slate-200 block max-w-[85px] truncate">
        ${activeProfile.name}
      </span>
    </div>
  ` : '';

  const headerHtml = `
    <header class="border-b border-slate-900 bg-slate-950/90 backdrop-blur sticky top-0 z-40 w-full">
      <div class="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <div class="flex items-center gap-2.5">
          <div class="bg-emerald-500/10 p-2 rounded-xl text-emerald-400 border border-emerald-500/20 shadow-inner">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="2" y="2" width="20" height="20" rx="2.18" ry="2.18"></rect><line x1="7" y1="2" x2="7" y2="22"></line><line x1="17" y1="2" x2="17" y2="22"></line><line x1="2" y1="12" x2="22" y2="12"></line><line x1="2" y1="7" x2="7" y2="7"></line><line x1="2" y1="17" x2="7" y2="17"></line><line x1="17" y1="17" x2="22" y2="17"></line><line x1="17" y1="7" x2="22" y2="7"></line></svg>
          </div>
          <div>
            <h1 class="text-sm sm:text-[15px] font-extrabold tracking-tight text-white leading-tight">
              ${t.appTitle}
            </h1>
            <p class="text-[9px] text-slate-450 hidden sm:block">${t.appSubtitle}</p>
          </div>
        </div>

        <div class="flex items-center gap-2 sm:gap-3">
          ${profileBadgeHtml}

          <button id="dashboard-lang-toggle" class="flex items-center justify-center p-2 rounded-xl bg-slate-900 border border-slate-850 hover:bg-slate-800 text-slate-400 hover:text-white transition-all cursor-pointer">
            ${SVG_ICONS.languages}
          </button>

          <button id="dashboard-tab-settings-btn" class="flex items-center gap-1.5 px-3 py-2 text-xs rounded-xl bg-slate-900 border border-slate-850 hover:bg-slate-800 text-slate-300 hover:text-white transition-all cursor-pointer">
            ${SVG_ICONS.settings}
            <span class="hidden md:inline">${currentLanguage === 'bn' ? 'সেটিংস' : 'Settings'}</span>
          </button>

          <button id="dashboard-logout-btn" class="flex items-center gap-1.5 px-3 py-2 text-xs rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-450 hover:bg-rose-500/20 hover:text-rose-400 transition-all cursor-pointer">
            ${SVG_ICONS.logout}
            <span class="hidden md:inline">${currentLanguage === 'bn' ? 'লগআউট' : 'Logout'}</span>
          </button>
        </div>
      </div>
    </header>
  `;

  // ---------------- MAIN LAYOUT BODY ----------------
  let viewContentHtml = '';

  if (activeTab === 'dashboard') {
    // CATEGORIES LIST WRAPPER HTML
    const getCatClass = (id: string) => selectedCategoryFilter === id 
      ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 font-extrabold' 
      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/40 border border-transparent';

    const categoryItem = (id: string, nameEn: string, nameBn: string, count: number, dotColorClass: string) => `
      <button data-cat-id="${id}" class="cat-filter-btn w-full flex items-center justify-between text-left px-3 py-2.5 rounded-xl transition-all cursor-pointer text-xs ${getCatClass(id)}">
        <div class="flex items-center gap-2.5 truncate">
          <span class="w-2.5 h-2.5 rounded-full ${dotColorClass}"></span>
          <span class="truncate">${currentLanguage === 'bn' ? nameBn : nameEn}</span>
        </div>
        <span class="px-1.5 py-0.5 rounded-md text-[9px] font-mono leading-none bg-slate-950 border border-slate-850 group-hover:bg-slate-900 text-slate-500 font-bold">${count}</span>
      </button>
    `;

    // VIDEO GALLERY CARDS
    let videosGridHtml = '';
    if (processedVideos.length === 0) {
      videosGridHtml = `
        <div class="col-span-full flex flex-col items-center justify-center text-center p-12 bg-slate-900/10 rounded-2xl border border-dashed border-slate-850/80 max-w-xl mx-auto my-6 space-y-4">
          <div class="p-4 bg-slate-900/50 rounded-full border border-slate-850">
            ${SVG_ICONS.inbox}
          </div>
          <div class="space-y-1">
            <h3 class="text-sm font-sans font-bold text-slate-200">${t.emptyVault}</h3>
            <p class="text-xs text-slate-400 max-w-sm mx-auto">${t.emptyVaultDesc}</p>
          </div>
        </div>
      `;
    } else {
      videosGridHtml = `
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          ${processedVideos.map(video => {
            const addedDate = new Date(video.createdAt).toLocaleDateString(currentLanguage === 'bn' ? 'bn-BD' : 'en-US', {
              year: 'numeric', month: 'short', day: 'numeric'
            });

            // If local video has no source url generating (blob is detached), we state it is secured
            const sourceUrl = video.type === 'file' ? (video.source || '#') : video.source;

            return `
              <div class="video-card bg-slate-900/30 rounded-2xl border border-slate-850/70 overflow-hidden flex flex-col hover:border-slate-800 hover:shadow-lg transition-all group relative">
                <!-- Preview Canvas area -->
                <div class="relative aspect-video bg-slate-950 overflow-hidden cursor-pointer play-video-trigger" data-video-id="${video.id}">
                  ${video.type === 'file' && sourceUrl !== '#' ? `
                    <video data-id="${video.id}" muted preload="metadata" loop class="hover-preview-video w-full h-full object-cover">
                      <source src="${sourceUrl}">
                    </video>
                  ` : `
                    <div class="w-full h-full flex items-center justify-center bg-slate-950 text-slate-600">
                      ${SVG_ICONS.fileVideo}
                    </div>
                  `}

                  <!-- Badge Category banner -->
                  <span class="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-slate-950/80 border border-slate-800 text-[9px] font-bold text-slate-350 tracking-wider capitalize">
                    ${video.category}
                  </span>

                  <!-- Play hovering visual circle -->
                  <div class="absolute inset-0 bg-slate-950/35 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <div class="w-12 h-12 rounded-full bg-emerald-500 flex items-center justify-center text-black shadow-lg transform scale-90 group-hover:scale-100 transition-transform">
                      ${SVG_ICONS.play}
                    </div>
                  </div>

                  <!-- Optional duration indicator -->
                  ${video.duration ? `
                    <span class="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded bg-slate-950/80 border border-slate-800 text-[8px] font-mono text-slate-400">
                      ${video.duration}
                    </span>
                  ` : ''}
                </div>

                <!-- Text metadata information -->
                <div class="p-4 flex-1 flex flex-col justify-between space-y-3.5">
                  <div class="space-y-1">
                    <h4 class="text-xs sm:text-sm font-bold text-slate-200 line-clamp-1 group-hover:text-emerald-400 transition-colors capitalize">${video.title}</h4>
                    <p class="text-[10px] sm:text-xs text-slate-450 line-clamp-2 leading-relaxed">${video.description || '...'}</p>
                  </div>

                  <div class="flex items-center justify-between pt-1 border-t border-slate-900 text-[9px] sm:text-[10px] text-slate-500">
                    <span class="font-mono">${addedDate}</span>

                    <div class="flex items-center gap-1.5">
                      <!-- Favorite Button toggle -->
                      <button data-id="${video.id}" class="fav-toggle-btn p-1.5 rounded-lg border border-slate-850 hover:border-slate-820 hover:bg-slate-900 transition-colors text-slate-400 cursor-pointer">
                        ${video.isFavorite ? SVG_ICONS.heartFilled : SVG_ICONS.heart}
                      </button>

                      <!-- Delete Video -->
                      <button data-id="${video.id}" class="delete-video-btn p-1.5 rounded-lg border border-slate-850/60 text-slate-500 hover:border-rose-500/20 hover:bg-rose-500/10 hover:text-rose-455 transition-colors cursor-pointer">
                        ${SVG_ICONS.trash}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;
    }

    viewContentHtml = `
      <div class="mx-auto max-w-7xl px-4 sm:px-6 py-6 flex-1 flex flex-col md:flex-row gap-6">
        
        <!-- SIDE PANEL ACTIONS & CATEGORIES -->
        <aside class="w-full md:w-64 md:shrink-0 flex flex-col space-y-4">
          <button id="add-video-trigger-btn" class="w-full py-3.5 px-4 bg-emerald-500 hover:bg-emerald-400 text-black font-extrabold text-xs rounded-xl flex items-center justify-center gap-2 shadow-md hover:scale-[1.01] transition-all cursor-pointer">
            ${SVG_ICONS.plus}
            <span>${t.addVideoBtn}</span>
          </button>

          <!-- Navigation categories menu card -->
          <div class="bg-slate-900/30 border border-slate-900 rounded-2xl p-4 space-y-3.5">
            <h3 class="text-[10px] font-sans font-bold uppercase tracking-widest text-slate-500 pl-1">
              ${currentLanguage === 'bn' ? 'ক্যাটাগরি প্লেলিস্ট' : 'Playlists'}
            </h3>
            
            <div class="space-y-1">
              ${categoryItem('all', 'All Videos', 'সব ভিডিও', counts.all, 'bg-slate-400')}
              ${categoryItem('favorites', 'Favorites Only', 'প্রিয় ভিডিও', counts.favorites, 'bg-rose-500')}
              <hr class="border-slate-900 my-2" />
              ${categoryItem('personal', 'Personal', 'ব্যক্তিগত', counts.personal, 'bg-indigo-500')}
              ${categoryItem('family', 'Family', 'পরিবার', counts.family, 'bg-pink-500')}
              ${categoryItem('travel', 'Travel', 'ভ্রমণ', counts.travel, 'bg-emerald-500')}
              ${categoryItem('friends', 'Friends', 'বন্ধু', counts.friends, 'bg-blue-500')}
              ${categoryItem('uncategorized', 'Uncategorized', 'ক্যাটাগরি ছাড়া', counts.uncategorized, 'bg-slate-600')}
            </div>
          </div>
        </aside>

        <!-- SECURE GALLERY INTERFACE -->
        <main class="flex-grow space-y-6">
          
          <!-- SEARCH & SECTIONS FILTER BOARD -->
          <div class="bg-slate-900/20 border border-slate-900 rounded-2xl p-4 flex flex-col md:flex-row items-center gap-4">
            
            <!-- Searching -->
            <div class="relative w-full md:flex-1">
              <span class="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500">${SVG_ICONS.search}</span>
              <input id="gallery-search-input" type="text" value="${searchFilterQuery}" placeholder="${t.searchPlaceholder}" class="w-full bg-slate-950 border border-slate-850 focus:border-emerald-500 rounded-xl pl-10 pr-4 py-2.5 text-xs outline-none transition-all text-white" />
            </div>

            <!-- Favorite Switch checkbox -->
            <button id="favorite-toggle-filter-btn" class="w-full md:w-auto px-4 py-2.5 rounded-xl text-xs border transition-all cursor-pointer flex items-center justify-center gap-2 ${showOnlyFavoritesFilter ? 'bg-rose-500/10 border-rose-500/30 text-rose-400 font-bold' : 'bg-slate-950 border-slate-850 text-slate-400 hover:text-white'}">
              ${showOnlyFavoritesFilter ? SVG_ICONS.heartFilled : SVG_ICONS.heart}
              <span>${t.favoritesFilter}</span>
            </button>
          </div>

          <!-- Videos Gallery element renderer -->
          ${videosGridHtml}

        </main>
      </div>
    `;
  }

  // ---------------- SECURITY & GENERAL SETTINGS PANEL ----------------
  else if (activeTab === 'settings') {
    const errorAlert = '';
    const successAlert = '';

    const profilesRowsHtml = profiles.map(p => {
      const isActive = p.id === activeProfile?.id;
      return `
        <div class="flex items-center justify-between p-2.5 bg-slate-950 border border-slate-850/60 rounded-xl">
          <div class="flex items-center gap-3">
            <div class="w-7 h-7 rounded-full ${p.avatarColor} flex items-center justify-center text-white font-extrabold text-[10px] uppercase shadow-inner">
              ${p.name.substring(0, 1).toUpperCase()}
            </div>
            <div class="leading-none space-y-1">
              <p class="text-xs font-bold text-slate-200">${p.name}</p>
              <p class="text-[8px] font-mono text-slate-500">
                ${isActive ? (currentLanguage === 'bn' ? 'লগ-ইন করা' : 'Logged In') : (currentLanguage === 'bn' ? 'সুরক্ষিত' : 'Encrypted')}
              </p>
            </div>
          </div>

          <div class="flex items-center gap-2">
            ${!isActive ? `
              <button data-profile-id="${p.id}" class="delete-profile-btn p-1.5 text-rose-450 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-all cursor-pointer" title="${currentLanguage === 'bn' ? 'মুছে ফেলুন' : 'Delete Account'}">
                ${SVG_ICONS.trash}
              </button>
            ` : `
              <span class="text-[8px] text-emerald-400 font-bold bg-emerald-500/10 border border-emerald-500/15 px-1.5 py-0.5 rounded uppercase">
                ${currentLanguage === 'bn' ? 'সক্রিয়' : 'Active'}
              </span>
            `}
          </div>
        </div>
      `;
    }).join('');

    viewContentHtml = `
      <div class="mx-auto max-w-4xl px-4 py-8 space-y-6 flex-1">
        <button id="settings-back-to-dashboard" class="flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition-colors cursor-pointer mb-2">
          ${SVG_ICONS.chevronLeft}
          <span>${currentLanguage === 'bn' ? 'ড্যাশবোর্ডে ফিরে যান' : 'Back to Dashboard'}</span>
        </button>

        <div class="bg-slate-900/40 rounded-2xl border border-slate-850 p-6 md:p-8">
          <div class="grid grid-cols-1 md:grid-cols-3 gap-8 divide-y md:divide-y-0 md:divide-x divide-slate-850/80">
            
            <!-- COLUMN 1: PIN CODE CHANGE -->
            <div class="space-y-4">
              <div class="flex items-center gap-2 text-emerald-400 pb-1">
                ${SVG_ICONS.lock}
                <h3 class="text-xs font-bold uppercase tracking-wider text-slate-200">${t.changePinTitle}</h3>
              </div>
              
              <form id="settings-pin-form" class="space-y-3">
                <div class="space-y-1">
                  <span class="text-[10px] text-slate-450 uppercase font-bold text-center block">${t.currentPinLabel}</span>
                  <input id="settings-current-pin" type="password" required maxLength="4" placeholder="••••" class="w-full text-center bg-slate-950 border border-slate-850 rounded-xl py-2 text-sm font-semibold tracking-widest outline-none text-white font-mono" />
                </div>

                <div class="space-y-1">
                  <span class="text-[10px] text-slate-455 uppercase font-bold text-center block">${t.newPinLabel}</span>
                  <input id="settings-new-pin" type="password" required maxLength="4" placeholder="••••" class="w-full text-center bg-slate-950 border border-slate-850 rounded-xl py-2 text-sm font-semibold tracking-widest outline-none text-white font-mono" />
                </div>

                <div id="settings-pin-alert-error" class="hidden text-rose-455 text-[10px] bg-rose-500/10 rounded-xl py-2 px-3 border border-rose-500/20 text-center"></div>
                <div id="settings-pin-alert-success" class="hidden text-emerald-400 text-[10px] bg-emerald-500/10 rounded-xl py-2 px-3 border border-emerald-500/20 text-center"></div>

                <button type="submit" class="px-4 py-2.5 bg-slate-950 hover:bg-slate-850 text-slate-350 hover:text-white rounded-xl text-xs border border-slate-850 font-bold transition-all cursor-pointer w-full text-center font-sans">
                  ${t.changePinBtn}
                </button>
              </form>
            </div>

            <!-- COLUMN 2: MULTI PROFILE ACCOUNTS -->
            <div class="space-y-4 pt-6 md:pt-0 md:pl-6">
              <div class="flex items-center gap-2 text-indigo-400 pb-1">
                ${SVG_ICONS.users}
                <h3 class="text-xs font-bold uppercase tracking-wider text-slate-200">${t.profilesBtn}</h3>
              </div>
              
              <div id="settings-profiles-container" class="space-y-2 max-h-[155px] overflow-y-auto pr-1">
                ${profilesRowsHtml}
              </div>

              <div id="settings-profile-alert-msg" class="hidden text-emerald-450 text-[10px] bg-emerald-500/10 rounded-xl py-2 px-3 border border-emerald-500/20 text-center"></div>

              <button id="settings-profile-logout-btn" class="w-full py-2 bg-slate-950 hover:bg-slate-850 text-slate-350 hover:text-white rounded-xl text-xs border border-slate-850 font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer">
                ${SVG_ICONS.lock}
                <span>${currentLanguage === 'bn' ? 'ইউজার পরিবর্তন / লগআউট' : 'Switch User ID / Logout'}</span>
              </button>
            </div>

            <!-- COLUMN 3: GENERAL WIPE RESET -->
            <div class="space-y-4 pt-6 md:pt-0 md:pl-6">
              <div class="flex items-center gap-2 text-rose-450 pb-1">
                ${SVG_ICONS.alert}
                <h3 class="text-xs font-bold uppercase tracking-wider text-slate-200">${t.resetVault}</h3>
              </div>

              <p class="text-[10px] text-slate-450 leading-relaxed">
                ⚠️ ${t.resetVaultConfirm}
              </p>

              <div class="flex flex-col gap-2">
                <input id="wipe-confirm-text-input" type="text" placeholder="${currentLanguage === 'bn' ? "'DELETE' লিখুন" : "Type 'DELETE'"}" class="w-full bg-slate-950 border border-slate-850 focus:border-rose-500 rounded-xl px-3 py-2.5 text-xs outline-none font-mono text-center text-white" />
                <button id="wipe-factory-submit" class="w-full py-2.5 bg-rose-500/10 hover:bg-rose-500/15 text-rose-400 border border-rose-500/20 rounded-xl text-xs font-bold transition-all cursor-pointer font-sans">
                  ${t.wipeBtn}
                </button>
              </div>
            </div>

          </div>
        </div>
      </div>
    `;
  }

  // ---------------- MODAL OVERLAY: ADD SECURE VIDEO ----------------
  let modalOverlayHtml = '';
  if (showAddVideoModal) {
    modalOverlayHtml = `
      <div id="add-video-modal-backdrop" class="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
        <div class="bg-slate-900 border border-slate-850 rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4 animate-scaleUp">
          <div class="flex items-center justify-between pb-2 border-b border-slate-850">
            <h3 class="text-sm font-bold text-slate-100 flex items-center gap-1.5">
              ${SVG_ICONS.fileVideo}
              <span>${t.addVideoBtn}</span>
            </h3>
            <button id="close-add-video-modal-btn" class="text-slate-500 hover:text-slate-350 p-1 rounded-lg transition-colors cursor-pointer">✕</button>
          </div>

          <form id="add-video-form" class="space-y-4">
            
            <div class="space-y-1">
              <label class="text-xs text-slate-400 font-bold uppercase block">${t.titleLabel}</label>
              <input id="add-video-title" type="text" required placeholder="${currentLanguage === 'bn' ? 'যেমন: পারিবারিক ট্যুর ২০১৬' : 'e.g., Family Vacation'}" class="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3.5 py-2.5 text-xs outline-none text-white" />
            </div>

            <div class="space-y-1">
              <label class="text-xs text-slate-400 font-bold uppercase block">${t.descLabel}</label>
              <textarea id="add-video-desc" rows="2" placeholder="..." class="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3.5 py-2.5 text-xs outline-none text-white"></textarea>
            </div>

            <div class="space-y-1">
              <label class="text-xs text-slate-400 font-bold uppercase block">${t.categoryLabel}</label>
              <select id="add-video-category" class="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3 py-2.5 text-xs outline-none text-slate-300">
                <option value="personal">${currentLanguage === 'bn' ? 'ব্যক্তিগত' : 'Personal'}</option>
                <option value="family">${currentLanguage === 'bn' ? 'পরিবার' : 'Family'}</option>
                <option value="travel">${currentLanguage === 'bn' ? 'ভ্রমণ' : 'Travel'}</option>
                <option value="friends">${currentLanguage === 'bn' ? 'বন্ধু' : 'Friends'}</option>
                <option value="uncategorized">${currentLanguage === 'bn' ? 'ক্যাটাগরি ছাড়া' : 'Uncategorized'}</option>
              </select>
            </div>

            <!-- Drag and drop local input loader -->
            <div class="space-y-1.5">
              <label class="text-xs text-slate-400 font-bold uppercase block">${t.typeLabel}</label>
              <div id="drop-zone" class="border-2 border-dashed border-slate-800 hover:border-emerald-500/40 rounded-xl p-5 text-center cursor-pointer bg-slate-950 transition-colors relative">
                <input id="file-uploader-hidden" type="file" accept="video/*" class="hidden" />
                <div class="space-y-1">
                  <div class="text-emerald-400 mx-auto w-fit">${SVG_ICONS.fileVideo}</div>
                  <p id="drop-zone-status-text" class="text-xs text-slate-400 max-w-xs mx-auto">${t.fileUploadPlaceholder}</p>
                </div>
              </div>
            </div>

            <div id="upload-status-alert" class="hidden text-[10px] p-2.5 bg-slate-950 rounded-xl border border-slate-850 text-slate-450 truncate"></div>

            <button type="submit" id="submit-upload-video-form" disabled class="w-full py-3 bg-emerald-500 hover:bg-emerald-400 text-black font-extrabold text-xs tracking-wide rounded-xl shadow-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
              ${t.saveVideoBtn}
            </button>
          </form>
        </div>
      </div>
    `;
  }

  // ---------------- MODAL OVERLAY: CINEMATIC VIDEO PLAYBACK ----------------
  let playbackOverlayHtml = '';
  if (currentVideoPlaying) {
    const videoSrc = currentVideoPlaying.type === 'file' ? (currentVideoPlaying.source || '') : currentVideoPlaying.source;
    playbackOverlayHtml = `
      <div id="video-playback-backdrop" class="fixed inset-0 bg-black/95 flex flex-col justify-between z-50 p-4">
        
        <!-- Playback Top Header bar -->
        <header class="w-full flex justify-between items-center max-w-4xl mx-auto py-2">
          <div class="flex items-center gap-2">
            <span class="px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-[9px] font-bold text-slate-400 tracking-widest capitalize">${currentVideoPlaying.category}</span>
            <h3 class="text-xs sm:text-sm font-bold text-slate-200 capitalize truncate max-w-[180px] sm:max-w-xs">${currentVideoPlaying.title}</h3>
          </div>
          <button id="close-video-playback-overlay-btn" class="bg-slate-900 hover:bg-slate-800 border border-slate-800 px-3 py-1.5 rounded-xl text-xs text-slate-350 hover:text-white transition-colors cursor-pointer">✕</button>
        </header>

        <!-- Dynamic video player view element -->
        <div class="flex-1 w-full max-w-4xl mx-auto flex items-center justify-center relative">
          ${videoSrc ? `
            <video id="vault-immersive-player" controls autoplay class="w-full max-h-[72vh] rounded-xl border border-slate-900 shadow-2xl bg-black">
              <source src="${videoSrc}">
            </video>
          ` : `
            <div class="text-center space-y-2">
              <p class="text-rose-450 text-xs">${currentLanguage === 'bn' ? 'ভিডিও ফাইলটি উদ্ধার করা অসম্ভব।' : 'Could not stream or retrieve the decrypted data.'}</p>
            </div>
          `}
        </div>

        <!-- Brief narrative desc footer -->
        <footer class="w-full text-center py-4 text-xs text-slate-400 max-w-xl mx-auto space-y-1">
          <p class="italic text-slate-300">"${currentVideoPlaying.description || ''}"</p>
        </footer>
      </div>
    `;
  }

  // Compile entire structure templates
  container.innerHTML = `
    ${headerHtml}
    ${viewContentHtml}
    ${modalOverlayHtml}
    ${playbackOverlayHtml}
  `;

  return container;
}

// BIND DYNAMIC ACTIONS EVENT HANDLERS
function bindEventHandlers() {
  if (isLocked) {
    bindLockScreenListeners();
  } else {
    bindDashboardListeners();
  }
}

// Event bindings inside secure Lock screen
function bindLockScreenListeners() {
  // Lang Toggle trigger
  const btnLang = document.getElementById('lock-screen-lang-toggle');
  if (btnLang) {
    btnLang.addEventListener('click', () => {
      switchAppLanguage(currentLanguage === 'en' ? 'bn' : 'en');
    });
  }

  // Profile selection triggers
  const profileBtns = document.querySelectorAll('.profile-card-btn');
  profileBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const pid = btn.getAttribute('data-profile-id');
      const found = profiles.find(p => p.id === pid);
      if (found) {
        selectedProfileToUnlock = found;
        inputPinBuffer = '';
        lockScreenMode = 'unlock';
        renderApp();
      }
    });
  });

  // Action: Setup Profile link in dialpad screen
  const linkReg = document.getElementById('setup-another-profile-link');
  if (linkReg) {
    linkReg.addEventListener('click', () => {
      selectedProfileToUnlock = null;
      inputPinBuffer = '';
      inputConfirmPinBuffer = '';
      selectedAvatarColor = AVATAR_COLORS[0];
      lockScreenMode = 'setup';
      renderApp();
    });
  }

  // Unlock backing option
  const backListBtn = document.getElementById('unlock-back-to-list');
  if (backListBtn) {
    backListBtn.addEventListener('click', () => {
      selectedProfileToUnlock = null;
      lockScreenMode = 'list';
      renderApp();
    });
  }

  // FORGOT PIN QUESTION LINK METHOD
  const forgotBtn = document.getElementById('forgot-pin-trigger');
  if (forgotBtn) {
    forgotBtn.addEventListener('click', () => {
      lockScreenMode = 'recovery';
      renderApp();
    });
  }

  // Dialpad numeral buttons
  const keypadDigits = document.querySelectorAll('.keypad-digit');
  keypadDigits.forEach(kbd => {
    kbd.addEventListener('click', () => {
      const char = kbd.getAttribute('data-key');
      if (char && inputPinBuffer.length < 4) {
        inputPinBuffer += char;
        const errDiv = document.getElementById('unlock-error-container');
        if (errDiv) errDiv.classList.add('hidden');
        renderApp();

        // If completed 4 digits, immediately submit verification
        if (inputPinBuffer.length === 4) {
          setTimeout(() => {
            if (selectedProfileToUnlock && selectedProfileToUnlock.passcode === inputPinBuffer) {
              // Unlock!
              activeProfile = selectedProfileToUnlock;
              isLocked = false;
              
              // Persist active logged profile in config settings db
              const updateConfig = appSettings || { passcode: activeProfile.passcode, isLockEnabled: true };
              updateConfig.activeProfileId = activeProfile.id;
              saveAppSettings(updateConfig).then(() => {
                appSettings = updateConfig;
              });

              inputPinBuffer = '';
              renderApp();
            } else {
              const errDiv = document.getElementById('unlock-error-container');
              if (errDiv) {
                errDiv.innerText = translations[currentLanguage].wrongPin;
                errDiv.classList.remove('hidden');
              }
              inputPinBuffer = '';
              setTimeout(() => {
                renderApp();
              }, 400);
            }
          }, 150);
        }
      }
    });
  });

  // Direct keypad backspace deleting
  const keypadBackspace = document.getElementById('keypad-backspace');
  if (keypadBackspace) {
    keypadBackspace.addEventListener('click', () => {
      if (inputPinBuffer.length > 0) {
        inputPinBuffer = inputPinBuffer.slice(0, -1);
        renderApp();
      }
    });
  }

  // ---------------- SETUP ACCOUNT VIEW LISTENERS ----------------
  const backSetupBtn = document.getElementById('setup-back-btn');
  if (backSetupBtn) {
    backSetupBtn.addEventListener('click', () => {
      inputPinBuffer = '';
      lockScreenMode = 'list';
      renderApp();
    });
  }

  // Color Swatches
  const swatchBtns = document.querySelectorAll('.avatar-swatch-btn');
  swatchBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const color = btn.getAttribute('data-color');
      if (color) {
        selectedAvatarColor = color;
        renderApp();
      }
    });
  });

  // Keypad inside Registration form
  const setupKeyBtns = document.querySelectorAll('.setup-key-btn');
  setupKeyBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const digit = btn.getAttribute('data-num');
      if (digit) {
        if (inputPinBuffer.length < 4) {
          inputPinBuffer += digit;
        } else if (inputConfirmPinBuffer.length < 4) {
          inputConfirmPinBuffer += digit;
        }
        renderApp();
      }
    });
  });

  const setupClear = document.getElementById('setup-key-clear');
  if (setupClear) {
    setupClear.addEventListener('click', () => {
      inputPinBuffer = '';
      inputConfirmPinBuffer = '';
      renderApp();
    });
  }

  const setupDel = document.getElementById('setup-key-back');
  if (setupDel) {
    setupDel.addEventListener('click', () => {
      if (inputConfirmPinBuffer.length > 0) {
        inputConfirmPinBuffer = inputConfirmPinBuffer.slice(0, -1);
      } else if (inputPinBuffer.length > 0) {
        inputPinBuffer = inputPinBuffer.slice(0, -1);
      }
      renderApp();
    });
  }

  const setupVis = document.getElementById('setup-toggle-pin-visibility');
  if (setupVis) {
    setupVis.addEventListener('click', () => {
      showPinPreview = !showPinPreview;
      renderApp();
    });
  }

  // Setup form submission
  const setupForm = document.getElementById('setup-profile-form') as HTMLFormElement;
  if (setupForm) {
    // autofill back the pre-typed input fields
    const nameInput = document.getElementById('setup-profile-name') as HTMLInputElement;
    const qInput = document.getElementById('setup-profile-question') as HTMLInputElement;
    const aInput = document.getElementById('setup-profile-answer') as HTMLInputElement;
    
    // displays PIN values
    const pinDisp = document.getElementById('setup-pin-display') as HTMLInputElement;
    const confirmDisp = document.getElementById('setup-confirmpin-display') as HTMLInputElement;
    if (pinDisp) pinDisp.value = inputPinBuffer;
    if (confirmDisp) confirmDisp.value = inputConfirmPinBuffer;

    setupForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = nameInput.value.trim();
      const q = qInput.value.trim();
      const ans = aInput.value.trim();

      const alertEl = document.getElementById('setup-error-alert');
      if (alertEl) alertEl.classList.add('hidden');

      if (!name) {
        showSetupError(currentLanguage === 'bn' ? 'ইউজার আইডির নাম দেওয়া আবশ্যক।' : 'User ID name is required.');
        return;
      }
      if (inputPinBuffer.length !== 4) {
        showSetupError(currentLanguage === 'bn' ? 'পিন অবশ্যই ৪ সংখ্যা হতে হবে।' : 'PIN code must be exactly 4 digits.');
        return;
      }
      if (inputPinBuffer !== inputConfirmPinBuffer) {
        showSetupError(translations[currentLanguage].pinMismatch);
        return;
      }
      if (!q || !ans) {
        showSetupError(currentLanguage === 'bn' ? 'সিকিউরিটি প্রশ্ন এবং উত্তর প্রদান করুন।' : 'Security validation credentials required.');
        return;
      }

      const freshProfile: Profile = {
        id: 'user_' + Date.now(),
        name,
        passcode: inputPinBuffer,
        securityQuestion: q,
        securityAnswer: ans.toLowerCase(),
        avatarColor: selectedAvatarColor,
        createdAt: Date.now()
      };

      try {
        const nextList = [...profiles, freshProfile];
        await saveProfiles(nextList);
        profiles = nextList;

        selectedProfileToUnlock = freshProfile;
        lockScreenMode = 'unlock';
        inputPinBuffer = '';
        inputConfirmPinBuffer = '';
        renderApp();
      } catch (err) {
        console.error(err);
        showSetupError('Database save error.');
      }
    });
  }

  // ---------------- RECOVERY ANSWER PASSWORD RESET SECTION ----------------
  const recoveryForm = document.getElementById('recovery-verify-form');
  if (recoveryForm && selectedProfileToUnlock) {
    recoveryForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const ansInp = (document.getElementById('recovery-answer-input') as HTMLInputElement).value.trim().toLowerCase();
      
      const realAnswer = selectedProfileToUnlock?.securityAnswer?.toLowerCase();
      if (ansInp === realAnswer) {
        // Validation passes: force reset new PIN selection
        lockScreenMode = 'setup';
        selectedAvatarColor = selectedProfileToUnlock?.avatarColor || AVATAR_COLORS[0];
        inputPinBuffer = '';
        inputConfirmPinBuffer = '';
        renderApp();
      } else {
        const errObj = document.getElementById('recovery-error-alert');
        if (errObj) {
          errObj.innerText = currentLanguage === 'bn' ? 'ভুল সিকিউরিটি উত্তর! দয়া করে সঠিক উত্তরটি লিখুন।' : 'Incorrect security answer! Please try again.';
          errObj.classList.remove('hidden');
        }
      }
    });

    const recoveryBack = document.getElementById('recovery-back-login');
    if (recoveryBack) {
      recoveryBack.addEventListener('click', () => {
        lockScreenMode = 'unlock';
        renderApp();
      });
    }
  }
}

// Handler helper alert
function showSetupError(msg: string) {
  const alertEl = document.getElementById('setup-error-alert');
  if (alertEl) {
    alertEl.innerText = msg;
    alertEl.classList.remove('hidden');
  }
}

// Event bindings inside active unlocked Dashboard
function bindDashboardListeners() {
  const t = translations[currentLanguage];

  // Header language toggler
  const dashLang = document.getElementById('dashboard-lang-toggle');
  if (dashLang) {
    dashLang.addEventListener('click', () => {
      switchAppLanguage(currentLanguage === 'en' ? 'bn' : 'en');
    });
  }

  // Back dashboard switcher
  const backDashBtn = document.getElementById('settings-back-to-dashboard');
  if (backDashBtn) {
    backDashBtn.addEventListener('click', () => {
      activeTab = 'dashboard';
      renderApp();
    });
  }

  // Switch to settings
  const goSettingsBtn = document.getElementById('dashboard-tab-settings-btn');
  if (goSettingsBtn) {
    goSettingsBtn.addEventListener('click', () => {
      activeTab = 'settings';
      renderApp();
    });
  }

  // Logout / Locking
  const logoutBtn = document.getElementById('dashboard-logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      isLocked = true;
      activeProfile = null;
      selectedProfileToUnlock = profiles.length === 1 ? profiles[0] : null;
      lockScreenMode = profiles.length === 1 ? 'unlock' : 'list';
      renderApp();
    });
  }

  // Category tags choosing filters
  const catFilterBtns = document.querySelectorAll('.cat-filter-btn');
  catFilterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const cat = btn.getAttribute('data-cat-id');
      if (cat) {
        selectedCategoryFilter = cat;
        renderApp();
      }
    });
  });

  // Favorite quick filter
  const favFilter = document.getElementById('favorite-toggle-filter-btn');
  if (favFilter) {
    favFilter.addEventListener('click', () => {
      showOnlyFavoritesFilter = !showOnlyFavoritesFilter;
      renderApp();
    });
  }

  // Live typing search input
  const searchInp = document.getElementById('gallery-search-input') as HTMLInputElement;
  if (searchInp) {
    searchInp.addEventListener('input', () => {
      searchFilterQuery = searchInp.value;
    });
  }

  // Star favorites card modification
  const cardFavBtns = document.querySelectorAll('.fav-toggle-btn');
  cardFavBtns.forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const id = btn.getAttribute('data-id');
      const video = allVideos.find(v => v.id === id);
      if (video) {
        video.isFavorite = !video.isFavorite;
        await saveVideo(video);
        renderApp();
      }
    });
  });

  // Delete specific video from DB
  const cardTrashBtns = document.querySelectorAll('.delete-video-btn');
  cardTrashBtns.forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const id = btn.getAttribute('data-id');
      if (id) {
        const video = allVideos.find(v => v.id === id);
        const title = video ? video.title : 'this';
        const confirmMsg = currentLanguage === 'bn' 
          ? `আপনি কি নিশ্চিত যে '${title}' ভিডিওটি ভল্ট থেকে মুছে ফেলবেন?` 
          : `Are you sure you want to delete '${title}' from the vault?`;
        
        if (confirm(confirmMsg)) {
          await deleteVideoFromDb(id);
          // Refresh list
          allVideos = await getAllVideos();
          renderApp();
        }
      }
    });
  });

  // Animated hover-preview loop binding play triggers
  const videoCards = document.querySelectorAll('.play-video-trigger');
  videoCards.forEach(card => {
    card.addEventListener('click', () => {
      const id = card.getAttribute('data-video-id');
      const found = allVideos.find(v => v.id === id);
      if (found) {
        currentVideoPlaying = found;
        renderApp();
      }
    });

    const vNode = card.querySelector('video') as HTMLVideoElement | null;
    if (vNode) {
      card.addEventListener('mouseenter', () => {
        try {
          // Play silent preview loop
          vNode.play().catch(() => {});
        } catch (err) {}
      });

      card.addEventListener('mouseleave', () => {
        try {
          vNode.pause();
          vNode.currentTime = 0;
        } catch (err) {}
      });
    }
  });

  // ---------------- ADD NEW SECURE VIDEO MODAL TRIMS ----------------
  const openModalBtn = document.getElementById('add-video-trigger-btn');
  if (openModalBtn) {
    openModalBtn.addEventListener('click', () => {
      showAddVideoModal = true;
      renderApp();
    });
  }

  const closeModalBtn = document.getElementById('close-add-video-modal-btn');
  if (closeModalBtn) {
    closeModalBtn.addEventListener('click', () => {
      showAddVideoModal = false;
      renderApp();
    });
  }

  // Backup backdrop close triggers
  const modalBackdrop = document.getElementById('add-video-modal-backdrop');
  if (modalBackdrop) {
    modalBackdrop.addEventListener('click', (e) => {
      if (e.target === modalBackdrop) {
        showAddVideoModal = false;
        renderApp();
      }
    });
  }

  // Drag-and-drop file uploader triggers
  const dropZone = document.getElementById('drop-zone');
  const fileInp = document.getElementById('file-uploader-hidden') as HTMLInputElement;
  const submitUploadVideoBtn = document.getElementById('submit-upload-video-form') as HTMLButtonElement;
  let cachedBlob: Blob | null = null;
  let cachedName = '';
  let cachedSizeStr = '';

  if (dropZone && fileInp) {
    dropZone.addEventListener('click', () => {
      fileInp.click();
    });

    // File choosing binding
    fileInp.addEventListener('change', (e) => {
      const files = (e.target as HTMLInputElement).files;
      if (files && files.length > 0) {
        handleReceivedFile(files[0]);
      }
    });

    // drag over
    dropZone.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropZone.classList.add('border-emerald-500');
    });

    dropZone.addEventListener('dragleave', () => {
      dropZone.classList.remove('border-emerald-500');
    });

    dropZone.addEventListener('drop', (e) => {
      e.preventDefault();
      dropZone.classList.remove('border-emerald-500');
      const files = (e as DragEvent).dataTransfer?.files;
      if (files && files.length > 0) {
        handleReceivedFile(files[0]);
      }
    });
  }

  function handleReceivedFile(file: File) {
    if (!file.type.startsWith('video/')) {
      alert(currentLanguage === 'bn' ? 'দয়া করে একটি সঠিক ভিডিও ফাইল আপলোড করুন!' : 'Please supply a standard video file format.');
      return;
    }

    cachedBlob = file;
    cachedName = file.name;
    const mb = file.size / (1024 * 1024);
    cachedSizeStr = mb.toFixed(1) + ' MB';

    // Update uploader area text
    const statusText = document.getElementById('drop-zone-status-text');
    if (statusText) {
      statusText.innerText = `✓ Selected: ${cachedName} (${cachedSizeStr})`;
      statusText.classList.add('text-emerald-400');
    }

    const titleInput = document.getElementById('add-video-title') as HTMLInputElement;
    if (titleInput && !titleInput.value) {
      titleInput.value = cachedName.split('.').slice(0, -1).join('.');
    }

    if (submitUploadVideoBtn) {
      submitUploadVideoBtn.removeAttribute('disabled');
    }
  }

  // Video saving form submission
  const addVideoForm = document.getElementById('add-video-form') as HTMLFormElement;
  if (addVideoForm) {
    addVideoForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const title = (document.getElementById('add-video-title') as HTMLInputElement).value.trim();
      const desc = (document.getElementById('add-video-desc') as HTMLTextAreaElement).value.trim();
      const category = (document.getElementById('add-video-category') as HTMLSelectElement).value;

      if (!title || !cachedBlob) return;

      const uploadAlert = document.getElementById('upload-status-alert');
      if (uploadAlert) {
        uploadAlert.innerText = currentLanguage === 'bn' ? 'ভিডিও ফাইলটি অফলাইন ব্রাউজারে এনক্রিপ্ট ও লোড করা হচ্ছে...' : 'Encrypting media file payload... Please wait...';
        uploadAlert.classList.remove('hidden');
      }

      const generatedId = 'vid_' + Date.now();
      const newVideo: VideoItem = {
        id: generatedId,
        profileId: activeProfile?.id,
        title,
        description: desc,
        category,
        type: 'file',
        source: '',
        blob: cachedBlob,
        isFavorite: false,
        createdAt: Date.now(),
        size: cachedBlob.size,
        duration: ''
      };

      try {
        await saveVideo(newVideo);
        showAddVideoModal = false;
        
        // Refresh local memory and arrays
        allVideos = await getAllVideos();
        renderApp();
      } catch (err) {
        console.error(err);
        alert('Upload and decryption setup failure.');
      }
    });
  }

  // ---------------- CLOSED IMMERSIVE PLAYBACK OVERLAY listeners ----------------
  const closePlayBtn = document.getElementById('close-video-playback-overlay-btn');
  if (closePlayBtn) {
    closePlayBtn.addEventListener('click', () => {
      currentVideoPlaying = null;
      renderApp();
    });
  }

  const pbBackdrop = document.getElementById('video-playback-backdrop');
  if (pbBackdrop) {
    pbBackdrop.addEventListener('click', (e) => {
      if (e.target === pbBackdrop) {
        currentVideoPlaying = null;
        renderApp();
      }
    });
  }

  // ---------------- COLUMN SETTINGS VIEW EVENT TRIGGERS ----------------
  const settingsPinForm = document.getElementById('settings-pin-form') as HTMLFormElement;
  if (settingsPinForm) {
    settingsPinForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const currentPin = (document.getElementById('settings-current-pin') as HTMLInputElement).value;
      const newPin = (document.getElementById('settings-new-pin') as HTMLInputElement).value;

      const errDiv = document.getElementById('settings-pin-alert-error');
      const succDiv = document.getElementById('settings-pin-alert-success');
      if (errDiv) errDiv.classList.add('hidden');
      if (succDiv) succDiv.classList.add('hidden');

      if (!activeProfile) return;

      if (currentPin !== activeProfile.passcode) {
        if (errDiv) {
          errDiv.innerText = currentLanguage === 'bn' ? 'বর্তমান পিনটি সঠিক নয়।' : 'Current PIN code is incorrect.';
          errDiv.classList.remove('hidden');
        }
        return;
      }

      if (newPin.length !== 4) {
        if (errDiv) {
          errDiv.innerText = currentLanguage === 'bn' ? 'পিন অবশ্যই ৪ সংখ্যার হতে হবে।' : 'New PIN must be exactly 4 digits.';
          errDiv.classList.remove('hidden');
        }
        return;
      }

      // Perform update profile record
      const updatedActiveProfile = {
        ...activeProfile,
        passcode: newPin
      };

      const nextProfiles = profiles.map(p => p.id === activeProfile?.id ? updatedActiveProfile : p);

      try {
        await saveProfiles(nextProfiles);
        profiles = nextProfiles;
        activeProfile = updatedActiveProfile;

        if (appSettings) {
          appSettings.passcode = newPin;
          await saveAppSettings(appSettings);
        }

        if (succDiv) {
          succDiv.innerText = currentLanguage === 'bn' ? 'পিন কোড সফলভাবে পরিবর্তন হয়েছে!' : 'PIN credentials updated!';
          succDiv.classList.remove('hidden');
        }

        (document.getElementById('settings-current-pin') as HTMLInputElement).value = '';
        (document.getElementById('settings-new-pin') as HTMLInputElement).value = '';
      } catch (err) {
        console.error(err);
      }
    });
  }

  // Switch Profiles logout trigger
  const settingsLogoutObj = document.getElementById('settings-profile-logout-btn');
  if (settingsLogoutObj) {
    settingsLogoutObj.addEventListener('click', () => {
      isLocked = true;
      activeProfile = null;
      selectedProfileToUnlock = profiles.length === 1 ? profiles[0] : null;
      lockScreenMode = profiles.length === 1 ? 'unlock' : 'list';
      renderApp();
    });
  }

  // Secure profiled account deletion triggers
  const deleteProfileBtns = document.querySelectorAll('.delete-profile-btn');
  deleteProfileBtns.forEach(btn => {
    btn.addEventListener('click', async () => {
      const pid = btn.getAttribute('data-profile-id');
      if (pid) {
        const pObj = profiles.find(p => p.id === pid);
        const name = pObj ? pObj.name : 'this ID';
        const confirmMsg = currentLanguage === 'bn'
          ? `আপনি কি নিশ্চিত যে '${name}' আইডিটি এবং এর ভেতরের সব ভিডিও মুছে ফেলবেন? এটি আর ফিরিয়ে আনা যাবে না!`
          : `Are you sure you want to delete profile ID '${name}' and permanent wipe all of its videos?`;

        if (confirm(confirmMsg)) {
          // Filter profile out
          const nextProfilesList = profiles.filter(p => p.id !== pid);
          await saveProfiles(nextProfilesList);
          profiles = nextProfilesList;

          // Cascading delete video items linked to this ID
          const vidsMatch = allVideos.filter(v => v.profileId === pid);
          for (const item of vidsMatch) {
            await deleteVideoFromDb(item.id);
          }

          // Reload DB and update UI status
          allVideos = await getAllVideos();
          
          const alertP = document.getElementById('settings-profile-alert-msg');
          if (alertP) {
            alertP.innerText = t.profileDeleted;
            alertP.classList.remove('hidden');
            setTimeout(() => {
              renderApp();
            }, 1000);
          } else {
            renderApp();
          }
        }
      }
    });
  });

  // WIPE VAULT ACTION DEMANDS TRIMS
  const textInpWipe = document.getElementById('wipe-confirm-text-input') as HTMLInputElement;
  const wipeFactoryBtn = document.getElementById('wipe-factory-submit');
  if (wipeFactoryBtn && textInpWipe) {
    wipeFactoryBtn.addEventListener('click', async () => {
      const phrase = textInpWipe.value.trim();
      if (phrase === 'DELETE') {
        const doubleConfirm = currentLanguage === 'bn'
          ? 'আপনি কি চূড়ান্তভাবে নিশ্চিত? সমস্ত ব্যবহারকারী এবং ফাইল এখনই খালি হয়ে যাবে।'
          : 'Are you absolutely 100% sure? This completes an irreversible wiping of all media files and account configs.';
        
        if (confirm(doubleConfirm)) {
          try {
            await clearAllDatabase();
            // Force reload to setup
            allVideos = [];
            profiles = [];
            activeProfile = null;
            selectedProfileToUnlock = null;
            isLocked = true;
            lockScreenMode = 'setup';
            activeTab = 'dashboard';
            inputPinBuffer = '';
            inputConfirmPinBuffer = '';
            renderApp();
          } catch (err) {
            console.error(err);
          }
        }
      } else {
        alert(currentLanguage === 'bn' ? "'DELETE' শব্দটি অক্ষরে অক্ষরে মিলিয়ে লিখুন।" : "Please type exactly 'DELETE' to confirm secure purge.");
      }
    });
  }
}

// Bootstrapping
bootstrap();
