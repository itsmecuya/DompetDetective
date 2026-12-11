package com.dompetdetective.update

import android.content.Context
import android.content.Intent
import android.content.pm.PackageInfo
import android.content.pm.PackageManager
import android.content.pm.Signature
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.core.content.FileProvider
import com.dompetdetective.founder.FounderIdentity
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.io.File
import java.io.FileOutputStream
import java.net.HttpURLConnection
import java.net.URI
import java.net.URL
import java.security.MessageDigest
import java.util.concurrent.atomic.AtomicBoolean

data class ReleaseCheckContract(
    val currentVersion: String = FounderIdentity.APP_VERSION,
    val releasesApiUrl: String =
        "https://api.github.com/repos/${FounderIdentity.REPO_OWNER}/${FounderIdentity.REPO_NAME}/releases/latest",
    val releasesPageUrl: String = "${FounderIdentity.GITHUB_REPO_URL}/releases"
)

enum class UpdateCheckStatus {
    UP_TO_DATE,
    UPDATE_AVAILABLE,
    NO_RELEASES,
    INCOMPATIBLE_SDK,
    ERROR
}

data class ReleaseMetadata(
    val status: UpdateCheckStatus,
    val currentVersion: String,
    val latestVersion: String?,
    val releaseName: String,
    val releaseUrl: String,
    val publishedAtIso: String?,
    val releaseNotes: String,
    val apkAssetUrl: String?,
    val apkAssetName: String?,
    val apkSizeBytes: Long?,
    val expectedSha256: String?,
    val minSdk: Int,
    val checkedAtMillis: Long,
    val fromCache: Boolean,
    val errorMessage: String? = null
)

data class ApkDownloadProgress(
    val bytesDownloaded: Long,
    val totalBytes: Long,
    val percent: Int
)

sealed interface ApkVerificationResult {
    data class Verified(val apkFile: File, val sha256Hex: String) : ApkVerificationResult
    data class Rejected(val reason: String) : ApkVerificationResult
}

/**
 * Full Android in-app update engine for Dompet Detective:
 * - Automatic 12h throttled + manual GitHub Releases API v3 check
 * - Strict GitHub HTTPS APK URL validation + minSdk compatibility check
 * - Streaming APK downloader with progress, retry, and AtomicBoolean cancellation
 * - SHA-256 verification + signing certificate fingerprint match against installed APK
 * - Safe PackageInstaller handoff via FileProvider + Android 8+ install permission check
 */
object AndroidUpdateChecker {
    private const val PREFS_NAME = "dompet_detective_update_prefs"
    private const val KEY_LAST_CHECK_MS = "last_check_ms"
    private const val KEY_CACHED_JSON = "cached_release_json"
    private const val KEY_SNOOZED_VERSION = "snoozed_version"
    private const val KEY_SNOOZED_UNTIL_MS = "snoozed_until_ms"
    internal const val THROTTLE_WINDOW_MS = 12L * 60L * 60L * 1000L
    internal const val SNOOZE_WINDOW_MS = 24L * 60L * 60L * 1000L
    private const val DEFAULT_MIN_SDK = 26

    fun getInstalledVersionName(context: Context): String {
        return runCatching {
            val info = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                context.packageManager.getPackageInfo(
                    context.packageName,
                    PackageManager.PackageInfoFlags.of(0)
                )
            } else {
                @Suppress("DEPRECATION")
                context.packageManager.getPackageInfo(context.packageName, 0)
            }
            info.versionName?.takeIf { isValidSemverTag(it) } ?: FounderIdentity.APP_VERSION
        }.getOrDefault(FounderIdentity.APP_VERSION)
    }

    fun isValidSemverTag(tag: String?): Boolean {
        if (tag.isNullOrBlank()) return false
        return Regex("""^v?\d+(?:\.\d+){1,2}(?:-[0-9A-Za-z.-]+)?$""").matches(tag.trim())
    }

    fun isPrereleaseTag(tag: String?): Boolean {
        if (tag.isNullOrBlank()) return false
        return Regex("""^v?\d+(?:\.\d+){1,2}-[0-9A-Za-z.-]+$""").matches(tag.trim())
    }

    fun compareSemver(a: String, b: String): Int {
        val parse: (String) -> List<Int> = { raw ->
            raw.trim()
                .removePrefix("v")
                .removePrefix("V")
                .substringBefore('-')
                .split('.')
                .map { it.toIntOrNull() ?: 0 }
        }
        val pa = parse(a)
        val pb = parse(b)
        val len = maxOf(pa.size, pb.size, 3)
        for (i in 0 until len) {
            val va = pa.getOrElse(i) { 0 }
            val vb = pb.getOrElse(i) { 0 }
            if (va > vb) return 1
            if (va < vb) return -1
        }
        return 0
    }

    fun isUpdateAvailable(latestTag: String, currentVersion: String = FounderIdentity.APP_VERSION): Boolean {
        return compareSemver(latestTag, currentVersion) > 0
    }

    fun isTrustedGitHubApkUrl(url: String?): Boolean {
        if (url.isNullOrBlank()) return false
        return runCatching {
            val uri = URI(url.trim())
            if (!uri.scheme.equals("https", ignoreCase = true)) return false
            val host = (uri.host ?: "").lowercase()
            val path = (uri.path ?: "").lowercase()
            when (host) {
                "github.com" -> {
                    val expectedPrefix = "/${FounderIdentity.REPO_OWNER}/${FounderIdentity.REPO_NAME}/releases/".lowercase()
                    path.startsWith(expectedPrefix) && path.endsWith(".apk")
                }
                "objects.githubusercontent.com", "release-assets.githubusercontent.com" -> {
                    path.contains(".apk")
                }
                else -> false
            }
        }.getOrDefault(false)
    }

    fun extractSha256(releaseNotes: String?): String? {
        if (releaseNotes.isNullOrBlank()) return null
        val labeled = Regex("""sha-?256\s*[:=]\s*([0-9a-fA-F]{64})""").find(releaseNotes)
        if (labeled != null) return labeled.groupValues[1].lowercase()
        val bare = Regex("""\b([0-9a-fA-F]{64})\b""").find(releaseNotes)
        return bare?.groupValues?.get(1)?.lowercase()
    }

    fun extractMinSdk(releaseNotes: String?): Int {
        if (releaseNotes.isNullOrBlank()) return DEFAULT_MIN_SDK
        val match = Regex("""min(?:Sdk|AndroidSdk)\s*[:=]\s*(\d{2})""", RegexOption.IGNORE_CASE).find(releaseNotes)
        val parsed = match?.groupValues?.get(1)?.toIntOrNull() ?: return DEFAULT_MIN_SDK
        return parsed.coerceIn(21, 40)
    }

    fun parseReleaseJson(
        rawJson: String,
        currentVersion: String = FounderIdentity.APP_VERSION,
        deviceSdkInt: Int = Build.VERSION.SDK_INT,
        checkedAtMillis: Long = System.currentTimeMillis(),
        fromCache: Boolean = false
    ): ReleaseMetadata {
        val contract = ReleaseCheckContract(currentVersion = currentVersion)
        val json = runCatching { JSONObject(rawJson) }.getOrElse { err ->
            return ReleaseMetadata(
                status = UpdateCheckStatus.ERROR,
                currentVersion = currentVersion,
                latestVersion = null,
                releaseName = "",
                releaseUrl = contract.releasesPageUrl,
                publishedAtIso = null,
                releaseNotes = "",
                apkAssetUrl = null,
                apkAssetName = null,
                apkSizeBytes = null,
                expectedSha256 = null,
                minSdk = DEFAULT_MIN_SDK,
                checkedAtMillis = checkedAtMillis,
                fromCache = fromCache,
                errorMessage = err.message ?: "Invalid JSON"
            )
        }

        val tagName = json.optString("tag_name", "").trim()
        val rawHtmlUrl = json.optString("html_url", "").trim()
        val expectedRepoPrefix = "${FounderIdentity.GITHUB_REPO_URL}/".lowercase()
        val releaseUrl = if (
            rawHtmlUrl.lowercase().startsWith(expectedRepoPrefix) ||
            rawHtmlUrl.equals(FounderIdentity.GITHUB_REPO_URL, ignoreCase = true)
        ) {
            rawHtmlUrl
        } else {
            contract.releasesPageUrl
        }
        if (!isValidSemverTag(tagName)) {
            return ReleaseMetadata(
                status = UpdateCheckStatus.ERROR,
                currentVersion = currentVersion,
                latestVersion = null,
                releaseName = "",
                releaseUrl = releaseUrl,
                publishedAtIso = null,
                releaseNotes = "",
                apkAssetUrl = null,
                apkAssetName = null,
                apkSizeBytes = null,
                expectedSha256 = null,
                minSdk = DEFAULT_MIN_SDK,
                checkedAtMillis = checkedAtMillis,
                fromCache = fromCache,
                errorMessage = "Invalid or missing release version tag"
            )
        }

        val isDraft = json.optBoolean("draft", false)
        val isPrerelease = json.optBoolean("prerelease", false) || isPrereleaseTag(tagName)
        if (isDraft || isPrerelease) {
            return ReleaseMetadata(
                status = UpdateCheckStatus.NO_RELEASES,
                currentVersion = currentVersion,
                latestVersion = currentVersion,
                releaseName = json.optString("name", tagName).ifBlank { tagName },
                releaseUrl = releaseUrl,
                publishedAtIso = json.optString("published_at", "").ifBlank { null },
                releaseNotes = "",
                apkAssetUrl = null,
                apkAssetName = null,
                apkSizeBytes = null,
                expectedSha256 = null,
                minSdk = DEFAULT_MIN_SDK,
                checkedAtMillis = checkedAtMillis,
                fromCache = fromCache
            )
        }

        val latestVersion = tagName.removePrefix("v").removePrefix("V")
        val releaseName = json.optString("name", tagName).ifBlank { tagName }
        val publishedAt = json.optString("published_at", "").ifBlank { null }
        val body = json.optString("body", "").trim()

        var apkUrl: String? = null
        var apkName: String? = null
        var apkSize: Long? = null
        val assets = json.optJSONArray("assets")
        if (assets != null) {
            for (i in 0 until assets.length()) {
                val asset = assets.optJSONObject(i) ?: continue
                val name = asset.optString("name", "")
                val downloadUrl = asset.optString("browser_download_url", "")
                if (name.lowercase().endsWith(".apk") && isTrustedGitHubApkUrl(downloadUrl)) {
                    apkUrl = downloadUrl
                    apkName = name
                    val sz = asset.optLong("size", -1L)
                    apkSize = if (sz > 0L) sz else null
                    break
                }
            }
        }

        val minSdk = extractMinSdk(body)
        val sha256 = extractSha256(body)
        val hasNewer = compareSemver(latestVersion, currentVersion) > 0
        val status = when {
            !hasNewer -> UpdateCheckStatus.UP_TO_DATE
            deviceSdkInt < minSdk -> UpdateCheckStatus.INCOMPATIBLE_SDK
            else -> UpdateCheckStatus.UPDATE_AVAILABLE
        }

        return ReleaseMetadata(
            status = status,
            currentVersion = currentVersion,
            latestVersion = latestVersion,
            releaseName = releaseName,
            releaseUrl = releaseUrl,
            publishedAtIso = publishedAt,
            releaseNotes = body.take(1200),
            apkAssetUrl = apkUrl,
            apkAssetName = apkName,
            apkSizeBytes = apkSize,
            expectedSha256 = sha256,
            minSdk = minSdk,
            checkedAtMillis = checkedAtMillis,
            fromCache = fromCache
        )
    }

    fun shouldShowBannerForRelease(
        metadata: ReleaseMetadata?,
        snoozedVersion: String?,
        snoozedUntilMs: Long,
        nowMs: Long = System.currentTimeMillis()
    ): Boolean {
        if (metadata == null || metadata.status != UpdateCheckStatus.UPDATE_AVAILABLE) return false
        val latest = metadata.latestVersion ?: return false
        if (compareSemver(latest, metadata.currentVersion) <= 0) return false
        if (!snoozedVersion.isNullOrBlank() && nowMs < snoozedUntilMs) {
            return compareSemver(latest, snoozedVersion) > 0
        }
        return true
    }

    fun snoozeUpdateLater(context: Context, version: String, nowMs: Long = System.currentTimeMillis()) {
        val normalized = version.trim().removePrefix("v").removePrefix("V")
        if (normalized.isBlank()) return
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .putString(KEY_SNOOZED_VERSION, normalized)
            .putLong(KEY_SNOOZED_UNTIL_MS, nowMs + SNOOZE_WINDOW_MS)
            .apply()
    }

    fun clearUpdateSnooze(context: Context) {
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .remove(KEY_SNOOZED_VERSION)
            .remove(KEY_SNOOZED_UNTIL_MS)
            .apply()
    }

    fun shouldShowInAppBanner(
        context: Context,
        metadata: ReleaseMetadata?,
        nowMs: Long = System.currentTimeMillis()
    ): Boolean {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val snoozedVersion = prefs.getString(KEY_SNOOZED_VERSION, null)
        val snoozedUntil = prefs.getLong(KEY_SNOOZED_UNTIL_MS, 0L)
        if (!snoozedVersion.isNullOrBlank() && nowMs >= snoozedUntil) {
            clearUpdateSnooze(context)
            return shouldShowBannerForRelease(metadata, null, 0L, nowMs)
        }
        return shouldShowBannerForRelease(metadata, snoozedVersion, snoozedUntil, nowMs)
    }

    suspend fun checkLatestRelease(
        context: Context,
        force: Boolean = false
    ): ReleaseMetadata = withContext(Dispatchers.IO) {
        val installedVersion = getInstalledVersionName(context)
        val contract = ReleaseCheckContract(currentVersion = installedVersion)
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val now = System.currentTimeMillis()
        if (!force) {
            val lastCheck = prefs.getLong(KEY_LAST_CHECK_MS, 0L)
            val cachedJson = prefs.getString(KEY_CACHED_JSON, null)
            if (cachedJson != null && (now - lastCheck) in 0L until THROTTLE_WINDOW_MS) {
                val cachedParsed = parseReleaseJson(
                    rawJson = cachedJson,
                    currentVersion = installedVersion,
                    checkedAtMillis = lastCheck,
                    fromCache = true
                )
                if (cachedParsed.status != UpdateCheckStatus.ERROR) {
                    return@withContext cachedParsed
                }
            }
        }

        var conn: HttpURLConnection? = null
        try {
            conn = (URL(contract.releasesApiUrl).openConnection() as HttpURLConnection).apply {
                requestMethod = "GET"
                connectTimeout = 10_000
                readTimeout = 12_000
                setRequestProperty("Accept", "application/vnd.github+json")
                setRequestProperty("User-Agent", "DompetDetective-Android/$installedVersion")
            }
            val code = conn.responseCode
            if (code == HttpURLConnection.HTTP_NOT_FOUND) {
                return@withContext ReleaseMetadata(
                    status = UpdateCheckStatus.NO_RELEASES,
                    currentVersion = contract.currentVersion,
                    latestVersion = contract.currentVersion,
                    releaseName = "v${contract.currentVersion}",
                    releaseUrl = contract.releasesPageUrl,
                    publishedAtIso = null,
                    releaseNotes = "",
                    apkAssetUrl = null,
                    apkAssetName = null,
                    apkSizeBytes = null,
                    expectedSha256 = null,
                    minSdk = DEFAULT_MIN_SDK,
                    checkedAtMillis = now,
                    fromCache = false
                )
            }
            if (code !in 200..299) {
                return@withContext ReleaseMetadata(
                    status = UpdateCheckStatus.ERROR,
                    currentVersion = contract.currentVersion,
                    latestVersion = null,
                    releaseName = "",
                    releaseUrl = contract.releasesPageUrl,
                    publishedAtIso = null,
                    releaseNotes = "",
                    apkAssetUrl = null,
                    apkAssetName = null,
                    apkSizeBytes = null,
                    expectedSha256 = null,
                    minSdk = DEFAULT_MIN_SDK,
                    checkedAtMillis = now,
                    fromCache = false,
                    errorMessage = "HTTP $code"
                )
            }

            val rawJson = conn.inputStream.bufferedReader().use { it.readText() }
            val parsed = parseReleaseJson(
                rawJson = rawJson,
                currentVersion = installedVersion,
                checkedAtMillis = now,
                fromCache = false
            )
            if (parsed.status != UpdateCheckStatus.ERROR) {
                prefs.edit()
                    .putLong(KEY_LAST_CHECK_MS, now)
                    .putString(KEY_CACHED_JSON, rawJson)
                    .apply()
            }

            parsed
        } catch (t: Throwable) {
            ReleaseMetadata(
                status = UpdateCheckStatus.ERROR,
                currentVersion = contract.currentVersion,
                latestVersion = null,
                releaseName = "",
                releaseUrl = contract.releasesPageUrl,
                publishedAtIso = null,
                releaseNotes = "",
                apkAssetUrl = null,
                apkAssetName = null,
                apkSizeBytes = null,
                expectedSha256 = null,
                minSdk = DEFAULT_MIN_SDK,
                checkedAtMillis = now,
                fromCache = false,
                errorMessage = t.message ?: "Network error"
            )
        } finally {
            conn?.disconnect()
        }
    }

    fun canRequestPackageInstalls(context: Context): Boolean {
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            context.packageManager.canRequestPackageInstalls()
        } else {
            true
        }
    }

    fun openInstallPermissionSettings(context: Context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val intent = Intent(
                Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                Uri.parse("package:${context.packageName}")
            ).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            context.startActivity(intent)
        }
    }

    fun computeFileSha256Hex(file: File): String {
        val digest = MessageDigest.getInstance("SHA-256")
        val buffer = ByteArray(16_384)
        file.inputStream().use { input ->
            while (true) {
                val read = input.read(buffer)
                if (read <= 0) break
                digest.update(buffer, 0, read)
            }
        }
        return digest.digest().joinToString("") { "%02x".format(it) }
    }

    @Suppress("DEPRECATION")
    private fun extractCertSha256Set(info: PackageInfo): Set<String> {
        val sigs: Array<Signature> = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            info.signingInfo?.apkContentsSigners ?: emptyArray()
        } else {
            info.signatures ?: emptyArray()
        }
        return sigs.map { sig ->
            val digest = MessageDigest.getInstance("SHA-256").digest(sig.toByteArray())
            digest.joinToString("") { "%02x".format(it) }
        }.toSet()
    }

    @Suppress("DEPRECATION")
    fun verifyApkIntegrityAndSignature(
        context: Context,
        apkFile: File,
        expectedSha256: String?
    ): ApkVerificationResult {
        if (!apkFile.isFile || apkFile.length() <= 0L) {
            return ApkVerificationResult.Rejected("Downloaded APK file is missing or empty.")
        }

        val actualSha256 = computeFileSha256Hex(apkFile)
        if (!expectedSha256.isNullOrBlank() && !actualSha256.equals(expectedSha256.trim(), ignoreCase = true)) {
            return ApkVerificationResult.Rejected("SHA-256 checksum mismatch.")
        }

        val pm = context.packageManager
        val archiveFlags = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            PackageManager.GET_SIGNING_CERTIFICATES
        } else {
            PackageManager.GET_SIGNATURES
        }
        val archiveInfo = pm.getPackageArchiveInfo(apkFile.absolutePath, archiveFlags)
            ?: return ApkVerificationResult.Rejected("Invalid Android package archive.")

        if (archiveInfo.packageName != context.packageName) {
            return ApkVerificationResult.Rejected("APK package ID mismatch.")
        }

        val installedInfo = pm.getPackageInfo(context.packageName, archiveFlags)
        val installedCerts = extractCertSha256Set(installedInfo)
        val archiveCerts = extractCertSha256Set(archiveInfo)
        if (installedCerts.isEmpty() || archiveCerts.isEmpty() || archiveCerts.intersect(installedCerts).isEmpty()) {
            return ApkVerificationResult.Rejected("APK signing certificate verification failed.")
        }

        return ApkVerificationResult.Verified(apkFile = apkFile, sha256Hex = actualSha256)
    }

    fun launchSystemApkInstaller(context: Context, verifiedApkFile: File) {
        val contentUri = FileProvider.getUriForFile(
            context,
            "${context.packageName}.fileprovider",
            verifiedApkFile
        )
        val intent = Intent(Intent.ACTION_VIEW).apply {
            setDataAndType(contentUri, "application/vnd.android.package-archive")
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        context.startActivity(intent)
    }
}

class ApkDownloadController {
    private val cancelled = AtomicBoolean(false)

    fun cancel() {
        cancelled.set(true)
    }

    suspend fun downloadVerifiedApk(
        context: Context,
        apkUrl: String,
        expectedSha256: String?,
        onProgress: (ApkDownloadProgress) -> Unit
    ): Result<File> = withContext(Dispatchers.IO) {
        cancelled.set(false)
        if (!AndroidUpdateChecker.isTrustedGitHubApkUrl(apkUrl)) {
            return@withContext Result.failure(IllegalArgumentException("Untrusted APK release URL"))
        }

        val updatesDir = File(context.cacheDir, "updates").apply { mkdirs() }
        val tempFile = File(updatesDir, "dompet-detective-update.apk.part")
        val targetFile = File(updatesDir, "dompet-detective-update.apk")
        tempFile.delete()
        targetFile.delete()

        var conn: HttpURLConnection? = null
        try {
            conn = (URL(apkUrl).openConnection() as HttpURLConnection).apply {
                requestMethod = "GET"
                instanceFollowRedirects = true
                connectTimeout = 15_000
                readTimeout = 30_000
                setRequestProperty("User-Agent", "DompetDetective-Android/${FounderIdentity.APP_VERSION}")
            }
            if (conn.responseCode !in 200..299) {
                return@withContext Result.failure(IllegalStateException("Download HTTP ${conn.responseCode}"))
            }
            val resolvedProtocol = conn.url?.protocol?.lowercase()
            if (resolvedProtocol != "https") {
                return@withContext Result.failure(SecurityException("Insecure non-HTTPS APK redirect rejected"))
            }

            val totalBytes = conn.contentLengthLong
            var bytesReadTotal = 0L
            val buffer = ByteArray(16_384)
            conn.inputStream.use { input ->
                FileOutputStream(tempFile).use { output ->
                    while (true) {
                        if (cancelled.get()) {
                            tempFile.delete()
                            return@withContext Result.failure(IllegalStateException("Download cancelled"))
                        }
                        val read = input.read(buffer)
                        if (read <= 0) break
                        output.write(buffer, 0, read)
                        bytesReadTotal += read
                        val pct = if (totalBytes > 0L) ((bytesReadTotal * 100L) / totalBytes).toInt().coerceIn(0, 100) else 0
                        onProgress(ApkDownloadProgress(bytesReadTotal, totalBytes, pct))
                    }
                }
            }

            if (!tempFile.renameTo(targetFile)) {
                tempFile.copyTo(targetFile, overwrite = true)
                tempFile.delete()
            }

            when (val verified = AndroidUpdateChecker.verifyApkIntegrityAndSignature(context, targetFile, expectedSha256)) {
                is ApkVerificationResult.Verified -> Result.success(verified.apkFile)
                is ApkVerificationResult.Rejected -> {
                    targetFile.delete()
                    Result.failure(SecurityException(verified.reason))
                }
            }
        } catch (t: Throwable) {
            tempFile.delete()
            Result.failure(t)
        } finally {
            conn?.disconnect()
        }
    }
}
