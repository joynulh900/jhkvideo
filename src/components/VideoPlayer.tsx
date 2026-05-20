import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { VideoItem } from '../types';
import { Play, Pause, Volume2, VolumeX, Maximize2, RotateCcw, Calendar, HardDrive, Info, Share2, CornerUpLeft } from 'lucide-react';
import { translations } from '../utils/translations';

interface VideoPlayerProps {
  video: VideoItem;
  onClose: () => void;
  lang: 'en' | 'bn';
}

export default function VideoPlayer({
  video,
  onClose,
  lang,
}: VideoPlayerProps) {
  const t = translations[lang];

  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [showNativeControls, setShowNativeControls] = useState(true);

  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Listen to video state events if it is HTML5 local player
  useEffect(() => {
    const videoEl = videoRef.current;
    if (!videoEl) return;

    const handlePlayState = () => setIsPlaying(true);
    const handlePauseState = () => setIsPlaying(false);
    const handleTimeUpdate = () => setCurrentTime(videoEl.currentTime);
    const handleDurationChange = () => setDuration(videoEl.duration);

    videoEl.addEventListener('play', handlePlayState);
    videoEl.addEventListener('pause', handlePauseState);
    videoEl.addEventListener('timeupdate', handleTimeUpdate);
    videoEl.addEventListener('durationchange', handleDurationChange);

    return () => {
      videoEl.removeEventListener('play', handlePlayState);
      videoEl.removeEventListener('pause', handlePauseState);
      videoEl.removeEventListener('timeupdate', handleTimeUpdate);
      videoEl.removeEventListener('durationchange', handleDurationChange);
    };
  }, [video]);

  // Handle Play toggle
  const togglePlay = () => {
    const videoEl = videoRef.current;
    if (!videoEl) return;

    if (isPlaying) {
      videoEl.pause();
    } else {
      videoEl.play();
    }
  };

  // Handle mute
  const toggleMute = () => {
    const videoEl = videoRef.current;
    if (!videoEl) return;

    videoEl.muted = !isMuted;
    setIsMuted(!isMuted);
  };

  // Handle timeline seek
  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const videoEl = videoRef.current;
    if (!videoEl) return;

    const newTime = parseFloat(e.target.value);
    videoEl.currentTime = newTime;
    setCurrentTime(newTime);
  };

  // Toggle fullscreen
  const toggleFullscreen = () => {
    const container = containerRef.current;
    if (!container) return;

    if (!document.fullscreenElement) {
      container.requestFullscreen().catch((err) => {
        console.error('Error enabling full-screen mode:', err);
      });
    } else {
      document.exitFullscreen();
    }
  };

  // Skip / Rewind 10s
  const skipTime = (amount: number) => {
    const videoEl = videoRef.current;
    if (!videoEl) return;
    videoEl.currentTime = Math.max(0, Math.min(videoEl.duration, videoEl.currentTime + amount));
  };

  // Keyboard shortcut handlers
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (document.activeElement?.tagName === 'INPUT' || document.activeElement?.tagName === 'TEXTAREA') {
        return; // skip if user is typing
      }

      if (e.key === ' ' || e.key === 'k') {
        e.preventDefault();
        togglePlay();
      } else if (e.key === 'm') {
        toggleMute();
      } else if (e.key === 'f') {
        toggleFullscreen();
      } else if (e.key === 'ArrowRight') {
        skipTime(10);
      } else if (e.key === 'ArrowLeft') {
        skipTime(-10);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPlaying, isMuted]);

  // Helper format for player timers
  const formatTime = (timeInSecs: number): string => {
    if (isNaN(timeInSecs)) return '0:00';
    const m = Math.floor(timeInSecs / 60);
    const s = Math.floor(timeInSecs % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  // Helper size formats
  const formatBytes = (bytes?: number): string => {
    if (!bytes) return '';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  return (
    <div id="video-player-root" className="min-h-screen bg-slate-950 text-white flex flex-col justify-start lg:grid lg:grid-cols-4 lg:min-h-[calc(100vh-64px)] overflow-hidden font-sans">
      
      {/* Back button and title for smaller screen */}
      <div className="p-4 flex items-center justify-between border-b border-slate-900 lg:hidden bg-slate-950">
        <button
          onClick={onClose}
          className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition-all cursor-pointer"
        >
          <CornerUpLeft size={16} />
          <span>{lang === 'bn' ? 'ফিরে যান' : 'Back'}</span>
        </button>
        <span className="text-xs font-semibold text-emerald-400 font-mono truncate max-w-[180px]">
          {video.type === 'file' ? (lang === 'bn' ? 'অফলাইন সুরক্ষিত' : 'Secure Offline File') : 'Web Stream'}
        </span>
      </div>

      {/* Main Player Display: Column span 3 */}
      <div ref={containerRef} className="lg:col-span-3 flex flex-col justify-center items-center bg-black relative aspect-video lg:aspect-auto lg:h-[calc(100vh-64px)] group">
        
        {video.type === 'file' ? (
          /* Local HTML5 Video Player */
          <div className="w-full h-full flex items-center justify-center relative">
            <video
              ref={videoRef}
              src={video.source}
              className="max-w-full max-h-full object-contain w-full h-full"
              autoPlay
              controls={showNativeControls}
              playsInline
            />

            {/* If user wishes to use custom overlays or toggle native ones */}
            <div className="absolute top-4 right-4 flex items-center gap-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity">
              <button
                onClick={() => setShowNativeControls(!showNativeControls)}
                className="bg-slate-900/85 hover:bg-slate-800 border border-slate-800 text-[10px] uppercase font-mono tracking-wider px-2 py-1 rounded-md transition-all text-slate-300"
              >
                {showNativeControls 
                  ? (lang === 'bn' ? 'কাস্টম কন্ট্রোল' : 'Custom HUD') 
                  : (lang === 'bn' ? 'নেটিভ কন্ট্রোল' : 'Native HUD')}
              </button>
            </div>

            {/* Custom Control HUD (shown if native is disabled) */}
            {!showNativeControls && (
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-between p-4 pointer-events-none">
                {/* Header info */}
                <div className="flex justify-between items-start pointer-events-auto">
                  <h4 className="text-sm font-semibold truncate max-w-[280px] drop-shadow-md">
                    {video.title}
                  </h4>
                </div>

                {/* Bottom Bar */}
                <div className="space-y-3 pointer-events-auto">
                  {/* Timeline bar */}
                  <div className="flex items-center gap-3">
                    <span className="text-[10px] font-mono text-slate-300">
                      {formatTime(currentTime)}
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={duration || 100}
                      value={currentTime}
                      onChange={handleSeek}
                      className="flex-1 accent-emerald-500 h-1 rounded-lg bg-slate-800 cursor-pointer"
                    />
                    <span className="text-[10px] font-mono text-slate-300">
                      {formatTime(duration)}
                    </span>
                  </div>

                  {/* Controller Keys */}
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-4">
                      <button
                        onClick={togglePlay}
                        className="text-slate-300 hover:text-white transition-all transform active:scale-95"
                      >
                        {isPlaying ? <Pause size={20} /> : <Play size={20} />}
                      </button>

                      <button
                        onClick={toggleMute}
                        className="text-slate-300 hover:text-white transition-all"
                      >
                        {isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
                      </button>

                      <button
                        onClick={() => skipTime(-10)}
                        className="text-[11px] text-slate-400 hover:text-white flex items-center gap-1"
                      >
                        <RotateCcw size={12} />
                        <span>-10s</span>
                      </button>
                    </div>

                    <button
                      onClick={toggleFullscreen}
                      className="text-slate-300 hover:text-white transition-all"
                    >
                      <Maximize2 size={18} />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : (
          /* Iframe Embedded Player for YouTube / Vimeo */
          <div className="w-full h-full relative" id="web-video-frame-container">
            <iframe
              src={video.source}
              className="w-full h-full absolute inset-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              referrerPolicy="no-referrer"
              id="web-video-vault-iframe"
            />
          </div>
        )}
      </div>

      {/* Video Details Sidebar: Column span 1 */}
      <div className="lg:col-span-1 border-l border-slate-900 bg-slate-950 p-6 flex flex-col justify-between overflow-y-auto">
        
        {/* Upper metadata details layout */}
        <div className="space-y-6">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-widest bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
              {video.type === 'file' ? (lang === 'bn' ? 'স্থানীয় ভল্ট' : 'LOCAL VAULT') : (lang === 'bn' ? 'ওয়েব স্ট্রিম' : 'WEB PATH')}
            </span>
            <h1 className="text-xl font-sans font-extrabold text-slate-100 tracking-tight leading-snug">
              {video.title}
            </h1>
          </div>

          {video.description ? (
            <div className="space-y-2">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                {lang === 'bn' ? 'ভিডিও নোট' : 'VIDEO NOTES'}
              </span>
              <p className="text-sm text-slate-300 leading-relaxed bg-slate-900/45 p-3 rounded-xl border border-slate-900/65 whitespace-pre-line">
                {video.description}
              </p>
            </div>
          ) : (
            <div className="text-xs text-slate-500 italic bg-slate-900/20 p-3 rounded-lg border border-slate-900/30">
              {lang === 'bn' ? 'কোনো বিবরণ যোগ করা হয়নি।' : 'No custom notes provided for this file.'}
            </div>
          )}

          {/* Quick Technical Specs table representation */}
          <div className="space-y-3 bg-slate-900/30 p-4 rounded-xl border border-slate-900/80">
            <h3 className="text-[11px] font-semibold text-slate-400 uppercase tracking-widest flex items-center gap-1 rounded-lg">
              <Info size={12} className="text-emerald-400" />
              <span>{t.videoDetails}</span>
            </h3>

            <div className="space-y-2 text-xs font-sans">
              <div className="flex justify-between items-center pb-2 border-b border-slate-900">
                <span className="text-slate-500">{t.addedOn}</span>
                <span className="font-medium text-slate-300">
                  {new Date(video.createdAt).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-US')}
                </span>
              </div>

              {video.size && (
                <div className="flex justify-between items-center pb-2 border-b border-slate-900">
                  <span className="text-slate-500">{t.fileSize}</span>
                  <span className="font-mono text-emerald-400">{formatBytes(video.size)}</span>
                </div>
              )}

              <div className="flex justify-between items-center">
                <span className="text-slate-500">{lang === 'bn' ? 'ক্যাটাগরি' : 'Category'}</span>
                <span className="font-medium text-slate-300 capitalize text-[11px] bg-slate-900 px-2.5 py-1 rounded-md border border-slate-850">
                  {video.category}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Action controls footer */}
        <div className="space-y-3 mt-8 pt-6 border-t border-slate-900 hidden lg:block">
          <button
            onClick={onClose}
            className="w-full flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-850 text-slate-300 hover:text-white text-xs font-bold py-3 px-4 rounded-xl transition-all border border-slate-850 cursor-pointer"
          >
            <CornerUpLeft size={16} />
            <span>{lang === 'bn' ? 'ফিরে যান' : 'Back to Gallery'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
