import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Radar,
  RefreshCw,
  Wifi,
} from 'lucide-react';
import React, {useMemo, useState} from 'react';
import {
  AP_HOTSPOT_PRESETS,
  AP_HTTP_PROBE_CANDIDATES,
  buildHttpCandidatesForHost,
} from '../data/cameraPresets';
import type {
  ApHotspotPreset,
  HttpProbeCandidate,
} from '../data/cameraPresets';
import type {CameraItem} from '../types/camera';

interface ApHotspotScannerProps {
  onUseCamera: (cam: CameraItem) => void;
  onOpenGuide: () => void;
}

type ProbeOutcome = 'found' | 'blocked_or_unreachable';

function probeImageFromBrowser(url: string, timeoutMs = 2200): Promise<boolean> {
  return new Promise((resolve) => {
    const img = new Image();
    let done = false;
    const finish = (ok: boolean) => {
      if (done) return;
      done = true;
      window.clearTimeout(timer);
      img.src = '';
      resolve(ok);
    };
    const timer = window.setTimeout(() => finish(false), timeoutMs);
    img.onload = () => finish(true);
    img.onerror = () => finish(false);
    const sep = url.includes('?') ? '&' : '?';
    img.src = `${url}${sep}_probe=${Date.now()}`;
  });
}

export const ApHotspotScanner: React.FC<ApHotspotScannerProps> = ({
  onUseCamera,
  onOpenGuide,
}) => {
  const isHttpsPage =
    typeof window !== 'undefined' && window.location.protocol === 'https:';

  const [targetIp, setTargetIp] = useState('');
  const [scanning, setScanning] = useState(false);
  const [scanDone, setScanDone] = useState(false);
  const [lastScannedCandidates, setLastScannedCandidates] = useState<
    HttpProbeCandidate[]
  >([]);
  const [results, setResults] = useState<Record<string, ProbeOutcome>>({});

  const activeCandidates = useMemo(
    () =>
      targetIp.trim()
        ? buildHttpCandidatesForHost(targetIp)
        : AP_HTTP_PROBE_CANDIDATES,
    [targetIp],
  );

  const runBrowserScan = async () => {
    const candidates = activeCandidates;
    setScanning(true);
    setScanDone(false);
    setResults({});
    setLastScannedCandidates(candidates);

    const next: Record<string, ProbeOutcome> = {};
    await Promise.all(
      candidates.map(async (candidate) => {
        const ok = await probeImageFromBrowser(candidate.url, 2200);
        next[candidate.id] = ok ? 'found' : 'blocked_or_unreachable';
      }),
    );

    setResults(next);
    setScanning(false);
    setScanDone(true);
  };

  const applyApPreset = (preset: ApHotspotPreset) => {
    const rtsp = `rtsp://${preset.gatewayIp}:${preset.rtspPort}${preset.rtspPath}`;
    onUseCamera({
      id: `cam_ap_${Date.now()}`,
      name: `${preset.label} (Wi-Fi AP)`,
      location: preset.wifiPrefix,
      brand: preset.id,
      networkMode: 'lan',
      protocol: preset.httpProtocol,
      streamUrl: preset.httpCandidateUrl,
      rtspUrl: rtsp,
      host: preset.gatewayIp,
      port: preset.rtspPort,
      username: 'admin',
      password: '',
      useProxy: false,
      snapshotIntervalMs: 1200,
      createdAt: Date.now(),
    });
  };

  const applyFoundCandidate = (candidate: HttpProbeCandidate) => {
    onUseCamera({
      id: `cam_scan_${Date.now()}`,
      name: candidate.label,
      location: targetIp.trim() ? 'LAN / Wi-Fi' : 'Wi-Fi Kamera (AP)',
      brand: candidate.brand,
      networkMode: 'lan',
      protocol: candidate.protocol,
      streamUrl: candidate.url,
      rtspUrl: `rtsp://${candidate.gatewayIp}:554/onvif1`,
      host: candidate.gatewayIp,
      port: 554,
      username: 'admin',
      password: '',
      useProxy: false,
      snapshotIntervalMs: 1200,
      createdAt: Date.now(),
    });
  };

  const foundCount = Object.values(results).filter((r) => r === 'found').length;

  return (
    <section className="rounded-2xl border border-white/10 bg-[#13181E] p-5 space-y-5">
      <div className="space-y-1">
        <div className="flex items-center gap-2 text-white">
          <Wifi className="w-4 h-4 text-sky-400 shrink-0" />
          <h2 className="text-sm sm:text-base font-semibold">
            Pindai Universal Wi-Fi Kamera / LAN
          </h2>
        </div>
        <p className="text-xs text-slate-400 leading-relaxed max-w-2xl">
          Masukkan IP kamera merek apa pun (Hikvision, Dahua, IMOU, Reolink, ICSee, V380, Yoosee, ESP32-CAM) untuk mencoba semua URL HTTP MJPEG/Snapshot, atau kosongkan untuk memindai hotspot AP bawaan kamera.
        </p>
      </div>

      {/* Custom IP + Scan Button */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <input
          type="text"
          value={targetIp}
          onChange={(e) => setTargetIp(e.target.value)}
          placeholder="Opsional: IP kamera (mis. 192.168.1.45) — kosongkan untuk AP"
          className="flex-1 min-h-[44px] rounded-xl border border-white/10 bg-[#0B0E11] px-3.5 text-xs font-mono text-white placeholder:text-slate-500 focus:border-sky-500 focus:outline-none"
        />
        <button
          type="button"
          onClick={runBrowserScan}
          disabled={scanning}
          className="min-h-[44px] px-5 rounded-xl bg-sky-500 text-xs font-semibold text-slate-950 hover:bg-sky-400 active:scale-[0.98] transition inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer disabled:opacity-60 whitespace-nowrap"
        >
          {scanning ? (
            <RefreshCw className="w-4 h-4 animate-spin" />
          ) : (
            <Radar className="w-4 h-4" />
          )}
          <span>{scanning ? 'Memindai...' : 'Pindai Semua URL'}</span>
        </button>
      </div>

      {/* Honest Browser / HTTPS Limitation Notice */}
      <div className="rounded-xl border border-amber-500/30 bg-amber-950/35 p-4 flex items-start gap-3">
        <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
        <div className="space-y-2 text-xs text-amber-100/90 leading-relaxed">
          <p>
            <strong>Untuk mendukung semua merek kamera (termasuk yang hanya RTSP/ONVIF):</strong>{' '}
            browser web tidak bisa menjalankan <em>ONVIF WS-Discovery</em> atau membuka soket RTSP port 554 langsung.
            {isHttpsPage && (
              <>
                {' '}Selain itu, karena halaman ini dibuka via <strong>HTTPS</strong>, izinkan <em>Konten tidak aman</em> pada setelan situs Chrome agar alamat <code className="font-mono">http://192.168.x.x</code> tidak diblokir.
              </>
            )}
          </p>
          <button
            type="button"
            onClick={onOpenGuide}
            className="inline-flex items-center gap-1.5 font-semibold text-sky-300 hover:text-sky-200 pt-0.5 cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Buka Kode Android Native Universal (ONVIF Auto-Discovery + 11 Path RTSP)</span>
          </button>
        </div>
      </div>

      {/* Scan Results */}
      {scanDone && (
        <div className="rounded-xl border border-white/10 bg-[#0B0E11] divide-y divide-white/5 overflow-hidden">
          <div className="px-4 py-2.5 text-xs text-slate-300 flex items-center justify-between">
            <span>
              Hasil pemindaian {targetIp.trim() ? `IP ${targetIp.trim()}` : 'AP Hotspot'}
            </span>
            <span className="font-mono tabular-nums text-slate-400">
              {foundCount} terdeteksi
            </span>
          </div>
          {lastScannedCandidates.map((cand) => {
            const found = results[cand.id] === 'found';
            return (
              <div
                key={cand.id}
                className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs">
                    {found ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    ) : (
                      <span className="h-2 w-2 rounded-full bg-slate-600 shrink-0" />
                    )}
                    <span className="font-medium text-white truncate">
                      {cand.label}
                    </span>
                  </div>
                  <p className="text-[11px] font-mono text-slate-400 truncate mt-0.5">
                    {cand.url}
                  </p>
                </div>

                {found ? (
                  <button
                    type="button"
                    onClick={() => applyFoundCandidate(cand)}
                    className="min-h-[38px] px-3.5 rounded-lg bg-emerald-500 text-xs font-semibold text-slate-950 hover:bg-emerald-400 shrink-0 cursor-pointer"
                  >
                    Tonton Sekarang
                  </button>
                ) : (
                  <span className="text-[11px] text-slate-500 shrink-0">
                    Tidak merespons / butuh RTSP
                  </span>
                )}
              </div>
            );
          })}
          {foundCount === 0 && (
            <div className="p-4 bg-[#13181E] space-y-2 text-xs text-slate-300 leading-relaxed">
              <p className="font-semibold text-white">
                Tidak terdeteksi dari browser? Cek 3 hal ini:
              </p>
              <ol className="list-decimal list-inside space-y-1.5 text-slate-300">
                <li>
                  <strong>Matikan Data Seluler sementara</strong> (atau pilih &ldquo;Tetap terhubung&rdquo; di notifikasi Wi-Fi tanpa internet) agar Android tidak mengalihkan koneksi dari hotspot kamera ke 4G/5G.
                </li>
                <li>
                  <strong>Cek apakah kamera memang membuka HTTP/RTSP:</strong> di Android, pakai aplikasi <em>Net Analyzer / Fing</em> untuk melihat IP gateway kamera dan apakah port <code className="font-mono text-sky-300">554</code> (RTSP) atau <code className="font-mono text-sky-300">80/8899</code> terbuka. Banyak kamera V380/Z-IOT/FtyCamPro tidak menyediakan gambar HTTP untuk browser.
                </li>
                <li>
                  <strong>Jika port 554 terbuka:</strong> uji langsung di <em>VLC for Android</em> dengan URL <code className="font-mono text-sky-300">rtsp://IP_GATEWAY:554/live/ch00_1</code> (atau bangun APK Android dari kode Kotlin di tab <strong>Setup</strong>).
                </li>
              </ol>
            </div>
          )}
        </div>
      )}

      {/* One-tap AP Hotspot Presets */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        {AP_HOTSPOT_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => applyApPreset(preset)}
            className="rounded-xl border border-white/10 bg-[#0B0E11] p-3.5 text-left hover:border-sky-500/60 hover:bg-white/[0.03] transition space-y-1 cursor-pointer min-h-[76px]"
          >
            <div className="text-xs font-semibold text-white">
              {preset.label}
            </div>
            <div className="text-[11px] font-mono text-sky-300">
              {preset.gatewayIp} · {preset.wifiPrefix}
            </div>
          </button>
        ))}
      </div>
    </section>
  );
};
