package com.dompetdetective.ocr

import android.content.Context
import android.net.Uri
import androidx.core.content.FileProvider
import com.dompetdetective.domain.ParsedReceiptDraft
import com.dompetdetective.domain.ReceiptParser
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.latin.TextRecognizerOptions
import kotlinx.coroutines.suspendCancellableCoroutine
import java.io.File
import java.time.LocalDate
import kotlin.coroutines.resume

object ReceiptScannerHelper {

    /**
     * Creates an isolated app-cache URI for ActivityResultContracts.TakePicture without requiring
     * CAMERA permission in AndroidManifest.xml.
     */
    fun createTempCaptureUri(context: Context): Pair<File, Uri> {
        val ocrDir = File(context.cacheDir, "ocr").apply { mkdirs() }
        val file = File(ocrDir, "receipt_capture_${System.currentTimeMillis()}.jpg")
        val uri = FileProvider.getUriForFile(
            context,
            "${context.packageName}.fileprovider",
            file
        )
        return file to uri
    }

    fun cleanupTempFile(file: File?) {
        if (file != null && file.exists()) {
            runCatching { file.delete() }
        }
    }

    /**
     * Performs 100% offline on-device OCR via bundled ML Kit Latin TextRecognition.
     * Never uploads receipt images or extracts unrequested metadata.
     */
    suspend fun scanReceiptUri(
        context: Context,
        uri: Uri,
        today: LocalDate = LocalDate.now()
    ): Result<ParsedReceiptDraft> {
        return suspendCancellableCoroutine { continuation ->
            val imageResult = runCatching { InputImage.fromFilePath(context, uri) }
            val inputImage = imageResult.getOrElse { err ->
                if (continuation.isActive) {
                    continuation.resume(Result.failure(err))
                }
                return@suspendCancellableCoroutine
            }

            val recognizer = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS)
            continuation.invokeOnCancellation {
                runCatching { recognizer.close() }
            }

            recognizer.process(inputImage)
                .addOnSuccessListener { visionText ->
                    runCatching { recognizer.close() }
                    val raw = visionText.text.orEmpty()
                    if (raw.isBlank()) {
                        if (continuation.isActive) {
                            continuation.resume(Result.failure(IllegalStateException("empty_ocr_text")))
                        }
                    } else {
                        val draft = ReceiptParser.parse(raw, today)
                        if (continuation.isActive) {
                            continuation.resume(Result.success(draft))
                        }
                    }
                }
                .addOnFailureListener { err ->
                    runCatching { recognizer.close() }
                    if (continuation.isActive) {
                        continuation.resume(Result.failure(err))
                    }
                }
        }
    }
}
