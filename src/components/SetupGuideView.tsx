import {Check, Copy, Download, ExternalLink, Package, ShieldCheck} from 'lucide-react';
import React, {useMemo, useState} from 'react';
import {
  ANDROID_GRADLE_SNIPPET,
  buildAndroidKotlinCode,
  buildFfmpegCommand,
  buildMediaMtxConfig,
  CAMERA_BRAND_PRESETS,
  USER_CAMERA_PHOTO_URL,
} from '../data/cameraPresets';
import type {CameraItem} from '../types/camera';
import {downloadAndroidProjectZip} from '../utils/androidProjectZip';

interface SetupGuideViewProps {
  cameras: CameraItem[];
  activeCamera: CameraItem | null;
}

export const SetupGuideView: React.FC<SetupGuideViewProps> = ({
  cameras,
  activeCamera,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState(false);
  const [brandSearch, setBrandSearch] = useState('');
  const [zipping, setZipping] = useState(false);

  const handleDownloadZip = async () => {
    setZipping(true);
    try {
      await downloadAndroidProjectZip(activeCamera);
    } finally {
      setZipping(false);
    }
  };

  const filteredPresets = useMemo(() => {
    const q = brandSearch.trim().toLowerCase();
    return CAMERA_BRAND_PRESETS.filter(
      (b) =>
        b.id !== 'custom' &&
        (!q ||
          b.name.toLowerCase().includes(q) ||
          b.shortNote.toLowerCase().includes(q) ||
          b.rtspMainPath.toLowerCase().includes(q)),
    );
  }, [brandSearch]);

  const mediamtxYaml = useMemo(() => buildMediaMtxConfig(cameras), [cameras]);
  const ffmpegCmd = useMemo(
    () =>
      buildFfmpegCommand(
        activeCamera?.rtspUrl ||
          'rtsp://admin:PASSWORD@192.168.1.45:554/live/ch00_1',
        activeCamera?.name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '') || 'bohlam1',
      ),
    [activeCamera],
  );
  const kotlinCode = useMemo(
    () => buildAndroidKotlinCode(activeCamera),
    [activeCamera],
  );

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // ignore
    }
  };

  const downloadFile = (filename: string, content: string) => {
    const blob = new Blob([content], {type: 'text/plain;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Camera Identification Card using the User's Real Photo */}
      <section className="rounded-2xl border border-white/10 bg-[#13181E] overflow-hidden grid grid-cols-1 md:grid-cols-[240px_1fr] items-stretch">
        <div className="bg-[#0B0E11] relative min-h-[220px] flex items-center justify-center">
          {!imgFailed ? (
            <img
              src={USER_CAMERA_PHOTO_URL}
              alt="Kamera CCTV Bohlam E27 PTZ milik pengguna"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover md:min-h-[220px]"
            />
          ) : (
            <div className="p-6 text-center text-xs text-slate-400">
              Foto Kamera Bohlam E27 PTZ
            </div>
          )}
        </div>
        <div className="p-5 sm:p-6 flex flex-col justify-center space-y-3">
          <p className="text-xs font-medium text-sky-400">
            Referensi Perangkat Anda
          </p>
          <h2 className="text-xl font-semibold text-white tracking-tight text-balance">
            Kamera Bohlam E27 Wi-Fi PTZ (IR + Lampu Putih)
          </h2>
          <p className="text-sm text-slate-300 leading-relaxed max-w-2xl">
            Model ini umumnya memakai firmware <strong>V380 / V380 Pro</strong>,{' '}
            <strong>Yoosee</strong>, atau <strong>ICSee (XMeye)</strong>. Stream
            bawaan kamera keluar melalui protokol <code className="font-mono text-sky-300">RTSP (port 554)</code>{' '}
            dan kontrol putar (PTZ) lewat <code className="font-mono text-sky-300">ONVIF</code>.
          </p>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 pt-1">
            <span>Soket E27 220V</span>
            <span aria-hidden="true">·</span>
            <span>Putar Pan/Tilt</span>
            <span aria-hidden="true">·</span>
            <span>Ring 8 LED (IR + Floodlight)</span>
          </div>
        </div>
      </section>

      {/* Two Real Connection Paths */}
      <section className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Path 1: PWA / Web via MediaMTX or FFmpeg */}
        <div className="rounded-2xl border border-white/10 bg-[#13181E] p-5 space-y-4">
          <div className="space-y-1">
            <h3 className="text-base font-semibold text-white">
              1. Putar di Aplikasi Ini (Android PWA)
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Browser Android tidak bisa membuka <code className="font-mono text-slate-200">rtsp://</code> secara
              langsung. Jalankan <strong>MediaMTX</strong> di PC, laptop, STB Android, atau Raspberry Pi satu
              jaringan untuk mengubah RTSP menjadi HLS (<code className="font-mono text-slate-200">.m3u8</code>) berlatensi rendah.
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-300">
                mediamtx.yml (otomatis dari daftar kamera Anda)
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => copyText('mediamtx', mediamtxYaml)}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-white/5 px-2.5 text-xs text-slate-200 hover:bg-white/10 cursor-pointer"
                >
                  {copiedId === 'mediamtx' ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>Salin</span>
                </button>
                <button
                  type="button"
                  onClick={() => downloadFile('mediamtx.yml', mediamtxYaml)}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-white/5 px-2.5 text-xs text-slate-200 hover:bg-white/10 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Unduh</span>
                </button>
              </div>
            </div>
            <pre className="overflow-x-auto rounded-xl border border-white/10 bg-[#0B0E11] p-3.5 text-[11px] leading-relaxed font-mono text-sky-200">
              {mediamtxYaml}
            </pre>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-300">
                Alternatif cepat dengan FFmpeg
              </span>
              <button
                type="button"
                onClick={() => copyText('ffmpeg', ffmpegCmd)}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-white/5 px-2.5 text-xs text-slate-200 hover:bg-white/10 cursor-pointer"
              >
                {copiedId === 'ffmpeg' ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>Salin</span>
              </button>
            </div>
            <pre className="overflow-x-auto rounded-xl border border-white/10 bg-[#0B0E11] p-3.5 text-[11px] leading-relaxed font-mono text-slate-200">
              {ffmpegCmd}
            </pre>
          </div>

          <div className="rounded-xl bg-[#0B0E11] border border-white/10 p-3.5 flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <p className="text-xs text-slate-300 leading-relaxed">
              <strong>Akses dari internet (luar rumah):</strong> Gunakan{' '}
              <strong>Tailscale</strong> atau <strong>ZeroTier</strong> gratis di HP Android
              dan server rumah agar stream tetap privat tanpa perlu membuka port router.
            </p>
          </div>
        </div>

        {/* Path 2: Native Android Kotlin LibVLC */}
        <div className="rounded-2xl border border-white/10 bg-[#13181E] p-5 space-y-4">
          <div className="space-y-1">
            <h3 className="text-base font-semibold text-white">
              2. Kode Android Native Universal (Semua Kamera)
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Kode Kotlin Jetpack Compose + <strong>LibVLC</strong> ini menemukan semua kamera
              CCTV/NVR otomatis lewat <strong>ONVIF WS-Discovery</strong>, pemindaian subnet{' '}
              <code className="font-mono text-slate-200">port 554</code>, dan pengikatan Wi-Fi AP
              tanpa internet — lalu mencoba otomatis 13 path RTSP merek populer (V380, Yoosee, ICSee,
              Hikvision, Dahua/IMOU, EZVIZ, Tapo, Reolink, Uniview, Tuya, Z-IOT Cam, dan FtyCamPro/FryCamPro jika port terbuka).
            </p>
          </div>

          {/* 1-click Android Project ZIP + GitHub Actions APK builder */}
          <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 p-4 space-y-3">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-white">
                Unduh Proyek APK Siap Build (.ZIP)
              </p>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                Sudah berisi lengkap file Android Studio + workflow otomatis <strong>GitHub Actions</strong> (<code className="font-mono text-sky-200">build-apk.yml</code>). Cukup upload ke GitHub → tab Actions → unduh <strong>app-debug.apk</strong> (tanpa perlu install Android Studio).
              </p>
            </div>
            <button
              type="button"
              onClick={handleDownloadZip}
              disabled={zipping}
              className="w-full min-h-[46px] rounded-xl bg-sky-500 px-4 text-sm font-semibold text-slate-950 hover:bg-sky-400 active:scale-[0.98] transition inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <Package className="w-4 h-4" />
              <span>{zipping ? 'Menyiapkan ZIP...' : 'Unduh Proyek Android (.ZIP)'}</span>
            </button>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-300">
                Dependensi Gradle & Manifest
              </span>
              <button
                type="button"
                onClick={() => copyText('gradle', ANDROID_GRADLE_SNIPPET)}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-white/5 px-2.5 text-xs text-slate-200 hover:bg-white/10 cursor-pointer"
              >
                {copiedId === 'gradle' ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>Salin</span>
              </button>
            </div>
            <pre className="overflow-x-auto rounded-xl border border-white/10 bg-[#0B0E11] p-3.5 text-[11px] leading-relaxed font-mono text-slate-200">
              {ANDROID_GRADLE_SNIPPET}
            </pre>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-300">
                MainActivity.kt
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => copyText('kotlin', kotlinCode)}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-white/5 px-2.5 text-xs text-slate-200 hover:bg-white/10 cursor-pointer"
                >
                  {copiedId === 'kotlin' ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>Salin</span>
                </button>
                <button
                  type="button"
                  onClick={() => downloadFile('MainActivity.kt', kotlinCode)}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-white/5 px-2.5 text-xs text-slate-200 hover:bg-white/10 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Unduh .kt</span>
                </button>
              </div>
            </div>
            <pre className="overflow-x-auto max-h-[290px] rounded-xl border border-white/10 bg-[#0B0E11] p-3.5 text-[11px] leading-relaxed font-mono text-sky-200">
              {kotlinCode}
            </pre>
          </div>

          <a
            href="https://github.com/bluenviron/mediamtx/releases"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-400 hover:text-sky-300"
          >
            <span>Unduh MediaMTX resmi (Windows/Linux/ARM)</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </section>

      {/* RTSP Reference Table */}
      <section className="rounded-2xl border border-white/10 bg-[#13181E] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-white">
            Daftar Path RTSP Universal ({filteredPresets.length} merek)
          </h3>
          <input
            type="text"
            value={brandSearch}
            onChange={(e) => setBrandSearch(e.target.value)}
            placeholder="Cari merek (Hikvision, IMOU, EZVIZ, V380...)"
            className="w-full sm:w-72 min-h-[40px] rounded-xl border border-white/10 bg-[#0B0E11] px-3 text-xs text-white placeholder:text-slate-500 focus:border-sky-500 focus:outline-none"
          />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-white/10 text-slate-400">
                <th className="py-2.5 pr-4 font-medium">Merek / Firmware</th>
                <th className="py-2.5 pr-4 font-medium">RTSP</th>
                <th className="py-2.5 pr-4 font-medium">ONVIF</th>
                <th className="py-2.5 pr-4 font-medium">Path Stream Utama (HD)</th>
                <th className="py-2.5 font-medium">Path Sub (SD)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-slate-200">
              {filteredPresets.map((b) => (
                <tr key={b.id}>
                  <td className="py-3 pr-4 font-medium whitespace-nowrap">
                    {b.name}
                  </td>
                  <td className="py-3 pr-4 font-mono tabular-nums text-slate-300">
                    {b.defaultRtspPort}
                  </td>
                  <td className="py-3 pr-4 font-mono tabular-nums text-slate-300">
                    {b.defaultOnvifPort}
                  </td>
                  <td className="py-3 pr-4 font-mono text-sky-300 whitespace-nowrap">
                    {b.rtspMainPath}
                  </td>
                  <td className="py-3 font-mono text-slate-400 whitespace-nowrap">
                    {b.rtspSubPath}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
