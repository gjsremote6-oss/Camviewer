package id.lensacam.player

import android.content.Context
import android.content.Intent
import android.net.ConnectivityManager
import android.net.Network
import android.net.NetworkCapabilities
import android.net.NetworkRequest
import android.net.Uri
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.util.Base64
import android.net.wifi.WifiManager
import android.provider.Settings
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.async
import kotlinx.coroutines.awaitAll
import kotlinx.coroutines.launch
import kotlinx.coroutines.sync.Semaphore
import kotlinx.coroutines.sync.withPermit
import kotlinx.coroutines.withContext
import org.videolan.libvlc.LibVLC
import org.videolan.libvlc.Media
import org.videolan.libvlc.MediaPlayer
import org.videolan.libvlc.util.VLCVideoLayout
import java.net.DatagramPacket
import java.net.Inet4Address
import java.net.InetAddress
import java.net.InetSocketAddress
import java.net.NetworkInterface
import java.net.MulticastSocket
import java.net.Socket
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest
import javax.xml.parsers.DocumentBuilderFactory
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
    "/Streaming/Channels/102",
    "/cam/realmonitor?channel=1&subtype=0",
    "/cam/realmonitor?channel=1&subtype=1",
    "/h264/ch1/main/av_stream",
    "/h264/ch1/sub/av_stream",
    "/stream1",
    "/h264Preview_01_main",
    "/unicast/c1/s0/live",
    "/live",
    "/live/ch00_0",
    "/media/video1",
    "/cam/stream?channel=1&subtype=0",
    "/ch1/main/av_stream",
    "/ch0_0.h264",
    "/videoMain"
)

private data class PlayerHolder(
    val libVlc: LibVLC,
    val player: MediaPlayer,
    var lastUrl: String = ""
)

private data class WifiConnectionInfo(
    val network: Network,
    val gatewayIp: String?,
    val localIp: String?
)

private data class OnvifDevice(val host: String, val deviceServiceUrl: String)

private data class CameraScanResult(
    val rtspEndpoints: List<String>,
    val onvifStreamUrls: List<String>
)

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            var showConnection by remember { mutableStateOf(false) }
            var manualUrl by remember { mutableStateOf("") }
            var showManualDialog by remember { mutableStateOf(false) }
            var bluetoothMessage by remember { mutableStateOf("") }

            if (showConnection) {
                UniversalCameraScreen(
                    title = "Hubungkan Kamera",
                    initialUrl = manualUrl,
                    onBack = { showConnection = false }
                )
            } else {
                AddDeviceHome(
                    bluetoothMessage = bluetoothMessage,
                    onWifi = {
                        startActivity(Intent(Settings.ACTION_WIFI_SETTINGS))
                    },
                    onDirect = { showConnection = true },
                    onManual = { showManualDialog = true },
                    onBluetooth = {
                        bluetoothMessage =
                            "Penyediaan Bluetooth bergantung pada protokol masing-masing produsen. " +
                            "Pasangkan perangkat melalui aplikasi resminya, lalu masukkan URL RTSP/ONVIF di sini."
                        try {
                            startActivity(Intent(Settings.ACTION_BLUETOOTH_SETTINGS))
                        } catch (_: android.content.ActivityNotFoundException) {
                            bluetoothMessage += " Pengaturan Bluetooth tidak tersedia di perangkat ini."
                        }
                    }
                )
            }

            if (showManualDialog) {
                var enteredUrl by remember { mutableStateOf(manualUrl) }
                AlertDialog(
                    onDismissRequest = { showManualDialog = false },
                    title = { Text("Masukkan alamat kamera") },
                    text = {
                        OutlinedTextField(
                            value = enteredUrl,
                            onValueChange = { enteredUrl = it },
                            label = { Text("RTSP / HTTP / HLS URL") },
                            placeholder = { Text("rtsp://192.168.1.20:554/stream1") },
                            singleLine = true
                        )
                    },
                    confirmButton = {
                        TextButton(
                            onClick = {
                                manualUrl = enteredUrl.trim()
                                showManualDialog = false
                                showConnection = true
                            }
                        ) { Text("Lanjutkan") }
                    },
                    dismissButton = {
                        TextButton(onClick = { showManualDialog = false }) { Text("Batal") }
                    }
                )
            }
        }
    }
}

@Composable
private fun AddDeviceHome(
    bluetoothMessage: String,
    onWifi: () -> Unit,
    onDirect: () -> Unit,
    onManual: () -> Unit,
    onBluetooth: () -> Unit
) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(Color(0xFFF6F3FA))
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 16.dp, vertical = 12.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        Text(
            text = "‹        Tambahkan perangkat",
            color = Color(0xFF171717),
            style = MaterialTheme.typography.headlineSmall,
            modifier = Modifier.padding(vertical = 12.dp)
        )
        DeviceSetupCard(
            icon = "◉",
            color = Color(0xFFFFA000),
            title = "Hubungkan ke jaringan WiFi.",
            description = "Hubungkan ponsel ke WiFi rumah untuk mencari kamera di jaringan yang sama.",
            onClick = onWifi
        )
        DeviceSetupCard(
            icon = "⌁",
            color = Color(0xFF4385F5),
            title = "Koneksi langsung seluler",
            description = "Sambungkan ke hotspot kamera atau gunakan jaringan seluler ponsel untuk akses internet. Kamera dan ponsel harus berada pada jaringan lokal yang sama untuk pencarian langsung.",
            onClick = onDirect
        )
        DeviceSetupCard(
            icon = "▦",
            color = Color(0xFF19C94B),
            title = "Tambahkan perangkat online",
            description = "Tambahkan kamera dengan memasukkan alamat RTSP, ONVIF, HTTP, HLS, atau URL stream secara manual.",
            onClick = onManual
        )
        DeviceSetupCard(
            icon = "ᛒ",
            color = Color(0xFF087DED),
            title = "Penyediaan Bluetooth",
            description = "Pengaturan melalui Bluetooth hanya tersedia jika didukung oleh produsen kamera. Setelah dipasangkan, tambahkan stream melalui RTSP/ONVIF.",
            onClick = onBluetooth
        )
        if (bluetoothMessage.isNotBlank()) {
            Text(
                text = bluetoothMessage,
                color = Color(0xFF334155),
                style = MaterialTheme.typography.bodyMedium,
                modifier = Modifier.padding(horizontal = 8.dp)
            )
        }
        Text(
            text = "Kompatibilitas universal menggunakan standar terbuka. Kamera yang hanya mendukung layanan cloud/aplikasi tertutup tidak dapat diputar langsung tanpa dukungan produsen.",
            color = Color(0xFF475569),
            style = MaterialTheme.typography.bodySmall,
            modifier = Modifier.padding(horizontal = 8.dp, vertical = 6.dp)
        )
    }
}

@Composable
private fun DeviceSetupCard(
    icon: String,
    color: Color,
    title: String,
    description: String,
    onClick: () -> Unit
) {
    Card(
        modifier = Modifier
            .fillMaxWidth()
            .clickable(onClick = onClick),
        shape = RoundedCornerShape(22.dp),
        colors = CardDefaults.cardColors(containerColor = Color.White)
    ) {
        Column(modifier = Modifier.padding(horizontal = 22.dp, vertical = 24.dp)) {
            Row(
                horizontalArrangement = Arrangement.spacedBy(18.dp),
                verticalAlignment = androidx.compose.ui.Alignment.CenterVertically
            ) {
                Surface(
                    color = color,
                    shape = RoundedCornerShape(16.dp),
                    modifier = Modifier.size(62.dp)
                ) {
                    Box(contentAlignment = androidx.compose.ui.Alignment.Center) {
                        Text(
                            text = icon,
                            color = Color.White,
                            style = MaterialTheme.typography.headlineMedium
                        )
                    }
                }
                Text(
                    text = title,
                    color = Color(0xFF202124),
                    style = MaterialTheme.typography.titleLarge
                )
            }
            Spacer(Modifier.height(18.dp))
            Text(
                text = description,
                color = Color(0xFF334155),
                style = MaterialTheme.typography.bodyLarge
            )
        }
    }
}

private suspend fun findActiveWifi(
    context: Context,
    preferredNetwork: Network? = null
): WifiConnectionInfo? =
    withContext(Dispatchers.IO) {
        val cm = context.getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
        val wifi = preferredNetwork?.takeIf {
            cm.getNetworkCapabilities(it)?.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) == true
        } ?: cm.allNetworks.firstOrNull {
            cm.getNetworkCapabilities(it)?.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) == true
        } ?: return@withContext null

        cm.bindProcessToNetwork(wifi)
        val link = cm.getLinkProperties(wifi)
        val gateway = link?.routes
            ?.firstOrNull { it.isDefaultRoute && it.gateway is Inet4Address }
            ?.gateway?.hostAddress
        val localIp = link?.linkAddresses
            ?.firstOrNull { it.address is Inet4Address }
            ?.address?.hostAddress
        WifiConnectionInfo(wifi, gateway, localIp)
    }

private suspend fun isPortOpen(
    host: String,
    port: Int,
    network: Network,
    timeoutMs: Int = 450
): Boolean =
    withContext(Dispatchers.IO) {
        try {
            Socket().use { s ->
                network.bindSocket(s)
                s.connect(InetSocketAddress(host, port), timeoutMs)
                true
            }
        } catch (_: Exception) {
            false
        }
    }

private suspend fun discoverOnvifCameras(
    context: Context,
    network: Network,
    localIp: String?
): List<OnvifDevice> = withContext(Dispatchers.IO) {
    val found = linkedMapOf<String, OnvifDevice>()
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

    val wifiManager = context.applicationContext.getSystemService(Context.WIFI_SERVICE) as WifiManager
    val multicastLock = wifiManager.createMulticastLock("lensacam-onvif-discovery").apply {
        setReferenceCounted(false)
        acquire()
    }
    try {
        val group = InetAddress.getByName("239.255.255.250")
        val localAddress = localIp?.let { InetAddress.getByName(it) }
        val networkInterface = localAddress?.let { NetworkInterface.getByInetAddress(it) }
        MulticastSocket(null).use { socket ->
            socket.reuseAddress = true
            network.bindSocket(socket)
            socket.bind(InetSocketAddress(0))
            socket.soTimeout = 300
            if (networkInterface != null) {
                socket.joinGroup(InetSocketAddress(group, 3702), networkInterface)
            }
            socket.send(DatagramPacket(probe, probe.size, group, 3702))
            val buf = ByteArray(4096)
            val endAt = System.currentTimeMillis() + 2200
            while (System.currentTimeMillis() < endAt) {
                try {
                    val pkt = DatagramPacket(buf, buf.size)
                    socket.receive(pkt)
                    val response = String(pkt.data, pkt.offset, pkt.length)
                    val deviceUrl = Regex("""https?://[^\s<]+""")
                        .find(response.substringAfter("<d:XAddrs>", "").substringBefore("</d:XAddrs>"))
                        ?.value
                        ?.trimEnd()
                    val host = pkt.address.hostAddress
                    if (host != null && deviceUrl != null) {
                        found[host] = OnvifDevice(host, deviceUrl)
                    }
                } catch (_: java.net.SocketTimeoutException) {
                    continue
                }
            }
        }
    } catch (e: Exception) {
        if (e is CancellationException) throw e
    } finally {
        multicastLock.release()
    }
    found.values.toList()
}

private fun parseXml(xml: String): org.w3c.dom.Document? {
    return try {
        val factory = DocumentBuilderFactory.newInstance().apply {
            isNamespaceAware = true
            setFeature("http://apache.org/xml/features/disallow-doctype-decl", true)
            setFeature("http://xml.org/sax/features/external-general-entities", false)
            setFeature("http://xml.org/sax/features/external-parameter-entities", false)
        }
        factory.newDocumentBuilder().parse(xml.byteInputStream())
    } catch (_: Exception) {
        null
    }
}

private fun org.w3c.dom.Document.firstElementText(name: String): String? {
    val nodes = getElementsByTagNameNS("*", name)
    if (nodes.length == 0) return null
    return nodes.item(0)?.textContent?.trim()?.takeIf { it.isNotEmpty() }
}

private fun org.w3c.dom.Document.childElementText(
    parentName: String,
    childName: String
): String? {
    val parents = getElementsByTagNameNS("*", parentName)
    for (index in 0 until parents.length) {
        val parent = parents.item(index)
        val children = (parent as? org.w3c.dom.Element)
            ?.getElementsByTagNameNS("*", childName)
            ?: continue
        if (children.length > 0) {
            return children.item(0)?.textContent?.trim()?.takeIf { it.isNotEmpty() }
        }
    }
    return null
}

private fun digestAuthorization(
    challenge: String,
    method: String,
    url: URL,
    username: String,
    password: String
): String? {
    val values = Regex("""(\w+)=(?:"([^"]*)"|([^,\s]+))""")
        .findAll(challenge)
        .associate { match ->
            match.groupValues[1].lowercase() to
                (match.groupValues[2].ifEmpty { match.groupValues[3] })
        }
    val realm = values["realm"] ?: return null
    val nonce = values["nonce"] ?: return null
    val algorithm = values["algorithm"] ?: "MD5"
    if (!algorithm.equals("MD5", ignoreCase = true)) return null
    val qop = values["qop"]?.split(',')?.map(String::trim)
        ?.firstOrNull { it.equals("auth", ignoreCase = true) }
    val uri = url.file.ifEmpty { "/" }
    val cnonce = UUID.randomUUID().toString().replace("-", "")
    val nonceCount = "00000001"
    fun md5(value: String) = MessageDigest.getInstance("MD5")
        .digest(value.toByteArray(Charsets.ISO_8859_1))
        .joinToString("") { "%02x".format(it) }

    val ha1 = md5("$username:$realm:$password")
    val ha2 = md5("$method:$uri")
    val response = if (qop != null) {
        md5("$ha1:$nonce:$nonceCount:$cnonce:$qop:$ha2")
    } else {
        md5("$ha1:$nonce:$ha2")
    }
    val header = buildString {
        append("Digest username=\"${username.replace("\"", "")}\"")
        append(", realm=\"${realm.replace("\"", "")}\"")
        append(", nonce=\"${nonce.replace("\"", "")}\"")
        append(", uri=\"$uri\", response=\"$response\", algorithm=MD5")
        values["opaque"]?.let { append(", opaque=\"${it.replace("\"", "")}\"") }
        if (qop != null) append(", qop=$qop, nc=$nonceCount, cnonce=\"$cnonce\"")
    }
    return header
}

private fun onvifSoapRequest(
    network: Network,
    endpoint: String,
    action: String,
    envelope: String,
    username: String,
    password: String
): String? {
    val url = URL(endpoint)
    fun send(authorization: String?): Triple<Int, String, String?> {
        val connection = network.openConnection(url) as HttpURLConnection
        try {
            connection.requestMethod = "POST"
            connection.connectTimeout = 3500
            connection.readTimeout = 3500
            connection.doOutput = true
            connection.setRequestProperty(
                "Content-Type",
                "application/soap+xml; charset=utf-8; action=\"$action\""
            )
            connection.setRequestProperty("SOAPAction", "\"$action\"")
            if (authorization != null) {
                connection.setRequestProperty("Authorization", authorization)
            }
            connection.outputStream.use { it.write(envelope.toByteArray(Charsets.UTF_8)) }
            val code = connection.responseCode
            val body = (if (code in 200..299) connection.inputStream else connection.errorStream)
                ?.bufferedReader()
                ?.use { it.readText() }
                .orEmpty()
            return Triple(code, body, connection.getHeaderField("WWW-Authenticate"))
        } finally {
            connection.disconnect()
        }
    }

    return try {
        val (code, body, challenge) = send(null)
        if (code in 200..299) return body
        if (code != HttpURLConnection.HTTP_UNAUTHORIZED || username.isBlank()) return null
        val authChallenge = challenge ?: return null
        val authorization = if (authChallenge.startsWith("Digest", ignoreCase = true)) {
            digestAuthorization(authChallenge, "POST", url, username, password)
        } else if (authChallenge.startsWith("Basic", ignoreCase = true)) {
            "Basic " + Base64.encodeToString(
                "$username:$password".toByteArray(Charsets.UTF_8),
                Base64.NO_WRAP
            )
        } else {
            null
        } ?: return null
        send(authorization).let { (retryCode, retryBody, _) ->
            if (retryCode in 200..299) retryBody else null
        }
    } catch (_: Exception) {
        null
    }
}

private fun xmlEscape(value: String): String = value
    .replace("&", "&amp;")
    .replace("\"", "&quot;")
    .replace("<", "&lt;")
    .replace(">", "&gt;")

private suspend fun getOnvifStreamUrl(
    network: Network,
    device: OnvifDevice,
    username: String,
    password: String
): String? = withContext(Dispatchers.IO) {
    val capabilitiesAction = "http://www.onvif.org/ver10/device/wsdl/GetCapabilities"
    val capabilitiesEnvelope = """
        <s:Envelope xmlns:s="http://www.w3.org/2003/05/soap-envelope"
                    xmlns:tds="http://www.onvif.org/ver10/device/wsdl">
          <s:Body><tds:GetCapabilities><tds:Category>All</tds:Category></tds:GetCapabilities></s:Body>
        </s:Envelope>
    """.trimIndent()
    val capabilities = onvifSoapRequest(
        network, device.deviceServiceUrl, capabilitiesAction, capabilitiesEnvelope, username, password
    ) ?: return@withContext null
    val capabilitiesDoc = parseXml(capabilities) ?: return@withContext null
    val mediaServiceUrl = capabilitiesDoc.childElementText("Media", "XAddr")
        ?: return@withContext null

    val mediaAction = "http://www.onvif.org/ver10/media/wsdl/GetProfiles"
    val profilesEnvelope = """
        <s:Envelope xmlns:s="http://www.w3.org/2003/05/soap-envelope"
                    xmlns:trt="http://www.onvif.org/ver10/media/wsdl">
          <s:Body><trt:GetProfiles /></s:Body>
        </s:Envelope>
    """.trimIndent()
    val profiles = onvifSoapRequest(
        network, mediaServiceUrl, mediaAction, profilesEnvelope, username, password
    ) ?: return@withContext null
    val profilesDoc = parseXml(profiles) ?: return@withContext null
    val profileNodes = profilesDoc.getElementsByTagNameNS("*", "Profiles")
    if (profileNodes.length == 0) return@withContext null
    val profileToken = profileNodes.item(0)?.attributes?.getNamedItem("token")?.nodeValue
        ?: return@withContext null

    val streamAction = "http://www.onvif.org/ver10/media/wsdl/GetStreamUri"
    val streamEnvelope = """
        <s:Envelope xmlns:s="http://www.w3.org/2003/05/soap-envelope"
                    xmlns:trt="http://www.onvif.org/ver10/media/wsdl"
                    xmlns:tt="http://www.onvif.org/ver10/schema">
          <s:Body>
            <trt:GetStreamUri>
              <trt:StreamSetup>
                <tt:Stream>RTP-Unicast</tt:Stream>
                <tt:Transport><tt:Protocol>RTSP</tt:Protocol></tt:Transport>
              </trt:StreamSetup>
              <trt:ProfileToken>${xmlEscape(profileToken)}</trt:ProfileToken>
            </trt:GetStreamUri>
          </s:Body>
        </s:Envelope>
    """.trimIndent()
    val streamResponse = onvifSoapRequest(
        network, mediaServiceUrl, streamAction, streamEnvelope, username, password
    ) ?: return@withContext null
    val uri = parseXml(streamResponse)?.firstElementText("Uri") ?: return@withContext null
    val parsed = Uri.parse(uri)
    if (parsed.scheme !in setOf("rtsp", "rtsps") || parsed.host.isNullOrBlank()) {
        return@withContext null
    }
    if (parsed.encodedUserInfo != null || username.isBlank()) return@withContext uri
    Uri.Builder()
        .scheme(parsed.scheme)
        .encodedAuthority(
            "${Uri.encode(username)}:${Uri.encode(password)}@${parsed.encodedAuthority}"
        )
        .encodedPath(parsed.encodedPath)
        .encodedQuery(parsed.encodedQuery)
        .encodedFragment(parsed.encodedFragment)
        .build()
        .toString()
}

private suspend fun scanLanRtspHosts(
    context: Context,
    network: Network,
    localIp: String?,
    gatewayIp: String?,
    username: String,
    password: String
): CameraScanResult =
    withContext(Dispatchers.IO) {
        val onvifDevices = discoverOnvifCameras(context, network, localIp)
        val streamUrls = onvifDevices.mapNotNull { device ->
            async { getOnvifStreamUrl(network, device, username, password) }
        }.awaitAll().filterNotNull()
        val hosts = onvifDevices.map { it.host }.toMutableSet()
        val priority = listOfNotNull(
            gatewayIp,
            "192.168.1.1",
            "192.168.10.1",
            "192.168.43.1",
            "192.168.100.1",
            "192.168.4.1"
        )
        hosts.addAll(priority)
        val prefix = localIp?.substringBeforeLast(".")
        if (!prefix.isNullOrBlank()) {
            hosts.addAll((1..254).map { "$prefix.$it" })
        }

        val ports = listOf(554, 8554, 10554)
        val semaphore = Semaphore(32)
        val endpoints = hosts.toList().map { host ->
            async {
                for (port in ports) {
                    val isOpen = semaphore.withPermit {
                        if (isPortOpen(host, port, network)) "$host:$port" else null
                    }
                    if (isOpen != null) return@async isOpen
                }
                null
            }
        }.awaitAll().filterNotNull().distinct()
        CameraScanResult(endpoints, streamUrls)
    }

@Composable
fun UniversalCameraScreen(title: String, initialUrl: String, onBack: () -> Unit) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val mainHandler = remember { Handler(Looper.getMainLooper()) }

    var statusText by remember {
        mutableStateOf("Sambungkan ponsel ke Wi-Fi kamera atau jaringan yang sama.")
    }
    var inputError by remember { mutableStateOf("") }
    var username by remember { mutableStateOf("admin") }
    var password by remember { mutableStateOf("") }
    var streamUrl by remember { mutableStateOf(initialUrl) }
    var activeUrl by remember { mutableStateOf(initialUrl) }
    var discoveredHosts by remember { mutableStateOf<List<String>>(emptyList()) }
    var onvifStreamUrls by remember { mutableStateOf<List<String>>(emptyList()) }
    var pathIndex by remember { mutableIntStateOf(0) }
    var currentHost by remember { mutableStateOf("") }
    var reloadNonce by remember { mutableIntStateOf(0) }

    fun buildCandidateUrl(endpoint: String, idx: Int): String {
        val host = endpoint.substringBeforeLast(':')
        val port = endpoint.substringAfterLast(':').toIntOrNull() ?: 554
        val auth = if (username.isNotBlank() || password.isNotEmpty()) {
            "${Uri.encode(username)}:${Uri.encode(password)}@"
        } else {
            ""
        }
        val path = UNIVERSAL_RTSP_PATHS[idx % UNIVERSAL_RTSP_PATHS.size]
        return if (host == "192.168.10.1" && idx == 0 && port == 554) {
            "rtsp://$host:$port/user=$username&password=$password&channel=1&stream=0.sdp?real_stream"
        } else {
            "rtsp://$auth$host:$port$path"
        }
    }

    fun startScan(preferredNetwork: Network? = null) {
        scope.launch {
            statusText = "Memindai ONVIF & RTSP pada jaringan Wi-Fi..."
            try {
                val wifi = findActiveWifi(context, preferredNetwork)
                if (wifi == null) {
                    statusText = "Wi-Fi belum tersambung. Sambungkan ke hotspot kamera atau jaringan router yang sama."
                    return@launch
                }
                val result = scanLanRtspHosts(
                    context,
                    wifi.network,
                    wifi.localIp,
                    wifi.gatewayIp,
                    username,
                    password
                )
                discoveredHosts = result.rtspEndpoints
                onvifStreamUrls = result.onvifStreamUrls
                if (result.onvifStreamUrls.isNotEmpty()) {
                    currentHost = ""
                    pathIndex = UNIVERSAL_RTSP_PATHS.size
                    streamUrl = result.onvifStreamUrls.first()
                    activeUrl = result.onvifStreamUrls.first()
                    reloadNonce++
                    statusText = "Stream ONVIF ditemukan. Menghubungkan ke kamera..."
                } else if (result.rtspEndpoints.isNotEmpty()) {
                    currentHost = result.rtspEndpoints.first()
                    pathIndex = 0
                    val url = buildCandidateUrl(currentHost, 0)
                    streamUrl = url
                    activeUrl = url
                    reloadNonce++
                    statusText = "Ditemukan ${result.rtspEndpoints.size} endpoint RTSP. Mencoba ${result.rtspEndpoints.first()}..."
                } else {
                    currentHost = ""
                    statusText = "Tidak ada port RTSP standar yang terbuka. Masukkan URL RTSP/HTTP/HLS lengkap atau pastikan RTSP/ONVIF diaktifkan pada kamera."
                }
            } catch (e: Exception) {
                if (e is CancellationException) throw e
                statusText = "Pemindaian gagal: ${e.localizedMessage ?: "periksa koneksi Wi-Fi"}"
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
                startScan(network)
            }

            override fun onLost(network: Network) {
                cm.bindProcessToNetwork(null)
                mainHandler.post {
                    statusText = "Koneksi Wi-Fi terputus. Sambungkan kembali ke jaringan kamera."
                }
            }
        }
        cm.registerNetworkCallback(req, cb)
        onDispose {
            cm.unregisterNetworkCallback(cb)
            cm.bindProcessToNetwork(null)
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(Color(0xFF0B0E11))
            .verticalScroll(rememberScrollState())
            .padding(16.dp)
    ) {
        TextButton(onClick = onBack) {
            Text("‹  Tambahkan perangkat", color = Color(0xFF38BDF8))
        }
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
                                val nextPath = pathIndex + 1
                                val nextEndpointIndex = discoveredHosts.indexOf(currentHost) + 1
                                if (currentHost.isNotBlank() && nextPath < UNIVERSAL_RTSP_PATHS.size) {
                                    pathIndex = nextPath
                                    val nextUrl = buildCandidateUrl(currentHost, nextPath)
                                    streamUrl = nextUrl
                                    activeUrl = nextUrl
                                    reloadNonce++
                                    statusText = "Mencoba path RTSP ${nextPath + 1}/${UNIVERSAL_RTSP_PATHS.size}..."
                                } else if (currentHost.isNotBlank() &&
                                    nextEndpointIndex in discoveredHosts.indices
                                ) {
                                    currentHost = discoveredHosts[nextEndpointIndex]
                                    pathIndex = 0
                                    val nextUrl = buildCandidateUrl(currentHost, pathIndex)
                                    streamUrl = nextUrl
                                    activeUrl = nextUrl
                                    reloadNonce++
                                    statusText = "Path gagal. Mencoba kamera ${nextEndpointIndex + 1}/${discoveredHosts.size}..."
                                } else {
                                    statusText = "Gagal membuka stream. Periksa kredensial, URL/path, port, dan pastikan kamera mendukung RTSP."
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
            Text("Endpoint RTSP ditemukan:", color = Color.LightGray, style = MaterialTheme.typography.labelMedium)
            discoveredHosts.forEach { endpoint ->
                TextButton(onClick = {
                    currentHost = endpoint
                    pathIndex = 0
                    val url = buildCandidateUrl(endpoint, 0)
                    streamUrl = url
                    activeUrl = url
                    reloadNonce++
                }) {
                    Text(endpoint, color = Color(0xFF38BDF8))
                }
            }
        }

        if (onvifStreamUrls.isNotEmpty()) {
            Spacer(Modifier.height(10.dp))
            Text("Stream ONVIF ditemukan:", color = Color.LightGray, style = MaterialTheme.typography.labelMedium)
            onvifStreamUrls.forEachIndexed { index, uri ->
                TextButton(onClick = {
                    currentHost = ""
                    pathIndex = UNIVERSAL_RTSP_PATHS.size
                    streamUrl = uri
                    activeUrl = uri
                    reloadNonce++
                }) {
                    Text("Kamera ONVIF ${index + 1}", color = Color(0xFF38BDF8))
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
            onValueChange = {
                streamUrl = it
                inputError = ""
            },
            label = { Text("URL RTSP / RTSPS / HTTP / HTTPS") },
            modifier = Modifier.fillMaxWidth(),
            singleLine = true
        )
        if (inputError.isNotBlank()) {
            Text(inputError, color = Color(0xFFFCA5A5), style = MaterialTheme.typography.bodySmall)
        }
        Spacer(Modifier.height(8.dp))
        Button(
            onClick = {
                val parsed = Uri.parse(streamUrl.trim())
                if (parsed.scheme?.lowercase() !in setOf("rtsp", "rtsps", "http", "https") ||
                    parsed.host.isNullOrBlank()
                ) {
                    inputError = "Masukkan URL lengkap dengan protokol dan alamat host yang valid."
                    return@Button
                }
                pathIndex = UNIVERSAL_RTSP_PATHS.size
                activeUrl = streamUrl.trim()
                currentHost = ""
                reloadNonce++
                statusText = "Mencoba membuka stream..."
            },
            modifier = Modifier.fillMaxWidth().height(48.dp)
        ) {
            Text("Hubungkan URL Ini")
        }
    }
}
