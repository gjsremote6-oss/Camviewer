import {
  BookOpen,
  Camera,
  Check,
  Copy,
  Download,
  Grid2x2,
  Images,
  Monitor,
  Pencil,
  Plus,
  Square,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import {useEffect, useMemo, useState} from 'react';
import {ApHotspotScanner} from './components/ApHotspotScanner';
import {CameraFormModal} from './components/CameraFormModal';
import {LiveStreamPlayer} from './components/LiveStreamPlayer';
import {OfflineIndicator} from './components/OfflineIndicator';
import {PtzControlPanel} from './components/PtzControlPanel';
import {PWAInstallButton} from './components/PWAInstallButton';
import {SetupGuideView} from './components/SetupGuideView';
import {getBrandPreset, USER_CAMERA_PHOTO_URL} from './data/cameraPresets';
import type {
  AppTab,
  AspectMode,
  CameraItem,
  NightFilterMode,
  SnapshotItem,
} from './types/camera';
import {
  loadCameras,
  loadSnapshots,
  saveCameras,
  saveSnapshots,
} from './utils/storage';

const NAV_ITEMS: Array<{
  id: AppTab;
  label: string;
  icon: typeof Monitor;
}> = [
  {id: 'monitor', label: 'Monitor', icon: Monitor},
  {id: 'cameras', label: 'Kamera', icon: Video},
  {id: 'gallery', label: 'Galeri', icon: Images},
  {id: 'guide', label: 'Setup', icon: BookOpen},
];

export default function App() {
  const [cameras, setCameras] = useState<CameraItem[]>(() => loadCameras());
  const [snapshots, setSnapshots] = useState<SnapshotItem[]>(() =>
    loadSnapshots(),
  );
  const [activeTab, setActiveTab] = useState<AppTab>('monitor');
  const [selectedCameraId, setSelectedCameraId] = useState<string | null>(
    () => loadCameras()[0]?.id ?? null,
  );
  const [viewMode, setViewMode] = useState<'single' | 'grid'>('single');
  const [cameraFilter, setCameraFilter] = useState<'all' | 'lan' | 'internet'>(
    'all',
  );
  const [zoom, setZoom] = useState(1);
  const [nightFilter, setNightFilter] = useState<NightFilterMode>('normal');
  const [aspectMode, setAspectMode] = useState<AspectMode>('contain');

  const [showModal, setShowModal] = useState(false);
  const [editingCamera, setEditingCamera] = useState<CameraItem | null>(null);
  const [previewSnapshot, setPreviewSnapshot] = useState<SnapshotItem | null>(
    null,
  );
  const [copiedCamId, setCopiedCamId] = useState<string | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  useEffect(() => {
    saveCameras(cameras);
  }, [cameras]);

  useEffect(() => {
    saveSnapshots(snapshots);
  }, [snapshots]);

  const activeCamera = useMemo(() => {
    if (!cameras.length) return null;
    return (
      cameras.find((cam) => cam.id === selectedCameraId) ?? cameras[0]
    );
  }, [cameras, selectedCameraId]);

  const filteredCameras = useMemo(() => {
    if (cameraFilter === 'all') return cameras;
    return cameras.filter((cam) => cam.networkMode === cameraFilter);
  }, [cameras, cameraFilter]);

  const handleSaveCamera = (item: CameraItem) => {
    setCameras((prev) => {
      const exists = prev.some((c) => c.id === item.id);
      return exists
        ? prev.map((c) => (c.id === item.id ? item : c))
        : [item, ...prev];
    });
    setSelectedCameraId(item.id);
    setShowModal(false);
    setEditingCamera(null);
    setActiveTab('monitor');
  };

  const handleDeleteCamera = (id: string) => {
    setCameras((prev) => {
      const next = prev.filter((c) => c.id !== id);
      if (selectedCameraId === id) {
        setSelectedCameraId(next[0]?.id ?? null);
      }
      return next;
    });
  };

  const handleToggleFlip = (axis: 'h' | 'v') => {
    if (!activeCamera) return;
    setCameras((prev) =>
      prev.map((cam) =>
        cam.id === activeCamera.id
          ? {
              ...cam,
              flipHorizontal:
                axis === 'h' ? !cam.flipHorizontal : cam.flipHorizontal,
              flipVertical:
                axis === 'v' ? !cam.flipVertical : cam.flipVertical,
            }
          : cam,
      ),
    );
  };

  const handleCaptureSnapshot = (camera: CameraItem, dataUrl: string) => {
    const snap: SnapshotItem = {
      id: `snap_${Date.now()}`,
      cameraId: camera.id,
      cameraName: camera.name,
      dataUrl,
      capturedAt: Date.now(),
    };
    setSnapshots((prev) => [snap, ...prev].slice(0, 24));
  };

  const handleCopyCameraRtsp = async (cam: CameraItem) => {
    const text = cam.rtspUrl || cam.streamUrl;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedCamId(cam.id);
      window.setTimeout(() => setCopiedCamId(null), 1800);
    } catch {
      // ignore
    }
  };

  const openAddModal = () => {
    setEditingCamera(null);
    setShowModal(true);
  };

  const openEditModal = (cam: CameraItem) => {
    setEditingCamera(cam);
    setShowModal(true);
  };

  return (
    <div className="min-h-screen bg-[#0B0E11] text-slate-100 flex flex-col lg:flex-row">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 lg:left-0 border-r border-white/10 bg-[#0F1318] px-4 py-5">
        <a
          href="#monitor"
          onClick={(e) => {
            e.preventDefault();
            setActiveTab('monitor');
          }}
          className="text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 px-2"
        >
          LensaCam
        </a>

        <nav className="mt-7 space-y-1 flex-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full min-h-[44px] flex items-center gap-3 rounded-xl px-3 text-sm font-medium transition cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-sky-500/15 text-sky-300'
                    : 'text-slate-400 hover:bg-white/5 hover:text-slate-100'
                }`}
              >
                <Icon className="w-[18px] h-[18px] shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}

          {cameras.length > 0 && (
            <div className="pt-6">
              <p className="px-3 text-[11px] font-medium text-slate-500 mb-2">
                Kamera Tersimpan
              </p>
              <div className="space-y-1 max-h-[280px] overflow-y-auto">
                {cameras.map((cam) => {
                  const selected =
                    activeTab === 'monitor' && activeCamera?.id === cam.id;
                  return (
                    <button
                      key={cam.id}
                      type="button"
                      onClick={() => {
                        setSelectedCameraId(cam.id);
                        setViewMode('single');
                        setActiveTab('monitor');
                      }}
                      className={`w-full min-h-[40px] flex flex-col items-start justify-center rounded-lg px-3 py-1.5 text-left transition cursor-pointer ${
                        selected
                          ? 'bg-white/10 text-white'
                          : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
                      }`}
                    >
                      <span className="text-xs font-medium truncate w-full">
                        {cam.name}
                      </span>
                      <span className="text-[11px] text-slate-500 font-mono truncate w-full">
                        {cam.host}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </nav>

        <div className="pt-4 border-t border-white/10 space-y-2.5">
          <PWAInstallButton />
          <button
            type="button"
            onClick={openAddModal}
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-sky-500 px-4 text-sm font-semibold text-slate-950 hover:bg-sky-400 active:scale-[0.98] transition cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Kamera</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
        {/* Mobile Top App Bar (compact 56px, clean 3-zone) */}
        <header className="lg:hidden sticky top-0 z-30 h-14 border-b border-white/10 bg-[#0B0E11]/95 backdrop-blur-md px-4 flex items-center justify-between gap-4 pt-safe">
          <a
            href="#monitor"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('monitor');
            }}
            className="text-base font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            LensaCam
          </a>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton compact />
            <button
              type="button"
              onClick={openAddModal}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-3 text-xs font-semibold text-slate-950 hover:bg-sky-400 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah</span>
            </button>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 pb-24 lg:pb-8">
          {/* Desktop Section Heading */}
          <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
            <div>
              <h1 className="text-xl sm:text-2xl font-semibold text-white tracking-tight">
                {activeTab === 'monitor'
                  ? 'Monitor Livestream'
                  : activeTab === 'cameras'
                    ? 'Daftar Kamera'
                    : activeTab === 'gallery'
                      ? 'Galeri Snapshot'
                      : 'Setup Kamera & Android'}
              </h1>
              <p className="text-xs text-slate-400 mt-1">
                {activeTab === 'monitor'
                  ? `${cameras.length} kamera tersimpan · Jaringan lokal & internet`
                  : activeTab === 'cameras'
                    ? 'Kelola alamat IP, preset V380/Yoosee/ICSee, dan URL stream'
                    : activeTab === 'gallery'
                      ? `${snapshots.length} tangkapan layar tersimpan di perangkat ini`
                      : 'Panduan lengkap menghubungkan kamera bohlam E27 PTZ ke Android'}
              </p>
            </div>

            {activeTab === 'monitor' && cameras.length > 1 && (
              <div className="flex items-center gap-1 p-1 rounded-xl bg-[#13181E] border border-white/10">
                <button
                  type="button"
                  onClick={() => setViewMode('single')}
                  className={`min-h-[38px] px-3 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                    viewMode === 'single'
                      ? 'bg-[#1A212A] text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Square className="w-3.5 h-3.5" />
                  <span>Fokus</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  className={`min-h-[38px] px-3 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                    viewMode === 'grid'
                      ? 'bg-[#1A212A] text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Grid2x2 className="w-3.5 h-3.5" />
                  <span>Grid</span>
                </button>
              </div>
            )}
          </div>

          {/* MONITOR TAB */}
          {activeTab === 'monitor' && (
            <>
              {cameras.length === 0 ? (
                <div className="space-y-6">
                  <div className="rounded-2xl border border-white/10 bg-[#13181E] overflow-hidden grid grid-cols-1 md:grid-cols-[320px_1fr] items-stretch">
                    <div className="bg-[#0B0E11] min-h-[260px] flex items-center justify-center">
                      {!heroImgFailed ? (
                        <img
                          src={USER_CAMERA_PHOTO_URL}
                          alt="Kamera CCTV Bohlam E27 PTZ"
                          referrerPolicy="no-referrer"
                          onError={() => setHeroImgFailed(true)}
                          className="h-full w-full object-cover md:min-h-[320px]"
                        />
                      ) : (
                        <Camera className="w-12 h-12 text-slate-600" />
                      )}
                    </div>
                    <div className="p-6 sm:p-8 flex flex-col justify-center space-y-4">
                      <h2 className="text-xl sm:text-2xl font-semibold text-white tracking-tight text-balance">
                        Hubungkan kamera CCTV bohlam E27 Anda
                      </h2>
                      <p className="text-sm text-slate-300 leading-relaxed max-w-xl">
                        Tambahkan kamera V380, Yoosee, ICSee, Tapo, atau IP Camera lain
                        untuk memantau livestream langsung dari HP Android atau desktop.
                        Mendukung format <strong>HLS (.m3u8)</strong>, <strong>MJPEG</strong>,{' '}
                        <strong>Snapshot JPG</strong>, serta generator <strong>RTSP &amp; kode Kotlin Android</strong>.
                      </p>
                      <div className="flex flex-wrap items-center gap-3 pt-2">
                        <button
                          type="button"
                          onClick={openAddModal}
                          className="min-h-[48px] px-5 rounded-xl bg-sky-500 text-sm font-semibold text-slate-950 hover:bg-sky-400 active:scale-[0.98] transition inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
                        >
                          <Plus className="w-4 h-4" />
                          <span>Tambah Kamera Pertama</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveTab('guide')}
                          className="min-h-[48px] px-5 rounded-xl border border-white/15 bg-white/5 text-sm font-medium text-white hover:bg-white/10 transition inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
                        >
                          <BookOpen className="w-4 h-4" />
                          <span>Panduan RTSP &amp; Android</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  <ApHotspotScanner
                    onUseCamera={handleSaveCamera}
                    onOpenGuide={() => setActiveTab('guide')}
                  />
                </div>
              ) : viewMode === 'grid' ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {cameras.map((cam) => (
                    <LiveStreamPlayer
                      key={cam.id}
                      camera={cam}
                      zoom={1}
                      nightFilter={nightFilter}
                      aspectMode={aspectMode}
                      compact
                      isSelected={activeCamera?.id === cam.id}
                      onSelect={() => {
                        setSelectedCameraId(cam.id);
                        setViewMode('single');
                      }}
                    />
                  ))}
                </div>
              ) : (
                activeCamera && (
                  <div className="space-y-4">
                    {/* Mobile quick camera switcher pills */}
                    {cameras.length > 1 && (
                      <div className="flex lg:hidden items-center gap-2 overflow-x-auto pb-1">
                        {cameras.map((cam) => (
                          <button
                            key={cam.id}
                            type="button"
                            onClick={() => setSelectedCameraId(cam.id)}
                            className={`min-h-[40px] px-3.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer border transition ${
                              activeCamera.id === cam.id
                                ? 'border-sky-500 bg-sky-500/15 text-sky-200'
                                : 'border-white/10 bg-[#13181E] text-slate-300'
                            }`}
                          >
                            {cam.name}
                          </button>
                        ))}
                      </div>
                    )}

                    <div className="grid grid-cols-1 xl:grid-cols-[1fr_360px] gap-5 items-start">
                      <div className="space-y-3">
                        <LiveStreamPlayer
                          camera={activeCamera}
                          zoom={zoom}
                          nightFilter={nightFilter}
                          aspectMode={aspectMode}
                          onCaptureSnapshot={(dataUrl) =>
                            handleCaptureSnapshot(activeCamera, dataUrl)
                          }
                        />
                        <div className="flex flex-wrap items-center justify-between gap-3 px-1">
                          <div className="min-w-0 text-xs text-slate-400 flex flex-wrap items-center gap-2">
                            <span className="font-medium text-slate-200">
                              {activeCamera.location}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{getBrandPreset(activeCamera.brand).name}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono">{activeCamera.host}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => openEditModal(activeCamera)}
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-white/10 bg-[#13181E] px-3 text-xs font-medium text-slate-200 hover:bg-white/10 cursor-pointer whitespace-nowrap"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Ubah Kamera</span>
                          </button>
                        </div>
                      </div>

                      <PtzControlPanel
                        camera={activeCamera}
                        zoom={zoom}
                        nightFilter={nightFilter}
                        aspectMode={aspectMode}
                        onZoomChange={setZoom}
                        onNightFilterChange={setNightFilter}
                        onAspectModeChange={setAspectMode}
                        onToggleFlip={handleToggleFlip}
                      />
                    </div>
                  </div>
                )
              )}
            </>
          )}

          {/* CAMERAS TAB */}
          {activeTab === 'cameras' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-1 p-1 rounded-xl bg-[#13181E] border border-white/10">
                  {(
                    [
                      {id: 'all', label: 'Semua'},
                      {id: 'lan', label: 'Wi-Fi Lokal'},
                      {id: 'internet', label: 'Internet'},
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setCameraFilter(item.id)}
                      className={`min-h-[38px] px-3.5 rounded-lg text-xs font-medium cursor-pointer whitespace-nowrap ${
                        cameraFilter === item.id
                          ? 'bg-[#1A212A] text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={openAddModal}
                  className="hidden sm:inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-sky-500 px-4 text-xs font-semibold text-slate-950 hover:bg-sky-400 cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  <span>Tambah Kamera</span>
                </button>
              </div>

              {filteredCameras.length === 0 ? (
                <div className="rounded-2xl border border-white/10 bg-[#13181E] p-10 text-center space-y-3">
                  <Video className="w-8 h-8 text-slate-600 mx-auto" />
                  <p className="text-sm font-medium text-white">
                    Belum ada kamera pada filter ini
                  </p>
                  <p className="text-xs text-slate-400">
                    Tekan Tambah Kamera untuk memasukkan alamat IP atau URL stream CCTV Anda.
                  </p>
                </div>
              ) : (
                <div className="rounded-2xl border border-white/10 bg-[#13181E] divide-y divide-white/5 overflow-hidden">
                  {filteredCameras.map((cam) => (
                    <div
                      key={cam.id}
                      className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-white/[0.02] transition"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2">
                          <h3 className="text-sm font-semibold text-white truncate">
                            {cam.name}
                          </h3>
                          <span className="text-xs text-slate-400">
                            · {cam.location}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                          <span>{getBrandPreset(cam.brand).name}</span>
                          <span aria-hidden="true">·</span>
                          <span className="uppercase font-mono">{cam.protocol}</span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {cam.networkMode === 'lan' ? 'Wi-Fi Lokal' : 'Internet'}
                          </span>
                        </div>
                        <p className="text-[11px] font-mono text-sky-300 truncate max-w-xl">
                          {cam.streamUrl}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedCameraId(cam.id);
                            setViewMode('single');
                            setActiveTab('monitor');
                          }}
                          className="min-h-[42px] px-3.5 rounded-xl bg-sky-500 text-xs font-semibold text-slate-950 hover:bg-sky-400 cursor-pointer whitespace-nowrap"
                        >
                          Tonton
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCopyCameraRtsp(cam)}
                          aria-label="Salin URL RTSP"
                          className="inline-flex h-[42px] w-[42px] items-center justify-center rounded-xl border border-white/10 bg-[#0B0E11] text-slate-300 hover:text-white cursor-pointer"
                        >
                          {copiedCamId === cam.id ? (
                            <Check className="w-4 h-4 text-emerald-400" />
                          ) : (
                            <Copy className="w-4 h-4" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(cam)}
                          aria-label="Ubah kamera"
                          className="inline-flex h-[42px] w-[42px] items-center justify-center rounded-xl border border-white/10 bg-[#0B0E11] text-slate-300 hover:text-white cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCamera(cam.id)}
                          aria-label="Hapus kamera"
                          className="inline-flex h-[42px] w-[42px] items-center justify-center rounded-xl border border-white/10 bg-[#0B0E11] text-rose-400 hover:bg-rose-950/40 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <ApHotspotScanner
                onUseCamera={handleSaveCamera}
                onOpenGuide={() => setActiveTab('guide')}
              />
            </div>
          )}

          {/* GALLERY TAB */}
          {activeTab === 'gallery' && (
            <>
              {snapshots.length === 0 ? (
                <div className="rounded-2xl border border-white/10 bg-[#13181E] p-10 text-center space-y-3">
                  <Images className="w-8 h-8 text-slate-600 mx-auto" />
                  <p className="text-sm font-medium text-white">
                    Belum ada foto snapshot
                  </p>
                  <p className="text-xs text-slate-400 max-w-sm mx-auto">
                    Gunakan tombol Foto di layar livestream untuk menyimpan tangkapan layar ke galeri ini.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {snapshots.map((snap) => (
                    <div
                      key={snap.id}
                      className="rounded-2xl border border-white/10 bg-[#13181E] overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() => setPreviewSnapshot(snap)}
                        className="block w-full aspect-video bg-black cursor-pointer overflow-hidden"
                      >
                        <img
                          src={snap.dataUrl}
                          alt={`Snapshot ${snap.cameraName}`}
                          className="h-full w-full object-cover hover:scale-[1.02] transition-transform"
                        />
                      </button>
                      <div className="p-3.5 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-white truncate">
                            {snap.cameraName}
                          </p>
                          <p className="text-[11px] font-mono tabular-nums text-slate-400">
                            {new Date(snap.capturedAt).toLocaleString('id-ID')}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <a
                            href={snap.dataUrl}
                            download={`lensacam-${snap.id}.jpg`}
                            aria-label="Unduh snapshot"
                            className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-white/5 text-slate-200 hover:bg-white/15"
                          >
                            <Download className="w-4 h-4" />
                          </a>
                          <button
                            type="button"
                            onClick={() =>
                              setSnapshots((prev) =>
                                prev.filter((item) => item.id !== snap.id),
                              )
                            }
                            aria-label="Hapus snapshot"
                            className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-white/5 text-rose-400 hover:bg-rose-950/40 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {/* GUIDE TAB */}
          {activeTab === 'guide' && (
            <SetupGuideView cameras={cameras} activeCamera={activeCamera} />
          )}
        </main>
      </div>

      {/* Mobile Fixed Bottom Tab Bar */}
      <nav
        aria-label="Navigasi utama"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-white/10 bg-[#0F1318]/95 backdrop-blur-md pb-safe"
      >
        <div className="grid grid-cols-4 h-16">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center justify-center gap-1 min-h-[44px] cursor-pointer transition ${
                  active ? 'text-sky-400' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[11px] font-medium tracking-tight">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Camera Add/Edit Sheet */}
      {showModal && (
        <CameraFormModal
          initial={editingCamera}
          onClose={() => {
            setShowModal(false);
            setEditingCamera(null);
          }}
          onSave={handleSaveCamera}
        />
      )}

      {/* Snapshot Lightbox */}
      {previewSnapshot && (
        <div
          onClick={() => setPreviewSnapshot(null)}
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl space-y-3"
          >
            <div className="flex items-center justify-between text-white">
              <div className="min-w-0">
                <p className="text-sm font-semibold truncate">
                  {previewSnapshot.cameraName}
                </p>
                <p className="text-xs font-mono tabular-nums text-slate-400">
                  {new Date(previewSnapshot.capturedAt).toLocaleString('id-ID')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewSnapshot(null)}
                aria-label="Tutup pratinjau"
                className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-white hover:bg-white/20 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <img
              src={previewSnapshot.dataUrl}
              alt={previewSnapshot.cameraName}
              className="w-full max-h-[75vh] object-contain rounded-xl border border-white/10 bg-black"
            />
          </div>
        </div>
      )}

      <OfflineIndicator />
    </div>
  );
}
