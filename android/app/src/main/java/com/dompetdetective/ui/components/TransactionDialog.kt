package com.dompetdetective.ui.components

import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.DocumentScanner
import androidx.compose.material.icons.filled.PhotoCamera
import androidx.compose.material.icons.filled.PhotoLibrary
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import com.dompetdetective.R
import com.dompetdetective.data.local.CanonicalCategories
import com.dompetdetective.data.local.TransactionEntity
import com.dompetdetective.data.local.WalletAccountEntity
import com.dompetdetective.ocr.ReceiptScannerHelper
import com.dompetdetective.ui.theme.NeonGreen
import kotlinx.coroutines.launch
import java.io.File
import java.time.LocalDate

data class TransactionPrefillDraft(
    val type: String = "expense",
    val amountIdr: Long? = null,
    val categoryKey: String? = null,
    val note: String = "",
    val dateIso: String? = null,
    val isNeed: Boolean? = null,
    val fromCoolingVaultId: String? = null
)

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun TransactionDialog(
    initialType: String,
    editing: TransactionEntity?,
    wallets: List<WalletAccountEntity>,
    prefill: TransactionPrefillDraft? = null,
    onDismiss: () -> Unit,
    onSave: (
        id: String?,
        type: String,
        amountIdr: Long,
        categoryKey: String,
        note: String,
        dateIso: String,
        isNeed: Boolean?,
        walletId: String
    ) -> Unit
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()

    var txType by remember(editing, initialType, prefill) {
        mutableStateOf(
            editing?.type
                ?: prefill?.type?.takeIf { it == "income" || it == "expense" }
                ?: if (initialType == "income") "income" else "expense"
        )
    }
    var amountText by remember(editing, prefill) {
        mutableStateOf(
            editing?.amountIdr?.toString()
                ?: prefill?.amountIdr?.takeIf { it > 0L }?.toString()
                ?: ""
        )
    }
    var categoryKey by remember(editing, txType, prefill) {
        val list = if (txType == "income") CanonicalCategories.incomeCategories else CanonicalCategories.expenseCategories
        val candidate = editing?.categoryKey ?: prefill?.categoryKey
        mutableStateOf(
            if (candidate != null && list.contains(candidate)) candidate else list.first()
        )
    }
    var selectedWalletId by remember(editing, wallets) {
        val candidate = editing?.walletId ?: wallets.firstOrNull()?.id ?: TransactionEntity.DEFAULT_WALLET_ID
        mutableStateOf(if (wallets.any { it.id == candidate }) candidate else TransactionEntity.DEFAULT_WALLET_ID)
    }
    var dateIso by remember(editing, prefill) {
        mutableStateOf(editing?.dateIso ?: prefill?.dateIso ?: LocalDate.now().toString())
    }
    var isNeed by remember(editing, prefill) {
        mutableStateOf(editing?.isNeed ?: prefill?.isNeed ?: true)
    }
    var note by remember(editing, prefill) {
        mutableStateOf(editing?.note ?: prefill?.note.orEmpty())
    }
    var errorRes by remember { mutableStateOf<Int?>(null) }
    var scanningReceipt by remember { mutableStateOf(false) }
    var ocrStatusRes by remember { mutableStateOf<Int?>(null) }
    var pendingCaptureFile by remember { mutableStateOf<File?>(null) }

    fun applyReceiptUri(uri: android.net.Uri, tempFile: File? = null) {
        scanningReceipt = true
        ocrStatusRes = null
        scope.launch {
            val res = ReceiptScannerHelper.scanReceiptUri(context, uri)
            ReceiptScannerHelper.cleanupTempFile(tempFile)
            scanningReceipt = false
            res.onSuccess { draft ->
                txType = "expense"
                draft.amountIdr?.let { amountText = it.toString() }
                if (CanonicalCategories.expenseCategories.contains(draft.categoryKey)) {
                    categoryKey = draft.categoryKey
                }
                dateIso = draft.dateIso
                isNeed = draft.isNeed
                if (draft.merchantName.isNotBlank()) {
                    note = draft.merchantName.take(120)
                }
                errorRes = null
                ocrStatusRes = if (draft.amountIdr != null) {
                    R.string.ocr_scan_success
                } else {
                    R.string.ocr_scan_partial_amount_missing
                }
            }.onFailure {
                ocrStatusRes = R.string.ocr_scan_no_text
            }
        }
    }

    val pickPhotoLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.PickVisualMedia()
    ) { uri ->
        if (uri != null) {
            applyReceiptUri(uri)
        }
    }

    val takePhotoLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.TakePicture()
    ) { success ->
        val file = pendingCaptureFile
        pendingCaptureFile = null
        if (success && file != null && file.exists()) {
            val uri = androidx.core.content.FileProvider.getUriForFile(
                context,
                "${context.packageName}.fileprovider",
                file
            )
            applyReceiptUri(uri, tempFile = file)
        } else {
            ReceiptScannerHelper.cleanupTempFile(file)
        }
    }

    val categories = if (txType == "income") {
        CanonicalCategories.incomeCategories
    } else {
        CanonicalCategories.expenseCategories
    }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = {
            Text(
                text = stringResource(
                    if (editing != null) R.string.tx_modal_edit_title else R.string.tx_modal_add_title
                ),
                fontWeight = FontWeight.Bold
            )
        },
        text = {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                if (editing == null && txType == "expense") {
                    Card(
                        shape = RoundedCornerShape(14.dp),
                        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant)
                    ) {
                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(10.dp),
                            verticalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(6.dp)
                            ) {
                                Icon(
                                    imageVector = Icons.Filled.DocumentScanner,
                                    contentDescription = null,
                                    tint = NeonGreen,
                                    modifier = Modifier.size(18.dp)
                                )
                                Text(
                                    text = stringResource(R.string.ocr_section_title),
                                    style = MaterialTheme.typography.labelLarge,
                                    fontWeight = FontWeight.Bold
                                )
                            }
                            Text(
                                text = stringResource(R.string.ocr_section_desc),
                                style = MaterialTheme.typography.labelSmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                            if (scanningReceipt) {
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                                ) {
                                    CircularProgressIndicator(
                                        modifier = Modifier.size(16.dp),
                                        strokeWidth = 2.dp,
                                        color = NeonGreen
                                    )
                                    Text(
                                        text = stringResource(R.string.ocr_scanning_label),
                                        style = MaterialTheme.typography.labelMedium
                                    )
                                }
                            } else {
                                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    OutlinedButton(
                                        onClick = {
                                            runCatching {
                                                val (file, uri) = ReceiptScannerHelper.createTempCaptureUri(context)
                                                pendingCaptureFile = file
                                                takePhotoLauncher.launch(uri)
                                            }.onFailure {
                                                ReceiptScannerHelper.cleanupTempFile(pendingCaptureFile)
                                                pendingCaptureFile = null
                                                ocrStatusRes = R.string.ocr_camera_unavailable
                                            }
                                        },
                                        modifier = Modifier.weight(1f)
                                    ) {
                                        Icon(
                                            imageVector = Icons.Filled.PhotoCamera,
                                            contentDescription = null,
                                            modifier = Modifier.size(16.dp)
                                        )
                                        Text(
                                            text = " ${stringResource(R.string.ocr_camera_btn)}",
                                            style = MaterialTheme.typography.labelMedium
                                        )
                                    }
                                    OutlinedButton(
                                        onClick = {
                                            pickPhotoLauncher.launch(
                                                PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)
                                            )
                                        },
                                        modifier = Modifier.weight(1f)
                                    ) {
                                        Icon(
                                            imageVector = Icons.Filled.PhotoLibrary,
                                            contentDescription = null,
                                            modifier = Modifier.size(16.dp)
                                        )
                                        Text(
                                            text = " ${stringResource(R.string.ocr_gallery_btn)}",
                                            style = MaterialTheme.typography.labelMedium
                                        )
                                    }
                                }
                            }
                            ocrStatusRes?.let { resId ->
                                Text(
                                    text = stringResource(resId),
                                    style = MaterialTheme.typography.labelSmall,
                                    color = if (resId == R.string.ocr_scan_success) NeonGreen else MaterialTheme.colorScheme.onSurfaceVariant,
                                    fontWeight = FontWeight.SemiBold
                                )
                            }
                        }
                    }
                }

                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    FilterChip(
                        selected = txType == "expense",
                        onClick = {
                            txType = "expense"
                            categoryKey = CanonicalCategories.expenseCategories.first()
                        },
                        label = { Text(stringResource(R.string.tx_modal_expense_tab)) }
                    )
                    FilterChip(
                        selected = txType == "income",
                        onClick = {
                            txType = "income"
                            categoryKey = CanonicalCategories.incomeCategories.first()
                        },
                        label = { Text(stringResource(R.string.tx_modal_income_tab)) }
                    )
                }

                if (wallets.size > 1) {
                    val defaultWalletDisplayName = stringResource(R.string.wallet_default_name)
                    Text(
                        text = stringResource(R.string.wallet_select_label),
                        style = MaterialTheme.typography.labelMedium,
                        fontWeight = FontWeight.SemiBold
                    )
                    FlowRow(
                        horizontalArrangement = Arrangement.spacedBy(6.dp),
                        verticalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        wallets.forEach { wallet ->
                            val label = if (wallet.isDefault && (wallet.name == "Dompet Utama" || wallet.name == "Main Wallet")) {
                                defaultWalletDisplayName
                            } else {
                                wallet.name
                            }
                            FilterChip(
                                selected = selectedWalletId == wallet.id,
                                onClick = { selectedWalletId = wallet.id },
                                label = { Text(label) }
                            )
                        }
                    }
                }

                OutlinedTextField(
                    value = amountText,
                    onValueChange = { input ->
                        amountText = input.filter { it.isDigit() }.take(12)
                        errorRes = null
                    },
                    label = { Text(stringResource(R.string.tx_modal_amount_label)) },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )

                Text(
                    text = stringResource(R.string.tx_modal_category_label),
                    style = MaterialTheme.typography.labelMedium,
                    fontWeight = FontWeight.SemiBold
                )
                FlowRow(
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                    verticalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    categories.forEach { cat ->
                        FilterChip(
                            selected = categoryKey == cat,
                            onClick = { categoryKey = cat },
                            label = { Text(stringResource(CanonicalCategories.labelRes(cat))) }
                        )
                    }
                }

                OutlinedTextField(
                    value = dateIso,
                    onValueChange = {
                        dateIso = it.take(10)
                        errorRes = null
                    },
                    label = { Text(stringResource(R.string.tx_modal_date_label)) },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )

                if (txType == "expense") {
                    Text(
                        text = stringResource(R.string.tx_modal_need_want_prompt),
                        style = MaterialTheme.typography.labelMedium,
                        fontWeight = FontWeight.SemiBold
                    )
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        FilterChip(
                            selected = isNeed,
                            onClick = { isNeed = true },
                            label = { Text(stringResource(R.string.tx_modal_essential_need)) }
                        )
                        FilterChip(
                            selected = !isNeed,
                            onClick = { isNeed = false },
                            label = { Text(stringResource(R.string.tx_modal_fun_want)) }
                        )
                    }
                }

                OutlinedTextField(
                    value = note,
                    onValueChange = { note = it.take(120) },
                    label = { Text(stringResource(R.string.tx_modal_note_label)) },
                    placeholder = { Text(stringResource(R.string.tx_modal_note_placeholder)) },
                    modifier = Modifier.fillMaxWidth()
                )

                errorRes?.let { res ->
                    Text(
                        text = stringResource(res),
                        color = MaterialTheme.colorScheme.error,
                        style = MaterialTheme.typography.bodySmall,
                        modifier = Modifier.padding(top = 2.dp)
                    )
                }
            }
        },
        confirmButton = {
            Button(
                colors = ButtonDefaults.buttonColors(containerColor = NeonGreen),
                onClick = {
                    val parsedAmount = amountText.toLongOrNull() ?: 0L
                    if (parsedAmount <= 0L) {
                        errorRes = R.string.validation_invalid_amount
                        return@Button
                    }
                    val validDate = try {
                        LocalDate.parse(dateIso.trim())
                        true
                    } catch (_: Exception) {
                        false
                    }
                    if (!validDate) {
                        errorRes = R.string.validation_invalid_date
                        return@Button
                    }
                    onSave(
                        editing?.id,
                        txType,
                        parsedAmount,
                        categoryKey,
                        note.trim(),
                        dateIso.trim(),
                        if (txType == "expense") isNeed else null,
                        selectedWalletId
                    )
                }
            ) {
                Text(
                    stringResource(
                        if (editing != null) R.string.tx_modal_save_changes else R.string.tx_modal_save_transaction
                    )
                )
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) {
                Text(stringResource(R.string.common_cancel))
            }
        }
    )
}
