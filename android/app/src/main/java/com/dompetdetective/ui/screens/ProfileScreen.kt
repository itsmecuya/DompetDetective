package com.dompetdetective.ui.screens

import android.Manifest
import android.content.pm.PackageManager
import android.os.Build
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.FindInPage
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.core.content.ContextCompat
import com.dompetdetective.R
import com.dompetdetective.data.local.ExperienceMode
import com.dompetdetective.domain.FinanceMath
import com.dompetdetective.i18n.LocaleManager
import com.dompetdetective.i18n.SupportedAppLanguage
import com.dompetdetective.ui.theme.AmberClue
import com.dompetdetective.ui.theme.NavyDeep
import com.dompetdetective.ui.theme.NeonGreen
import com.dompetdetective.ui.viewmodel.DompetUiState
import java.util.Locale

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun ProfileScreen(
    uiState: DompetUiState,
    onSelectManualLanguage: (SupportedAppLanguage) -> Unit,
    onReturnAutoLanguage: () -> Unit,
    onSetMode: (ExperienceMode) -> Unit,
    onSaveNickname: (String) -> Unit,
    onToggleTheme: () -> Unit,
    onTogglePrivacyMask: () -> Unit,
    onSetRemindersEnabled: (Boolean) -> Unit,
    onSetReminderHour: (Int) -> Unit,
    onRunReminderCheckNow: () -> Unit,
    onNotifyMessage: (String) -> Unit,
    onSetAppLockPin: (String) -> Boolean,
    onDisableAppLock: () -> Unit,
    onClearDemoData: () -> Unit,
    onWipeAllData: () -> Unit,
    onExportJsonBackup: () -> Unit,
    onRestoreJsonBackup: () -> Unit,
    onRollbackLastRestore: () -> Unit,
    onExportCsvReport: () -> Unit,
    onOpenAbout: () -> Unit,
    onOpenSupport: () -> Unit,
    onOpenQrisDialog: () -> Unit
) {
    val context = LocalContext.current
    val locale = Locale.forLanguageTag(uiState.activeLanguage.languageTag)
    val defaultNickname = stringResource(R.string.default_detective_nickname)
    var nicknameInput by remember(uiState.prefs.nickname, defaultNickname) {
        mutableStateOf(if (uiState.prefs.nickname == "Detective") defaultNickname else uiState.prefs.nickname)
    }
    var confirmWipeOpen by remember { mutableStateOf(false) }

    val notificationPermissionLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestPermission()
    ) { granted ->
        if (granted) {
            onSetRemindersEnabled(true)
            onNotifyMessage(context.getString(R.string.reminders_enabled_notice))
        } else {
            onSetRemindersEnabled(false)
            onNotifyMessage(context.getString(R.string.reminders_permission_denied_notice))
        }
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        // Language & Region Card
        item {
            Card(shape = RoundedCornerShape(20.dp)) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Text(
                        text = stringResource(R.string.profile_language_section_title),
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Bold
                    )
                    Text(
                        text = stringResource(R.string.profile_language_section_sub),
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    val isAuto = uiState.prefs.languagePreference == LocaleManager.PREF_AUTO
                    val sourceLabel = stringResource(
                        if (isAuto) R.string.profile_language_auto_source else R.string.profile_language_manual_source
                    )
                    Text(
                        text = stringResource(
                            R.string.profile_language_current_indicator,
                            uiState.activeLanguage.nativeName,
                            sourceLabel
                        ),
                        style = MaterialTheme.typography.labelMedium,
                        color = NeonGreen,
                        fontWeight = FontWeight.SemiBold
                    )
                    FlowRow(
                        horizontalArrangement = Arrangement.spacedBy(6.dp),
                        verticalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        FilterChip(
                            selected = uiState.prefs.languagePreference == LocaleManager.PREF_AUTO,
                            onClick = onReturnAutoLanguage,
                            label = { Text(stringResource(R.string.profile_language_auto_source)) }
                        )
                        SupportedAppLanguage.entries.forEach { lang ->
                            FilterChip(
                                selected = uiState.prefs.languagePreference != LocaleManager.PREF_AUTO &&
                                    uiState.activeLanguage == lang,
                                onClick = { onSelectManualLanguage(lang) },
                                label = { Text(lang.nativeName) }
                            )
                        }
                    }
                }
            }
        }

        // Local Detective Profile & Dark Mode
        item {
            Card(shape = RoundedCornerShape(20.dp)) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Text(
                        text = stringResource(R.string.profile_title),
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Bold
                    )
                    Text(
                        text = stringResource(R.string.profile_subtitle),
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    OutlinedTextField(
                        value = nicknameInput,
                        onValueChange = { nicknameInput = it.take(32) },
                        label = { Text(stringResource(R.string.profile_nickname_label)) },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    Button(
                        onClick = { onSaveNickname(nicknameInput) },
                        colors = ButtonDefaults.buttonColors(containerColor = NeonGreen)
                    ) {
                        Text(stringResource(R.string.profile_save_profile_btn))
                    }

                    Text(
                        text = stringResource(R.string.profile_mode_label),
                        style = MaterialTheme.typography.labelLarge,
                        fontWeight = FontWeight.Bold
                    )
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        listOf(
                            ExperienceMode.JUNIOR to R.string.modes_junior_short_title,
                            ExperienceMode.TEEN to R.string.modes_teen_short_title,
                            ExperienceMode.PRO to R.string.modes_pro_short_title
                        ).forEach { (m, labelRes) ->
                            FilterChip(
                                selected = uiState.prefs.mode == m,
                                onClick = { onSetMode(m) },
                                label = { Text(stringResource(labelRes)) }
                            )
                        }
                    }

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = stringResource(
                                if (uiState.prefs.darkTheme) R.string.profile_dark_mode_btn else R.string.profile_light_mode_btn
                            ),
                            fontWeight = FontWeight.SemiBold
                        )
                        Switch(
                            checked = uiState.prefs.darkTheme,
                            onCheckedChange = { onToggleTheme() }
                        )
                    }
                }
            }
        }

        // Money Wrapped Summary & Privacy-Safe CSV Export
        item {
            Card(shape = RoundedCornerShape(20.dp)) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Text(
                        text = stringResource(R.string.profile_money_wrapped_title),
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Bold
                    )
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        Text(stringResource(R.string.profile_monthly_income))
                        Text(FinanceMath.formatIdr(uiState.monthSummary.incomeIdr, locale, masked = uiState.prefs.privacyMaskEnabled), color = NeonGreen, fontWeight = FontWeight.Bold)
                    }
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        Text(stringResource(R.string.profile_monthly_spending))
                        Text(FinanceMath.formatIdr(uiState.monthSummary.expenseIdr, locale, masked = uiState.prefs.privacyMaskEnabled), color = AmberClue, fontWeight = FontWeight.Bold)
                    }
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        Text(stringResource(R.string.profile_saved_in_goals))
                        Text(
                            FinanceMath.formatIdr(uiState.goals.sumOf { it.currentAmountIdr }, locale, masked = uiState.prefs.privacyMaskEnabled),
                            fontWeight = FontWeight.Bold
                        )
                    }
                    OutlinedButton(onClick = onExportCsvReport) {
                        Text(stringResource(R.string.profile_export_csv_btn))
                    }
                }
            }
        }

        // Offline JSON Backup & Restore (SHA-256 Verified)
        item {
            Card(shape = RoundedCornerShape(20.dp)) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Text(
                        text = stringResource(R.string.profile_backup_title),
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Bold
                    )
                    Text(
                        text = stringResource(R.string.profile_backup_desc),
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    if (uiState.prefs.lastBackupIso.isNotBlank()) {
                        Text(
                            text = stringResource(R.string.profile_last_backup_label, uiState.prefs.lastBackupIso.take(16)),
                            style = MaterialTheme.typography.labelSmall,
                            color = NeonGreen
                        )
                    }
                    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Button(
                            onClick = onExportJsonBackup,
                            colors = ButtonDefaults.buttonColors(containerColor = NavyDeep)
                        ) {
                            Text(stringResource(R.string.profile_export_json_btn))
                        }
                        OutlinedButton(onClick = onRestoreJsonBackup) {
                            Text(stringResource(R.string.profile_restore_json_btn))
                        }
                        if (uiState.hasPreRestoreSnapshot) {
                            OutlinedButton(onClick = onRollbackLastRestore) {
                                Text(stringResource(R.string.profile_backup_rollback_btn))
                            }
                        }
                    }
                }
            }
        }

        // App Lock & Privacy Mask Card
        item {
            var pinDraft by remember { mutableStateOf("") }
            Card(shape = RoundedCornerShape(20.dp)) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Text(
                        text = stringResource(R.string.profile_security_lock_title),
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Bold
                    )
                    Text(
                        text = stringResource(R.string.profile_security_lock_desc),
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = stringResource(R.string.privacy_mask_hide),
                            fontWeight = FontWeight.SemiBold
                        )
                        Switch(
                            checked = uiState.prefs.privacyMaskEnabled,
                            onCheckedChange = { onTogglePrivacyMask() }
                        )
                    }
                    if (uiState.prefs.hasAppLockPin) {
                        OutlinedButton(onClick = onDisableAppLock) {
                            Text(
                                text = stringResource(R.string.profile_disable_pin_btn),
                                color = MaterialTheme.colorScheme.error
                            )
                        }
                    } else {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            OutlinedTextField(
                                value = pinDraft,
                                onValueChange = { pinDraft = it.filter(Char::isDigit).take(6) },
                                label = { Text(stringResource(R.string.profile_pin_placeholder)) },
                                singleLine = true,
                                visualTransformation = androidx.compose.ui.text.input.PasswordVisualTransformation(),
                                keyboardOptions = androidx.compose.foundation.text.KeyboardOptions(
                                    keyboardType = androidx.compose.ui.text.input.KeyboardType.NumberPassword
                                ),
                                modifier = Modifier.weight(1f)
                            )
                            Button(
                                enabled = pinDraft.length in 4..6,
                                colors = ButtonDefaults.buttonColors(containerColor = NavyDeep),
                                onClick = {
                                    if (onSetAppLockPin(pinDraft)) {
                                        pinDraft = ""
                                    }
                                }
                            ) {
                                Text(stringResource(R.string.profile_set_pin_btn))
                            }
                        }
                    }
                }
            }
        }

        // Offline Smart Reminders Card (WorkManager)
        item {
            Card(shape = RoundedCornerShape(20.dp)) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Text(
                        text = stringResource(R.string.reminders_profile_title),
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Bold
                    )
                    Text(
                        text = stringResource(R.string.reminders_profile_desc),
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = stringResource(R.string.reminders_toggle_label),
                            fontWeight = FontWeight.SemiBold,
                            modifier = Modifier.weight(1f)
                        )
                        Switch(
                            checked = uiState.prefs.remindersEnabled,
                            onCheckedChange = { wantEnable ->
                                if (!wantEnable) {
                                    onSetRemindersEnabled(false)
                                } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
                                    ContextCompat.checkSelfPermission(
                                        context,
                                        Manifest.permission.POST_NOTIFICATIONS
                                    ) != PackageManager.PERMISSION_GRANTED
                                ) {
                                    notificationPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
                                } else {
                                    onSetRemindersEnabled(true)
                                    onNotifyMessage(context.getString(R.string.reminders_enabled_notice))
                                }
                            }
                        )
                    }
                    if (uiState.prefs.remindersEnabled) {
                        Text(
                            text = stringResource(R.string.reminders_hour_label),
                            style = MaterialTheme.typography.labelMedium,
                            fontWeight = FontWeight.SemiBold
                        )
                        FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                            listOf(9, 12, 19, 21).forEach { hr ->
                                FilterChip(
                                    selected = uiState.prefs.reminderHour == hr,
                                    onClick = { onSetReminderHour(hr) },
                                    label = { Text("%02d:00".format(hr)) }
                                )
                            }
                        }
                        OutlinedButton(
                            onClick = {
                                onRunReminderCheckNow()
                                onNotifyMessage(context.getString(R.string.reminders_check_dispatched))
                            }
                        ) {
                            Text(stringResource(R.string.reminders_check_now_btn))
                        }
                    }
                }
            }
        }

        // Privacy Controls & Local Data Safety
        item {
            Card(shape = RoundedCornerShape(20.dp)) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Text(
                        text = stringResource(R.string.profile_privacy_title),
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Bold
                    )
                    Text(
                        text = stringResource(R.string.profile_privacy_desc),
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedButton(onClick = onClearDemoData) {
                            Text(stringResource(R.string.profile_remove_demo_btn))
                        }
                        OutlinedButton(onClick = { confirmWipeOpen = true }) {
                            Text(
                                text = stringResource(R.string.profile_delete_all_btn),
                                color = MaterialTheme.colorScheme.error
                            )
                        }
                    }
                }
            }
        }

        // Detective-themed About Card
        item {
            Card(shape = RoundedCornerShape(20.dp)) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Row(
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Icon(
                            imageVector = Icons.Filled.FindInPage,
                            contentDescription = null,
                            tint = AmberClue
                        )
                        Column {
                            Text(
                                text = stringResource(R.string.about_entry_title),
                                style = MaterialTheme.typography.titleMedium,
                                fontWeight = FontWeight.Bold
                            )
                            Text(
                                text = stringResource(R.string.about_entry_sub),
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                    }
                    Button(
                        onClick = onOpenAbout,
                        colors = ButtonDefaults.buttonColors(containerColor = NavyDeep)
                    ) {
                        Text(stringResource(R.string.about_open_about_btn))
                    }
                }
            }
        }

        // Voluntary Support Development Card
        item {
            Card(shape = RoundedCornerShape(20.dp)) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Row(
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Icon(
                            imageVector = Icons.Filled.Favorite,
                            contentDescription = null,
                            tint = NeonGreen
                        )
                        Column {
                            Text(
                                text = stringResource(R.string.support_entry_title),
                                style = MaterialTheme.typography.titleMedium,
                                fontWeight = FontWeight.Bold
                            )
                            Text(
                                text = stringResource(R.string.support_entry_sub),
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedButton(onClick = onOpenSupport) {
                            Text(stringResource(R.string.support_open_support_btn))
                        }
                        Button(
                            onClick = onOpenQrisDialog,
                            colors = ButtonDefaults.buttonColors(containerColor = NeonGreen)
                        ) {
                            Text(stringResource(R.string.support_support_via_qris_btn))
                        }
                    }
                }
            }
        }
    }

    if (confirmWipeOpen) {
        AlertDialog(
            onDismissRequest = { confirmWipeOpen = false },
            title = { Text(stringResource(R.string.profile_confirm_delete_all_btn)) },
            text = { Text(stringResource(R.string.profile_privacy_desc)) },
            confirmButton = {
                Button(
                    colors = ButtonDefaults.buttonColors(containerColor = MaterialTheme.colorScheme.error),
                    onClick = {
                        onWipeAllData()
                        confirmWipeOpen = false
                    }
                ) {
                    Text(stringResource(R.string.common_confirm))
                }
            },
            dismissButton = {
                TextButton(onClick = { confirmWipeOpen = false }) {
                    Text(stringResource(R.string.common_cancel))
                }
            }
        )
    }
}
