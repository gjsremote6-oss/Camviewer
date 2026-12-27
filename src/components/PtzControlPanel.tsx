import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  FlipHorizontal2,
  FlipVertical2,
  Home,
  Lightbulb,
  LightbulbOff,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import React, {useState} from 'react';
import type {
  AspectMode,
  CameraItem,
  CameraPtzEndpoints,
  NightFilterMode,
} from '../types/camera';

interface PtzControlPanelProps {
  camera: CameraItem;
  zoom: number;
  nightFilter: NightFilterMode;
  aspectMode: AspectMode;
  onZoomChange: (next: number) => void;
  onNightFilterChange: (mode: NightFilterMode) => void;
  onAspectModeChange: (mode: AspectMode) => void;
  onToggleFlip: (axis: 'h' | 'v') => void;
}

export const PtzControlPanel: React.FC<PtzControlPanelProps> = ({
  camera,
  zoom,
  nightFilter,
  aspectMode,
  onZoomChange,
  onNightFilterChange,
  onAspectModeChange,
  onToggleFlip,
}) => {
  const [feedback, setFeedback] = useState('');
  const [lightOn, setLightOn] = useState(false);

  const sendPtz = async (
    key: keyof CameraPtzEndpoints,
    label: string,
  ) => {
    const endpoint = camera.ptzEndpoints?.[key]?.trim();
    if (!endpoint) {
      setFeedback(
        `Endpoint HTTP PTZ "${label}" belum diatur. Tambahkan di menu Ubah Kamera atau gunakan ONVIF di aplikasi Android Native.`,
      );
      return;
    }
    try {
      setFeedback(`Mengirim perintah ${label}...`);
      await fetch(endpoint, {mode: 'no-cors'});
      setFeedback(`Perintah ${label} dikirim ke kamera.`);
    } catch {
      setFeedback(`Gagal mengirim perintah ${label} ke jaringan kamera.`);
    }
  };

  return (
    <div className="rounded-2xl border border-white/10 bg-[#13181E] p-4 sm:p-5 space-y-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-white">
          Kontrol Kamera PTZ
        </h2>
        <span className="text-xs text-slate-400 font-mono tabular-nums">
          Zoom {zoom.toFixed(1)}x
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-[auto_1fr] gap-5 items-center">
        {/* 4-Way PTZ D-Pad */}
        <div className="mx-auto grid grid-cols-3 gap-2 w-[168px]">
          <div />
          <button
            type="button"
            onClick={() => sendPtz('up', 'Atas')}
            aria-label="Putar kamera ke atas"
            className="h-12 w-12 rounded-xl bg-[#1A212A] border border-white/10 flex items-center justify-center text-slate-100 hover:bg-sky-500 hover:text-slate-950 active:scale-95 transition cursor-pointer"
          >
            <ChevronUp className="w-5 h-5" />
          </button>
          <div />

          <button
            type="button"
            onClick={() => sendPtz('left', 'Kiri')}
            aria-label="Putar kamera ke kiri"
            className="h-12 w-12 rounded-xl bg-[#1A212A] border border-white/10 flex items-center justify-center text-slate-100 hover:bg-sky-500 hover:text-slate-950 active:scale-95 transition cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => sendPtz('home', 'Posisi Awal')}
            aria-label="Posisi tengah kamera"
            className="h-12 w-12 rounded-xl bg-sky-500/15 border border-sky-500/40 flex items-center justify-center text-sky-300 hover:bg-sky-500 hover:text-slate-950 active:scale-95 transition cursor-pointer"
          >
            <Home className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => sendPtz('right', 'Kanan')}
            aria-label="Putar kamera ke kanan"
            className="h-12 w-12 rounded-xl bg-[#1A212A] border border-white/10 flex items-center justify-center text-slate-100 hover:bg-sky-500 hover:text-slate-950 active:scale-95 transition cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>

          <div />
          <button
            type="button"
            onClick={() => sendPtz('down', 'Bawah')}
            aria-label="Putar kamera ke bawah"
            className="h-12 w-12 rounded-xl bg-[#1A212A] border border-white/10 flex items-center justify-center text-slate-100 hover:bg-sky-500 hover:text-slate-950 active:scale-95 transition cursor-pointer"
          >
            <ChevronDown className="w-5 h-5" />
          </button>
          <div />
        </div>

        {/* Image & Hardware Quick Actions */}
        <div className="space-y-4">
          {/* Digital Zoom */}
          <div>
            <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
              <span>Zoom Digital</span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onZoomChange(Math.max(1, Number((zoom - 0.5).toFixed(1))))}
                  aria-label="Perkecil zoom"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#1A212A] text-slate-200 hover:bg-white/10 cursor-pointer"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onZoomChange(Math.min(3, Number((zoom + 0.5).toFixed(1))))}
                  aria-label="Perbesar zoom"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#1A212A] text-slate-200 hover:bg-white/10 cursor-pointer"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
              </div>
            </div>
            <input
              type="range"
              min={1}
              max={3}
              step={0.1}
              value={zoom}
              onChange={(e) => onZoomChange(Number(e.target.value))}
              aria-label="Atur zoom digital"
              className="w-full accent-sky-500 cursor-pointer"
            />
          </div>

          {/* Flip & E27 Floodlight */}
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => onToggleFlip('h')}
              className={`min-h-[44px] rounded-xl border px-2 py-2 text-xs font-medium inline-flex items-center justify-center gap-1.5 transition cursor-pointer whitespace-nowrap ${
                camera.flipHorizontal
                  ? 'border-sky-500 bg-sky-500/15 text-sky-300'
                  : 'border-white/10 bg-[#1A212A] text-slate-300 hover:text-white'
              }`}
            >
              <FlipHorizontal2 className="w-3.5 h-3.5 shrink-0" />
              <span>Cermin</span>
            </button>
            <button
              type="button"
              onClick={() => onToggleFlip('v')}
              className={`min-h-[44px] rounded-xl border px-2 py-2 text-xs font-medium inline-flex items-center justify-center gap-1.5 transition cursor-pointer whitespace-nowrap ${
                camera.flipVertical
                  ? 'border-sky-500 bg-sky-500/15 text-sky-300'
                  : 'border-white/10 bg-[#1A212A] text-slate-300 hover:text-white'
              }`}
            >
              <FlipVertical2 className="w-3.5 h-3.5 shrink-0" />
              <span>Balik 180°</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const next = !lightOn;
                setLightOn(next);
                sendPtz(next ? 'lightOn' : 'lightOff', next ? 'Lampu LED Nyala' : 'Lampu LED Mati');
              }}
              className={`min-h-[44px] rounded-xl border px-2 py-2 text-xs font-medium inline-flex items-center justify-center gap-1.5 transition cursor-pointer whitespace-nowrap ${
                lightOn
                  ? 'border-amber-400 bg-amber-500/15 text-amber-300'
                  : 'border-white/10 bg-[#1A212A] text-slate-300 hover:text-white'
              }`}
            >
              {lightOn ? (
                <Lightbulb className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <LightbulbOff className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>Lampu</span>
            </button>
          </div>

          {/* Night filter + Aspect */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <p className="text-xs text-slate-400 mb-1.5">Mode Tampilan</p>
              <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#0B0E11] border border-white/5">
                {(
                  [
                    {id: 'normal', label: 'Normal'},
                    {id: 'ir_boost', label: 'IR B/W'},
                    {id: 'high_contrast', label: 'Terang'},
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onNightFilterChange(item.id)}
                    className={`min-h-[36px] rounded-lg text-[11px] font-medium transition cursor-pointer whitespace-nowrap ${
                      nightFilter === item.id
                        ? 'bg-[#1A212A] text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs text-slate-400 mb-1.5">Rasio Bingkai</p>
              <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#0B0E11] border border-white/5">
                {(
                  [
                    {id: 'contain', label: 'Pas'},
                    {id: 'cover', label: 'Potong'},
                    {id: 'fill', label: 'Penuh'},
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onAspectModeChange(item.id)}
                    className={`min-h-[36px] rounded-lg text-[11px] font-medium transition cursor-pointer whitespace-nowrap ${
                      aspectMode === item.id
                        ? 'bg-[#1A212A] text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {feedback && (
        <p className="text-xs text-slate-300 bg-[#0B0E11] border border-white/10 rounded-xl px-3.5 py-2.5">
          {feedback}
        </p>
      )}
    </div>
  );
};
