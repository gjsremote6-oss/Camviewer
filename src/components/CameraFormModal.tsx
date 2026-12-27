import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  RefreshCw,
  X,
} from 'lucide-react';
import React, {useMemo, useState} from 'react';
import {
  AP_HOTSPOT_PRESETS,
  buildRtspUrl,
  CAMERA_BRAND_PRESETS,
  detectProtocolFromUrl,
  getBrandPreset,
  isPrivateLanUrl,
} from '../data/cameraPresets';
import type {
  CameraBrandId,
  CameraItem,
  NetworkMode,
  StreamProtocol,
} from '../types/camera';

interface CameraFormModalProps {
  initial?: CameraItem | null;
  onClose: () => void;
  onSave: (camera: CameraItem) => void;
}

export const CameraFormModal: React.FC<CameraFormModalProps> = ({
  initial,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState(initial?.name ?? 'Kamera Bohlam Depan');
  const [location, setLocation] = useState(initial?.location ?? 'Teras / Garasi');
  const [brand, setBrand] = useState<CameraBrandId>(initial?.brand ?? 'v380');
  const [networkMode, setNetworkMode] = useState<NetworkMode>(
    initial?.networkMode ?? 'lan',
  );
  const [protocol, setProtocol] = useState<StreamProtocol>(
    initial?.protocol ?? 'hls',
  );
  const [host, setHost] = useState(initial?.host ?? '192.168.1.45');
  const [port, setPort] = useState(initial?.port ?? 554);
  const [username, setUsername] = useState(initial?.username ?? 'admin');
  const [password, setPassword] = useState(initial?.password ?? '');
  const [quality, setQuality] = useState<'main' | 'sub'>('main');
  const [streamUrl, setStreamUrl] = useState(
    initial?.streamUrl ?? 'http://192.168.1.10:8888/kamera-bohlam-depan/index.m3u8',
  );
  const [useProxy, setUseProxy] = useState(Boolean(initial?.useProxy));
  const [flipVertical, setFlipVertical] = useState(
    Boolean(initial?.flipVertical),
  );
  const [flipHorizontal, setFlipHorizontal] = useState(
    Boolean(initial?.flipHorizontal),
  );
  const [snapshotIntervalMs, setSnapshotIntervalMs] = useState(
    initial?.snapshotIntervalMs ?? 1500,
  );
  const [showPtzAdvanced, setShowPtzAdvanced] = useState(false);
  const [ptzUp, setPtzUp] = useState(initial?.ptzEndpoints?.up ?? '');
  const [ptzDown, setPtzDown] = useState(initial?.ptzEndpoints?.down ?? '');
  const [ptzLeft, setPtzLeft] = useState(initial?.ptzEndpoints?.left ?? '');
  const [ptzRight, setPtzRight] = useState(initial?.ptzEndpoints?.right ?? '');
  const [ptzHome, setPtzHome] = useState(initial?.ptzEndpoints?.home ?? '');
  const [lightOn, setLightOn] = useState(initial?.ptzEndpoints?.lightOn ?? '');
  const [lightOff, setLightOff] = useState(initial?.ptzEndpoints?.lightOff ?? '');

  const [probeState, setProbeState] = useState<'idle' | 'loading' | 'ok' | 'error'>('idle');
  const [probeMessage, setProbeMessage] = useState('');
  const [copiedRtsp, setCopiedRtsp] = useState(false);
  const [formError, setFormError] = useState('');

  const preset = useMemo(() => getBrandPreset(brand), [brand]);

  const generatedRtsp = useMemo(
    () =>
      buildRtspUrl({
        brand,
        host,
        port,
        username,
        password,
        quality,
      }),
    [brand, host, port, username, password, quality],
  );

  const handleSelectBrand = (id: CameraBrandId) => {
    setBrand(id);
    const nextPreset = getBrandPreset(id);
    setPort(nextPreset.defaultRtspPort);
    if (!username) setUsername(nextPreset.defaultUser);
  };

  const handleCopyRtsp = async () => {
    try {
      await navigator.clipboard.writeText(generatedRtsp);
      setCopiedRtsp(true);
      window.setTimeout(() => setCopiedRtsp(false), 1800);
    } catch {
      // ignore clipboard error
    }
  };

  const handleProbe = async () => {
    const trimmed = streamUrl.trim();
    if (!trimmed) {
      setProbeState('error');
      setProbeMessage('Masukkan URL stream terlebih dahulu.');
      return;
    }
    setProbeState('loading');
    setProbeMessage('');
    try {
      const res = await fetch('/api/probe', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({url: trimmed}),
      });
      const data = await res.json();
      if (data.ok) {
        setProbeState('ok');
        setProbeMessage(
          `Terhubung (HTTP ${data.status} · ${data.latencyMs} ms · ${data.contentType || 'stream'}).`,
        );
      } else {
        setProbeState('error');
        setProbeMessage(data.error || 'Gagal menguji koneksi stream.');
      }
    } catch {
      setProbeState('error');
      setProbeMessage('Tidak dapat menghubungi layanan uji koneksi.');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!name.trim()) {
      setFormError('Nama kamera wajib diisi.');
      return;
    }
    if (!streamUrl.trim()) {
      setFormError('URL livestream wajib diisi.');
      return;
    }

    const item: CameraItem = {
      id: initial?.id ?? `cam_${Date.now()}`,
      name: name.trim(),
      location: location.trim() || 'Lokasi umum',
      brand,
      networkMode,
      protocol,
      streamUrl: streamUrl.trim(),
      rtspUrl: generatedRtsp,
      host: host.trim() || '192.168.1.45',
      port: Number(port) || 554,
      username: username.trim(),
      password,
      useProxy: useProxy && !isPrivateLanUrl(streamUrl.trim()),
      flipHorizontal,
      flipVertical,
      snapshotIntervalMs: Number(snapshotIntervalMs) || 1500,
      ptzEndpoints: {
        up: ptzUp.trim() || undefined,
        down: ptzDown.trim() || undefined,
        left: ptzLeft.trim() || undefined,
        right: ptzRight.trim() || undefined,
        home: ptzHome.trim() || undefined,
        lightOn: lightOn.trim() || undefined,
        lightOff: lightOff.trim() || undefined,
      },
      createdAt: initial?.createdAt ?? Date.now(),
    };
    onSave(item);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm sm:p-4"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="flex flex-col w-full sm:max-w-2xl max-h-[92vh] rounded-t-3xl sm:rounded-2xl border border-white/10 bg-[#13181E] overflow-hidden"
      >
        {/* Drag handle mobile */}
        <div className="sm:hidden pt-2.5 flex justify-center">
          <div className="h-1.5 w-10 rounded-full bg-white/20" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <div>
            <h2 className="text-base font-semibold text-white">
              {initial ? 'Ubah Kamera CCTV' : 'Tambah Kamera CCTV'}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Mendukung semua merek CCTV, DVR/NVR, ONVIF, HLS, MJPEG &amp; Snapshot
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup form"
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="overflow-y-auto px-5 py-5 space-y-5">
          {/* Basic info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-300">
                Nama Kamera
              </span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Mis. Teras Depan"
                className="w-full min-h-[44px] rounded-xl border border-white/10 bg-[#0B0E11] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-sky-500 focus:outline-none"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-300">
                Lokasi / Ruangan
              </span>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Mis. Garasi / Halaman"
                className="w-full min-h-[44px] rounded-xl border border-white/10 bg-[#0B0E11] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-sky-500 focus:outline-none"
              />
            </label>
          </div>

          {/* Quick AP Hotspot fill */}
          <div className="space-y-2">
            <span className="text-xs font-medium text-slate-300">
              Terhubung Langsung ke Wi-Fi Kamera (AP Hotspot)?
            </span>
            <div className="flex flex-wrap gap-2">
              {AP_HOTSPOT_PRESETS.map((ap) => (
                <button
                  key={`ap_${ap.id}`}
                  type="button"
                  onClick={() => {
                    setBrand(ap.id);
                    setNetworkMode('lan');
                    setHost(ap.gatewayIp);
                    setPort(ap.rtspPort);
                    setProtocol(ap.httpProtocol);
                    setStreamUrl(ap.httpCandidateUrl);
                  }}
                  className="min-h-[38px] rounded-lg border border-sky-500/30 bg-sky-500/10 px-3 text-xs font-medium text-sky-200 hover:bg-sky-500/20 cursor-pointer whitespace-nowrap"
                >
                  {ap.label} ({ap.gatewayIp})
                </button>
              ))}
            </div>
          </div>

          {/* Brand preset selector */}
          <div className="space-y-2">
            <span className="text-xs font-medium text-slate-300">
              Merek / Firmware Kamera ({CAMERA_BRAND_PRESETS.length} preset)
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {CAMERA_BRAND_PRESETS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectBrand(item.id)}
                  className={`min-h-[44px] rounded-xl border px-3 py-2 text-left transition cursor-pointer ${
                    brand === item.id
                      ? 'border-sky-500 bg-sky-500/15 text-white'
                      : 'border-white/10 bg-[#0B0E11] text-slate-300 hover:border-white/25'
                  }`}
                >
                  <div className="text-xs font-semibold truncate">
                    {item.name}
                  </div>
                </button>
              ))}
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              {preset.notes[0]}
            </p>
          </div>

          {/* Network Mode + Credentials for RTSP Generator */}
          <div className="rounded-xl border border-white/10 bg-[#0B0E11] p-4 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-white">
                Generator URL RTSP Kamera
              </span>
              <div className="flex items-center gap-1 p-1 rounded-lg bg-[#13181E]">
                <button
                  type="button"
                  onClick={() => setNetworkMode('lan')}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                    networkMode === 'lan'
                      ? 'bg-[#1A212A] text-white'
                      : 'text-slate-400'
                  }`}
                >
                  Wi-Fi Lokal
                </button>
                <button
                  type="button"
                  onClick={() => setNetworkMode('internet')}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                    networkMode === 'internet'
                      ? 'bg-[#1A212A] text-white'
                      : 'text-slate-400'
                  }`}
                >
                  Internet / DDNS
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="sm:col-span-2 block space-y-1">
                <span className="text-[11px] text-slate-400">
                  {networkMode === 'lan' ? 'IP Lokal Kamera' : 'Domain DDNS / IP Publik / Tailscale'}
                </span>
                <input
                  type="text"
                  value={host}
                  onChange={(e) => setHost(e.target.value)}
                  placeholder={networkMode === 'lan' ? '192.168.1.45' : 'cctv.rumahku.ddns.net'}
                  className="w-full min-h-[42px] rounded-lg border border-white/10 bg-[#13181E] px-3 text-xs font-mono text-white focus:border-sky-500 focus:outline-none"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] text-slate-400">Port RTSP</span>
                <input
                  type="number"
                  value={port}
                  onChange={(e) => setPort(Number(e.target.value))}
                  className="w-full min-h-[42px] rounded-lg border border-white/10 bg-[#13181E] px-3 text-xs font-mono tabular-nums text-white focus:border-sky-500 focus:outline-none"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="block space-y-1">
                <span className="text-[11px] text-slate-400">Username</span>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full min-h-[42px] rounded-lg border border-white/10 bg-[#13181E] px-3 text-xs font-mono text-white focus:border-sky-500 focus:outline-none"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] text-slate-400">Password</span>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password RTSP/NVR"
                  className="w-full min-h-[42px] rounded-lg border border-white/10 bg-[#13181E] px-3 text-xs font-mono text-white focus:border-sky-500 focus:outline-none"
                />
              </label>
              <div className="space-y-1">
                <span className="text-[11px] text-slate-400 block">Kualitas</span>
                <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#13181E] min-h-[42px]">
                  <button
                    type="button"
                    onClick={() => setQuality('main')}
                    className={`rounded-md text-xs font-medium cursor-pointer ${
                      quality === 'main' ? 'bg-sky-500 text-slate-950' : 'text-slate-400'
                    }`}
                  >
                    HD
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuality('sub')}
                    className={`rounded-md text-xs font-medium cursor-pointer ${
                      quality === 'sub' ? 'bg-sky-500 text-slate-950' : 'text-slate-400'
                    }`}
                  >
                    SD
                  </button>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 rounded-lg bg-[#13181E] border border-white/10 px-3 py-2">
              <code className="flex-1 text-[11px] font-mono text-sky-300 truncate">
                {generatedRtsp}
              </code>
              <button
                type="button"
                onClick={handleCopyRtsp}
                aria-label="Salin URL RTSP"
                className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-white/5 text-slate-200 hover:bg-white/15 shrink-0 cursor-pointer"
              >
                {copiedRtsp ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {/* Browser Playback Stream URL */}
          <div className="space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(
                [
                  {id: 'hls', label: 'HLS (.m3u8)'},
                  {id: 'mjpeg', label: 'MJPEG'},
                  {id: 'snapshot', label: 'Snapshot JPG'},
                  {id: 'mp4', label: 'MP4 / WebM'},
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setProtocol(item.id)}
                  className={`min-h-[42px] rounded-xl border text-xs font-medium transition cursor-pointer ${
                    protocol === item.id
                      ? 'border-sky-500 bg-sky-500/15 text-sky-200'
                      : 'border-white/10 bg-[#0B0E11] text-slate-400 hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-300">
                URL Livestream untuk Browser / PWA
              </span>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={streamUrl}
                  onChange={(e) => {
                    const val = e.target.value;
                    setStreamUrl(val);
                    const detected = detectProtocolFromUrl(val);
                    if (detected) setProtocol(detected);
                  }}
                  placeholder="http://192.168.1.10:8888/cam/index.m3u8"
                  className="flex-1 min-h-[44px] rounded-xl border border-white/10 bg-[#0B0E11] px-3.5 text-xs font-mono text-white placeholder:text-slate-500 focus:border-sky-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleProbe}
                  disabled={probeState === 'loading'}
                  className="min-h-[44px] px-4 rounded-xl border border-white/15 bg-[#1A212A] text-xs font-medium text-white hover:bg-white/10 inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer disabled:opacity-60"
                >
                  {probeState === 'loading' && (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  )}
                  <span>Uji Koneksi</span>
                </button>
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Untuk kamera yang hanya memiliki RTSP, konversi otomatis ke HLS (.m3u8) memakai
                konfigurasi MediaMTX di tab Setup, atau pakai kode Android Native (LibVLC).
              </p>
            </label>

            {typeof window !== 'undefined' &&
              window.location.protocol === 'https:' &&
              streamUrl.trim().toLowerCase().startsWith('http://') &&
              isPrivateLanUrl(streamUrl.trim()) && (
                <div className="rounded-xl border border-amber-500/30 bg-amber-950/35 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-amber-100 leading-relaxed">
                  <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                  <span>
                    Aplikasi ini dibuka melalui <strong>HTTPS</strong>. Chrome dapat memblokir stream{' '}
                    <code className="font-mono">http://</code> lokal. Buka <em>Ikon gembok &gt; Setelan situs &gt; Konten tidak aman &gt; Izinkan</em>, atau gunakan kode Android Native di tab <strong>Setup</strong>.
                  </span>
                </div>
              )}

            {probeMessage && (
              <p
                className={`text-xs rounded-xl px-3.5 py-2.5 border ${
                  probeState === 'ok'
                    ? 'border-emerald-500/30 bg-emerald-950/50 text-emerald-200'
                    : 'border-amber-500/30 bg-amber-950/40 text-amber-200'
                }`}
              >
                {probeMessage}
              </p>
            )}

            {protocol === 'snapshot' && (
              <label className="block space-y-1">
                <span className="text-xs text-slate-300">
                  Interval Refresh Snapshot (ms)
                </span>
                <input
                  type="number"
                  min={500}
                  max={10000}
                  step={100}
                  value={snapshotIntervalMs}
                  onChange={(e) => setSnapshotIntervalMs(Number(e.target.value))}
                  className="w-full sm:w-44 min-h-[42px] rounded-xl border border-white/10 bg-[#0B0E11] px-3 text-xs font-mono tabular-nums text-white focus:border-sky-500 focus:outline-none"
                />
              </label>
            )}

            {/* Toggles */}
            <div className="flex flex-wrap gap-4 pt-1">
              <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer min-h-[36px]">
                <input
                  type="checkbox"
                  checked={flipVertical}
                  onChange={(e) => setFlipVertical(e.target.checked)}
                  className="h-4 w-4 rounded accent-sky-500"
                />
                <span>Balik 180° (pasang di plafon)</span>
              </label>
              <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer min-h-[36px]">
                <input
                  type="checkbox"
                  checked={flipHorizontal}
                  onChange={(e) => setFlipHorizontal(e.target.checked)}
                  className="h-4 w-4 rounded accent-sky-500"
                />
                <span>Mode Cermin</span>
              </label>
              <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer min-h-[36px]">
                <input
                  type="checkbox"
                  checked={useProxy}
                  onChange={(e) => setUseProxy(e.target.checked)}
                  className="h-4 w-4 rounded accent-sky-500"
                />
                <span>Gunakan Proxy CORS (URL publik)</span>
              </label>
            </div>
          </div>

          {/* Collapsible PTZ CGI endpoints */}
          <div className="border-t border-white/10 pt-3">
            <button
              type="button"
              onClick={() => setShowPtzAdvanced((v) => !v)}
              className="w-full flex items-center justify-between py-2 text-xs font-medium text-slate-300 hover:text-white cursor-pointer"
            >
              <span>Endpoint HTTP PTZ & Lampu LED (Opsional)</span>
              {showPtzAdvanced ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>
            {showPtzAdvanced && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                {[
                  {label: 'Atas (Up)', value: ptzUp, set: setPtzUp},
                  {label: 'Bawah (Down)', value: ptzDown, set: setPtzDown},
                  {label: 'Kiri (Left)', value: ptzLeft, set: setPtzLeft},
                  {label: 'Kanan (Right)', value: ptzRight, set: setPtzRight},
                  {label: 'Posisi Tengah (Home)', value: ptzHome, set: setPtzHome},
                  {label: 'Lampu LED Nyala', value: lightOn, set: setLightOn},
                  {label: 'Lampu LED Mati', value: lightOff, set: setLightOff},
                ].map((field) => (
                  <label key={field.label} className="block space-y-1">
                    <span className="text-[11px] text-slate-400">
                      {field.label}
                    </span>
                    <input
                      type="text"
                      value={field.value}
                      onChange={(e) => field.set(e.target.value)}
                      placeholder="http://192.168.1.45/cgi-bin/..."
                      className="w-full min-h-[40px] rounded-lg border border-white/10 bg-[#0B0E11] px-3 text-xs font-mono text-white focus:border-sky-500 focus:outline-none"
                    />
                  </label>
                ))}
              </div>
            )}
          </div>

          {formError && (
            <p className="text-xs text-rose-300 bg-rose-950/50 border border-rose-500/30 rounded-xl px-3.5 py-2.5">
              {formError}
            </p>
          )}
        </div>

        {/* Sticky Footer CTA */}
        <div className="flex items-center justify-end gap-2.5 px-5 py-4 border-t border-white/10 bg-[#13181E] pb-safe">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 rounded-xl border border-white/10 text-sm font-medium text-slate-300 hover:bg-white/5 cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            className="min-h-[44px] px-5 rounded-xl bg-sky-500 text-sm font-semibold text-slate-950 hover:bg-sky-400 active:scale-[0.98] transition cursor-pointer"
          >
            {initial ? 'Simpan Perubahan' : 'Simpan Kamera'}
          </button>
        </div>
      </form>
    </div>
  );
};
