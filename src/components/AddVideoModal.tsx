import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Upload, Link2, Film, AlertCircle, FileVideo, PlusCircle, CheckCircle } from 'lucide-react';
import { Category, VideoItem, VideoType } from '../types';
import { parseVideoUrl } from '../utils/videoParser';
import { translations } from '../utils/translations';

interface AddVideoModalProps {
  categories: Category[];
  onClose: () => void;
  onSave: (video: VideoItem) => Promise<void>;
  lang: 'en' | 'bn';
}

export default function AddVideoModal({
  categories,
  onClose,
  onSave,
  lang,
}: AddVideoModalProps) {
  const t = translations[lang];

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(categories[0]?.id || 'personal');
  const [description, setDescription] = useState('');
  const [videoType, setVideoType] = useState<VideoType>('file');

  // Link state
  const [videoUrl, setVideoUrl] = useState('');
  const [urlStatus, setUrlStatus] = useState<'idle' | 'valid' | 'invalid'>('idle');
  const [parsedInfo, setParsedInfo] = useState<any>(null);

  // File state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [autoDuration, setAutoDuration] = useState<string>('0:00');

  // General state
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoElementRef = useRef<HTMLVideoElement | null>(null);

  // Parse URLs when link-input changes
  useEffect(() => {
    if (videoType === 'link' && videoUrl.trim()) {
      const parsed = parseVideoUrl(videoUrl);
      if (parsed.isValid) {
        setUrlStatus('valid');
        setParsedInfo(parsed);
        // Automatically prefill title if empty
        if (!title) {
          setTitle(parsed.type.toUpperCase() + ' Video Stream - ' + new Date().toLocaleDateString());
        }
      } else {
        setUrlStatus('invalid');
        setParsedInfo(null);
      }
    } else {
      setUrlStatus('idle');
      setParsedInfo(null);
    }
  }, [videoUrl, videoType]);

  // Helper for formatting bytes
  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  // Helper to format seconds array from video duration
  const formatDuration = (secs: number): string => {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  // Drag and Drop handlers
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const processFile = (file: File) => {
    if (!file.type.startsWith('video/')) {
      setError(lang === 'bn' ? 'অনুগ্রহ করে শুধুমাত্র ভিডিও ফাইল নির্বাচন করুন।' : 'Please select only video files.');
      return;
    }
    
    // Warn but allowed if size is too large
    if (file.size > 150000000) {
      // ~150MB warning
      setError(lang === 'bn' ? 'সতর্কতা: ফাইলটি অনেক বড় (১৫০ মেগাবাইটের বেশি)। স্টোর করতে কিছু সময় লাগতে পারে।' : 'Warning: Large file size detected (over 150MB). Storing can take some extra time.');
    } else {
      setError(null);
    }

    setSelectedFile(file);
    if (!title) {
      // Prefill title with filename without extension
      setTitle(file.name.replace(/\.[^/.]+$/, ""));
    }

    // Attempt to extract duration
    const tempUrl = URL.createObjectURL(file);
    const videoNode = document.createElement('video');
    videoNode.src = tempUrl;
    videoNode.preload = 'metadata';
    videoNode.onloadedmetadata = () => {
      setAutoDuration(formatDuration(videoNode.duration));
      URL.revokeObjectURL(tempUrl);
    };
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const triggerFileSelect = () => {
    fileInputRef.current?.click();
  };

  // Form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError(lang === 'bn' ? 'ভিডিওর নাম আবশ্যক।' : 'Video title is required.');
      return;
    }

    let finalSource = '';
    let finalBlob: Blob | undefined = undefined;
    let finalDuration = autoDuration;

    if (videoType === 'file') {
      if (!selectedFile) {
        setError(lang === 'bn' ? 'দয়া করে একটি ভিডিও ফাইল নির্বাচন করুন।' : 'Please select a video file.');
        return;
      }
      finalBlob = selectedFile;
      finalSource = ''; // generated dynamic URL on load
    } else {
      if (!videoUrl.trim()) {
        setError(lang === 'bn' ? 'ওয়েব ভিডিও লিংক আবশ্যক।' : 'Video URL link is required.');
        return;
      }
      if (urlStatus === 'invalid' || !parsedInfo) {
        setError(t.invalidUrl);
        return;
      }
      finalSource = parsedInfo.embedUrl;
      finalDuration = lang === 'bn' ? 'অনলাইন স্ট্রিম' : 'Web Stream';
    }

    setIsSaving(true);
    
    // Assemble Video Item metadata
    const videoItem: VideoItem = {
      id: 'vid_' + Date.now(),
      title: title.trim(),
      description: description.trim(),
      category: category,
      type: videoType,
      source: finalSource,
      blob: finalBlob,
      createdAt: Date.now(),
      duration: finalDuration,
      isFavorite: false,
      size: selectedFile ? selectedFile.size : undefined,
    };

    try {
      await onSave(videoItem);
      onClose();
    } catch (err) {
      console.error(err);
      setError(lang === 'bn' ? 'ভিডিওটি সেভ করতে সমস্যা হয়েছে। স্টোরেজ লিমিট চেক করুন।' : 'Failed to write video file to Local Storage.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div id="add-video-modal-backdrop" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        className="relative w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden my-8"
      >
        {/* Modal Header */}
        <div className="flex justify-between items-center px-6 py-4 border-b border-slate-800/80 bg-slate-900/90">
          <div className="flex items-center gap-2">
            <PlusCircle size={20} className="text-emerald-400" />
            <h3 className="text-base font-sans font-bold text-slate-100">{t.addBtn}</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 px-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-all cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4 flex-1 max-h-[75vh]">
          {/* Tabs selectors for Type: File or Link */}
          <div className="grid grid-cols-2 p-1 bg-slate-950 rounded-xl border border-slate-850">
            <button
              type="button"
              onClick={() => {
                setVideoType('file');
                setError(null);
              }}
              className={`flex items-center justify-center gap-2 py-2.5 rounded-lg text-xs font-semibold tracking-wide transition-all ${
                videoType === 'file'
                  ? 'bg-emerald-500 text-black shadow-md'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900'
              }`}
            >
              <Upload size={14} />
              <span>{t.uploadFileTab}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setVideoType('link');
                setError(null);
              }}
              className={`flex items-center justify-center gap-2 py-2.5 rounded-lg text-xs font-semibold tracking-wide transition-all ${
                videoType === 'link'
                  ? 'bg-emerald-500 text-black shadow-md'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900'
              }`}
            >
              <Link2 size={14} />
              <span>{t.pasteLinkTab}</span>
            </button>
          </div>

          {/* Form Content conditional on selected Type */}
          <AnimatePresence mode="wait">
            {videoType === 'file' ? (
              <motion.div
                key="file-uploader"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                transition={{ duration: 0.15 }}
                className="space-y-3"
              >
                <div
                  onDragEnter={handleDrag}
                  onDragOver={handleDrag}
                  onDragLeave={handleDrag}
                  onDrop={handleDrop}
                  onClick={triggerFileSelect}
                  className={`border-2 border-dashed rounded-xl p-6 text-center flex flex-col items-center justify-center cursor-pointer transition-all ${
                    dragActive
                      ? 'border-emerald-500 bg-emerald-500/5'
                      : 'border-slate-800 hover:border-slate-750 bg-slate-950/60 hover:bg-slate-950'
                  }`}
                >
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    accept="video/*"
                    className="hidden"
                  />
                  {selectedFile ? (
                    <div className="space-y-2">
                      <div className="p-3 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-full inline-flex">
                        <FileVideo size={36} />
                      </div>
                      <div className="space-y-1">
                        <p className="text-xs font-semibold text-slate-200 line-clamp-1 max-w-[320px] mx-auto">
                          {selectedFile.name}
                        </p>
                        <div className="flex items-center justify-center gap-3 text-[10px] text-slate-500 font-mono">
                          <span>{formatBytes(selectedFile.size)}</span>
                          <span>•</span>
                          <span>{autoDuration !== '0:00' ? `${t.durationLabel}: ${autoDuration}` : 'Detecting duration...'}</span>
                        </div>
                      </div>
                      <div className="flex items-center justify-center gap-1 text-[11px] text-emerald-400 font-medium">
                        <CheckCircle size={12} />
                        <span>{lang === 'bn' ? 'ভিডিও সফলভাবে লোড হয়েছে' : 'Video loaded ready to encrypt'}</span>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3 py-2">
                      <div className="p-3 bg-slate-900 text-slate-400 border border-slate-800 rounded-full inline-flex">
                        <Upload size={28} />
                      </div>
                      <div className="space-y-1.5">
                        <p className="text-xs font-semibold text-slate-200">{t.dragDropLabel}</p>
                        <p className="text-[10px] text-slate-500 max-w-sm px-4 leading-normal">{t.dragDropSub}</p>
                      </div>
                    </div>
                  )}
                </div>
                <div className="text-[10px] text-slate-500 font-sans leading-normal">
                  ⚠️ {t.dragDropSub}
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="link-importer"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.15 }}
                className="space-y-3"
              >
                <div className="space-y-1.5">
                  <label className="text-xs text-slate-400 font-medium">{t.videoUrlLabel}</label>
                  <div className="relative flex items-center">
                    <div className="absolute left-3.5 text-slate-500">
                      <Link2 size={16} />
                    </div>
                    <input
                      type="url"
                      required
                      value={videoUrl}
                      onChange={(e) => setVideoUrl(e.target.value)}
                      placeholder={t.videoUrlPlaceholder}
                      className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl pl-10 pr-4 py-3 text-sm outline-none transition-colors"
                    />
                  </div>
                </div>

                {urlStatus === 'valid' && parsedInfo && (
                  <div className="flex items-center gap-2 text-emerald-400 text-xs bg-emerald-500/5 rounded-lg p-3 border border-emerald-500/20">
                    <CheckCircle size={14} className="shrink-0" />
                    <span>
                      {lang === 'bn'
                        ? `চমৎকার! একটি সঠিক ${parsedInfo.type.toUpperCase()} ভিডিও লিংক পাওয়া গিয়েছে।`
                        : `Successfully recognized ${parsedInfo.type.toUpperCase()} video source!`}
                    </span>
                  </div>
                )}

                {urlStatus === 'invalid' && (
                  <div className="flex items-center gap-2 text-rose-400 text-xs bg-rose-500/5 rounded-lg p-3 border border-rose-500/20">
                    <AlertCircle size={14} className="shrink-0" />
                    <span>{t.invalidUrl}</span>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Common fields (Title, Category, Description) */}
          <div className="space-y-4 pt-1">
            <div className="space-y-1.5">
              <label className="text-xs text-slate-400 font-medium">{t.videoTitleLabel}</label>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={t.videoTitlePlaceholder}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-4 py-2.5 text-sm outline-none transition-colors"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5 col-span-2">
                <label className="text-xs text-slate-400 font-medium">{t.categoryLabel}</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3 py-2.5 text-xs outline-none transition-colors"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {lang === 'bn' ? c.nameBn : c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-slate-400 font-medium">{t.descriptionLabel}</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={t.descriptionPlaceholder}
                rows={3}
                className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-4 py-2.5 text-sm outline-none transition-colors resize-none"
              />
            </div>
          </div>

          {/* General action error notification */}
          {error && videoType === 'file' && (
            <div className="flex items-center gap-2 text-amber-400 text-xs bg-amber-500/10 rounded-lg p-3 border border-amber-500/20">
              <AlertCircle size={14} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </form>

        {/* Modal Actions Footer */}
        <div className="px-6 py-4 border-t border-slate-800 bg-slate-950/80 flex items-center justify-end gap-3.5">
          <button
            type="button"
            disabled={isSaving}
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-850 text-xs font-semibold cursor-pointer transition-colors"
          >
            {t.cancelBtn}
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={isSaving || (videoType === 'file' && !selectedFile) || (videoType === 'link' && urlStatus !== 'valid')}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-bold transition-all shadow-md cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed"
          >
            <Film size={14} />
            <span>{isSaving ? t.saving : t.saveVideoBtn}</span>
          </button>
        </div>

        {/* Loading overlay */}
        {isSaving && (
          <div className="absolute inset-0 bg-black/70 flex flex-col justify-center items-center z-50 space-y-3.5 p-6 text-center">
            <div className="w-12 h-12 border-4 border-emerald-500/20 border-t-emerald-400 rounded-full animate-spin" />
            <div className="space-y-1">
              <h4 className="text-sm font-semibold text-slate-100">{t.saving}</h4>
              <p className="text-[11px] text-slate-400 max-w-[280px]">
                {lang === 'bn'
                  ? 'ভিডিওটি ডিভাইস মেমোরিতে নিরাপদে এনক্রিপ্ট করে সংরক্ষণ করা হচ্ছে। দয়া করে অপেক্ষা করুন।'
                  : 'We are encrypting and storing the video block offline. This ensures complete system privacy.'}
              </p>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}
