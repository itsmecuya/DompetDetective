package com.dompetdetective.ui.components

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import com.dompetdetective.R
import com.dompetdetective.data.local.CanonicalCategories
import com.dompetdetective.data.local.TransactionEntity
import com.dompetdetective.data.local.WalletAccountEntity
import com.dompetdetective.ui.theme.NeonGreen
import java.time.LocalDate

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun TransactionDialog(
    initialType: String,
    editing: TransactionEntity?,
    wallets: List<WalletAccountEntity>,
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
    var txType by remember(editing, initialType) {
        mutableStateOf(editing?.type ?: if (initialType == "income") "income" else "expense")
    }
    var amountText by remember(editing) {
        mutableStateOf(editing?.amountIdr?.toString() ?: "")
    }
    var categoryKey by remember(editing, txType) {
        val list = if (txType == "income") CanonicalCategories.incomeCategories else CanonicalCategories.expenseCategories
        mutableStateOf(
            if (editing != null && list.contains(editing.categoryKey)) editing.categoryKey else list.first()
        )
    }
    var selectedWalletId by remember(editing, wallets) {
        val candidate = editing?.walletId ?: wallets.firstOrNull()?.id ?: TransactionEntity.DEFAULT_WALLET_ID
        mutableStateOf(if (wallets.any { it.id == candidate }) candidate else TransactionEntity.DEFAULT_WALLET_ID)
    }
    var dateIso by remember(editing) {
        mutableStateOf(editing?.dateIso ?: LocalDate.now().toString())
    }
    var isNeed by remember(editing) {
        mutableStateOf(editing?.isNeed ?: true)
    }
    var note by remember(editing) {
        mutableStateOf(editing?.note ?: "")
    }
    var errorRes by remember { mutableStateOf<Int?>(null) }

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
