package com.dompetdetective.update

import android.content.Intent
import android.net.Uri
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.dompetdetective.R
import com.dompetdetective.ui.theme.NavyDeep
import com.dompetdetective.ui.theme.NeonGreen
import kotlinx.coroutines.launch

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun InAppUpdateBanner(
    release: ReleaseMetadata,
    onViewDetails: () -> Unit,
    onDismissLater: () -> Unit,
    modifier: Modifier = Modifier
) {
    val latest = release.latestVersion ?: return
    Surface(
        modifier = modifier
            .fillMaxWidth()
            .padding(horizontal = 16.dp, vertical = 8.dp),
        shape = RoundedCornerShape(18.dp),
        color = NavyDeep,
        border = BorderStroke(1.dp, NeonGreen.copy(alpha = 0.55f)),
        tonalElevation = 2.dp
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 14.dp, vertical = 12.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            Text(
                text = stringResource(R.string.update_banner_title, latest, release.currentVersion),
                color = Color.White,
                style = MaterialTheme.typography.titleSmall,
                fontWeight = FontWeight.ExtraBold
            )
            if (release.releaseName.isNotBlank()) {
                Text(
                    text = release.releaseName,
                    color = Color.White.copy(alpha = 0.78f),
                    style = MaterialTheme.typography.bodySmall
                )
            }
            FlowRow(
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                Button(
                    onClick = onViewDetails,
                    colors = ButtonDefaults.buttonColors(
                        containerColor = NeonGreen,
                        contentColor = Color.White
                    )
                ) {
                    Text(stringResource(R.string.update_view_details_btn))
                }
                OutlinedButton(
                    onClick = onDismissLater,
                    border = BorderStroke(1.dp, Color.White.copy(alpha = 0.35f)),
                    colors = ButtonDefaults.outlinedButtonColors(contentColor = Color.White)
                ) {
                    Text(stringResource(R.string.update_later_btn))
                }
            }
        }
    }
}

@Composable
fun ReleaseDetailDialog(
    release: ReleaseMetadata,
    onDismiss: () -> Unit,
    onSnoozeLater: () -> Unit
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val downloadController = remember { ApkDownloadController() }
    var downloadProgress by remember { mutableStateOf<ApkDownloadProgress?>(null) }
    var downloadError by remember { mutableStateOf<String?>(null) }

    val latest = release.latestVersion ?: return
    val hasTrustedApk =
        !release.apkAssetUrl.isNullOrBlank() && AndroidUpdateChecker.isTrustedGitHubApkUrl(release.apkAssetUrl)

    fun openExternalRelease() {
        val parsed = runCatching { Uri.parse(release.releaseUrl) }.getOrNull() ?: return
        if (!parsed.scheme.equals("https", ignoreCase = true)) return
        val intent = Intent(Intent.ACTION_VIEW, parsed).apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        runCatching { context.startActivity(intent) }
    }

    AlertDialog(
        onDismissRequest = {
            if (downloadProgress == null) onDismiss()
        },
        title = {
            Text(
                text = stringResource(R.string.update_detail_dialog_title, latest),
                fontWeight = FontWeight.Bold
            )
        },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text(
                    text = stringResource(
                        R.string.update_detail_version_compare,
                        release.currentVersion,
                        latest
                    ),
                    style = MaterialTheme.typography.labelLarge,
                    color = NeonGreen,
                    fontWeight = FontWeight.Bold
                )
                release.publishedAtIso?.take(10)?.let { pubDate ->
                    Text(
                        text = stringResource(R.string.update_detail_published, pubDate),
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
                release.expectedSha256?.let { sha ->
                    Text(
                        text = "SHA-256: ${sha.take(16)}…",
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
                if (release.releaseNotes.isNotBlank()) {
                    Text(
                        text = release.releaseNotes,
                        style = MaterialTheme.typography.bodySmall
                    )
                }
                downloadProgress?.let { prog ->
                    Text(
                        text = stringResource(R.string.about_downloading_apk_pct, prog.percent),
                        style = MaterialTheme.typography.bodySmall
                    )
                    LinearProgressIndicator(
                        progress = { (prog.percent / 100f).coerceIn(0f, 1f) },
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedButton(onClick = { downloadController.cancel() }) {
                        Text(stringResource(R.string.about_cancel_download_btn))
                    }
                }
                if (!downloadError.isNullOrBlank()) {
                    Text(
                        text = downloadError.orEmpty(),
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.error
                    )
                }
            }
        },
        confirmButton = {
            if (hasTrustedApk && downloadProgress == null) {
                Button(
                    colors = ButtonDefaults.buttonColors(
                        containerColor = NeonGreen,
                        contentColor = Color.White
                    ),
                    onClick = {
                        if (!AndroidUpdateChecker.canRequestPackageInstalls(context)) {
                            downloadError = context.getString(R.string.about_grant_install_permission)
                            AndroidUpdateChecker.openInstallPermissionSettings(context)
                            return@Button
                        }
                        val apkUrl = release.apkAssetUrl ?: return@Button
                        scope.launch {
                            downloadError = null
                            downloadProgress = ApkDownloadProgress(0L, release.apkSizeBytes ?: -1L, 0)
                            val res = downloadController.downloadVerifiedApk(
                                context = context,
                                apkUrl = apkUrl,
                                expectedSha256 = release.expectedSha256,
                                onProgress = { p -> downloadProgress = p }
                            )
                            downloadProgress = null
                            res.onSuccess { verifiedApk ->
                                AndroidUpdateChecker.launchSystemApkInstaller(context, verifiedApk)
                                onDismiss()
                            }.onFailure { err ->
                                downloadError = err.message
                            }
                        }
                    }
                ) {
                    Text(
                        if (downloadError != null) stringResource(R.string.about_retry_download_btn)
                        else stringResource(R.string.update_detail_download_btn)
                    )
                }
            } else if (downloadProgress == null) {
                Button(onClick = {
                    openExternalRelease()
                    onDismiss()
                }) {
                    Text(stringResource(R.string.about_open_release_btn))
                }
            }
        },
        dismissButton = {
            TextButton(
                enabled = downloadProgress == null,
                onClick = onSnoozeLater
            ) {
                Text(stringResource(R.string.update_later_btn))
            }
        }
    )
}
