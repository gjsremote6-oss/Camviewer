import type {CameraItem, SnapshotItem} from '../types/camera';

const CAMERAS_KEY = 'lensacam.cameras.v1';
const SNAPSHOTS_KEY = 'lensacam.snapshots.v1';

export function loadCameras(): CameraItem[] {
  try {
    const raw = localStorage.getItem(CAMERAS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCameras(cameras: CameraItem[]): void {
  try {
    localStorage.setItem(CAMERAS_KEY, JSON.stringify(cameras));
  } catch {
    // ignore storage quota errors
  }
}

export function loadSnapshots(): SnapshotItem[] {
  try {
    const raw = localStorage.getItem(SNAPSHOTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveSnapshots(snapshots: SnapshotItem[]): void {
  try {
    // Keep last 24 snapshots to avoid exceeding localStorage quota on Android
    const trimmed = snapshots.slice(0, 24);
    localStorage.setItem(SNAPSHOTS_KEY, JSON.stringify(trimmed));
  } catch {
    // Fallback to fewer items if quota exceeded
    try {
      localStorage.setItem(SNAPSHOTS_KEY, JSON.stringify(snapshots.slice(0, 8)));
    } catch {
      // ignore
    }
  }
}
