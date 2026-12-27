import type {BrandPreset, CameraBrandId, CameraItem, StreamProtocol} from '../types/camera';

export const USER_CAMERA_PHOTO_URL =
  '/assets/aistudio/Image_December_27__2026_at_9_45_AM_36fb4931';

export const CAMERA_BRAND_PRESETS: BrandPreset[] = [
  {
    id: 'v380',
    name: 'V380 / V380 Pro',
    shortNote: 'Umum untuk kamera bohlam E27 PTZ',
    defaultRtspPort: 554,
    defaultOnvifPort: 8899,
    defaultUser: 'admin',
    rtspMainPath: '/live/ch00_1',
    rtspSubPath: '/live/ch00_0',
    snapshotExample: 'http://IP/snapshot.jpg',
    notes: [
      'Aktifkan RTSP/ONVIF lewat aplikasi V380 Pro atau file ceshi.ini di kartu SD.',
      'HD memakai /live/ch00_1, SD hemat kuota memakai /live/ch00_0.',
    ],
  },
  {
    id: 'yoosee',
    name: 'Yoosee',
    shortNote: 'E27 Bulb & PTZ indoor/outdoor',
    defaultRtspPort: 554,
    defaultOnvifPort: 5000,
    defaultUser: 'admin',
    rtspMainPath: '/onvif1',
    rtspSubPath: '/onvif2',
    snapshotExample: 'http://IP/snapshot.cgi',
    notes: [
      'Buka aplikasi Yoosee > Setelan > Setelan NVR lalu aktifkan RTSP dan buat password.',
      'Stream utama: /onvif1 — Sub-stream: /onvif2.',
    ],
  },
  {
    id: 'icsee',
    name: 'ICSee / XMeye',
    shortNote: 'Chipset XM / XiongMai',
    defaultRtspPort: 554,
    defaultOnvifPort: 8899,
    defaultUser: 'admin',
    rtspMainPath: '/user=admin&password=PASSWORD&channel=1&stream=0.sdp?real_stream',
    rtspSubPath: '/user=admin&password=PASSWORD&channel=1&stream=1.sdp?real_stream',
    snapshotExample: 'http://IP/webcapture.jpg?command=snap&channel=1',
    notes: [
      'Mendukung stream=0.sdp (HD) dan stream=1.sdp (SD).',
      'Sebagian firmware juga membuka snapshot di webcapture.jpg?command=snap&channel=1.',
    ],
  },
  {
    id: 'hikvision',
    name: 'Hikvision / HiLook',
    shortNote: 'Kamera & DVR/NVR Hikvision',
    defaultRtspPort: 554,
    defaultOnvifPort: 80,
    defaultUser: 'admin',
    rtspMainPath: '/Streaming/Channels/101',
    rtspSubPath: '/Streaming/Channels/102',
    snapshotExample: 'http://IP/ISAPI/Streaming/channels/101/picture',
    notes: [
      'Ganti 101 menjadi 201, 301, dst. untuk channel DVR/NVR lain (sub-stream: 102, 202).',
      'Pastikan RTSP port 554 dan Digest/Basic auth sesuai pengaturan web kamera.',
    ],
  },
  {
    id: 'dahua',
    name: 'Dahua / IMOU',
    shortNote: 'Dahua, IMOU, Cooper DVR/NVR',
    defaultRtspPort: 554,
    defaultOnvifPort: 80,
    defaultUser: 'admin',
    rtspMainPath: '/cam/realmonitor?channel=1&subtype=0',
    rtspSubPath: '/cam/realmonitor?channel=1&subtype=1',
    snapshotExample: 'http://IP/cgi-bin/snapshot.cgi?channel=1',
    notes: [
      'subtype=0 untuk HD utama, subtype=1 untuk SD lancar. Ubah channel=2, 3, dst. pada DVR/NVR.',
      'Pada IMOU, gunakan Safety Code di stiker bawah kamera sebagai password RTSP.',
    ],
  },
  {
    id: 'ezviz',
    name: 'EZVIZ',
    shortNote: 'Password memakai Verification Code',
    defaultRtspPort: 554,
    defaultOnvifPort: 80,
    defaultUser: 'admin',
    rtspMainPath: '/h264/ch1/main/av_stream',
    rtspSubPath: '/h264/ch1/sub/av_stream',
    notes: [
      'Username default: admin. Password adalah 6 huruf Verification Code pada stiker kamera.',
      'Pastikan opsi Local Service / LAN Live View aktif di aplikasi EZVIZ.',
    ],
  },
  {
    id: 'tapo',
    name: 'TP-Link Tapo / VIGI',
    shortNote: 'Akun kamera lokal terpisah',
    defaultRtspPort: 554,
    defaultOnvifPort: 2020,
    defaultUser: 'camuser',
    rtspMainPath: '/stream1',
    rtspSubPath: '/stream2',
    notes: [
      'Buat akun kamera lokal di aplikasi Tapo > Pengaturan Lanjutan > Akun Kamera.',
      'Gunakan /stream1 (HD) atau /stream2 (SD).',
    ],
  },
  {
    id: 'reolink',
    name: 'Reolink',
    shortNote: 'IP Cam & NVR Reolink',
    defaultRtspPort: 554,
    defaultOnvifPort: 8000,
    defaultUser: 'admin',
    rtspMainPath: '/h264Preview_01_main',
    rtspSubPath: '/h264Preview_01_sub',
    snapshotExample: 'http://IP/cgi-bin/api.cgi?cmd=Snap&channel=0',
    notes: [
      'Aktifkan RTSP/ONVIF dari Reolink Client > Network > Advanced > Server Settings.',
      'Ganti 01 menjadi 02, 03, dst. untuk channel NVR lainnya.',
    ],
  },
  {
    id: 'uniview',
    name: 'Uniview (UNV) / Tiandy',
    shortNote: 'Komersial & gedung',
    defaultRtspPort: 554,
    defaultOnvifPort: 80,
    defaultUser: 'admin',
    rtspMainPath: '/unicast/c1/s0/live',
    rtspSubPath: '/unicast/c1/s1/live',
    notes: [
      'c1 adalah channel 1, s0 adalah main stream (HD), s1 adalah sub stream (SD).',
    ],
  },
  {
    id: 'tuya',
    name: 'Tuya / Smart Life / Bardi',
    shortNote: 'Smart home ONVIF/RTSP',
    defaultRtspPort: 554,
    defaultOnvifPort: 8000,
    defaultUser: 'admin',
    rtspMainPath: '/Streaming/Channels/101',
    rtspSubPath: '/Streaming/Channels/102',
    notes: [
      'Hanya berlaku untuk model Tuya/Bardi yang membuka ONVIF/RTSP lokal di pengaturan aplikasi.',
    ],
  },
  {
    id: 'ziot',
    name: 'Z-IOT Cam',
    shortNote: 'Sebagian varian mengunci RTSP/P2P',
    defaultRtspPort: 554,
    defaultOnvifPort: 8899,
    defaultUser: 'admin',
    rtspMainPath: '/live/ch0',
    rtspSubPath: '/11',
    notes: [
      'Banyak kamera Z-IOT Cam memakai protokol P2P tertutup dan tidak membuka port RTSP/ONVIF standar di firmware bawaan. Jika varian Anda membukanya, coba /live/ch0, /11, atau /stream1 (AP: ZIOT_AP_xxxx di 192.168.4.1 / 192.168.100.1).',
    ],
  },
  {
    id: 'ftycampro',
    name: 'FtyCamPro / FryCamPro',
    shortNote: 'Umumnya P2P tertutup (tanpa RTSP)',
    defaultRtspPort: 554,
    defaultOnvifPort: 8899,
    defaultUser: 'admin',
    rtspMainPath: '/live/ch00_1',
    rtspSubPath: '/11',
    notes: [
      'Mayoritas firmware bawaan FtyCamPro (sering ditulis FryCamPro) hanya mengirim video via protokol P2P khusus ke aplikasi resminya dan menutup port RTSP (554) / ONVIF. Jika revisi hardware Anda berbasis V380/XM, coba uji /live/ch00_1 atau /onvif1.',
    ],
  },
  {
    id: 'onvif',
    name: 'ONVIF Universal / NVR',
    shortNote: 'Semua kamera berstandar ONVIF',
    defaultRtspPort: 554,
    defaultOnvifPort: 8899,
    defaultUser: 'admin',
    rtspMainPath: '/onvif1',
    rtspSubPath: '/onvif2',
    notes: [
      'Untuk kamera merek apapun yang mendukung ONVIF. Aplikasi Android Native dapat menemukan IP-nya otomatis via WS-Discovery.',
    ],
  },
  {
    id: 'custom',
    name: 'Kustom / MJPEG / ESP32',
    shortNote: 'URL manual, IP Webcam, HLS',
    defaultRtspPort: 554,
    defaultOnvifPort: 8899,
    defaultUser: 'admin',
    rtspMainPath: '/stream1',
    rtspSubPath: '/stream2',
    mjpegExample: 'http://IP:8080/video',
    snapshotExample: 'http://IP:8080/shot.jpg',
    notes: [
      'Cocok untuk ESP32-CAM, IP Webcam Android, MediaMTX, Frigate, Shinobi, atau URL HLS/MP4 manual.',
    ],
  },
];

export const UNIVERSAL_RTSP_PATHS: string[] = [
  '/live/ch00_1',
  '/onvif1',
  '/live/ch0',
  '/11',
  '/Streaming/Channels/101',
  '/cam/realmonitor?channel=1&subtype=0',
  '/h264/ch1/main/av_stream',
  '/stream1',
  '/h264Preview_01_main',
  '/unicast/c1/s0/live',
  '/user=admin&password=PASSWORD&channel=1&stream=0.sdp?real_stream',
  '/live',
  '/ch0_0.h264',
  '/videoMain',
];

export function getBrandPreset(id: CameraBrandId): BrandPreset {
  return (
    CAMERA_BRAND_PRESETS.find((preset) => preset.id === id) ??
    CAMERA_BRAND_PRESETS[0]
  );
}

export function buildRtspUrl(params: {
  brand: CameraBrandId;
  host: string;
  port: number;
  username: string;
  password: string;
  quality: 'main' | 'sub';
}): string {
  const preset = getBrandPreset(params.brand);
  const host = params.host.trim() || '192.168.1.100';
  const port = Number(params.port) || preset.defaultRtspPort || 554;
  const user = params.username.trim();
  const pass = params.password;
  let path = params.quality === 'main' ? preset.rtspMainPath : preset.rtspSubPath;

  if (params.brand === 'icsee') {
    const safeUser = encodeURIComponent(user || 'admin');
    const safePass = encodeURIComponent(pass);
    path = path
      .replace('user=admin', `user=${safeUser}`)
      .replace('PASSWORD', safePass);
    return `rtsp://${host}:${port}${path}`;
  }

  const auth =
    user || pass
      ? `${encodeURIComponent(user)}:${encodeURIComponent(pass)}@`
      : '';
  return `rtsp://${auth}${host}:${port}${path}`;
}

export function detectProtocolFromUrl(raw: string): StreamProtocol | null {
  const lower = raw.trim().toLowerCase();
  if (!lower.startsWith('http://') && !lower.startsWith('https://')) return null;
  if (lower.includes('.m3u8')) return 'hls';
  if (lower.includes('.mp4') || lower.includes('.webm')) return 'mp4';
  if (
    lower.includes('mjpg') ||
    lower.includes('mjpeg') ||
    lower.includes('/video') ||
    lower.includes(':81/stream') ||
    lower.includes('videostream')
  ) {
    return 'mjpeg';
  }
  if (
    lower.includes('.jpg') ||
    lower.includes('.jpeg') ||
    lower.includes('snap') ||
    lower.includes('picture') ||
    lower.includes('shot')
  ) {
    return 'snapshot';
  }
  return null;
}

export function buildMediaMtxConfig(cameras: CameraItem[]): string {
  const targets =
    cameras.length > 0
      ? cameras
      : [
          {
            id: 'cam1',
            name: 'Kamera 1',
            host: '192.168.1.45',
            port: 554,
            rtspUrl: 'rtsp://admin:PASSWORD@192.168.1.45:554/live/ch00_1',
          } as CameraItem,
        ];

  const pathsBlock = targets
    .map((cam, idx) => {
      const slug =
        cam.name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '') || `cam${idx + 1}`;
      const rtsp =
        cam.rtspUrl?.trim() ||
        `rtsp://admin:PASSWORD@${cam.host || '192.168.1.45'}:${cam.port || 554}/live/ch00_1`;
      return `  ${slug}:\n    source: "${rtsp}"\n    rtspTransport: tcp\n    sourceOnDemand: yes`;
    })
    .join('\n\n');

  return `hls: yes
hlsAddress: :8888
hlsVariant: lowLatency
hlsSegmentCount: 4
hlsSegmentDuration: 1s
hlsAllowOrigin: "*"

paths:
${pathsBlock}`;
}

export function buildFfmpegCommand(rtspUrl: string, slug = 'cam1'): string {
  const safeRtsp = rtspUrl.trim() || 'rtsp://admin:PASSWORD@192.168.1.45:554/live/ch00_1';
  return `ffmpeg -rtsp_transport tcp -i "${safeRtsp}" \\
  -c:v copy -c:a aac -b:a 64k \\
  -f hls -hls_time 1 -hls_list_size 4 -hls_flags delete_segments \\
  ./hls/${slug}.m3u8`;
}

export interface ApHotspotPreset {
  id: CameraBrandId;
  label: string;
  wifiPrefix: string;
  gatewayIp: string;
  rtspPort: number;
  rtspPath: string;
  httpProtocol: 'hls' | 'mjpeg' | 'snapshot';
  httpCandidateUrl: string;
  note: string;
}

export const AP_HOTSPOT_PRESETS: ApHotspotPreset[] = [
  {
    id: 'v380',
    label: 'V380 / V380 Pro',
    wifiPrefix: 'MVxxxx',
    gatewayIp: '192.168.1.1',
    rtspPort: 554,
    rtspPath: '/live/ch00_1',
    httpProtocol: 'snapshot',
    httpCandidateUrl: 'http://192.168.1.1/snapshot.jpg',
    note: 'Hotspot kamera V380 umumnya bernama MV diikuti ID kamera.',
  },
  {
    id: 'icsee',
    label: 'ICSee / XMeye',
    wifiPrefix: 'IPC_xxxx / robot_xxxx',
    gatewayIp: '192.168.10.1',
    rtspPort: 554,
    rtspPath: '/user=admin&password=&channel=1&stream=0.sdp?real_stream',
    httpProtocol: 'snapshot',
    httpCandidateUrl: 'http://192.168.10.1/webcapture.jpg?command=snap&channel=1',
    note: 'Hotspot ICSee umumnya memakai gateway 192.168.10.1.',
  },
  {
    id: 'yoosee',
    label: 'Yoosee',
    wifiPrefix: 'GW_AP_xxxx',
    gatewayIp: '192.168.1.1',
    rtspPort: 554,
    rtspPath: '/onvif1',
    httpProtocol: 'snapshot',
    httpCandidateUrl: 'http://192.168.1.1/snapshot.cgi',
    note: 'Hotspot Yoosee biasanya bernama GW_AP_xxxx.',
  },
  {
    id: 'ziot',
    label: 'Z-IOT Cam',
    wifiPrefix: 'ZIOT_AP_xxxx',
    gatewayIp: '192.168.100.1',
    rtspPort: 554,
    rtspPath: '/live/ch0',
    httpProtocol: 'snapshot',
    httpCandidateUrl: 'http://192.168.100.1/snapshot.jpg',
    note: 'Catatan: sebagian besar kamera Z-IOT Cam mengunci stream ke aplikasi resmi (P2P).',
  },
  {
    id: 'ftycampro',
    label: 'FtyCamPro / FryCamPro',
    wifiPrefix: 'CAM-xxxx / DBG-xxxx',
    gatewayIp: '192.168.1.1',
    rtspPort: 554,
    rtspPath: '/live/ch00_1',
    httpProtocol: 'snapshot',
    httpCandidateUrl: 'http://192.168.1.1/snapshot.jpg',
    note: 'Catatan: mayoritas firmware FtyCamPro (FryCamPro) tidak membuka RTSP/ONVIF standar.',
  },
  {
    id: 'custom',
    label: 'ESP32-CAM / IP Webcam',
    wifiPrefix: 'ESP32-CAM / MJPEG',
    gatewayIp: '192.168.4.1',
    rtspPort: 81,
    rtspPath: '/stream',
    httpProtocol: 'mjpeg',
    httpCandidateUrl: 'http://192.168.4.1:81/stream',
    note: 'MJPEG HTTP langsung bisa tampil di browser tanpa server bridge.',
  },
];

export interface HttpProbeCandidate {
  id: string;
  label: string;
  brand: CameraBrandId;
  protocol: 'hls' | 'mjpeg' | 'snapshot';
  url: string;
  gatewayIp: string;
}

export const AP_HTTP_PROBE_CANDIDATES: HttpProbeCandidate[] = [
  {
    id: 'icsee-snap',
    label: 'ICSee Snapshot (192.168.10.1)',
    brand: 'icsee',
    protocol: 'snapshot',
    url: 'http://192.168.10.1/webcapture.jpg?command=snap&channel=1',
    gatewayIp: '192.168.10.1',
  },
  {
    id: 'esp32-mjpeg',
    label: 'ESP32-CAM MJPEG (192.168.4.1:81)',
    brand: 'custom',
    protocol: 'mjpeg',
    url: 'http://192.168.4.1:81/stream',
    gatewayIp: '192.168.4.1',
  },
  {
    id: 'ipweb-mjpeg',
    label: 'IP Webcam MJPEG (192.168.1.1:8080)',
    brand: 'custom',
    protocol: 'mjpeg',
    url: 'http://192.168.1.1:8080/video',
    gatewayIp: '192.168.1.1',
  },
  {
    id: 'ap-snap-1',
    label: 'Snapshot Umum (192.168.1.1)',
    brand: 'v380',
    protocol: 'snapshot',
    url: 'http://192.168.1.1/snapshot.jpg',
    gatewayIp: '192.168.1.1',
  },
  {
    id: 'ap-snap-43',
    label: 'Snapshot AP (192.168.43.1)',
    brand: 'yoosee',
    protocol: 'snapshot',
    url: 'http://192.168.43.1/snapshot.jpg',
    gatewayIp: '192.168.43.1',
  },
  {
    id: 'ap-snap-100',
    label: 'Z-IOT Cam AP (192.168.100.1)',
    brand: 'ziot',
    protocol: 'snapshot',
    url: 'http://192.168.100.1/snapshot.jpg',
    gatewayIp: '192.168.100.1',
  },
];

export function buildHttpCandidatesForHost(host: string): HttpProbeCandidate[] {
  const cleanHost = host.trim().replace(/^https?:\/\//i, '').replace(/\/.*$/, '');
  if (!cleanHost) return AP_HTTP_PROBE_CANDIDATES;
  return [
    {
      id: 'host-ipweb',
      label: `IP Webcam / MJPEG (${cleanHost}:8080/video)`,
      brand: 'custom',
      protocol: 'mjpeg',
      url: `http://${cleanHost}:8080/video`,
      gatewayIp: cleanHost,
    },
    {
      id: 'host-esp32',
      label: `ESP32-CAM (${cleanHost}:81/stream)`,
      brand: 'custom',
      protocol: 'mjpeg',
      url: `http://${cleanHost}:81/stream`,
      gatewayIp: cleanHost,
    },
    {
      id: 'host-icsee-snap',
      label: `ICSee / XMeye Snapshot (${cleanHost})`,
      brand: 'icsee',
      protocol: 'snapshot',
      url: `http://${cleanHost}/webcapture.jpg?command=snap&channel=1`,
      gatewayIp: cleanHost,
    },
    {
      id: 'host-dahua-snap',
      label: `Dahua / IMOU Snapshot (${cleanHost})`,
      brand: 'dahua',
      protocol: 'snapshot',
      url: `http://${cleanHost}/cgi-bin/snapshot.cgi?channel=1`,
      gatewayIp: cleanHost,
    },
    {
      id: 'host-hik-snap',
      label: `Hikvision Snapshot (${cleanHost})`,
      brand: 'hikvision',
      protocol: 'snapshot',
      url: `http://${cleanHost}/ISAPI/Streaming/channels/101/picture`,
      gatewayIp: cleanHost,
    },
    {
      id: 'host-reolink-snap',
      label: `Reolink Snapshot (${cleanHost})`,
      brand: 'reolink',
      protocol: 'snapshot',
      url: `http://${cleanHost}/cgi-bin/api.cgi?cmd=Snap&channel=0`,
      gatewayIp: cleanHost,
    },
    {
      id: 'host-generic-snap',
      label: `Snapshot Generik (${cleanHost}/snapshot.jpg)`,
      brand: 'v380',
      protocol: 'snapshot',
      url: `http://${cleanHost}/snapshot.jpg`,
      gatewayIp: cleanHost,
    },
    {
      id: 'host-yoosee-snap',
      label: `Snapshot CGI (${cleanHost}/snapshot.cgi)`,
      brand: 'yoosee',
      protocol: 'snapshot',
      url: `http://${cleanHost}/snapshot.cgi`,
      gatewayIp: cleanHost,
    },
  ];
}

export function buildAndroidKotlinCode(camera: CameraItem | null): string {
  const sampleRtsp =
    camera?.rtspUrl?.trim() ||
    'rtsp://admin:PASSWORD@192.168.1.1:554/live/ch00_1';
  const camTitle = camera?.name || 'LensaCam Universal';

  return `package id.lensacam.player

import android.content.Context
import android.net.ConnectivityManager
import android.net.Network
import android.net.NetworkCapabilities
import android.net.NetworkRequest
import android.net.Uri
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.async
import kotlinx.coroutines.awaitAll
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.videolan.libvlc.LibVLC
import org.videolan.libvlc.Media
import org.videolan.libvlc.MediaPlayer
import org.videolan.libvlc.util.VLCVideoLayout
import java.net.DatagramPacket
import java.net.DatagramSocket
import java.net.Inet4Address
import java.net.InetAddress
import java.net.InetSocketAddress
import java.net.Socket
import java.util.UUID

/**
 * Daftar path RTSP universal:
 * V380, Yoosee, ICSee/XMeye, Hikvision, Dahua/IMOU, EZVIZ, Tapo, Reolink, Uniview, Tuya, Z-IOT Cam, FtyCamPro (jika terbuka).
 */
private val UNIVERSAL_RTSP_PATHS = listOf(
    "/live/ch00_1",
    "/onvif1",
    "/live/ch0",
    "/11",
    "/Streaming/Channels/101",
    "/cam/realmonitor?channel=1&subtype=0",
    "/h264/ch1/main/av_stream",
    "/stream1",
    "/h264Preview_01_main",
    "/unicast/c1/s0/live",
    "/live",
    "/ch0_0.h264",
    "/videoMain"
)

private data class PlayerHolder(
    val libVlc: LibVLC,
    val player: MediaPlayer,
    var lastUrl: String = ""
)

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            Surface(modifier = Modifier.fillMaxSize(), color = Color(0xFF0B0E11)) {
                UniversalCameraScreen(
                    title = "${camTitle.replace(/"/g, '\\"')}",
                    initialUrl = "${sampleRtsp.replace(/"/g, '\\"')}"
                )
            }
        }
    }
}

private suspend fun bindActiveWifiAndGetInfo(context: Context): Pair<String?, String?> =
    withContext(Dispatchers.IO) {
        val cm = context.getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
        val wifi = cm.allNetworks.firstOrNull {
            cm.getNetworkCapabilities(it)?.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) == true
        } ?: return@withContext Pair(null, null)

        cm.bindProcessToNetwork(wifi)
        val link = cm.getLinkProperties(wifi)
        val gateway = link?.routes
            ?.firstOrNull { it.isDefaultRoute && it.gateway is Inet4Address }
            ?.gateway?.hostAddress
        val localIp = link?.linkAddresses
            ?.firstOrNull { it.address is Inet4Address }
            ?.address?.hostAddress
        Pair(gateway, localIp)
    }

private suspend fun isPortOpen(host: String, port: Int, timeoutMs: Int = 600): Boolean =
    withContext(Dispatchers.IO) {
        try {
            Socket().use { s ->
                s.connect(InetSocketAddress(host, port), timeoutMs)
                true
            }
        } catch (_: Exception) {
            false
        }
    }

/**
 * ONVIF WS-Discovery multicast (239.255.255.250:3702) untuk menemukan SEMUA
 * kamera CCTV/NVR berstandar ONVIF di Wi-Fi/LAN yang sama secara otomatis.
 */
private suspend fun discoverOnvifCameras(): List<String> = withContext(Dispatchers.IO) {
    val found = mutableSetOf<String>()
    val msgId = UUID.randomUUID().toString()
    val probe = """
        <?xml version="1.0" encoding="UTF-8"?>
        <e:Envelope xmlns:e="http://www.w3.org/2003/05/soap-envelope"
                    xmlns:w="http://schemas.xmlsoap.org/ws/2004/08/addressing"
                    xmlns:d="http://schemas.xmlsoap.org/ws/2005/04/discovery"
                    xmlns:dn="http://www.onvif.org/ver10/network/wsdl">
          <e:Header>
            <w:MessageID>uuid:$msgId</w:MessageID>
            <w:To>urn:schemas-xmlsoap-org:ws:2005:04:discovery</w:To>
            <w:Action>http://schemas.xmlsoap.org/ws/2005/04/discovery/Probe</w:Action>
          </e:Header>
          <e:Body>
            <d:Probe><d:Types>dn:NetworkVideoTransmitter</d:Types></d:Probe>
          </e:Body>
        </e:Envelope>
    """.trimIndent().toByteArray()

    try {
        DatagramSocket().use { socket ->
            socket.soTimeout = 1800
            val group = InetAddress.getByName("239.255.255.250")
            socket.send(DatagramPacket(probe, probe.size, group, 3702))
            val buf = ByteArray(4096)
            val endAt = System.currentTimeMillis() + 2000
            while (System.currentTimeMillis() < endAt) {
                try {
                    val pkt = DatagramPacket(buf, buf.size)
                    socket.receive(pkt)
                    pkt.address.hostAddress?.let { found.add(it) }
                } catch (_: Exception) {
                    break
                }
            }
        }
    } catch (_: Exception) { }
    found.toList()
}

private suspend fun scanLanRtspHosts(localIp: String?, gatewayIp: String?): List<String> =
    withContext(Dispatchers.IO) {
        val discovered = discoverOnvifCameras().toMutableSet()
        val priority = listOfNotNull(gatewayIp, "192.168.1.1", "192.168.10.1", "192.168.43.1", "192.168.100.1", "192.168.4.1")
        priority.forEach { if (isPortOpen(it, 554, 700)) discovered.add(it) }

        val prefix = localIp?.substringBeforeLast(".")
        if (!prefix.isNullOrBlank() && discovered.isEmpty()) {
            val jobs = (1..254).map { octet ->
                async {
                    val ip = "$prefix.$octet"
                    if (isPortOpen(ip, 554, 280)) ip else null
                }
            }
            jobs.awaitAll().filterNotNull().forEach { discovered.add(it) }
        }
        discovered.toList()
    }

@Composable
fun UniversalCameraScreen(title: String, initialUrl: String) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val mainHandler = remember { Handler(Looper.getMainLooper()) }

    var statusText by remember { mutableStateOf("Menghubungkan ke Wi-Fi...") }
    var username by remember { mutableStateOf("admin") }
    var password by remember { mutableStateOf("") }
    var streamUrl by remember { mutableStateOf(initialUrl) }
    var activeUrl by remember { mutableStateOf(initialUrl) }
    var discoveredHosts by remember { mutableStateOf<List<String>>(emptyList()) }
    var pathIndex by remember { mutableIntStateOf(0) }
    var currentHost by remember { mutableStateOf("") }
    var reloadNonce by remember { mutableIntStateOf(0) }

    fun buildCandidateUrl(host: String, idx: Int): String {
        val auth = if (username.isNotBlank() || password.isNotEmpty()) "$username:$password@" else ""
        val path = UNIVERSAL_RTSP_PATHS[idx % UNIVERSAL_RTSP_PATHS.size]
        return if (host == "192.168.10.1" && idx == 0) {
            "rtsp://$host:554/user=$username&password=$password&channel=1&stream=0.sdp?real_stream"
        } else {
            "rtsp://$auth$host:554$path"
        }
    }

    fun startScan() {
        scope.launch {
            statusText = "Memindai ONVIF & port RTSP 554 di Wi-Fi ini..."
            val (gw, localIp) = bindActiveWifiAndGetInfo(context)
            val hosts = scanLanRtspHosts(localIp, gw)
            discoveredHosts = hosts
            if (hosts.isNotEmpty()) {
                currentHost = hosts.first()
                pathIndex = 0
                val url = buildCandidateUrl(currentHost, 0)
                streamUrl = url
                activeUrl = url
                reloadNonce++
                statusText = "Ditemukan \${hosts.size} kamera. Mencoba $currentHost..."
            } else {
                statusText = "Belum ada kamera RTSP terdeteksi. Pastikan HP satu Wi-Fi atau masukkan URL manual."
            }
        }
    }

    DisposableEffect(Unit) {
        val cm = context.getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
        val req = NetworkRequest.Builder()
            .addTransportType(NetworkCapabilities.TRANSPORT_WIFI)
            .build()
        val cb = object : ConnectivityManager.NetworkCallback() {
            override fun onAvailable(network: Network) {
                cm.bindProcessToNetwork(network)
                startScan()
            }
        }
        cm.registerNetworkCallback(req, cb)
        onDispose { cm.unregisterNetworkCallback(cb) }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp)
    ) {
        Text(text = title, color = Color.White, style = MaterialTheme.typography.titleLarge)
        Spacer(Modifier.height(4.dp))
        Text(text = statusText, color = Color(0xFF38BDF8), style = MaterialTheme.typography.bodySmall)
        Spacer(Modifier.height(12.dp))

        AndroidView(
            modifier = Modifier
                .fillMaxWidth()
                .aspectRatio(16f / 9f)
                .background(Color.Black),
            factory = { ctx ->
                val layout = VLCVideoLayout(ctx)
                val libVlc = LibVLC(ctx, arrayListOf("--rtsp-tcp", "--network-caching=300"))
                val player = MediaPlayer(libVlc)
                player.attachViews(layout, null, false, false)
                player.setEventListener { ev ->
                    when (ev.type) {
                        MediaPlayer.Event.Playing -> {
                            mainHandler.post {
                                statusText = "LIVE: $activeUrl"
                            }
                        }
                        MediaPlayer.Event.EncounteredError -> {
                            mainHandler.post {
                                if (currentHost.isNotBlank() && pathIndex < UNIVERSAL_RTSP_PATHS.lastIndex) {
                                    val next = pathIndex + 1
                                    pathIndex = next
                                    val nextUrl = buildCandidateUrl(currentHost, next)
                                    streamUrl = nextUrl
                                    activeUrl = nextUrl
                                    reloadNonce++
                                    statusText = "Mencoba format path berikutnya (\${next + 1}/\${UNIVERSAL_RTSP_PATHS.size})..."
                                } else {
                                    statusText = "Gagal memutar. Cek username/password kamera atau path RTSP."
                                }
                            }
                        }
                    }
                }
                layout.tag = PlayerHolder(libVlc, player)
                layout
            },
            update = { view ->
                val holder = view.tag as PlayerHolder
                val targetKey = "$activeUrl#$reloadNonce"
                if (holder.lastUrl != targetKey && activeUrl.isNotBlank()) {
                    holder.lastUrl = targetKey
                    val media = Media(holder.libVlc, Uri.parse(activeUrl)).apply {
                        addOption(":rtsp-tcp")
                        addOption(":network-caching=300")
                    }
                    holder.player.media = media
                    media.release()
                    holder.player.play()
                }
            },
            onRelease = { view ->
                val holder = view.tag as PlayerHolder
                holder.player.stop()
                holder.player.detachViews()
                holder.player.release()
                holder.libVlc.release()
            }
        )

        Spacer(Modifier.height(12.dp))
        Button(onClick = { startScan() }, modifier = Modifier.fillMaxWidth().height(48.dp)) {
            Text("Pindai Otomatis Semua Kamera (ONVIF + RTSP)")
        }

        if (discoveredHosts.isNotEmpty()) {
            Spacer(Modifier.height(10.dp))
            Text("Kamera ditemukan:", color = Color.LightGray, style = MaterialTheme.typography.labelMedium)
            discoveredHosts.forEach { ip ->
                TextButton(onClick = {
                    currentHost = ip
                    pathIndex = 0
                    val url = buildCandidateUrl(ip, 0)
                    streamUrl = url
                    activeUrl = url
                    reloadNonce++
                }) {
                    Text(ip, color = Color(0xFF38BDF8))
                }
            }
        }

        Spacer(Modifier.height(10.dp))
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            OutlinedTextField(
                value = username,
                onValueChange = { username = it },
                label = { Text("User") },
                modifier = Modifier.weight(1f),
                singleLine = true
            )
            OutlinedTextField(
                value = password,
                onValueChange = { password = it },
                label = { Text("Password") },
                modifier = Modifier.weight(1f),
                singleLine = true
            )
        }
        Spacer(Modifier.height(8.dp))
        OutlinedTextField(
            value = streamUrl,
            onValueChange = { streamUrl = it },
            label = { Text("URL RTSP / HTTP / HLS") },
            modifier = Modifier.fillMaxWidth(),
            singleLine = true
        )
        Spacer(Modifier.height(8.dp))
        Button(
            onClick = {
                pathIndex = UNIVERSAL_RTSP_PATHS.size // hentikan auto-cycle saat URL manual
                activeUrl = streamUrl.trim()
                reloadNonce++
            },
            modifier = Modifier.fillMaxWidth().height(48.dp)
        ) {
            Text("Hubungkan URL Ini")
        }
    }
}`;
}

export const ANDROID_GRADLE_SNIPPET = `// build.gradle.kts (Module :app)
dependencies {
    implementation("org.videolan.android:libvlc-all:3.6.0")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.9.0")
}

// AndroidManifest.xml (di atas <application>)
// <uses-permission android:name="android.permission.INTERNET" />
// <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
// <uses-permission android:name="android.permission.ACCESS_WIFI_STATE" />
// <uses-permission android:name="android.permission.CHANGE_WIFI_MULTICAST_STATE" />
// Di dalam <application ...> untuk HTTP/RTSP lokal non-HTTPS:
// android:usesCleartextTraffic="true"`;

export function isValidStreamUrl(url: string): boolean {
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function isPrivateLanUrl(url: string): boolean {
  try {
    const host = new URL(url.trim()).hostname.toLowerCase();
    if (host === 'localhost' || host.endsWith('.local')) return true;
    return /^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[0-1])\.)/.test(host);
  } catch {
    return false;
  }
}
