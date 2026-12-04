import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  AlertCircle,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Maximize,
  Minimize,
  Pause,
  Play,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { RealVideoProject, realVideoProjects } from '../data/portfolioData';
import { useSpatialWorld } from '../context/SpatialWorldContext';
import { useFocusTrap } from '../utils/focusTrap';
import SpatialCard3D from './SpatialCard3D';

interface VideoEditingGalleryProps {
  onRequestVideoEdit: () => void;
  hasNextSection?: boolean;
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export default function VideoEditingGallery({
  onRequestVideoEdit,
  hasNextSection = true,
}: VideoEditingGalleryProps) {
  const { requestedVideoId, setRequestedVideoId } = useSpatialWorld();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [failedThumbs, setFailedThumbs] = useState<Record<string, boolean>>({});
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [volume, setVolume] = useState(0.85);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [videoError, setVideoError] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const modalPanelRef = useRef<HTMLDivElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!requestedVideoId) return;
    setSelectedId(requestedVideoId);
    setRequestedVideoId(null);
  }, [requestedVideoId, setRequestedVideoId]);

  // Deduplication safeguard: guarantee each unique uploaded video appears once
  const uniqueVideos = useMemo(() => {
    const seen = new Set<string>();
    return realVideoProjects.filter((video) => {
      if (seen.has(video.src)) return false;
      seen.add(video.src);
      return true;
    });
  }, []);

  const selectedIndex = useMemo(() => {
    if (!selectedId) return -1;
    return uniqueVideos.findIndex((v) => v.id === selectedId);
  }, [uniqueVideos, selectedId]);

  const selectedVideo: RealVideoProject | null =
    selectedIndex >= 0 ? uniqueVideos[selectedIndex] : null;

  useFocusTrap(modalPanelRef, Boolean(selectedVideo));

  useEffect(() => {
    if (!selectedVideo) return;
    setIsPlaying(false);
    setIsMuted(true);
    setCurrentTime(0);
    setDuration(0);
    setVideoError(false);

    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const focusTimer = window.setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 20);

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (!document.fullscreenElement) {
          setSelectedId(null);
        }
      } else if (e.key === 'ArrowRight' && uniqueVideos.length > 1) {
        setSelectedId((prev) => {
          const idx = uniqueVideos.findIndex((v) => v.id === prev);
          const next = idx === -1 ? 0 : (idx + 1) % uniqueVideos.length;
          return uniqueVideos[next].id;
        });
      } else if (e.key === 'ArrowLeft' && uniqueVideos.length > 1) {
        setSelectedId((prev) => {
          const idx = uniqueVideos.findIndex((v) => v.id === prev);
          const next =
            idx === -1
              ? 0
              : (idx - 1 + uniqueVideos.length) % uniqueVideos.length;
          return uniqueVideos[next].id;
        });
      } else if (e.key === ' ' && videoRef.current) {
        const tag = (document.activeElement as HTMLElement | null)?.tagName;
        if (tag !== 'BUTTON' && tag !== 'INPUT') {
          e.preventDefault();
          if (videoRef.current.paused) {
            videoRef.current.play().catch(() => {});
          } else {
            videoRef.current.pause();
          }
        }
      } else if ((e.key === 'm' || e.key === 'M') && videoRef.current) {
        videoRef.current.muted = !videoRef.current.muted;
        setIsMuted(videoRef.current.muted);
      }
    };

    document.addEventListener('fullscreenchange', onFullscreenChange);
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
      previousFocusRef.current?.focus?.();
    };
  }, [selectedVideo, uniqueVideos]);

  const togglePlay = () => {
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) {
      el.play().catch(() => {});
    } else {
      el.pause();
    }
  };

  const toggleMute = () => {
    const el = videoRef.current;
    if (!el) return;
    const nextMuted = !isMuted;
    el.muted = nextMuted;
    if (!nextMuted && el.volume === 0) {
      el.volume = 0.85;
      setVolume(0.85);
    }
    setIsMuted(nextMuted);
  };

  const handleVolumeChange = (nextVol: number) => {
    const el = videoRef.current;
    setVolume(nextVol);
    if (!el) return;
    el.volume = nextVol;
    const mutedState = nextVol === 0;
    el.muted = mutedState;
    setIsMuted(mutedState);
  };

  const handleSeek = (nextTime: number) => {
    const el = videoRef.current;
    if (!el) return;
    el.currentTime = nextTime;
    setCurrentTime(nextTime);
  };

  const toggleFullscreen = async () => {
    const stageEl = stageRef.current;
    const vidEl = videoRef.current as
      | (HTMLVideoElement & { webkitEnterFullscreen?: () => void })
      | null;

    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (stageEl?.requestFullscreen) {
        await stageEl.requestFullscreen();
      } else if (vidEl?.webkitEnterFullscreen) {
        vidEl.webkitEnterFullscreen();
      }
    } catch {
      // Ignore fullscreen denial on restricted environments
    }
  };

  const stepModal = (delta: number) => {
    if (uniqueVideos.length <= 1 || selectedIndex < 0) return;
    const nextIdx =
      (selectedIndex + delta + uniqueVideos.length) % uniqueVideos.length;
    setSelectedId(uniqueVideos[nextIdx].id);
  };

  return (
    <div
      className={
        hasNextSection ? 'mb-14 border-b border-[#A8C2D1]/25 pb-14' : ''
      }
    >
      {/* Section Header */}
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-center gap-2.5 text-xs text-[#C8DCEB]">
            <span className="font-mono font-semibold text-[#8EB8CC] tabular-nums">
              Video Editing
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-semibold text-[#A8C2D1]">
              Original Edited Reels
            </span>
          </div>
          <h3 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-[#F3F9FF] sm:text-3xl">
            Selected Short-Form Edits
          </h3>
        </div>
        <p className="max-w-md text-xs leading-relaxed text-[#C8DCEB]/85 sm:text-right">
          Two original vertical video edits displayed with authentic frame thumbnails and zero upfront video bloat. Click either card to watch in full quality with playback, sound, and fullscreen controls.
        </p>
      </div>

      {/* Two-Column Gallery — Exactly 2 Unique Videos */}
      <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
        {uniqueVideos.map((video, idx) => {
          const thumbFailed = Boolean(failedThumbs[video.thumbnail]);

          return (
            <SpatialCard3D
              key={video.id}
              maxTilt={3.5}
              className="rounded-2xl"
            >
              <motion.article
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{
                  duration: 0.35,
                  delay: idx * 0.06,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[#A8C2D1]/30 bg-[#101923]/88 text-[#F3F9FF] shadow-[0_14px_36px_rgba(4,12,26,0.44)] transition-colors duration-200 hover:border-[#8EB8CC]"
              >
                {/* Centered Studio Portrait Reel Thumbnail Stage (Zero Initial MP4 Download) */}
                <button
                  type="button"
                  onClick={() => setSelectedId(video.id)}
                  aria-label={`Play edited video: ${video.title}`}
                  className="relative flex w-full items-center justify-center bg-[#0B121B] px-6 py-7 sm:py-8 focus-visible:outline-offset-[-4px]"
                >
                  <div
                    className="relative w-full max-w-[260px] overflow-hidden rounded-xl border border-[#8EB8CC]/40 bg-[#0E1620] shadow-lg"
                    style={{ aspectRatio: `${video.width} / ${video.height}` }}
                  >
                    {!thumbFailed ? (
                      <img
                        src={video.thumbnail}
                        alt={video.thumbnailAlt}
                        width={video.width}
                        height={video.height}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedThumbs((prev) => ({
                            ...prev,
                            [video.thumbnail]: true,
                          }))
                        }
                        className="block h-full w-full object-contain transition-transform duration-300 ease-out group-hover:scale-[1.02]"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center">
                        <span className="font-mono text-xs text-[#8EB8CC]">
                          {video.number}
                        </span>
                        <p className="mt-1 font-display text-sm font-bold text-[#F3F9FF]">
                          {video.title}
                        </p>
                      </div>
                    )}

                    {/* Subtle Bottom Contrast Scrim for Play Prompt */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0E1620]/70 via-transparent to-transparent"
                    />

                    {/* Glacial Cyan Center Play Button */}
                    <span
                      aria-hidden="true"
                      className="absolute top-1/2 left-1/2 inline-flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-[#F3F9FF]/80 bg-[#8EB8CC] text-[#0E1620] shadow-xl transition-all duration-200 group-hover:scale-105 group-hover:bg-[#F3F9FF]"
                    >
                      <Play className="ml-0.5 h-6 w-6 fill-current" />
                    </span>

                    {/* Bottom Duration Readout */}
                    <span className="absolute right-3 bottom-3 rounded-md border border-[#8EB8CC]/45 bg-[#101923]/90 px-2.5 py-1 font-mono text-[11px] font-semibold text-[#F3F9FF] tabular-nums">
                      {video.duration}
                    </span>
                  </div>
                </button>

                {/* Card Details */}
                <div className="flex flex-1 flex-col justify-between border-t border-[#A8C2D1]/20 p-6 sm:p-7">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#C8DCEB]">
                      <span className="font-mono font-semibold text-[#8EB8CC] tabular-nums">
                        {video.number}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{video.format}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {video.duration}
                      </span>
                    </div>

                    <h4 className="mt-2.5 font-display text-xl font-bold tracking-tight text-[#F3F9FF]">
                      <button
                        type="button"
                        onClick={() => setSelectedId(video.id)}
                        className="text-left transition-colors hover:text-[#8EB8CC]"
                      >
                        {video.title}
                      </button>
                    </h4>

                    <p className="mt-2.5 text-sm leading-relaxed text-[#C8DCEB]">
                      {video.description}
                    </p>
                  </div>

                  <div className="mt-6 flex items-center justify-between border-t border-[#A8C2D1]/18 pt-4 text-xs">
                    <span className="font-mono text-[11px] text-[#A8C2D1] tabular-nums">
                      {video.resolution}
                    </span>

                    <button
                      type="button"
                      onClick={() => setSelectedId(video.id)}
                      className="group/btn inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#8EB8CC] px-4 py-1.5 font-bold text-[#0E1620] whitespace-nowrap transition-colors hover:bg-[#F3F9FF]"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      <span>Watch Video</span>
                    </button>
                  </div>
                </div>
              </motion.article>
            </SpatialCard3D>
          );
        })}
      </div>

      {/* Interactive Video Player Modal */}
      <AnimatePresence>
        {selectedVideo && (
          <div
            className="fixed inset-0 z-[75] flex items-center justify-center overflow-y-auto bg-[#0E1620]/88 px-4 py-6 sm:py-10"
            role="dialog"
            aria-modal="true"
            aria-labelledby="video-modal-title"
            onClick={(e) => {
              if (e.target === e.currentTarget) setSelectedId(null);
            }}
          >
            <motion.div
              ref={modalPanelRef}
              initial={{ opacity: 0, y: 14, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="relative w-full max-w-4xl overflow-hidden rounded-2xl border border-[#8EB8CC]/45 bg-[#101923] text-[#F3F9FF] shadow-2xl"
            >
              {/* Top Modal Header */}
              <div className="flex items-center justify-between gap-4 border-b border-[#A8C2D1]/25 bg-[#101923] px-5 py-4 sm:px-7">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#C8DCEB]">
                  <span className="font-mono font-semibold text-[#8EB8CC] tabular-nums">
                    Video {selectedVideo.number} / 0{uniqueVideos.length}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedVideo.format}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {selectedVideo.resolution}
                  </span>
                </div>

                <button
                  ref={closeBtnRef}
                  type="button"
                  onClick={() => setSelectedId(null)}
                  aria-label="Close video player"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#8EB8CC]/45 bg-[#162230] text-[#F3F9FF] transition-colors hover:border-[#A8C2D1] hover:text-[#8EB8CC]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Cinema Stage Preserving Original Vertical Aspect Ratio */}
              <div
                ref={stageRef}
                className="relative flex flex-col items-center justify-center bg-[#0E1620] px-4 pt-6 pb-4 sm:px-10 sm:pt-8"
              >
                <div
                  className="relative flex max-h-[64vh] w-full items-center justify-center"
                  style={{
                    aspectRatio: `${selectedVideo.width} / ${selectedVideo.height}`,
                    maxWidth: `calc(64vh * ${selectedVideo.width} / ${selectedVideo.height})`,
                  }}
                >
                  {!videoError ? (
                    <video
                      key={selectedVideo.id}
                      ref={videoRef}
                      src={selectedVideo.src}
                      poster={selectedVideo.thumbnail}
                      preload="metadata"
                      playsInline
                      autoPlay
                      muted={isMuted}
                      onClick={togglePlay}
                      onPlay={() => setIsPlaying(true)}
                      onPause={() => setIsPlaying(false)}
                      onEnded={() => setIsPlaying(false)}
                      onLoadedMetadata={(e) => {
                        const vid = e.currentTarget;
                        vid.muted = true;
                        vid.volume = volume;
                        setDuration(vid.duration || 0);
                      }}
                      onTimeUpdate={(e) =>
                        setCurrentTime(e.currentTarget.currentTime || 0)
                      }
                      onError={() => setVideoError(true)}
                      className="h-full w-full cursor-pointer rounded-xl border border-[#8EB8CC]/35 bg-[#0E1620] object-contain shadow-2xl"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center rounded-xl border border-[#A8C2D1]/35 bg-[#EEF6FC] p-6 text-center text-[#0E1620]">
                      <AlertCircle className="h-8 w-8 text-[#A8324E]" />
                      <p className="mt-3 font-display text-base font-bold text-[#0E1620]">
                        Unable to play video in this browser
                      </p>
                      <p className="mt-1.5 text-xs text-[#0E1620]/75">
                        You can retry loading or open the original MP4 file directly.
                      </p>
                      <div className="mt-4 flex flex-wrap justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => setVideoError(false)}
                          className="min-h-[38px] rounded-lg border border-[#15528E] bg-[#EEF6FC] px-4 py-1.5 text-xs font-semibold text-[#15528E] hover:bg-[#15528E] hover:text-[#F3F9FF]"
                        >
                          Retry Playback
                        </button>
                        <a
                          href={selectedVideo.src}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[38px] items-center gap-1 rounded-lg bg-[#8EB8CC] px-4 py-1.5 text-xs font-bold text-[#0E1620]"
                        >
                          <span>Open MP4</span>
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    </div>
                  )}
                </div>

                {/* Prev / Next Switchers */}
                {uniqueVideos.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => stepModal(-1)}
                      aria-label="Previous video"
                      className="absolute top-1/2 left-3 -translate-y-1/2 inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#8EB8CC]/50 bg-[#101923]/90 text-[#F3F9FF] shadow-sm transition-colors hover:border-[#A8C2D1] hover:text-[#8EB8CC] sm:left-4"
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => stepModal(1)}
                      aria-label="Next video"
                      className="absolute top-1/2 right-3 -translate-y-1/2 inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#8EB8CC]/50 bg-[#101923]/90 text-[#F3F9FF] shadow-sm transition-colors hover:border-[#A8C2D1] hover:text-[#8EB8CC] sm:right-4"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </button>
                  </>
                )}

                {/* Playback, Volume & Fullscreen Control Bar */}
                {!videoError && (
                  <div className="mt-4 w-full max-w-2xl rounded-xl border border-[#A8C2D1]/35 bg-[#101923]/95 px-4 py-3">
                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={togglePlay}
                        aria-label={isPlaying ? 'Pause video' : 'Play video'}
                        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#8EB8CC] text-[#0E1620] transition-colors hover:bg-[#F3F9FF]"
                      >
                        {isPlaying ? (
                          <Pause className="h-4 w-4 fill-current" />
                        ) : (
                          <Play className="ml-0.5 h-4 w-4 fill-current" />
                        )}
                      </button>

                      {/* Timeline Scrubber */}
                      <div className="flex min-w-[140px] flex-1 items-center gap-2.5">
                        <span className="font-mono text-[11px] text-[#8EB8CC] tabular-nums">
                          {formatTime(currentTime)}
                        </span>
                        <input
                          type="range"
                          min={0}
                          max={duration || 1}
                          step={0.05}
                          value={Math.min(currentTime, duration || 1)}
                          onChange={(e) => handleSeek(Number(e.target.value))}
                          aria-label="Seek video timeline"
                          className="h-1.5 w-full cursor-pointer accent-[#8EB8CC]"
                        />
                        <span className="font-mono text-[11px] text-[#C8DCEB] tabular-nums">
                          {duration > 0 ? formatTime(duration) : selectedVideo.duration}
                        </span>
                      </div>

                      {/* Volume Controls (Starts Muted — User Unmutes) */}
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={toggleMute}
                          aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
                          className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors ${
                            isMuted
                              ? 'border-[#8EB8CC] bg-[#101923] text-[#8EB8CC]'
                              : 'border-[#8EB8CC]/60 bg-[#8EB8CC] text-[#0E1620] hover:bg-[#F3F9FF]'
                          }`}
                        >
                          {isMuted ? (
                            <>
                              <VolumeX className="h-4 w-4" />
                              <span className="hidden sm:inline">Unmute</span>
                            </>
                          ) : (
                            <Volume2 className="h-4 w-4" />
                          )}
                        </button>
                        <input
                          type="range"
                          min={0}
                          max={1}
                          step={0.05}
                          value={isMuted ? 0 : volume}
                          onChange={(e) =>
                            handleVolumeChange(Number(e.target.value))
                          }
                          aria-label="Audio volume"
                          className="hidden h-1.5 w-16 cursor-pointer accent-[#8EB8CC] sm:block"
                        />
                      </div>

                      {/* Fullscreen Toggle */}
                      <button
                        type="button"
                        onClick={toggleFullscreen}
                        aria-label={
                          isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'
                        }
                        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#A8C2D1]/40 bg-[#162230] text-[#F3F9FF] transition-colors hover:border-[#8EB8CC] hover:text-[#8EB8CC]"
                      >
                        {isFullscreen ? (
                          <Minimize className="h-4 w-4" />
                        ) : (
                          <Maximize className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Footer Metadata & CTA */}
              <div className="border-t border-[#A8C2D1]/25 bg-[#EEF6FC] px-5 py-5 text-[#0E1620] sm:px-7">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                  <div>
                    <h4
                      id="video-modal-title"
                      className="font-display text-xl font-bold text-[#0E1620]"
                    >
                      {selectedVideo.title}
                    </h4>
                    <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-[#0E1620]/80">
                      {selectedVideo.description}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedId(null);
                      onRequestVideoEdit();
                    }}
                    className="inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded-lg bg-[#8EB8CC] px-5 py-2 text-xs font-bold text-[#0E1620] whitespace-nowrap transition-colors hover:bg-[#101923] hover:text-[#F3F9FF]"
                  >
                    <span>Request a Video Edit</span>
                    <ArrowUpRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
