package id.lensacam.player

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
 * V380, Yoosee, ICSee/XMeye, Hikvision, Dahua/IMOU, EZVIZ, Tapo, Reolink,
 * Uniview, Tuya, Z-IOT Cam, dan FtyCamPro/FryCamPro (jika port 554 terbuka).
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
                    title = "LensaCam Universal",
                    initialUrl = "rtsp://admin:@192.168.1.1:554/live/ch00_1"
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
    } catch (_: Exception) {
    }
    found.toList()
}

private suspend fun scanLanRtspHosts(localIp: String?, gatewayIp: String?): List<String> =
    withContext(Dispatchers.IO) {
        val discovered = discoverOnvifCameras().toMutableSet()
        val priority = listOfNotNull(
            gatewayIp,
            "192.168.1.1",
            "192.168.10.1",
            "192.168.43.1",
            "192.168.100.1",
            "192.168.4.1"
        )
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
                statusText = "Ditemukan ${hosts.size} kamera. Mencoba $currentHost..."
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
                                    statusText = "Mencoba format path berikutnya (${next + 1}/${UNIVERSAL_RTSP_PATHS.size})..."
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
                pathIndex = UNIVERSAL_RTSP_PATHS.size
                activeUrl = streamUrl.trim()
                reloadNonce++
            },
            modifier = Modifier.fillMaxWidth().height(48.dp)
        ) {
            Text("Hubungkan URL Ini")
        }
    }
}
