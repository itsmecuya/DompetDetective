package com.dompetdetective.ui.components

import android.app.Activity
import android.content.ContentValues
import android.content.Context
import android.content.ContextWrapper
import android.content.Intent
import android.graphics.BitmapFactory
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.gestures.detectTransformGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Download
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.Share
import androidx.compose.material.icons.filled.ZoomIn
import androidx.compose.material.icons.filled.ZoomOut
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import androidx.core.content.FileProvider
import com.dompetdetective.R
import com.dompetdetective.founder.QrisConfig
import com.dompetdetective.ui.theme.NavyDeep
import com.dompetdetective.ui.theme.NeonGreen
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.io.File
import java.io.IOException
import kotlin.math.roundToInt

private tailrec fun Context.findActivity(): Activity? = when (this) {
    is Activity -> this
    is ContextWrapper -> baseContext.findActivity()
    else -> null
}

private data class LoadedQrisAsset(
    val assetPath: String,
    val fileName: String,
    val mimeType: String,
    val bitmap: ImageBitmap
)

private fun loadAuthenticQrisAsset(context: Context): LoadedQrisAsset? {
    for (assetPath in QrisConfig.CANDIDATE_ASSET_PATHS) {
        val bitmap = runCatching {
            context.assets.open(assetPath).use { stream ->
                BitmapFactory.decodeStream(stream)?.asImageBitmap()
            }
        }.getOrNull()
        if (bitmap != null) {
            val fileName = assetPath.substringAfterLast('/').ifBlank { QrisConfig.EXPECTED_FILENAME }
            val mimeType = if (fileName.lowercase().endsWith(".png")) "image/png" else "image/jpeg"
            return LoadedQrisAsset(
                assetPath = assetPath,
                fileName = fileName,
                mimeType = mimeType,
                bitmap = bitmap
            )
        }
    }
    return null
}

private fun saveQrisToGalleryApi29Plus(context: Context, asset: LoadedQrisAsset) {
    val resolver = context.contentResolver
    val values = ContentValues().apply {
        put(MediaStore.MediaColumns.DISPLAY_NAME, asset.fileName)
        put(MediaStore.MediaColumns.MIME_TYPE, asset.mimeType)
        put(MediaStore.MediaColumns.RELATIVE_PATH, "${Environment.DIRECTORY_PICTURES}/DompetDetective")
        put(MediaStore.MediaColumns.IS_PENDING, 1)
    }
    val uri = resolver.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values)
        ?: throw IOException("MediaStore insert failed")
    try {
        resolver.openOutputStream(uri)?.use { out ->
            context.assets.open(asset.assetPath).use { input ->
                input.copyTo(out)
            }
        } ?: throw IOException("Unable to open output stream")
        val finalized = ContentValues().apply {
            put(MediaStore.MediaColumns.IS_PENDING, 0)
        }
        resolver.update(uri, finalized, null, null)
    } catch (t: Throwable) {
        resolver.delete(uri, null, null)
        throw t
    }
}

private fun prepareQrisShareIntent(context: Context, asset: LoadedQrisAsset): Intent {
    val cacheDir = File(context.cacheDir, "qris").apply { mkdirs() }
    val shareFile = File(cacheDir, asset.fileName)
    context.assets.open(asset.assetPath).use { input ->
        shareFile.outputStream().use { out ->
            input.copyTo(out)
        }
    }
    val uri = FileProvider.getUriForFile(
        context,
        "${context.packageName}.fileprovider",
        shareFile
    )
    val shareSummary = "${QrisConfig.METHOD} · ${QrisConfig.RECIPIENT_NAME} (${QrisConfig.OWNER_NAME}) · NMID ${QrisConfig.NMID}"
    return Intent(Intent.ACTION_SEND).apply {
        type = asset.mimeType
        putExtra(Intent.EXTRA_STREAM, uri)
        putExtra(Intent.EXTRA_TEXT, shareSummary)
        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
    }
}

/**
 * Full-screen adaptive viewer for the authentic official QRIS asset from APK assets without
 * modifying, cropping, or replacing the QRIS image, alongside PapSky / SURYA ALFARIZKY / NMID
 * details and working zoom, save, share, and close controls.
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun QrisViewerDialog(onDismiss: () -> Unit) {
    val context = LocalContext.current
    val configuration = LocalConfiguration.current
    val scope = rememberCoroutineScope()

    val qrisAsset = remember { loadAuthenticQrisAsset(context) }

    var zoomScale by remember { mutableFloatStateOf(1f) }
    var panOffset by remember { mutableStateOf(Offset.Zero) }
    var actionNotice by remember { mutableStateOf<String?>(null) }

    val legacySaveLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.CreateDocument(qrisAsset?.mimeType ?: "image/jpeg")
    ) { uri ->
        val asset = qrisAsset ?: return@rememberLauncherForActivityResult
        if (uri == null) return@rememberLauncherForActivityResult
        scope.launch {
            runCatching {
                withContext(Dispatchers.IO) {
                    context.contentResolver.openOutputStream(uri)?.use { out ->
                        context.assets.open(asset.assetPath).use { input ->
                            input.copyTo(out)
                        }
                    } ?: throw IOException("Unable to open output stream")
                }
            }.onSuccess {
                actionNotice = context.getString(R.string.support_qris_saved_notice)
            }.onFailure { err ->
                actionNotice = context.getString(
                    R.string.notice_export_failed,
                    err.message ?: context.getString(R.string.notice_unknown_error)
                )
            }
        }
    }

    fun updateZoom(newScale: Float) {
        val clamped = newScale.coerceIn(1f, 3.5f)
        zoomScale = clamped
        if (clamped <= 1.01f) {
            zoomScale = 1f
            panOffset = Offset.Zero
        }
    }

    fun handleSave() {
        val asset = qrisAsset ?: return
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            scope.launch {
                runCatching {
                    withContext(Dispatchers.IO) {
                        saveQrisToGalleryApi29Plus(context, asset)
                    }
                }.onSuccess {
                    actionNotice = context.getString(R.string.support_qris_saved_notice)
                }.onFailure { err ->
                    actionNotice = context.getString(
                        R.string.notice_export_failed,
                        err.message ?: context.getString(R.string.notice_unknown_error)
                    )
                }
            }
        } else {
            legacySaveLauncher.launch(asset.fileName)
        }
    }

    fun handleShare() {
        val asset = qrisAsset ?: return
        scope.launch {
            runCatching {
                withContext(Dispatchers.IO) {
                    prepareQrisShareIntent(context, asset)
                }
            }.onSuccess { shareIntent ->
                val chooser = Intent.createChooser(
                    shareIntent,
                    context.getString(R.string.support_qris_share_btn)
                )
                val hostActivity = context.findActivity()
                if (hostActivity == null) {
                    chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                runCatching {
                    (hostActivity ?: context).startActivity(chooser)
                    actionNotice = context.getString(R.string.support_qris_share_copied_notice)
                }.onFailure { err ->
                    actionNotice = context.getString(
                        R.string.notice_export_failed,
                        err.message ?: context.getString(R.string.notice_unknown_error)
                    )
                }
            }.onFailure { err ->
                actionNotice = context.getString(
                    R.string.notice_export_failed,
                    err.message ?: context.getString(R.string.notice_unknown_error)
                )
            }
        }
    }

    val isCompactLandscape = configuration.screenWidthDp > configuration.screenHeightDp &&
        configuration.screenHeightDp < 540

    Dialog(
        onDismissRequest = onDismiss,
        properties = DialogProperties(
            usePlatformDefaultWidth = false,
            decorFitsSystemWindows = false
        )
    ) {
        Surface(
            modifier = Modifier.fillMaxSize(),
            color = MaterialTheme.colorScheme.background
        ) {
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .windowInsetsPadding(WindowInsets.safeDrawing)
                    .padding(horizontal = 16.dp, vertical = 10.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                // Header bar
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = stringResource(R.string.support_qris_modal_title),
                        style = MaterialTheme.typography.titleLarge,
                        fontWeight = FontWeight.ExtraBold,
                        modifier = Modifier.weight(1f)
                    )
                    IconButton(onClick = onDismiss) {
                        Icon(
                            imageVector = Icons.Filled.Close,
                            contentDescription = stringResource(R.string.support_qris_close_btn)
                        )
                    }
                }

                if (isCompactLandscape) {
                    Row(
                        modifier = Modifier
                            .weight(1f)
                            .fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(14.dp)
                    ) {
                        QrisImageStage(
                            qrisAsset = qrisAsset,
                            zoomScale = zoomScale,
                            panOffset = panOffset,
                            onDoubleTapZoom = {
                                if (zoomScale > 1.05f) {
                                    zoomScale = 1f
                                    panOffset = Offset.Zero
                                } else {
                                    zoomScale = 2f
                                }
                            },
                            onGestureTransform = { zoomChange, panChange, maxWidthPx, maxHeightPx ->
                                val nextScale = (zoomScale * zoomChange).coerceIn(1f, 3.5f)
                                zoomScale = nextScale
                                if (nextScale <= 1.01f) {
                                    zoomScale = 1f
                                    panOffset = Offset.Zero
                                } else {
                                    val maxX = ((maxWidthPx * (nextScale - 1f)) / 2f).coerceAtLeast(0f)
                                    val maxY = ((maxHeightPx * (nextScale - 1f)) / 2f).coerceAtLeast(0f)
                                    panOffset = Offset(
                                        x = (panOffset.x + panChange.x).coerceIn(-maxX, maxX),
                                        y = (panOffset.y + panChange.y).coerceIn(-maxY, maxY)
                                    )
                                }
                            },
                            modifier = Modifier
                                .weight(1.25f)
                                .fillMaxHeight()
                        )
                        Column(
                            modifier = Modifier
                                .weight(1f)
                                .fillMaxHeight()
                                .verticalScroll(rememberScrollState()),
                            verticalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            QrisRecipientBanner()
                            QrisControlsSection(
                                hasAsset = qrisAsset != null,
                                zoomScale = zoomScale,
                                hasOffset = panOffset != Offset.Zero,
                                actionNotice = actionNotice,
                                onZoomOut = { updateZoom(zoomScale - 0.35f) },
                                onResetZoom = {
                                    zoomScale = 1f
                                    panOffset = Offset.Zero
                                },
                                onZoomIn = { updateZoom(zoomScale + 0.35f) },
                                onSave = ::handleSave,
                                onShare = ::handleShare,
                                onDismiss = onDismiss
                            )
                        }
                    }
                } else {
                    QrisRecipientBanner()

                    QrisImageStage(
                        qrisAsset = qrisAsset,
                        zoomScale = zoomScale,
                        panOffset = panOffset,
                        onDoubleTapZoom = {
                            if (zoomScale > 1.05f) {
                                zoomScale = 1f
                                panOffset = Offset.Zero
                            } else {
                                zoomScale = 2f
                            }
                        },
                        onGestureTransform = { zoomChange, panChange, maxWidthPx, maxHeightPx ->
                            val nextScale = (zoomScale * zoomChange).coerceIn(1f, 3.5f)
                            zoomScale = nextScale
                            if (nextScale <= 1.01f) {
                                zoomScale = 1f
                                panOffset = Offset.Zero
                            } else {
                                val maxX = ((maxWidthPx * (nextScale - 1f)) / 2f).coerceAtLeast(0f)
                                val maxY = ((maxHeightPx * (nextScale - 1f)) / 2f).coerceAtLeast(0f)
                                panOffset = Offset(
                                    x = (panOffset.x + panChange.x).coerceIn(-maxX, maxX),
                                    y = (panOffset.y + panChange.y).coerceIn(-maxY, maxY)
                                )
                            }
                        },
                        modifier = Modifier
                            .weight(1f)
                            .fillMaxWidth()
                    )

                    QrisControlsSection(
                        hasAsset = qrisAsset != null,
                        zoomScale = zoomScale,
                        hasOffset = panOffset != Offset.Zero,
                        actionNotice = actionNotice,
                        onZoomOut = { updateZoom(zoomScale - 0.35f) },
                        onResetZoom = {
                            zoomScale = 1f
                            panOffset = Offset.Zero
                        },
                        onZoomIn = { updateZoom(zoomScale + 0.35f) },
                        onSave = ::handleSave,
                        onShare = ::handleShare,
                        onDismiss = onDismiss
                    )
                }
            }
        }
    }
}

@Composable
private fun QrisRecipientBanner() {
    Card(
        colors = CardDefaults.cardColors(containerColor = NavyDeep),
        shape = RoundedCornerShape(18.dp),
        modifier = Modifier.fillMaxWidth()
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 14.dp, vertical = 12.dp),
            verticalArrangement = Arrangement.spacedBy(4.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = stringResource(R.string.support_recipient_name_label),
                    style = MaterialTheme.typography.labelMedium,
                    color = Color.White.copy(alpha = 0.78f),
                    modifier = Modifier.padding(end = 12.dp)
                )
                Text(
                    text = QrisConfig.RECIPIENT_NAME,
                    style = MaterialTheme.typography.titleMedium,
                    color = Color(0xFF6EE7B7),
                    fontWeight = FontWeight.ExtraBold,
                    textAlign = TextAlign.End
                )
            }
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = stringResource(R.string.support_owner_label),
                    style = MaterialTheme.typography.labelSmall,
                    color = Color.White.copy(alpha = 0.72f),
                    modifier = Modifier.padding(end = 12.dp)
                )
                Text(
                    text = QrisConfig.OWNER_NAME,
                    style = MaterialTheme.typography.bodySmall,
                    color = Color.White,
                    fontWeight = FontWeight.Bold,
                    textAlign = TextAlign.End
                )
            }
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = "${stringResource(R.string.support_method_label)} · ${stringResource(R.string.support_nmid_label)}",
                    style = MaterialTheme.typography.labelSmall,
                    color = Color.White.copy(alpha = 0.72f),
                    modifier = Modifier.padding(end = 12.dp)
                )
                Text(
                    text = "${QrisConfig.METHOD} · ${QrisConfig.NMID}",
                    style = MaterialTheme.typography.bodySmall,
                    color = Color.White.copy(alpha = 0.94f),
                    fontWeight = FontWeight.SemiBold,
                    textAlign = TextAlign.End
                )
            }
        }
    }
}

@Composable
private fun QrisImageStage(
    qrisAsset: LoadedQrisAsset?,
    zoomScale: Float,
    panOffset: Offset,
    onDoubleTapZoom: () -> Unit,
    onGestureTransform: (zoomChange: Float, panChange: Offset, maxWidthPx: Float, maxHeightPx: Float) -> Unit,
    modifier: Modifier = Modifier
) {
    if (qrisAsset != null) {
        Box(
            modifier = modifier
                .clip(RoundedCornerShape(20.dp))
                .background(Color.White)
                .border(
                    BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
                    RoundedCornerShape(20.dp)
                )
                .clipToBounds()
                .pointerInput(Unit) {
                    detectTapGestures(onDoubleTap = { onDoubleTapZoom() })
                }
                .pointerInput(Unit) {
                    detectTransformGestures { _, pan, zoom, _ ->
                        onGestureTransform(
                            zoom,
                            pan,
                            size.width.toFloat(),
                            size.height.toFloat()
                        )
                    }
                },
            contentAlignment = Alignment.Center
        ) {
            Image(
                bitmap = qrisAsset.bitmap,
                contentDescription = "${QrisConfig.METHOD} ${QrisConfig.RECIPIENT_NAME} ${QrisConfig.OWNER_NAME}",
                contentScale = ContentScale.Fit,
                modifier = Modifier
                    .fillMaxSize()
                    .padding(10.dp)
                    .graphicsLayer {
                        scaleX = zoomScale
                        scaleY = zoomScale
                        translationX = panOffset.x
                        translationY = panOffset.y
                    }
            )
        }
    } else {
        Column(
            modifier = modifier
                .background(
                    MaterialTheme.colorScheme.surfaceVariant,
                    RoundedCornerShape(20.dp)
                )
                .padding(20.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center
        ) {
            Text(
                text = stringResource(R.string.support_qris_missing_title),
                style = MaterialTheme.typography.titleMedium,
                fontWeight = FontWeight.Bold,
                textAlign = TextAlign.Center
            )
            Spacer(modifier = Modifier.height(6.dp))
            Text(
                text = stringResource(R.string.support_qris_missing_desc),
                style = MaterialTheme.typography.bodySmall,
                textAlign = TextAlign.Center
            )
            Spacer(modifier = Modifier.height(6.dp))
            Text(
                text = "assets/qris/${QrisConfig.EXPECTED_FILENAME}",
                style = MaterialTheme.typography.labelSmall,
                textAlign = TextAlign.Center
            )
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun QrisControlsSection(
    hasAsset: Boolean,
    zoomScale: Float,
    hasOffset: Boolean,
    actionNotice: String?,
    onZoomOut: () -> Unit,
    onResetZoom: () -> Unit,
    onZoomIn: () -> Unit,
    onSave: () -> Unit,
    onShare: () -> Unit,
    onDismiss: () -> Unit
) {
    Column(
        modifier = Modifier.fillMaxWidth(),
        verticalArrangement = Arrangement.spacedBy(8.dp)
    ) {
        if (!actionNotice.isNullOrBlank()) {
            Surface(
                color = NeonGreen.copy(alpha = 0.14f),
                shape = RoundedCornerShape(12.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                Text(
                    text = actionNotice,
                    color = MaterialTheme.colorScheme.primary,
                    style = MaterialTheme.typography.labelMedium,
                    fontWeight = FontWeight.SemiBold,
                    textAlign = TextAlign.Center,
                    modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp)
                )
            }
        }

        if (hasAsset) {
            FlowRow(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp, Alignment.CenterHorizontally),
                verticalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                OutlinedButton(
                    onClick = onZoomOut,
                    enabled = zoomScale > 1.02f,
                    contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp)
                ) {
                    Icon(Icons.Filled.ZoomOut, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(modifier = Modifier.width(4.dp))
                    Text(stringResource(R.string.support_qris_zoom_out))
                }
                OutlinedButton(
                    onClick = onResetZoom,
                    enabled = zoomScale > 1.02f || hasOffset,
                    contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp)
                ) {
                    Icon(Icons.Filled.Refresh, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(modifier = Modifier.width(4.dp))
                    Text("${stringResource(R.string.support_qris_reset_zoom)} (${(zoomScale * 100).roundToInt()}%)")
                }
                OutlinedButton(
                    onClick = onZoomIn,
                    enabled = zoomScale < 3.49f,
                    contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp)
                ) {
                    Icon(Icons.Filled.ZoomIn, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(modifier = Modifier.width(4.dp))
                    Text(stringResource(R.string.support_qris_zoom_in))
                }
            }
        }

        Text(
            text = stringResource(R.string.support_qris_manual_note),
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            textAlign = TextAlign.Center,
            modifier = Modifier.fillMaxWidth()
        )

        FlowRow(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(8.dp, Alignment.CenterHorizontally),
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            Button(
                onClick = onSave,
                enabled = hasAsset,
                colors = ButtonDefaults.buttonColors(
                    containerColor = NeonGreen,
                    contentColor = Color.White
                )
            ) {
                Icon(Icons.Filled.Download, contentDescription = null, modifier = Modifier.size(18.dp))
                Spacer(modifier = Modifier.width(6.dp))
                Text(stringResource(R.string.support_qris_save_btn))
            }
            OutlinedButton(
                onClick = onShare,
                enabled = hasAsset
            ) {
                Icon(Icons.Filled.Share, contentDescription = null, modifier = Modifier.size(18.dp))
                Spacer(modifier = Modifier.width(6.dp))
                Text(stringResource(R.string.support_qris_share_btn))
            }
            TextButton(onClick = onDismiss) {
                Text(stringResource(R.string.support_qris_close_btn))
            }
        }
    }
}
