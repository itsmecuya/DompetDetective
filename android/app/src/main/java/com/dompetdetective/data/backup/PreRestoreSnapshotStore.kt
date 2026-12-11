package com.dompetdetective.data.backup

import android.content.Context
import java.io.File

/**
 * File-backed pre-restore snapshot storage inside app-private filesDir.
 * Avoids Room schema modifications while guaranteeing single-tap rollback after any restore.
 */
object PreRestoreSnapshotStore {
    private const val SNAPSHOT_FILENAME = "pre_restore_snapshot.json"

    private fun snapshotFile(context: Context): File = File(context.filesDir, SNAPSHOT_FILENAME)

    fun hasSnapshot(context: Context): Boolean = hasSnapshotFile(snapshotFile(context))

    fun saveSnapshot(context: Context, snapshotJson: String) {
        saveSnapshotToFile(snapshotFile(context), snapshotJson)
    }

    fun loadSnapshot(context: Context): String? = loadSnapshotFromFile(snapshotFile(context))

    fun clearSnapshot(context: Context) {
        clearSnapshotFile(snapshotFile(context))
    }

    internal fun hasSnapshotFile(file: File): Boolean = file.exists() && file.length() > 0L

    internal fun saveSnapshotToFile(file: File, snapshotJson: String) {
        file.parentFile?.mkdirs()
        file.writeText(snapshotJson, Charsets.UTF_8)
    }

    internal fun loadSnapshotFromFile(file: File): String? {
        if (!file.exists()) return null
        val content = runCatching { file.readText(Charsets.UTF_8) }.getOrNull()
        return if (content.isNullOrBlank()) null else content
    }

    internal fun clearSnapshotFile(file: File) {
        if (file.exists()) {
            file.delete()
        }
    }
}
