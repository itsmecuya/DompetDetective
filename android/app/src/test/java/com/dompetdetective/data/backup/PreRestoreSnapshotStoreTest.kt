package com.dompetdetective.data.backup

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.nio.file.Files

class PreRestoreSnapshotStoreTest {

    @Test
    fun saveLoadAndClearSnapshotFile_worksCleanly() {
        val tempDir = Files.createTempDirectory("dd_snapshot_test").toFile()
        val file = tempDir.resolve("pre_restore_snapshot.json")

        assertFalse(PreRestoreSnapshotStore.hasSnapshotFile(file))
        assertNull(PreRestoreSnapshotStore.loadSnapshotFromFile(file))

        val payload = """{"format":"DOMPET_DETECTIVE_ANDROID","schemaVersion":1,"transactions":[]}"""
        PreRestoreSnapshotStore.saveSnapshotToFile(file, payload)

        assertTrue(PreRestoreSnapshotStore.hasSnapshotFile(file))
        assertEquals(payload, PreRestoreSnapshotStore.loadSnapshotFromFile(file))

        PreRestoreSnapshotStore.clearSnapshotFile(file)
        assertFalse(PreRestoreSnapshotStore.hasSnapshotFile(file))
        assertNull(PreRestoreSnapshotStore.loadSnapshotFromFile(file))

        tempDir.deleteRecursively()
    }
}
