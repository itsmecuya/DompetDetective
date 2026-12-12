package com.dompetdetective.founder

import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.rules.TemporaryFolder
import java.io.File

class QrisImageRepositoryTest {

    @get:Rule
    val tempFolder = TemporaryFolder()

    private fun locateAppModuleRoot(): File {
        val candidates = listOf(File("."), File("app"), File("android/app"))
        return candidates.firstOrNull { File(it, "src/main/res/values/strings.xml").isFile }
            ?: error("Unable to locate android/app module root")
    }

    private fun sampleJpegBytes(tag: String = "QRIS"): ByteArray {
        return byteArrayOf(
            0xFF.toByte(), 0xD8.toByte(), 0xFF.toByte(), 0xE0.toByte(),
            0x00, 0x10, 0x4A, 0x46, 0x49, 0x46, 0x00, 0x01
        ) + tag.toByteArray(Charsets.UTF_8) + byteArrayOf(0xFF.toByte(), 0xD9.toByte())
    }

    @Test
    fun authenticBundledQrisAssetExistsAndMatchesExpectedChecksum() {
        val appRoot = locateAppModuleRoot()
        val assetFile = File(appRoot, "src/main/assets/${QrisConfig.CANDIDATE_ASSET_PATHS.first()}")
        assertTrue("Expected bundled QRIS asset at ${assetFile.path}", assetFile.isFile)
        val bytes = assetFile.readBytes()
        assertTrue("Bundled QRIS asset must not be empty", bytes.isNotEmpty())
        assertTrue(
            "Bundled QRIS asset must be a valid JPEG image",
            QrisImageSignatureValidator.isSupportedImageBytes(bytes)
        )
        assertEquals(
            "ff9df22751e3cc5217739684f634a05de73ad49912a7c90695d47a3747a32c1f",
            QrisImageSignatureValidator.sha256Hex(bytes)
        )
    }

    @Test
    fun resolve_defaultsToBundledAuthenticQrisAssetAndSurvivesOverwriteUpdate() {
        val internalDir = tempFolder.newFolder("files_v1")
        val store = InMemoryQrisMetadataStore()
        val bundledBytes = locateAppModuleRoot()
            .let { File(it, "src/main/assets/${QrisConfig.CANDIDATE_ASSET_PATHS.first()}") }
            .readBytes()

        val coreV1 = QrisStorageCore(
            internalStorageRootDir = internalDir,
            metadataStore = store,
            assetReader = { path -> if (path == QrisConfig.CANDIDATE_ASSET_PATHS.first()) bundledBytes else null }
        )
        val firstLoad = coreV1.resolve()
        assertTrue(firstLoad is QrisResolutionResult.Available)
        firstLoad as QrisResolutionResult.Available
        assertEquals(QrisSourceMode.BUNDLED_OFFICIAL, firstLoad.sourceMode)
        assertArrayEquals(bundledBytes, firstLoad.bytes)

        // Simulate overwrite APK update (same filesDir & prefs, new QrisStorageCore instance)
        val coreV2 = QrisStorageCore(
            internalStorageRootDir = internalDir,
            metadataStore = store,
            assetReader = { path -> if (path == QrisConfig.CANDIDATE_ASSET_PATHS.first()) bundledBytes else null }
        )
        val afterUpdate = coreV2.resolve()
        assertTrue(afterUpdate is QrisResolutionResult.Available)
        afterUpdate as QrisResolutionResult.Available
        assertEquals(QrisSourceMode.BUNDLED_OFFICIAL, afterUpdate.sourceMode)
        assertArrayEquals(bundledBytes, afterUpdate.bytes)
    }

    @Test
    fun attachCustomImage_persistsAcrossRestartAndOverwriteUpdate() {
        val internalDir = tempFolder.newFolder("files_custom")
        val store = InMemoryQrisMetadataStore()
        val customBytes = sampleJpegBytes("PAPSKY_CUSTOM_V1")

        val coreSession1 = QrisStorageCore(
            internalStorageRootDir = internalDir,
            metadataStore = store,
            assetReader = { null }
        )
        val attached = coreSession1.attachCustomImage(
            rawBytes = customBytes,
            sourceUriString = "content://com.android.providers.media.documents/document/image:42",
            suggestedFileName = "my_qris.jpeg",
            suggestedMimeType = "image/jpeg"
        )
        assertTrue(attached.isSuccess)
        val savedFile = attached.getOrThrow().internalFile
        assertNotNull(savedFile)
        assertTrue(savedFile!!.isFile)

        // Simulate full process restart / overwrite update
        val coreSession2 = QrisStorageCore(
            internalStorageRootDir = internalDir,
            metadataStore = store,
            assetReader = { sampleJpegBytes("BUNDLED_V2") }
        )
        val resolved = coreSession2.resolve()
        assertTrue(resolved is QrisResolutionResult.Available)
        resolved as QrisResolutionResult.Available
        assertEquals(QrisSourceMode.CUSTOM_LOCAL, resolved.sourceMode)
        assertFalse(resolved.recoveredFromSource)
        assertArrayEquals(customBytes, resolved.bytes)
    }

    @Test
    fun resolve_recoversBrokenInternalPathFromPersistedUriOrLegacyPath() {
        val internalDir = tempFolder.newFolder("files_recover")
        val legacySource = tempFolder.newFile("legacy_qris.jpg")
        val recoveredPayload = sampleJpegBytes("RECOVERED_FROM_LEGACY")
        legacySource.writeBytes(recoveredPayload)

        val store = InMemoryQrisMetadataStore(
            QrisStorageMetadata(
                mode = QrisSourceMode.CUSTOM_LOCAL,
                internalRelativePath = "qris/deleted_cache_copy.jpg",
                sourceUriString = "content://persisted/doc/qris",
                legacyFilePath = legacySource.absolutePath,
                fileName = "legacy_qris.jpg",
                mimeType = "image/jpeg",
                sha256 = "stale_sha",
                updatedAtEpochMs = 1000L
            )
        )

        val core = QrisStorageCore(
            internalStorageRootDir = internalDir,
            metadataStore = store,
            assetReader = { null },
            uriReader = { uri -> if (uri == "content://persisted/doc/qris") recoveredPayload else null }
        )
        val resolved = core.resolve()
        assertTrue(resolved is QrisResolutionResult.Available)
        resolved as QrisResolutionResult.Available
        assertTrue(resolved.recoveredFromSource)
        assertArrayEquals(recoveredPayload, resolved.bytes)
        assertNotNull(resolved.internalFile)
        assertTrue(resolved.internalFile!!.isFile)
        assertEquals(QrisImageSignatureValidator.sha256Hex(recoveredPayload), store.read()?.sha256)
    }

    @Test
    fun resolve_unavailableCustomImagePreservesMetadataWithoutDeletingAndAllowsExplicitOfficialFallback() {
        val internalDir = tempFolder.newFolder("files_missing")
        val originalMeta = QrisStorageMetadata(
            mode = QrisSourceMode.CUSTOM_LOCAL,
            internalRelativePath = "qris/missing_file.jpg",
            sourceUriString = "content://revoked/doc/99",
            legacyFilePath = "/nonexistent/legacy/qris.jpg",
            fileName = "missing_file.jpg",
            mimeType = "image/jpeg",
            sha256 = "abc123",
            updatedAtEpochMs = 12345L
        )
        val store = InMemoryQrisMetadataStore(originalMeta)
        val bundledOfficial = sampleJpegBytes("OFFICIAL_BUNDLED")

        val core = QrisStorageCore(
            internalStorageRootDir = internalDir,
            metadataStore = store,
            assetReader = { bundledOfficial },
            uriReader = { null }
        )

        val unresolved = core.resolve()
        assertTrue(unresolved is QrisResolutionResult.Unavailable)
        unresolved as QrisResolutionResult.Unavailable
        assertEquals(QrisMissingReason.CUSTOM_FILE_UNREACHABLE, unresolved.reason)
        // Crucial invariant: user metadata is never silently wiped when file access fails
        assertEquals(originalMeta, store.read())

        // Invalid/corrupted attach attempt must fail cleanly without touching preserved metadata
        val badAttempt = core.attachCustomImage(
            rawBytes = "not an image".toByteArray(),
            sourceUriString = "content://bad/file",
            suggestedFileName = "broken.txt"
        )
        assertTrue(badAttempt.isFailure)
        assertEquals(originalMeta, store.read())

        // Explicit user fallback switches back to official bundled QRIS
        val fallback = core.switchToOfficialBundled()
        assertTrue(fallback is QrisResolutionResult.Available)
        fallback as QrisResolutionResult.Available
        assertEquals(QrisSourceMode.BUNDLED_OFFICIAL, fallback.sourceMode)
        assertArrayEquals(bundledOfficial, fallback.bytes)
        assertNull(store.read()?.internalRelativePath)
    }
}
