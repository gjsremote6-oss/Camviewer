export type StreamProtocol = 'hls' | 'mjpeg' | 'snapshot' | 'mp4';

export type CameraBrandId =
  | 'v380'
  | 'yoosee'
  | 'icsee'
  | 'hikvision'
  | 'dahua'
  | 'ezviz'
  | 'tapo'
  | 'reolink'
  | 'uniview'
  | 'tuya'
  | 'ziot'
  | 'ftycampro'
  | 'onvif'
  | 'custom';

export type NetworkMode = 'lan' | 'internet';

export type NightFilterMode = 'normal' | 'ir_boost' | 'high_contrast';

export type AspectMode = 'contain' | 'cover' | 'fill';

export interface CameraPtzEndpoints {
  up?: string;
  down?: string;
  left?: string;
  right?: string;
  stop?: string;
  home?: string;
  lightOn?: string;
  lightOff?: string;
}

export interface CameraItem {
  id: string;
  name: string;
  location: string;
  brand: CameraBrandId;
  networkMode: NetworkMode;
  protocol: StreamProtocol;
  streamUrl: string;
  rtspUrl?: string;
  host: string;
  port: number;
  username?: string;
  password?: string;
  useProxy?: boolean;
  flipHorizontal?: boolean;
  flipVertical?: boolean;
  snapshotIntervalMs?: number;
  ptzEndpoints?: CameraPtzEndpoints;
  createdAt: number;
}

export interface SnapshotItem {
  id: string;
  cameraId: string;
  cameraName: string;
  dataUrl: string;
  capturedAt: number;
}

export type StreamConnectionState =
  | 'idle'
  | 'connecting'
  | 'live'
  | 'error'
  | 'reconnecting';

export interface BrandPreset {
  id: CameraBrandId;
  name: string;
  shortNote: string;
  defaultRtspPort: number;
  defaultOnvifPort: number;
  defaultUser: string;
  rtspMainPath: string;
  rtspSubPath: string;
  mjpegExample?: string;
  snapshotExample?: string;
  notes: string[];
}

export type AppTab = 'monitor' | 'cameras' | 'gallery' | 'guide';
