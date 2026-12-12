package com.dompetdetective.founder

import android.content.Context
import android.content.Intent
import android.content.SharedPreferences
import android.graphics.BitmapFactory
import android.net.Uri
import android.provider.OpenableColumns
import org.json.JSONObject
import java.io.File
import java.io.IOException
import java.security.MessageDigest

enum class QrisSourceMode(val key: String) {
    BUNDLED_OFFICIAL("bundled_official"),
    CUSTOM_LOCAL("custom_local");

    companion object {
        fun fromKey(key: String?): QrisSourceMode =
            entries.firstOrNull { it.key == key } ?: BUNDLED_OFFICIAL
    }
}

enum class QrisMissingReason {
    BUNDLED_ASSET_MISSING,
    CUSTOM_FILE_UNREACHABLE
}

data class QrisStorageMetadata(
    val mode: QrisSourceMode = QrisSourceMode.BUNDLED_OFFICIAL,
    val internalRelativePath: String? = null,
    val sourceUriString: String? = null,
    val legacyFilePath: String? = null,
    val fileName: String = QrisConfig.EXPECTED_FILENAME,
    val mimeType: String = "image/jpeg",
    val sha256: String? = null,
    val updatedAtEpochMs: Long = 0L
) {
    fun toJsonString(): String {
        return JSONObject().apply {
            put("mode", mode.key)
            put("internalRelativePath", internalRelativePath ?: JSONObject.NULL)
            put("sourceUriString", sourceUriString ?: JSONObject.NULL)
            put("legacyFilePath", legacyFilePath ?: JSONObject.NULL)
            put("fileName", fileName)
            put("mimeType", mimeType)
            put("sha256", sha256 ?: JSONObject.NULL)
            put("updatedAtEpochMs", updatedAtEpochMs)
        }.toString()
    }

    companion object {
        fun fromJsonString(raw: String?): QrisStorageMetadata? {
            if (raw.isNullOrBlank()) return null
            return runCatching {
                val obj = JSONObject(raw)
                val mode = QrisSourceMode.fromKey(obj.optString("mode"))
                val internalPath = obj.optString("internalRelativePath", "")
                    .takeIf { it.isNotBlank() && it != "null" }
                val sourceUri = obj.optString("sourceUriString", "")
                    .takeIf { it.isNotBlank() && it != "null" }
                val legacyPath = obj.optString("legacyFilePath", "")
                    .takeIf { it.isNotBlank() && it != "null" }
                val fileName = obj.optString("fileName", QrisConfig.EXPECTED_FILENAME)
                    .ifBlank { QrisConfig.EXPECTED_FILENAME }
                val mimeType = obj.optString("mimeType", "image/jpeg")
                    .ifBlank { "image/jpeg" }
                val sha256 = obj.optString("sha256", "")
                    .takeIf { it.isNotBlank() && it != "null" }
                val updatedAt = obj.optLong("updatedAtEpochMs", 0L)
                QrisStorageMetadata(
                    mode = mode,
                    internalRelativePath = internalPath,
                    sourceUriString = sourceUri,
                    legacyFilePath = legacyPath,
                    fileName = fileName,
                    mimeType = mimeType,
                    sha256 = sha256,
                    updatedAtEpochMs = updatedAt
                )
            }.getOrNull()
        }
    }
}

sealed interface QrisResolutionResult {
    data class Available(
        val sourceMode: QrisSourceMode,
        val bytes: ByteArray,
        val fileName: String,
        val mimeType: String,
        val assetPath: String?,
        val internalFile: File?,
        val recoveredFromSource: Boolean,
        val sha256: String
    ) : QrisResolutionResult

    data class Unavailable(
        val expectedMode: QrisSourceMode,
        val reason: QrisMissingReason,
        val preservedMetadata: QrisStorageMetadata?,
        val diagnosticPath: String
    ) : QrisResolutionResult
}

interface QrisMetadataStore {
    fun read(): QrisStorageMetadata?
    fun write(metadata: QrisStorageMetadata)
    fun clear()
}

class InMemoryQrisMetadataStore(
    initial: QrisStorageMetadata? = null
) : QrisMetadataStore {
    private var current: QrisStorageMetadata? = initial

    override fun read(): QrisStorageMetadata? = current

    override fun write(metadata: QrisStorageMetadata) {
        current = metadata
    }

    override fun clear() {
        current = null
    }
}

class SharedPrefsQrisMetadataStore(
    private val prefs: SharedPreferences
) : QrisMetadataStore {
    override fun read(): QrisStorageMetadata? {
        return QrisStorageMetadata.fromJsonString(prefs.getString(KEY_METADATA, null))
    }

    override fun write(metadata: QrisStorageMetadata) {
        prefs.edit().putString(KEY_METADATA, metadata.toJsonString()).commit()
    }

    override fun clear() {
        prefs.edit().remove(KEY_METADATA).commit()
    }

    companion object {
        const val PREFS_NAME = "dompet_detective_qris_prefs"
        private const val KEY_METADATA = "qris_storage_metadata_v1"
    }
}

object QrisImageSignatureValidator {
    fun isSupportedImageBytes(bytes: ByteArray?): Boolean {
        if (bytes == null || bytes.size < 12) return false
        val isJpeg = bytes[0] == 0xFF.toByte() &&
            bytes[1] == 0xD8.toByte() &&
            bytes[2] == 0xFF.toByte()
        val isPng = bytes[0] == 0x89.toByte() &&
            bytes[1] == 0x50.toByte() &&
            bytes[2] == 0x4E.toByte() &&
            bytes[3] == 0x47.toByte() &&
            bytes[4] == 0x0D.toByte() &&
            bytes[5] == 0x0A.toByte() &&
            bytes[6] == 0x1A.toByte() &&
            bytes[7] == 0x0A.toByte()
        val isWebp = bytes[0] == 'R'.code.toByte() &&
            bytes[1] == 'I'.code.toByte() &&
            bytes[2] == 'F'.code.toByte() &&
            bytes[3] == 'F'.code.toByte() &&
            bytes[8] == 'W'.code.toByte() &&
            bytes[9] == 'E'.code.toByte() &&
            bytes[10] == 'B'.code.toByte() &&
            bytes[11] == 'P'.code.toByte()
        return isJpeg || isPng || isWebp
    }

    fun inferMimeType(fileName: String, bytes: ByteArray?): String {
        if (bytes != null && bytes.size >= 12) {
            if (bytes[0] == 0x89.toByte() && bytes[1] == 0x50.toByte()) return "image/png"
            if (bytes[0] == 'R'.code.toByte() && bytes[8] == 'W'.code.toByte()) return "image/webp"
            if (bytes[0] == 0xFF.toByte() && bytes[1] == 0xD8.toByte()) return "image/jpeg"
        }
        val lower = fileName.lowercase()
        return when {
            lower.endsWith(".png") -> "image/png"
            lower.endsWith(".webp") -> "image/webp"
            else -> "image/jpeg"
        }
    }

    fun sha256Hex(bytes: ByteArray): String {
        val digest = MessageDigest.getInstance("SHA-256").digest(bytes)
        return digest.joinToString("") { "%02x".format(it) }
    }
}

/**
 * Pure JVM-testable storage & recovery engine for QRIS images.
 * Handles:
 * - Default bundled official authentic QRIS asset loading (safe across fresh installs & overwrite updates)
 * - Persistent internal copy inside app filesDir/qris/ for user-selected QRIS overrides
 * - Automatic recovery when an internal copy disappears but persisted SAF URI / legacy path still resolves
 * - Non-destructive preservation of metadata when access fails or when the user cancels / selects corrupt files
 */
class QrisStorageCore(
    private val internalStorageRootDir: File,
    private val metadataStore: QrisMetadataStore,
    private val assetReader: (assetPath: String) -> ByteArray?,
    private val uriReader: (uriString: String) -> ByteArray? = { null },
    private val legacyFileReader: (path: String) -> ByteArray? = { path ->
        File(path).takeIf { it.isFile && it.canRead() }?.readBytes()
    },
    private val imageValidator: (ByteArray) -> Boolean = { bytes ->
        QrisImageSignatureValidator.isSupportedImageBytes(bytes)
    },
    private val nowProvider: () -> Long = { System.currentTimeMillis() }
) {
    private val qrisInternalDir: File
        get() = File(internalStorageRootDir, QRIS_DIR_NAME)

    fun currentMetadata(): QrisStorageMetadata? = metadataStore.read()

    fun resolve(): QrisResolutionResult {
        val existingMeta = metadataStore.read()
        if (existingMeta != null && existingMeta.mode == QrisSourceMode.CUSTOM_LOCAL) {
            return resolveCustomWithSelfHealing(existingMeta)
        }
        return resolveBundledOfficial()
    }

    fun attachCustomImage(
        rawBytes: ByteArray?,
        sourceUriString: String?,
        legacyFilePath: String? = null,
        suggestedFileName: String? = null,
        suggestedMimeType: String? = null
    ): Result<QrisResolutionResult.Available> {
        if (rawBytes == null || rawBytes.isEmpty() || !imageValidator(rawBytes)) {
            return Result.failure(IllegalArgumentException("Invalid or unreadable QRIS image file"))
        }

        val mimeType = suggestedMimeType
            ?.takeIf { it.startsWith("image/") }
            ?: QrisImageSignatureValidator.inferMimeType(suggestedFileName.orEmpty(), rawBytes)
        val safeName = sanitizeCustomFileName(suggestedFileName, mimeType)
        val targetFile = writeAtomicallyToInternalDir(safeName, rawBytes)
        val sha256 = QrisImageSignatureValidator.sha256Hex(rawBytes)
        val relativePath = "$QRIS_DIR_NAME/${targetFile.name}"

        val updatedMeta = QrisStorageMetadata(
            mode = QrisSourceMode.CUSTOM_LOCAL,
            internalRelativePath = relativePath,
            sourceUriString = sourceUriString?.takeIf { it.isNotBlank() },
            legacyFilePath = legacyFilePath?.takeIf { it.isNotBlank() },
            fileName = targetFile.name,
            mimeType = mimeType,
            sha256 = sha256,
            updatedAtEpochMs = nowProvider()
        )
        metadataStore.write(updatedMeta)

        return Result.success(
            QrisResolutionResult.Available(
                sourceMode = QrisSourceMode.CUSTOM_LOCAL,
                bytes = rawBytes,
                fileName = targetFile.name,
                mimeType = mimeType,
                assetPath = null,
                internalFile = targetFile,
                recoveredFromSource = false,
                sha256 = sha256
            )
        )
    }

    fun switchToOfficialBundled(): QrisResolutionResult {
        val existing = metadataStore.read()
        metadataStore.write(
            QrisStorageMetadata(
                mode = QrisSourceMode.BUNDLED_OFFICIAL,
                internalRelativePath = null,
                sourceUriString = existing?.sourceUriString,
                legacyFilePath = existing?.legacyFilePath,
                fileName = QrisConfig.EXPECTED_FILENAME,
                mimeType = "image/jpeg",
                sha256 = null,
                updatedAtEpochMs = nowProvider()
            )
        )
        return resolveBundledOfficial()
    }

    private fun resolveBundledOfficial(): QrisResolutionResult {
        for (assetPath in QrisConfig.CANDIDATE_ASSET_PATHS) {
            val bytes = runCatching { assetReader(assetPath) }.getOrNull()
            if (bytes != null && bytes.isNotEmpty() && imageValidator(bytes)) {
                val fileName = assetPath.substringAfterLast('/').ifBlank { QrisConfig.EXPECTED_FILENAME }
                val mimeType = QrisImageSignatureValidator.inferMimeType(fileName, bytes)
                return QrisResolutionResult.Available(
                    sourceMode = QrisSourceMode.BUNDLED_OFFICIAL,
                    bytes = bytes,
                    fileName = fileName,
                    mimeType = mimeType,
                    assetPath = assetPath,
                    internalFile = null,
                    recoveredFromSource = false,
                    sha256 = QrisImageSignatureValidator.sha256Hex(bytes)
                )
            }
        }
        return QrisResolutionResult.Unavailable(
            expectedMode = QrisSourceMode.BUNDLED_OFFICIAL,
            reason = QrisMissingReason.BUNDLED_ASSET_MISSING,
            preservedMetadata = metadataStore.read(),
            diagnosticPath = "assets/qris/${QrisConfig.EXPECTED_FILENAME}"
        )
    }

    private fun resolveCustomWithSelfHealing(meta: QrisStorageMetadata): QrisResolutionResult {
        // 1. Primary path: internal persistent file inside app-owned filesDir/qris/
        val primaryInternalFile = meta.internalRelativePath
            ?.takeIf { it.isNotBlank() }
            ?.let { rel -> resolveSafeChildFile(internalStorageRootDir, rel) }
        val primaryBytes = readAndValidateFile(primaryInternalFile)
        if (primaryInternalFile != null && primaryBytes != null) {
            val sha = QrisImageSignatureValidator.sha256Hex(primaryBytes)
            val mime = QrisImageSignatureValidator.inferMimeType(meta.fileName, primaryBytes)
            return QrisResolutionResult.Available(
                sourceMode = QrisSourceMode.CUSTOM_LOCAL,
                bytes = primaryBytes,
                fileName = primaryInternalFile.name,
                mimeType = mime,
                assetPath = null,
                internalFile = primaryInternalFile,
                recoveredFromSource = false,
                sha256 = sha
            )
        }

        // 2. Recover from another matching file inside filesDir/qris/ if path metadata drifted
        if (!meta.sha256.isNullOrBlank() && qrisInternalDir.isDirectory) {
            val matchedSibling = qrisInternalDir.listFiles()
                ?.firstOrNull { candidate ->
                    val candidateBytes = readAndValidateFile(candidate) ?: return@firstOrNull false
                    QrisImageSignatureValidator.sha256Hex(candidateBytes) == meta.sha256
                }
            val siblingBytes = readAndValidateFile(matchedSibling)
            if (matchedSibling != null && siblingBytes != null) {
                val repairedMeta = meta.copy(
                    internalRelativePath = "$QRIS_DIR_NAME/${matchedSibling.name}",
                    fileName = matchedSibling.name,
                    updatedAtEpochMs = nowProvider()
                )
                metadataStore.write(repairedMeta)
                return QrisResolutionResult.Available(
                    sourceMode = QrisSourceMode.CUSTOM_LOCAL,
                    bytes = siblingBytes,
                    fileName = matchedSibling.name,
                    mimeType = QrisImageSignatureValidator.inferMimeType(matchedSibling.name, siblingBytes),
                    assetPath = null,
                    internalFile = matchedSibling,
                    recoveredFromSource = true,
                    sha256 = meta.sha256
                )
            }
        }

        // 3. Recover from persisted Android SAF content URI if internal file was removed
        val uriRecoveredBytes = meta.sourceUriString
            ?.takeIf { it.isNotBlank() }
            ?.let { uriStr -> runCatching { uriReader(uriStr) }.getOrNull() }
            ?.takeIf { it.isNotEmpty() && imageValidator(it) }
        if (uriRecoveredBytes != null) {
            return persistRecoveredBytes(meta, uriRecoveredBytes)
        }

        // 4. Recover from legacy filesystem path if still readable
        val legacyRecoveredBytes = meta.legacyFilePath
            ?.takeIf { it.isNotBlank() }
            ?.let { path -> runCatching { legacyFileReader(path) }.getOrNull() }
            ?.takeIf { it.isNotEmpty() && imageValidator(it) }
        if (legacyRecoveredBytes != null) {
            return persistRecoveredBytes(meta, legacyRecoveredBytes)
        }

        // 5. All recovery avenues failed -> NEVER delete or reset user metadata; surface clear Unavailable status
        val diag = meta.sourceUriString
            ?: meta.legacyFilePath
            ?: meta.internalRelativePath
            ?: meta.fileName
        return QrisResolutionResult.Unavailable(
            expectedMode = QrisSourceMode.CUSTOM_LOCAL,
            reason = QrisMissingReason.CUSTOM_FILE_UNREACHABLE,
            preservedMetadata = meta,
            diagnosticPath = diag
        )
    }

    private fun persistRecoveredBytes(
        previousMeta: QrisStorageMetadata,
        recoveredBytes: ByteArray
    ): QrisResolutionResult.Available {
        val mime = QrisImageSignatureValidator.inferMimeType(previousMeta.fileName, recoveredBytes)
        val safeName = sanitizeCustomFileName(previousMeta.fileName, mime)
        val restoredFile = writeAtomicallyToInternalDir(safeName, recoveredBytes)
        val sha = QrisImageSignatureValidator.sha256Hex(recoveredBytes)
        val updatedMeta = previousMeta.copy(
            internalRelativePath = "$QRIS_DIR_NAME/${restoredFile.name}",
            fileName = restoredFile.name,
            mimeType = mime,
            sha256 = sha,
            updatedAtEpochMs = nowProvider()
        )
        metadataStore.write(updatedMeta)
        return QrisResolutionResult.Available(
            sourceMode = QrisSourceMode.CUSTOM_LOCAL,
            bytes = recoveredBytes,
            fileName = restoredFile.name,
            mimeType = mime,
            assetPath = null,
            internalFile = restoredFile,
            recoveredFromSource = true,
            sha256 = sha
        )
    }

    private fun readAndValidateFile(file: File?): ByteArray? {
        if (file == null || !file.isFile || !file.canRead()) return null
        val bytes = runCatching { file.readBytes() }.getOrNull() ?: return null
        return bytes.takeIf { it.isNotEmpty() && imageValidator(it) }
    }

    private fun writeAtomicallyToInternalDir(fileName: String, bytes: ByteArray): File {
        val dir = qrisInternalDir.apply { mkdirs() }
        val target = resolveSafeChildFile(dir, fileName) ?: File(dir, CUSTOM_FALLBACK_FILENAME)
        val tempFile = File(dir, "${target.name}.tmp")
        tempFile.outputStream().use { out ->
            out.write(bytes)
            out.fd.sync()
        }
        if (target.exists() && !target.delete()) {
            // Best-effort overwrite fallback if rename fails
            target.writeBytes(bytes)
            tempFile.delete()
            return target
        }
        if (!tempFile.renameTo(target)) {
            target.writeBytes(bytes)
            tempFile.delete()
        }
        return target
    }

    companion object {
        const val QRIS_DIR_NAME = "qris"
        const val CUSTOM_FALLBACK_FILENAME = "custom_qris.jpg"

        fun sanitizeCustomFileName(rawName: String?, mimeType: String): String {
            val baseOnly = rawName
                ?.substringAfterLast('/')
                ?.substringAfterLast('\\')
                ?.replace(Regex("[^A-Za-z0-9._-]"), "_")
                ?.trim('.')
                .orEmpty()
            val expectedExt = when (mimeType) {
                "image/png" -> ".png"
                "image/webp" -> ".webp"
                else -> ".jpg"
            }
            if (baseOnly.isBlank()) {
                return "custom_qris$expectedExt"
            }
            val lower = baseOnly.lowercase()
            return if (lower.endsWith(".jpg") || lower.endsWith(".jpeg") ||
                lower.endsWith(".png") || lower.endsWith(".webp")
            ) {
                baseOnly.take(80)
            } else {
                "${baseOnly.take(72)}$expectedExt"
            }
        }

        private fun resolveSafeChildFile(parentDir: File, relativePath: String): File? {
            val candidate = File(parentDir, relativePath)
            val parentCanonical = runCatching { parentDir.canonicalPath }.getOrNull() ?: return null
            val childCanonical = runCatching { candidate.canonicalPath }.getOrNull() ?: return null
            return if (childCanonical == parentCanonical ||
                childCanonical.startsWith(parentCanonical + File.separator)
            ) {
                candidate
            } else {
                null
            }
        }
    }
}

object QrisImageRepository {
    private const val MAX_CUSTOM_QRIS_BYTES = 20 * 1024 * 1024 // 20 MiB guard

    fun createStorageCore(context: Context): QrisStorageCore {
        val appContext = context.applicationContext
        val prefs = appContext.getSharedPreferences(
            SharedPrefsQrisMetadataStore.PREFS_NAME,
            Context.MODE_PRIVATE
        )
        return QrisStorageCore(
            internalStorageRootDir = appContext.filesDir,
            metadataStore = SharedPrefsQrisMetadataStore(prefs),
            assetReader = { assetPath ->
                runCatching {
                    appContext.assets.open(assetPath).use { it.readBytes() }
                }.getOrNull()
            },
            uriReader = { uriString ->
                readBoundedBytesFromUri(appContext, Uri.parse(uriString))
            },
            legacyFileReader = { path ->
                File(path).takeIf { it.isFile && it.canRead() && it.length() <= MAX_CUSTOM_QRIS_BYTES }
                    ?.readBytes()
            },
            imageValidator = { bytes ->
                if (!QrisImageSignatureValidator.isSupportedImageBytes(bytes)) return@QrisStorageCore false
                val opts = BitmapFactory.Options().apply { inJustDecodeBounds = true }
                BitmapFactory.decodeByteArray(bytes, 0, bytes.size, opts)
                opts.outWidth > 0 && opts.outHeight > 0
            }
        )
    }

    fun resolve(context: Context): QrisResolutionResult {
        return createStorageCore(context).resolve()
    }

    fun attachFromPickerUri(
        context: Context,
        uri: Uri
    ): Result<QrisResolutionResult.Available> {
        val appContext = context.applicationContext
        // Persist read permission across reboots & APK updates when document provider supports it
        runCatching {
            appContext.contentResolver.takePersistableUriPermission(
                uri,
                Intent.FLAG_GRANT_READ_URI_PERMISSION
            )
        }
        val bytes = readBoundedBytesFromUri(appContext, uri)
            ?: return Result.failure(IOException("Unable to read selected QRIS image"))

        // Decode actual bitmap once before committing so corrupted files never replace valid QRIS
        val decoded = BitmapFactory.decodeByteArray(bytes, 0, bytes.size)
        if (decoded == null) {
            return Result.failure(IllegalArgumentException("Selected file is not a valid image"))
        }
        decoded.recycle()

        val displayName = queryDisplayName(appContext, uri)
        val mimeType = appContext.contentResolver.getType(uri)
        return createStorageCore(appContext).attachCustomImage(
            rawBytes = bytes,
            sourceUriString = uri.toString(),
            legacyFilePath = uri.takeIf { it.scheme == "file" }?.path,
            suggestedFileName = displayName,
            suggestedMimeType = mimeType
        )
    }

    fun switchToOfficialBundled(context: Context): QrisResolutionResult {
        return createStorageCore(context).switchToOfficialBundled()
    }

    private fun readBoundedBytesFromUri(context: Context, uri: Uri): ByteArray? {
        return runCatching {
            context.contentResolver.openInputStream(uri)?.use { stream ->
                val buffer = ByteArray(16 * 1024)
                val out = java.io.ByteArrayOutputStream()
                var total = 0
                while (true) {
                    val read = stream.read(buffer)
                    if (read <= 0) break
                    total += read
                    if (total > MAX_CUSTOM_QRIS_BYTES) {
                        throw IOException("Selected QRIS image exceeds size limit")
                    }
                    out.write(buffer, 0, read)
                }
                out.toByteArray()
            }
        }.getOrNull()
    }

    private fun queryDisplayName(context: Context, uri: Uri): String? {
        if (uri.scheme == "file") return uri.lastPathSegment
        return runCatching {
            context.contentResolver.query(
                uri,
                arrayOf(OpenableColumns.DISPLAY_NAME),
                null,
                null,
                null
            )?.use { cursor ->
                if (cursor.moveToFirst()) {
                    val idx = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME)
                    if (idx >= 0) cursor.getString(idx) else null
                } else {
                    null
                }
            }
        }.getOrNull()
    }
}
