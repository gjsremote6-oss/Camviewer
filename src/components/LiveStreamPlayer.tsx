import Hls from 'hls.js';
import {
  AlertCircle,
  Camera,
  Circle,
  Maximize2,
  Minimize2,
  RefreshCw,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import React, {useCallback, useEffect, useRef, useState} from 'react';
import {isPrivateLanUrl} from '../data/cameraPresets';
import type {
  AspectMode,
  CameraItem,
  NightFilterMode,
  StreamConnectionState,
} from '../types/camera';

interface LiveStreamPlayerProps {
  camera: CameraItem;
  zoom: number;
  nightFilter: NightFilterMode;
  aspectMode: AspectMode;
  compact?: boolean;
  onCaptureSnapshot?: (dataUrl: string) => void;
  onSelect?: () => void;
  isSelected?: boolean;
}

function getEffectiveUrl(camera: CameraItem): string {
  const trimmed = camera.streamUrl.trim();
  if (camera.useProxy && !isPrivateLanUrl(trimmed)) {
    return `/api/stream-proxy?url=${encodeURIComponent(trimmed)}`;
  }
  return trimmed;
}

function getNightFilterClass(mode: NightFilterMode): string {
  if (mode === 'ir_boost') return 'grayscale contrast-125 brightness-125';
  if (mode === 'high_contrast') return 'contrast-125 brightness-110 saturate-110';
  return '';
}

export const LiveStreamPlayer: React.FC<LiveStreamPlayerProps> = ({
  camera,
  zoom,
  nightFilter,
  aspectMode,
  compact = false,
  onCaptureSnapshot,
  onSelect,
  isSelected = false,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);

  const [state, setState] = useState<StreamConnectionState>('connecting');
  const [errorMsg, setErrorMsg] = useState('');
  const [muted, setMuted] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [reconnectTick, setReconnectTick] = useState(0);
  const [snapshotSrc, setSnapshotSrc] = useState('');
  const [toast, setToast] = useState('');

  const showToast = useCallback((text: string) => {
    setToast(text);
    window.setTimeout(() => setToast(''), 2800);
  }, []);

  const transformParts: string[] = [];
  if (zoom > 1) transformParts.push(`scale(${zoom})`);
  if (camera.flipHorizontal) transformParts.push('scaleX(-1)');
  if (camera.flipVertical) transformParts.push('scaleY(-1)');
  const mediaTransform = transformParts.join(' ');

  const objectFitClass =
    aspectMode === 'cover'
      ? 'object-cover'
      : aspectMode === 'fill'
        ? 'object-fill'
        : 'object-contain';

  const effectiveUrl = getEffectiveUrl(camera);

  // Stop active recording when camera changes
  useEffect(() => {
    return () => {
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        recorderRef.current.stop();
      }
    };
  }, [camera.id]);

  // Recording elapsed timer
  useEffect(() => {
    if (!isRecording) {
      setRecordSeconds(0);
      return;
    }
    const id = window.setInterval(() => {
      setRecordSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [isRecording]);

  // Fullscreen listener
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(document.fullscreenElement === containerRef.current);
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Main stream loader
  useEffect(() => {
    setErrorMsg('');
    if (!effectiveUrl) {
      setState('error');
      setErrorMsg('URL stream belum diisi.');
      return;
    }
    if (
      camera.streamUrl.trim().toLowerCase().startsWith('rtsp://') ||
      camera.streamUrl.trim().toLowerCase().startsWith('rtsps://')
    ) {
      setState('error');
      setErrorMsg(
        'Protokol RTSP tidak dapat diputar langsung di browser. Ubah ke HLS (.m3u8) lewat MediaMTX/FFmpeg atau pakai kode Android Native di tab Setup.',
      );
      return;
    }

    setState('connecting');

    if (camera.protocol === 'hls') {
      const video = videoRef.current;
      if (!video) return;

      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }

      if (Hls.isSupported()) {
        const hls = new Hls({
          lowLatencyMode: true,
          backBufferLength: 10,
          maxBufferLength: 6,
          enableWorker: true,
        });
        hlsRef.current = hls;
        hls.loadSource(effectiveUrl);
        hls.attachMedia(video);
        hls.on(Hls.Events.MANIFEST_PARSED, () => {
          video.play().catch(() => {
            // Autoplay fallback handled by muted attribute
          });
          setState('live');
        });
        hls.on(Hls.Events.ERROR, (_event, data) => {
          if (data.fatal) {
            if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
              setState('error');
              setErrorMsg(
                'Gagal memuat playlist HLS. Periksa URL, pastikan kamera/server MediaMTX aktif, dan header CORS sudah diizinkan.',
              );
            } else if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
              hls.recoverMediaError();
            } else {
              setState('error');
              setErrorMsg('Aliran HLS terputus atau format tidak didukung.');
              hls.destroy();
            }
          }
        });
      } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
        video.src = effectiveUrl;
        const onLoaded = () => {
          video.play().catch(() => {});
          setState('live');
        };
        const onErr = () => {
          setState('error');
          setErrorMsg('Gagal memutar aliran HLS pada browser ini.');
        };
        video.addEventListener('loadedmetadata', onLoaded);
        video.addEventListener('error', onErr);
        return () => {
          video.removeEventListener('loadedmetadata', onLoaded);
          video.removeEventListener('error', onErr);
        };
      } else {
        setState('error');
        setErrorMsg('Browser tidak mendukung pemutaran HLS.');
      }

      return () => {
        if (hlsRef.current) {
          hlsRef.current.destroy();
          hlsRef.current = null;
        }
      };
    }

    if (camera.protocol === 'mp4') {
      const video = videoRef.current;
      if (!video) return;
      video.src = effectiveUrl;
      video.load();
      video.play().catch(() => {});
      return;
    }

    if (camera.protocol === 'snapshot') {
      const interval = Math.max(500, camera.snapshotIntervalMs ?? 1500);
      const makeUrl = () => {
        const sep = effectiveUrl.includes('?') ? '&' : '?';
        return `${effectiveUrl}${sep}_ts=${Date.now()}`;
      };
      setSnapshotSrc(makeUrl());
      const timer = window.setInterval(() => {
        setSnapshotSrc(makeUrl());
      }, interval);
      return () => window.clearInterval(timer);
    }

    // MJPEG just binds directly to img src
    setSnapshotSrc(effectiveUrl);
  }, [effectiveUrl, camera.protocol, camera.snapshotIntervalMs, reconnectTick, camera.streamUrl]);

  const handleToggleFullscreen = async () => {
    if (!containerRef.current) return;
    try {
      if (document.fullscreenElement === containerRef.current) {
        await document.exitFullscreen();
      } else {
        await containerRef.current.requestFullscreen();
      }
    } catch {
      showToast('Mode layar penuh tidak didukung di browser ini.');
    }
  };

  const handleCapture = () => {
    try {
      const canvas = document.createElement('canvas');
      if (camera.protocol === 'hls' || camera.protocol === 'mp4') {
        const video = videoRef.current;
        if (!video || video.videoWidth === 0) {
          showToast('Tunggu video tampil sebelum mengambil foto.');
          return;
        }
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.translate(
          camera.flipHorizontal ? canvas.width : 0,
          camera.flipVertical ? canvas.height : 0,
        );
        ctx.scale(
          camera.flipHorizontal ? -1 : 1,
          camera.flipVertical ? -1 : 1,
        );
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      } else {
        const img = imgRef.current;
        if (!img || img.naturalWidth === 0) {
          showToast('Tunggu gambar tampil sebelum mengambil foto.');
          return;
        }
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.translate(
          camera.flipHorizontal ? canvas.width : 0,
          camera.flipVertical ? canvas.height : 0,
        );
        ctx.scale(
          camera.flipHorizontal ? -1 : 1,
          camera.flipVertical ? -1 : 1,
        );
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      }

      const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
      onCaptureSnapshot?.(dataUrl);
      const link = document.createElement('a');
      link.href = dataUrl;
      const safeName = camera.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      link.download = `lensacam-${safeName}-${Date.now()}.jpg`;
      link.click();
      showToast('Snapshot tersimpan ke Galeri & Unduhan.');
    } catch {
      showToast(
        'Kamera memblokir tangkapan layar (CORS). Aktifkan opsi Proxy atau CORS di server stream.',
      );
    }
  };

  const handleToggleRecord = () => {
    if (isRecording) {
      recorderRef.current?.stop();
      setIsRecording(false);
      return;
    }

    const video = videoRef.current as
      | (HTMLVideoElement & {captureStream?: () => MediaStream})
      | null;
    if (!video || (camera.protocol !== 'hls' && camera.protocol !== 'mp4')) {
      showToast('Rekam video tersedia untuk aliran HLS dan MP4.');
      return;
    }
    if (typeof video.captureStream !== 'function' || typeof MediaRecorder === 'undefined') {
      showToast('Browser ini belum mendukung perekaman video langsung.');
      return;
    }
    try {
      const stream = video.captureStream();
      const recorder = new MediaRecorder(stream, {
        mimeType: MediaRecorder.isTypeSupported('video/webm;codecs=vp8')
          ? 'video/webm;codecs=vp8'
          : 'video/webm',
      });
      recordedChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) recordedChunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, {type: 'video/webm'});
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `lensacam-rec-${Date.now()}.webm`;
        link.click();
        URL.revokeObjectURL(url);
        showToast('Rekaman video selesai diunduh.');
      };
      recorder.start();
      recorderRef.current = recorder;
      setIsRecording(true);
    } catch {
      showToast('Tidak dapat merekam karena pembatasan CORS sumber video.');
    }
  };

  const statusText =
    state === 'live'
      ? 'Live'
      : state === 'connecting'
        ? 'Menghubungkan'
        : state === 'reconnecting'
          ? 'Menyambung ulang'
          : 'Terputus';

  const formattedRecTime = `${String(Math.floor(recordSeconds / 60)).padStart(2, '0')}:${String(recordSeconds % 60).padStart(2, '0')}`;

  return (
    <div
      ref={containerRef}
      onClick={onSelect}
      className={`group relative overflow-hidden rounded-2xl bg-black border transition-colors ${
        isSelected ? 'border-sky-500' : 'border-white/10'
      } ${isFullscreen ? 'w-screen h-screen rounded-none border-0' : 'aspect-video w-full'}`}
    >
      {/* Video / Image element */}
      {camera.protocol === 'hls' || camera.protocol === 'mp4' ? (
        <video
          ref={videoRef}
          muted={muted}
          playsInline
          autoPlay
          crossOrigin="anonymous"
          onPlaying={() => setState('live')}
          onWaiting={() => {
            if (state === 'live') setState('reconnecting');
          }}
          onError={() => {
            if (camera.protocol === 'mp4') {
              setState('error');
              setErrorMsg('Gagal memuat video MP4/WebM dari URL tersebut.');
            }
          }}
          style={{transform: mediaTransform}}
          className={`h-full w-full transition-transform duration-150 ${objectFitClass} ${getNightFilterClass(nightFilter)}`}
        />
      ) : (
        <img
          ref={imgRef}
          src={snapshotSrc || undefined}
          alt={`Livestream ${camera.name}`}
          referrerPolicy="no-referrer"
          onLoad={() => setState('live')}
          onError={() => {
            const isMixedContent =
              typeof window !== 'undefined' &&
              window.location.protocol === 'https:' &&
              effectiveUrl.toLowerCase().startsWith('http://');
            setState('error');
            setErrorMsg(
              isMixedContent
                ? 'Browser memblokir stream HTTP lokal di halaman HTTPS (Mixed Content). Izinkan "Konten tidak aman" di Setelan Situs Chrome, atau gunakan aplikasi Android Native di tab Setup.'
                : camera.protocol === 'mjpeg'
                  ? 'Stream MJPEG tidak merespons. Pastikan HP terhubung ke Wi-Fi kamera dan URL stream benar.'
                  : 'Gagal memuat gambar snapshot. Kamera bohlam E27 umumnya hanya menyediakan RTSP (port 554) — lihat tab Setup untuk APK Android Native.',
            );
          }}
          style={{transform: mediaTransform}}
          className={`h-full w-full transition-transform duration-150 ${objectFitClass} ${getNightFilterClass(nightFilter)} ${
            state === 'error' ? 'opacity-0' : 'opacity-100'
          }`}
        />
      )}

      {/* Top Scrim Header */}
      <div className="pointer-events-none absolute inset-x-0 top-0 bg-gradient-to-b from-black/80 via-black/40 to-transparent px-3.5 py-2.5 flex items-center justify-between gap-3">
        <div className="min-w-0 flex items-center gap-2 text-xs">
          <span
            className={`font-semibold truncate ${
              compact ? 'text-white' : 'text-sm text-white'
            }`}
          >
            {camera.name}
          </span>
          <span className="text-white/40" aria-hidden="true">
            ·
          </span>
          <span
            className={`inline-flex items-center gap-1.5 font-medium shrink-0 ${
              state === 'live'
                ? 'text-emerald-400'
                : state === 'error'
                  ? 'text-rose-400'
                  : 'text-amber-300'
            }`}
          >
            {state === 'live' && (
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            )}
            <span>{statusText}</span>
          </span>
        </div>

        <div className="flex items-center gap-2 text-[11px] font-mono tabular-nums text-slate-300 shrink-0">
          {isRecording && (
            <span className="inline-flex items-center gap-1 text-rose-400 font-semibold">
              <Circle className="w-2.5 h-2.5 fill-rose-500 text-rose-500" />
              REC {formattedRecTime}
            </span>
          )}
          <span className="uppercase hidden sm:inline">
            {camera.protocol}
          </span>
        </div>
      </div>

      {/* Connecting / Error Overlay */}
      {(state === 'connecting' || state === 'error') && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0B0E11]/90 p-5 text-center">
          {state === 'connecting' ? (
            <>
              <RefreshCw className="w-7 h-7 text-sky-400 animate-spin" />
              <p className="mt-3 text-sm font-medium text-slate-200">
                Menghubungkan ke {camera.name}
              </p>
              <p className="mt-1 text-xs font-mono text-slate-400 max-w-sm truncate">
                {camera.streamUrl}
              </p>
            </>
          ) : (
            <>
              <AlertCircle className="w-8 h-8 text-rose-400" />
              <p className="mt-3 text-sm font-semibold text-white">
                Stream Tidak Terhubung
              </p>
              <p className="mt-1.5 text-xs text-slate-300 max-w-md leading-relaxed">
                {errorMsg}
              </p>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setReconnectTick((t) => t + 1);
                }}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-sky-500 px-4 py-2.5 text-xs font-semibold text-slate-950 hover:bg-sky-400 min-h-[44px] cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Coba Hubungkan Ulang</span>
              </button>
            </>
          )}
        </div>
      )}

      {/* Toast Feedback */}
      {toast && (
        <div className="pointer-events-none absolute bottom-16 left-1/2 -translate-x-1/2 z-20 rounded-lg bg-slate-900/95 border border-white/15 px-3.5 py-2 text-xs text-white max-w-[90%] text-center">
          {toast}
        </div>
      )}

      {/* Bottom Scrim Action Bar */}
      {!compact && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent px-3 py-2.5 flex items-center justify-between gap-2"
        >
          <div className="flex items-center gap-1.5">
            {(camera.protocol === 'hls' || camera.protocol === 'mp4') && (
              <button
                type="button"
                onClick={() => setMuted((m) => !m)}
                aria-label={muted ? 'Nyalakan suara' : 'Bisukan suara'}
                className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-white hover:bg-white/20 transition cursor-pointer"
              >
                {muted ? (
                  <VolumeX className="w-4 h-4" />
                ) : (
                  <Volume2 className="w-4 h-4" />
                )}
              </button>
            )}

            <button
              type="button"
              onClick={handleCapture}
              aria-label="Ambil foto snapshot"
              className="inline-flex h-11 items-center gap-1.5 rounded-xl bg-white/10 px-3 text-xs font-medium text-white hover:bg-white/20 transition cursor-pointer"
            >
              <Camera className="w-4 h-4" />
              <span className="hidden sm:inline">Foto</span>
            </button>

            {(camera.protocol === 'hls' || camera.protocol === 'mp4') && (
              <button
                type="button"
                onClick={handleToggleRecord}
                aria-label={isRecording ? 'Hentikan rekaman' : 'Rekam video'}
                className={`inline-flex h-11 items-center gap-1.5 rounded-xl px-3 text-xs font-medium transition cursor-pointer ${
                  isRecording
                    ? 'bg-rose-600 text-white hover:bg-rose-500'
                    : 'bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                {isRecording ? (
                  <Square className="w-3.5 h-3.5 fill-current" />
                ) : (
                  <Circle className="w-3.5 h-3.5 text-rose-400" />
                )}
                <span className="hidden sm:inline">
                  {isRecording ? 'Stop' : 'Rekam'}
                </span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setReconnectTick((t) => t + 1)}
              aria-label="Muat ulang stream"
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-white hover:bg-white/20 transition cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleToggleFullscreen}
              aria-label={isFullscreen ? 'Keluar layar penuh' : 'Layar penuh'}
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-white hover:bg-white/20 transition cursor-pointer"
            >
              {isFullscreen ? (
                <Minimize2 className="w-4 h-4" />
              ) : (
                <Maximize2 className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
