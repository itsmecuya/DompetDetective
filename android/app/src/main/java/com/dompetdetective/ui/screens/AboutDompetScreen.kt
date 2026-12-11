package com.dompetdetective.ui.screens

import android.app.Activity
import android.content.Context
import android.content.ContextWrapper
import android.content.Intent
import android.net.Uri
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.dompetdetective.R
import com.dompetdetective.founder.FounderIdentity
import com.dompetdetective.founder.QrisConfig
import com.dompetdetective.ui.components.FounderSocialChannelsSection
import com.dompetdetective.ui.theme.AmberClue
import com.dompetdetective.ui.theme.NavyDeep
import com.dompetdetective.ui.theme.NeonGreen
import com.dompetdetective.update.AndroidUpdateChecker
import com.dompetdetective.update.ApkDownloadController
import com.dompetdetective.update.ApkDownloadProgress
import com.dompetdetective.update.ReleaseMetadata
import com.dompetdetective.update.UpdateCheckStatus
import kotlinx.coroutines.launch

private tailrec fun Context.findActivity(): Activity? = when (this) {
    is Activity -> this
    is ContextWrapper -> baseContext.findActivity()
    else -> null
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun AboutDompetScreen(
    onBack: () -> Unit,
    onOpenSupportScreen: () -> Unit,
    onOpenQrisDialog: () -> Unit,
    sharedReleaseState: ReleaseMetadata? = null,
    onReleaseChecked: ((ReleaseMetadata, Boolean) -> Unit)? = null
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val downloadController = remember { ApkDownloadController() }

    var releaseState by remember { mutableStateOf(sharedReleaseState) }
    var checkingUpdates by remember { mutableStateOf(false) }
    var downloadProgress by remember { mutableStateOf<ApkDownloadProgress?>(null) }
    var downloadError by remember { mutableStateOf<String?>(null) }
    var showFounderPortalInfoDialog by remember { mutableStateOf(false) }

    LaunchedEffect(Unit) {
        val autoRes = AndroidUpdateChecker.checkLatestRelease(context, force = false)
        if (autoRes.status != UpdateCheckStatus.ERROR) {
            releaseState = autoRes
            onReleaseChecked?.invoke(autoRes, false)
        }
    }

    fun openExternalUrl(url: String) {
        val parsed = runCatching { Uri.parse(url) }.getOrNull() ?: return
        if (!parsed.scheme.equals("https", ignoreCase = true)) return
        val intent = Intent(Intent.ACTION_VIEW, parsed)
        val hostActivity = context.findActivity()
        if (hostActivity == null) {
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        runCatching {
            (hostActivity ?: context).startActivity(intent)
        }
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                TextButton(onClick = onBack) {
                    Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = null)
                    Text(stringResource(R.string.about_back_to_profile))
                }
                Text(
                    text = stringResource(R.string.about_page_title),
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.ExtraBold,
                    textAlign = TextAlign.End,
                    modifier = Modifier
                        .weight(1f)
                        .padding(start = 8.dp)
                )
            }
        }

        // Official Identity Card
        item {
            Card(
                colors = CardDefaults.cardColors(containerColor = NavyDeep),
                shape = RoundedCornerShape(22.dp)
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(18.dp),
                    verticalArrangement = Arrangement.spacedBy(14.dp)
                ) {
                    Row(
                        horizontalArrangement = Arrangement.spacedBy(14.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Image(
                            painter = painterResource(id = R.drawable.mascot_happy),
                            contentDescription = FounderIdentity.PRODUCT_NAME,
                            contentScale = ContentScale.Crop,
                            modifier = Modifier
                                .size(68.dp)
                                .clip(RoundedCornerShape(18.dp))
                        )
                        Column(
                            modifier = Modifier.weight(1f),
                            verticalArrangement = Arrangement.spacedBy(2.dp)
                        ) {
                            Text(
                                text = FounderIdentity.PRODUCT_NAME,
                                color = Color.White,
                                style = MaterialTheme.typography.titleLarge,
                                fontWeight = FontWeight.ExtraBold
                            )
                            Text(
                                text = stringResource(R.string.app_tagline),
                                color = Color(0xFF6EE7B7),
                                style = MaterialTheme.typography.bodyMedium,
                                fontWeight = FontWeight.SemiBold
                            )
                            Text(
                                text = "${stringResource(R.string.about_version_label)}: ${FounderIdentity.APP_VERSION} · ${stringResource(R.string.about_year_label)}: ${FounderIdentity.DEVELOPMENT_YEAR}",
                                color = Color.White.copy(alpha = 0.78f),
                                style = MaterialTheme.typography.bodySmall
                            )
                            Text(
                                text = FounderIdentity.COPYRIGHT_NOTICE,
                                color = AmberClue,
                                style = MaterialTheme.typography.labelMedium,
                                fontWeight = FontWeight.Bold
                            )
                        }
                    }

                    HorizontalDivider(color = Color.White.copy(alpha = 0.12f))

                    // Vertical hierarchy stack for Founder, Brand, and Role
                    Column(
                        modifier = Modifier.fillMaxWidth(),
                        verticalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        // 1. Founder Name (Most prominent)
                        Surface(
                            shape = RoundedCornerShape(14.dp),
                            color = Color.White.copy(alpha = 0.09f),
                            border = BorderStroke(1.dp, Color(0xFF6EE7B7).copy(alpha = 0.35f)),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Column(
                                modifier = Modifier.padding(horizontal = 14.dp, vertical = 12.dp),
                                verticalArrangement = Arrangement.spacedBy(2.dp)
                            ) {
                                Text(
                                    text = stringResource(R.string.about_founder_label),
                                    color = Color.White.copy(alpha = 0.72f),
                                    style = MaterialTheme.typography.labelSmall,
                                    fontWeight = FontWeight.SemiBold
                                )
                                Text(
                                    text = FounderIdentity.FOUNDER_NAME,
                                    color = Color.White,
                                    style = MaterialTheme.typography.titleMedium,
                                    fontWeight = FontWeight.ExtraBold
                                )
                                Text(
                                    text = FounderIdentity.LOCATION,
                                    color = Color(0xFF6EE7B7),
                                    style = MaterialTheme.typography.bodySmall
                                )
                            }
                        }

                        // 2. Brand Identity
                        Surface(
                            shape = RoundedCornerShape(14.dp),
                            color = Color.White.copy(alpha = 0.06f),
                            border = BorderStroke(1.dp, Color.White.copy(alpha = 0.12f)),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Column(
                                modifier = Modifier.padding(horizontal = 14.dp, vertical = 10.dp),
                                verticalArrangement = Arrangement.spacedBy(2.dp)
                            ) {
                                Text(
                                    text = stringResource(R.string.about_brand_label),
                                    color = Color.White.copy(alpha = 0.70f),
                                    style = MaterialTheme.typography.labelSmall,
                                    fontWeight = FontWeight.SemiBold
                                )
                                Text(
                                    text = FounderIdentity.BRAND_HANDLE,
                                    color = Color(0xFF6EE7B7),
                                    style = MaterialTheme.typography.titleSmall,
                                    fontWeight = FontWeight.Bold
                                )
                            }
                        }

                        // 3. Role
                        Surface(
                            shape = RoundedCornerShape(14.dp),
                            color = Color.White.copy(alpha = 0.05f),
                            border = BorderStroke(1.dp, Color.White.copy(alpha = 0.10f)),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Column(
                                modifier = Modifier.padding(horizontal = 14.dp, vertical = 10.dp),
                                verticalArrangement = Arrangement.spacedBy(2.dp)
                            ) {
                                Text(
                                    text = stringResource(R.string.about_role_label),
                                    color = Color.White.copy(alpha = 0.70f),
                                    style = MaterialTheme.typography.labelSmall,
                                    fontWeight = FontWeight.SemiBold
                                )
                                Text(
                                    text = stringResource(R.string.about_role_value),
                                    color = AmberClue,
                                    style = MaterialTheme.typography.bodyMedium,
                                    fontWeight = FontWeight.SemiBold
                                )
                            }
                        }
                    }

                    HorizontalDivider(color = Color.White.copy(alpha = 0.12f))

                    // Official Founder Channels with recognizable brand icons + platform + handle
                    Text(
                        text = stringResource(R.string.about_official_channels_title),
                        color = Color.White.copy(alpha = 0.90f),
                        style = MaterialTheme.typography.labelLarge,
                        fontWeight = FontWeight.Bold
                    )
                    FounderSocialChannelsSection(onOpenUrl = ::openExternalUrl)
                }
            }
        }

        // App Updates (GitHub Releases + Verified APK Installer)
        item {
            Card(shape = RoundedCornerShape(20.dp)) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Text(
                        text = stringResource(R.string.about_updates_title),
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Bold
                    )
                    Text(
                        text = stringResource(R.string.about_updates_sub),
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )

                    FlowRow(
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Button(
                            enabled = !checkingUpdates && downloadProgress == null,
                            onClick = {
                                scope.launch {
                                    checkingUpdates = true
                                    downloadError = null
                                    try {
                                        val res = AndroidUpdateChecker.checkLatestRelease(context, force = true)
                                        releaseState = res
                                        onReleaseChecked?.invoke(res, true)
                                    } finally {
                                        checkingUpdates = false
                                    }
                                }
                            }
                        ) {
                            Text(
                                if (checkingUpdates) stringResource(R.string.about_checking_updates)
                                else stringResource(R.string.about_check_updates_btn)
                            )
                        }

                        releaseState?.let { rel ->
                            OutlinedButton(onClick = { openExternalUrl(rel.releaseUrl) }) {
                                Text(stringResource(R.string.about_open_release_btn))
                            }
                        }
                    }

                    releaseState?.let { rel ->
                        val statusText = when (rel.status) {
                            UpdateCheckStatus.UPDATE_AVAILABLE -> stringResource(
                                R.string.about_update_available_status,
                                rel.latestVersion.orEmpty()
                            )
                            UpdateCheckStatus.UP_TO_DATE -> stringResource(
                                R.string.about_up_to_date_status,
                                rel.currentVersion
                            )
                            UpdateCheckStatus.NO_RELEASES -> stringResource(
                                R.string.about_no_release_status,
                                rel.currentVersion
                            )
                            UpdateCheckStatus.INCOMPATIBLE_SDK -> stringResource(
                                R.string.about_incompatible_sdk_status,
                                rel.latestVersion.orEmpty(),
                                rel.minSdk
                            )
                            UpdateCheckStatus.ERROR -> stringResource(R.string.about_update_error_status)
                        }
                        Text(
                            text = statusText,
                            style = MaterialTheme.typography.labelLarge,
                            fontWeight = FontWeight.Bold,
                            color = when (rel.status) {
                                UpdateCheckStatus.UPDATE_AVAILABLE -> AmberClue
                                UpdateCheckStatus.ERROR -> MaterialTheme.colorScheme.error
                                else -> NeonGreen
                            }
                        )

                        if (rel.status == UpdateCheckStatus.UPDATE_AVAILABLE && !rel.apkAssetUrl.isNullOrBlank()) {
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
                            } ?: run {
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
                                        scope.launch {
                                            downloadError = null
                                            downloadProgress = ApkDownloadProgress(0L, rel.apkSizeBytes ?: -1L, 0)
                                            val result = downloadController.downloadVerifiedApk(
                                                context = context,
                                                apkUrl = rel.apkAssetUrl,
                                                expectedSha256 = rel.expectedSha256,
                                                onProgress = { progress -> downloadProgress = progress }
                                            )
                                            downloadProgress = null
                                            result.onSuccess { verifiedFile ->
                                                AndroidUpdateChecker.launchSystemApkInstaller(context, verifiedFile)
                                            }.onFailure { err ->
                                                downloadError = err.message
                                            }
                                        }
                                    }
                                ) {
                                    Text(
                                        if (downloadError != null) stringResource(R.string.about_retry_download_btn)
                                        else stringResource(R.string.about_download_install_apk_btn)
                                    )
                                }
                            }
                        }

                        if (!downloadError.isNullOrBlank()) {
                            Text(
                                text = downloadError.orEmpty(),
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.error
                            )
                        }

                        if (rel.releaseNotes.isNotBlank()) {
                            Text(
                                text = rel.releaseNotes,
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                    }
                }
            }
        }

        // Voluntary Support Card
        item {
            Card(shape = RoundedCornerShape(20.dp)) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Text(
                        text = stringResource(R.string.support_entry_title),
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Bold
                    )
                    Text(
                        text = stringResource(R.string.support_body_paragraph3),
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    Text(
                        text = "${QrisConfig.RECIPIENT_NAME} · ${QrisConfig.OWNER_NAME} · ${QrisConfig.NMID}",
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.primary,
                        fontWeight = FontWeight.SemiBold
                    )
                    FlowRow(
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        OutlinedButton(onClick = onOpenSupportScreen) {
                            Text(stringResource(R.string.support_open_support_btn))
                        }
                        Button(
                            onClick = onOpenQrisDialog,
                            colors = ButtonDefaults.buttonColors(
                                containerColor = NeonGreen,
                                contentColor = Color.White
                            )
                        ) {
                            Text(stringResource(R.string.support_support_via_qris_btn))
                        }
                    }
                }
            }
        }

        // Founder Portal Informational Entry (Separate Web Service - Coming Soon)
        item {
            Card(shape = RoundedCornerShape(20.dp)) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Text(
                        text = stringResource(R.string.about_founder_portal_title),
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Bold
                    )
                    Text(
                        text = stringResource(R.string.about_founder_portal_status),
                        style = MaterialTheme.typography.labelMedium,
                        color = AmberClue,
                        fontWeight = FontWeight.SemiBold
                    )
                    Text(
                        text = stringResource(R.string.about_founder_portal_desc),
                        style = MaterialTheme.typography.bodySmall
                    )
                    OutlinedButton(onClick = { showFounderPortalInfoDialog = true }) {
                        Text(stringResource(R.string.about_founder_portal_btn))
                    }
                }
            }
        }
    }

    if (showFounderPortalInfoDialog) {
        AlertDialog(
            onDismissRequest = { showFounderPortalInfoDialog = false },
            title = {
                Text(
                    text = stringResource(R.string.about_founder_portal_dialog_title),
                    fontWeight = FontWeight.Bold
                )
            },
            text = {
                Text(
                    text = stringResource(R.string.about_founder_portal_dialog_body),
                    style = MaterialTheme.typography.bodySmall
                )
            },
            confirmButton = {
                TextButton(onClick = { showFounderPortalInfoDialog = false }) {
                    Text(stringResource(R.string.about_founder_portal_close))
                }
            }
        )
    }
}
