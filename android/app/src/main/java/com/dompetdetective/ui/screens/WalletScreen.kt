package com.dompetdetective.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Tab
import androidx.compose.material3.TabRow
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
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
import com.dompetdetective.domain.FinanceMath
import com.dompetdetective.ui.theme.AmberClue
import com.dompetdetective.ui.theme.NeonGreen
import com.dompetdetective.ui.viewmodel.DompetUiState
import java.time.LocalDate
import java.util.Locale

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun WalletScreen(
    uiState: DompetUiState,
    onAddTransaction: (type: String) -> Unit,
    onEditTransaction: (TransactionEntity) -> Unit,
    onDeleteTransaction: (String) -> Unit,
    onCreateWallet: (name: String, initialBalanceIdr: Long) -> Unit,
    onDeleteWallet: (walletId: String) -> Unit,
    onTransferWallets: (fromWalletId: String, toWalletId: String, amountIdr: Long, note: String) -> Unit,
    onUpsertBudget: (categoryKey: String, limitAmountIdr: Long) -> Unit,
    onAddDebt: (kind: String, personName: String, amountIdr: Long, note: String, dueDateIso: String?) -> Unit,
    onToggleDebtSettled: (String) -> Unit,
    onDeleteDebt: (String) -> Unit
) {
    val context = LocalContext.current
    val locale = Locale.forLanguageTag(uiState.activeLanguage.languageTag)
    val defaultWalletDisplayName = stringResource(R.string.wallet_default_name)
    fun displayWalletName(wallet: WalletAccountEntity): String {
        return if (wallet.isDefault && (wallet.name == "Dompet Utama" || wallet.name == "Main Wallet")) {
            defaultWalletDisplayName
        } else {
            wallet.name
        }
    }

    var selectedTab by remember { mutableIntStateOf(0) }
    var period by remember { mutableStateOf("month") }
    var searchQuery by remember { mutableStateOf("") }
    var typeFilter by remember { mutableStateOf("all") }
    var selectedWalletFilter by remember { mutableStateOf<String?>(null) }
    var newWalletDialogOpen by remember { mutableStateOf(false) }
    var transferDialogOpen by remember { mutableStateOf(false) }

    val activePeriodTxs = remember(uiState.transactions, selectedWalletFilter) {
        if (selectedWalletFilter == null) uiState.transactions
        else uiState.transactions.filter { it.walletId == selectedWalletFilter }
    }
    val summary = FinanceMath.summarizePeriod(activePeriodTxs, period, LocalDate.now())
    val filteredTxs = activePeriodTxs.filter { tx ->
        val matchesType = when (typeFilter) {
            "income" -> tx.type == "income"
            "expense" -> tx.type == "expense"
            else -> true
        }
        val q = searchQuery.trim().lowercase(locale)
        val localizedCategory = context.getString(CanonicalCategories.labelRes(tx.categoryKey)).lowercase(locale)
        val matchesSearch = q.isEmpty() ||
            tx.note.lowercase(locale).contains(q) ||
            tx.categoryKey.lowercase(locale).contains(q) ||
            localizedCategory.contains(q) ||
            tx.dateIso.contains(q)
        matchesType && matchesSearch
    }

    Column(modifier = Modifier.fillMaxSize()) {
        // Header Summary
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 16.dp, vertical = 12.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            Text(
                text = stringResource(R.string.wallet_balance_label),
                style = MaterialTheme.typography.labelMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
            Text(
                text = FinanceMath.formatIdr(
                    if (selectedWalletFilter == null) uiState.totalBalanceIdr
                    else uiState.walletBalance(selectedWalletFilter!!),
                    locale,
                    masked = uiState.prefs.privacyMaskEnabled
                ),
                style = MaterialTheme.typography.headlineSmall,
                fontWeight = FontWeight.ExtraBold
            )
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Button(
                    onClick = { onAddTransaction("income") },
                    colors = ButtonDefaults.buttonColors(containerColor = NeonGreen),
                    modifier = Modifier.weight(1f)
                ) {
                    Text(stringResource(R.string.wallet_add_income))
                }
                Button(
                    onClick = { onAddTransaction("expense") },
                    colors = ButtonDefaults.buttonColors(containerColor = AmberClue),
                    modifier = Modifier.weight(1f)
                ) {
                    Text(stringResource(R.string.wallet_add_expense))
                }
            }
        }

        TabRow(selectedTabIndex = selectedTab) {
            Tab(
                selected = selectedTab == 0,
                onClick = { selectedTab = 0 },
                text = { Text(stringResource(R.string.wallet_tabs_transactions, filteredTxs.size.toString())) }
            )
            Tab(
                selected = selectedTab == 1,
                onClick = { selectedTab = 1 },
                text = { Text(stringResource(R.string.wallet_tabs_budgets)) }
            )
            Tab(
                selected = selectedTab == 2,
                onClick = { selectedTab = 2 },
                text = { Text(stringResource(R.string.wallet_tabs_debts, uiState.debts.size.toString())) }
            )
        }

        when (selectedTab) {
            0 -> {
                LazyColumn(
                    modifier = Modifier.fillMaxSize(),
                    contentPadding = PaddingValues(16.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    // Multi-Wallet Switcher & Transfers Section
                    item {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(
                                text = stringResource(R.string.wallet_accounts_title),
                                style = MaterialTheme.typography.titleSmall,
                                fontWeight = FontWeight.Bold
                            )
                            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                OutlinedButton(onClick = { newWalletDialogOpen = true }) {
                                    Text(stringResource(R.string.wallet_new_wallet_btn))
                                }
                                if (uiState.wallets.size >= 2) {
                                    OutlinedButton(onClick = { transferDialogOpen = true }) {
                                        Text(stringResource(R.string.wallet_transfer_btn))
                                    }
                                }
                            }
                        }

                        LazyRow(
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                            modifier = Modifier.padding(top = 8.dp)
                        ) {
                            item {
                                FilterChip(
                                    selected = selectedWalletFilter == null,
                                    onClick = { selectedWalletFilter = null },
                                    label = {
                                        Text("${stringResource(R.string.wallet_all_wallets)} (${FinanceMath.formatIdr(uiState.totalBalanceIdr, locale, masked = uiState.prefs.privacyMaskEnabled)})")
                                    }
                                )
                            }
                            items(uiState.wallets, key = { it.id }) { wallet ->
                                val bal = uiState.walletBalance(wallet.id)
                                Card(
                                    onClick = {
                                        selectedWalletFilter = if (selectedWalletFilter == wallet.id) null else wallet.id
                                    },
                                    colors = CardDefaults.cardColors(
                                        containerColor = if (selectedWalletFilter == wallet.id) {
                                            MaterialTheme.colorScheme.primaryContainer
                                        } else {
                                            MaterialTheme.colorScheme.surface
                                        }
                                    ),
                                    shape = RoundedCornerShape(14.dp),
                                    modifier = Modifier.widthIn(min = 148.dp)
                                ) {
                                    Column(
                                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 10.dp),
                                        verticalArrangement = Arrangement.spacedBy(2.dp)
                                    ) {
                                        Row(
                                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                                            verticalAlignment = Alignment.CenterVertically
                                        ) {
                                            Text(
                                                text = displayWalletName(wallet),
                                                fontWeight = FontWeight.Bold,
                                                style = MaterialTheme.typography.labelLarge
                                            )
                                            if (wallet.isDefault) {
                                                Text(
                                                    text = stringResource(R.string.wallet_default_badge),
                                                    style = MaterialTheme.typography.labelSmall,
                                                    color = NeonGreen
                                                )
                                            }
                                        }
                                        Text(
                                            text = FinanceMath.formatIdr(bal, locale, masked = uiState.prefs.privacyMaskEnabled),
                                            style = MaterialTheme.typography.bodyMedium,
                                            fontWeight = FontWeight.ExtraBold
                                        )
                                        if (!wallet.isDefault) {
                                            TextButton(
                                                onClick = {
                                                    if (selectedWalletFilter == wallet.id) {
                                                        selectedWalletFilter = null
                                                    }
                                                    onDeleteWallet(wallet.id)
                                                },
                                                contentPadding = PaddingValues(0.dp)
                                            ) {
                                                Text(
                                                    text = stringResource(R.string.common_delete),
                                                    style = MaterialTheme.typography.labelSmall,
                                                    color = MaterialTheme.colorScheme.error
                                                )
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }

                    if (uiState.transfers.isNotEmpty()) {
                        item {
                            Text(
                                text = stringResource(R.string.wallet_recent_transfers_title),
                                style = MaterialTheme.typography.labelLarge,
                                fontWeight = FontWeight.Bold,
                                modifier = Modifier.padding(top = 4.dp)
                            )
                        }
                        items(uiState.transfers.take(3), key = { "tr-${it.id}" }) { tr ->
                            val fromName = uiState.wallets.firstOrNull { it.id == tr.fromWalletId }
                                ?.let(::displayWalletName) ?: tr.fromWalletId
                            val toName = uiState.wallets.firstOrNull { it.id == tr.toWalletId }
                                ?.let(::displayWalletName) ?: tr.toWalletId
                            Card(shape = RoundedCornerShape(14.dp)) {
                                Row(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .padding(12.dp),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text("$fromName -> $toName", fontWeight = FontWeight.SemiBold)
                                        Text(
                                            text = tr.note.ifBlank { FinanceMath.formatDateLocalized(tr.dateIso, locale) },
                                            style = MaterialTheme.typography.bodySmall,
                                            color = MaterialTheme.colorScheme.onSurfaceVariant
                                        )
                                    }
                                    Text(
                                        text = FinanceMath.formatIdr(tr.amountIdr, locale, masked = uiState.prefs.privacyMaskEnabled),
                                        fontWeight = FontWeight.Bold
                                    )
                                }
                            }
                        }
                    }

                    item {
                        FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                            listOf(
                                "today" to R.string.wallet_periods_today,
                                "week" to R.string.wallet_periods_week,
                                "month" to R.string.wallet_periods_month,
                                "all" to R.string.wallet_periods_all
                            ).forEach { (key, res) ->
                                FilterChip(
                                    selected = period == key,
                                    onClick = { period = key },
                                    label = { Text(stringResource(res)) }
                                )
                            }
                        }
                        Text(
                            text = "${stringResource(R.string.wallet_income_label)} ${FinanceMath.formatIdr(summary.incomeIdr, locale, masked = uiState.prefs.privacyMaskEnabled)} · ${stringResource(R.string.wallet_expense_label)} ${FinanceMath.formatIdr(summary.expenseIdr, locale, masked = uiState.prefs.privacyMaskEnabled)}",
                            style = MaterialTheme.typography.bodySmall,
                            fontWeight = FontWeight.SemiBold,
                            modifier = Modifier.padding(top = 6.dp)
                        )
                    }

                    item {
                        OutlinedTextField(
                            value = searchQuery,
                            onValueChange = { searchQuery = it },
                            placeholder = { Text(stringResource(R.string.wallet_search_placeholder)) },
                            singleLine = true,
                            modifier = Modifier.fillMaxWidth()
                        )
                        Row(
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                            modifier = Modifier.padding(top = 6.dp)
                        ) {
                            FilterChip(
                                selected = typeFilter == "all",
                                onClick = { typeFilter = "all" },
                                label = { Text(stringResource(R.string.wallet_all_types)) }
                            )
                            FilterChip(
                                selected = typeFilter == "income",
                                onClick = { typeFilter = "income" },
                                label = { Text(stringResource(R.string.wallet_income_only)) }
                            )
                            FilterChip(
                                selected = typeFilter == "expense",
                                onClick = { typeFilter = "expense" },
                                label = { Text(stringResource(R.string.wallet_expenses_only)) }
                            )
                        }
                    }

                    if (filteredTxs.isEmpty()) {
                        item {
                            Text(
                                text = stringResource(R.string.wallet_no_tx_match),
                                style = MaterialTheme.typography.titleSmall,
                                fontWeight = FontWeight.Bold
                            )
                            Text(
                                text = stringResource(R.string.wallet_no_tx_match_hint),
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                    } else {
                        items(filteredTxs, key = { it.id }) { tx ->
                            val walletLabel = uiState.wallets.firstOrNull { it.id == tx.walletId }
                                ?.let(::displayWalletName)
                            Card(
                                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                                shape = RoundedCornerShape(16.dp)
                            ) {
                                Row(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .padding(12.dp),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(
                                            text = tx.note.ifBlank { stringResource(CanonicalCategories.labelRes(tx.categoryKey)) },
                                            fontWeight = FontWeight.Bold
                                        )
                                        Text(
                                            text = buildString {
                                                append(stringResource(CanonicalCategories.labelRes(tx.categoryKey)))
                                                append(" · ")
                                                append(FinanceMath.formatDateLocalized(tx.dateIso, locale))
                                                if (!walletLabel.isNullOrBlank() && uiState.wallets.size > 1) {
                                                    append(" · ")
                                                    append(walletLabel)
                                                }
                                            },
                                            style = MaterialTheme.typography.bodySmall,
                                            color = MaterialTheme.colorScheme.onSurfaceVariant
                                        )
                                        if (tx.isDemo) {
                                            Text(
                                                text = stringResource(R.string.common_sample_tag),
                                                style = MaterialTheme.typography.labelSmall,
                                                color = AmberClue
                                            )
                                        }
                                    }
                                    Column(horizontalAlignment = Alignment.End) {
                                        val prefix = if (tx.type == "income") "+" else "-"
                                        Text(
                                            text = if (uiState.prefs.privacyMaskEnabled) {
                                                FinanceMath.formatIdr(tx.amountIdr, locale, masked = true)
                                            } else {
                                                "$prefix${FinanceMath.formatIdr(tx.amountIdr, locale)}"
                                            },
                                            color = if (tx.type == "income") NeonGreen else AmberClue,
                                            fontWeight = FontWeight.ExtraBold
                                        )
                                        Row {
                                            TextButton(onClick = { onEditTransaction(tx) }) {
                                                Text(stringResource(R.string.common_edit))
                                            }
                                            TextButton(onClick = { onDeleteTransaction(tx.id) }) {
                                                Text(stringResource(R.string.common_delete))
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
            1 -> {
                var selectedBudgetCat by remember { mutableStateOf(CanonicalCategories.expenseCategories.first()) }
                var budgetAmount by remember { mutableStateOf("") }
                val monthPrefix = LocalDate.now().toString().substring(0, 7)

                LazyColumn(
                    modifier = Modifier.fillMaxSize(),
                    contentPadding = PaddingValues(16.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    item {
                        Text(
                            text = stringResource(R.string.wallet_budgets_title),
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.Bold
                        )
                        Text(
                            text = stringResource(R.string.wallet_budgets_desc),
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                        FlowRow(
                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                            modifier = Modifier.padding(top = 8.dp)
                        ) {
                            CanonicalCategories.expenseCategories.forEach { cat ->
                                FilterChip(
                                    selected = selectedBudgetCat == cat,
                                    onClick = { selectedBudgetCat = cat },
                                    label = { Text(stringResource(CanonicalCategories.labelRes(cat))) }
                                )
                            }
                        }
                        OutlinedTextField(
                            value = budgetAmount,
                            onValueChange = { budgetAmount = it.filter(Char::isDigit).take(12) },
                            label = { Text(stringResource(R.string.wallet_monthly_limit_label)) },
                            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                            singleLine = true,
                            modifier = Modifier.fillMaxWidth()
                        )
                        Button(
                            onClick = {
                                val amt = budgetAmount.toLongOrNull() ?: 0L
                                if (amt > 0L) {
                                    onUpsertBudget(selectedBudgetCat, amt)
                                    budgetAmount = ""
                                }
                            },
                            colors = ButtonDefaults.buttonColors(containerColor = NeonGreen),
                            modifier = Modifier.padding(top = 6.dp)
                        ) {
                            Text(stringResource(R.string.wallet_set_budget_btn))
                        }
                    }

                    items(uiState.budgets, key = { it.categoryKey }) { b ->
                        val spent = uiState.transactions
                            .filter { it.type == "expense" && it.categoryKey == b.categoryKey && it.dateIso.startsWith(monthPrefix) }
                            .sumOf { it.amountIdr }
                        val ratio = (spent.toFloat() / b.limitAmountIdr.coerceAtLeast(1L).toFloat()).coerceIn(0f, 1f)
                        val overBy = spent - b.limitAmountIdr

                        Card(shape = RoundedCornerShape(16.dp)) {
                            Column(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(14.dp),
                                verticalArrangement = Arrangement.spacedBy(6.dp)
                            ) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween
                                ) {
                                    Text(
                                        text = stringResource(CanonicalCategories.labelRes(b.categoryKey)),
                                        fontWeight = FontWeight.Bold
                                    )
                                    Text(
                                        text = "${FinanceMath.formatIdr(spent, locale, masked = uiState.prefs.privacyMaskEnabled)} / ${FinanceMath.formatIdr(b.limitAmountIdr, locale, masked = uiState.prefs.privacyMaskEnabled)}",
                                        fontWeight = FontWeight.SemiBold
                                    )
                                }
                                LinearProgressIndicator(
                                    progress = { ratio },
                                    color = if (overBy > 0L) MaterialTheme.colorScheme.error else NeonGreen,
                                    modifier = Modifier.fillMaxWidth()
                                )
                                Text(
                                    text = if (overBy > 0L) {
                                        stringResource(R.string.wallet_over_limit_by, FinanceMath.formatIdr(overBy, locale, masked = uiState.prefs.privacyMaskEnabled))
                                    } else {
                                        stringResource(R.string.wallet_remaining_this_month, FinanceMath.formatIdr(-overBy, locale, masked = uiState.prefs.privacyMaskEnabled))
                                    },
                                    style = MaterialTheme.typography.bodySmall,
                                    color = if (overBy > 0L) MaterialTheme.colorScheme.error else NeonGreen
                                )
                            }
                        }
                    }
                }
            }
            else -> {
                var kind by remember { mutableStateOf("receivable") }
                var person by remember { mutableStateOf("") }
                var amount by remember { mutableStateOf("") }
                var note by remember { mutableStateOf("") }
                var dueDateText by remember { mutableStateOf("") }
                var dueDateInvalid by remember { mutableStateOf(false) }

                LazyColumn(
                    modifier = Modifier.fillMaxSize(),
                    contentPadding = PaddingValues(16.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    item {
                        Text(
                            text = stringResource(R.string.wallet_debts_title),
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.Bold
                        )
                        Text(
                            text = stringResource(R.string.wallet_debts_desc),
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(top = 8.dp)) {
                            FilterChip(
                                selected = kind == "receivable",
                                onClick = { kind = "receivable" },
                                label = { Text(stringResource(R.string.wallet_receivable_option)) }
                            )
                            FilterChip(
                                selected = kind == "debt",
                                onClick = { kind = "debt" },
                                label = { Text(stringResource(R.string.wallet_debt_option)) }
                            )
                        }
                        OutlinedTextField(
                            value = person,
                            onValueChange = { person = it.take(60) },
                            label = { Text(stringResource(R.string.wallet_person_label)) },
                            placeholder = { Text(stringResource(R.string.wallet_person_placeholder)) },
                            singleLine = true,
                            modifier = Modifier.fillMaxWidth()
                        )
                        OutlinedTextField(
                            value = amount,
                            onValueChange = { amount = it.filter(Char::isDigit).take(12) },
                            label = { Text(stringResource(R.string.wallet_amount_idr_label)) },
                            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                            singleLine = true,
                            modifier = Modifier.fillMaxWidth()
                        )
                        OutlinedTextField(
                            value = note,
                            onValueChange = { note = it.take(120) },
                            label = { Text(stringResource(R.string.tx_modal_note_label)) },
                            singleLine = true,
                            modifier = Modifier.fillMaxWidth()
                        )
                        OutlinedTextField(
                            value = dueDateText,
                            onValueChange = {
                                dueDateText = it.take(10)
                                dueDateInvalid = false
                            },
                            label = { Text(stringResource(R.string.wallet_debt_due_date_label)) },
                            placeholder = { Text("YYYY-MM-DD") },
                            isError = dueDateInvalid,
                            singleLine = true,
                            modifier = Modifier.fillMaxWidth()
                        )
                        if (dueDateInvalid) {
                            Text(
                                text = stringResource(R.string.validation_invalid_date),
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.error
                            )
                        }
                        Button(
                            onClick = {
                                val amt = amount.toLongOrNull() ?: 0L
                                val trimmedDue = dueDateText.trim()
                                val parsedDue = if (trimmedDue.isEmpty()) {
                                    null
                                } else {
                                    runCatching { LocalDate.parse(trimmedDue).toString() }.getOrNull()
                                }
                                if (trimmedDue.isNotEmpty() && parsedDue == null) {
                                    dueDateInvalid = true
                                    return@Button
                                }
                                if (person.trim().length >= 2 && amt > 0L) {
                                    onAddDebt(kind, person.trim(), amt, note.trim(), parsedDue)
                                    person = ""
                                    amount = ""
                                    note = ""
                                    dueDateText = ""
                                    dueDateInvalid = false
                                }
                            },
                            colors = ButtonDefaults.buttonColors(containerColor = NeonGreen),
                            modifier = Modifier.padding(top = 6.dp)
                        ) {
                            Text(stringResource(R.string.wallet_add_record_btn))
                        }
                    }

                    if (uiState.debts.isEmpty()) {
                        item {
                            Text(
                                text = stringResource(R.string.wallet_no_debts),
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                    } else {
                        items(uiState.debts, key = { it.id }) { debt ->
                            Card(shape = RoundedCornerShape(16.dp)) {
                                Row(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .padding(14.dp),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(
                                            text = "${debt.personName} · ${stringResource(if (debt.kind == "receivable") R.string.wallet_owes_you else R.string.wallet_you_owe)}",
                                            fontWeight = FontWeight.Bold
                                        )
                                        Text(
                                            text = debt.note.ifBlank { stringResource(R.string.wallet_no_note) },
                                            style = MaterialTheme.typography.bodySmall,
                                            color = MaterialTheme.colorScheme.onSurfaceVariant
                                        )
                                        if (!debt.dueDateIso.isNullOrBlank()) {
                                            Text(
                                                text = stringResource(
                                                    R.string.wallet_debt_due_badge,
                                                    FinanceMath.formatDateLocalized(debt.dueDateIso, locale)
                                                ),
                                                style = MaterialTheme.typography.labelSmall,
                                                color = MaterialTheme.colorScheme.onSurfaceVariant
                                            )
                                        }
                                        Text(
                                            text = stringResource(if (debt.settled) R.string.wallet_settled_label else R.string.wallet_open_label),
                                            style = MaterialTheme.typography.labelSmall,
                                            color = if (debt.settled) NeonGreen else AmberClue
                                        )
                                    }
                                    Column(horizontalAlignment = Alignment.End) {
                                        Text(
                                            text = FinanceMath.formatIdr(debt.amountIdr, locale, masked = uiState.prefs.privacyMaskEnabled),
                                            fontWeight = FontWeight.ExtraBold
                                        )
                                        Row {
                                            TextButton(onClick = { onToggleDebtSettled(debt.id) }) {
                                                Text(
                                                    stringResource(
                                                        if (debt.settled) R.string.wallet_reopen_btn else R.string.wallet_mark_settled_btn
                                                    )
                                                )
                                            }
                                            TextButton(onClick = { onDeleteDebt(debt.id) }) {
                                                Text(stringResource(R.string.common_delete))
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    if (newWalletDialogOpen) {
        var walletName by remember { mutableStateOf("") }
        var initialBalance by remember { mutableStateOf("0") }
        AlertDialog(
            onDismissRequest = { newWalletDialogOpen = false },
            title = { Text(stringResource(R.string.wallet_new_wallet_btn), fontWeight = FontWeight.Bold) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(
                        value = walletName,
                        onValueChange = { walletName = it.take(40) },
                        label = { Text(stringResource(R.string.wallet_name_label)) },
                        placeholder = { Text(stringResource(R.string.wallet_name_placeholder)) },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = initialBalance,
                        onValueChange = { initialBalance = it.filter(Char::isDigit).take(12) },
                        label = { Text(stringResource(R.string.wallet_starting_balance_label)) },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            },
            confirmButton = {
                Button(
                    colors = ButtonDefaults.buttonColors(containerColor = NeonGreen),
                    onClick = {
                        val clean = walletName.trim()
                        val startAmt = initialBalance.toLongOrNull() ?: 0L
                        if (clean.isNotEmpty() && startAmt >= 0L) {
                            onCreateWallet(clean, startAmt)
                            newWalletDialogOpen = false
                        }
                    }
                ) {
                    Text(stringResource(R.string.common_save))
                }
            },
            dismissButton = {
                TextButton(onClick = { newWalletDialogOpen = false }) {
                    Text(stringResource(R.string.common_cancel))
                }
            }
        )
    }

    if (transferDialogOpen && uiState.wallets.size >= 2) {
        var fromId by remember { mutableStateOf(uiState.wallets.first().id) }
        var toId by remember { mutableStateOf(uiState.wallets.getOrElse(1) { uiState.wallets.first() }.id) }
        var transferAmount by remember { mutableStateOf("") }
        var transferNote by remember { mutableStateOf("") }

        AlertDialog(
            onDismissRequest = { transferDialogOpen = false },
            title = { Text(stringResource(R.string.wallet_transfer_btn), fontWeight = FontWeight.Bold) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(
                        text = stringResource(R.string.wallet_from_label),
                        style = MaterialTheme.typography.labelMedium,
                        fontWeight = FontWeight.SemiBold
                    )
                    FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        uiState.wallets.forEach { w ->
                            FilterChip(
                                selected = fromId == w.id,
                                onClick = { fromId = w.id },
                                label = { Text(displayWalletName(w)) }
                            )
                        }
                    }
                    Text(
                        text = stringResource(R.string.wallet_to_label),
                        style = MaterialTheme.typography.labelMedium,
                        fontWeight = FontWeight.SemiBold
                    )
                    FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        uiState.wallets.forEach { w ->
                            FilterChip(
                                selected = toId == w.id,
                                onClick = { toId = w.id },
                                label = { Text(displayWalletName(w)) }
                            )
                        }
                    }
                    OutlinedTextField(
                        value = transferAmount,
                        onValueChange = { transferAmount = it.filter(Char::isDigit).take(12) },
                        label = { Text(stringResource(R.string.wallet_amount_idr_label)) },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = transferNote,
                        onValueChange = { transferNote = it.take(120) },
                        label = { Text(stringResource(R.string.tx_modal_note_label)) },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            },
            confirmButton = {
                Button(
                    colors = ButtonDefaults.buttonColors(containerColor = NeonGreen),
                    onClick = {
                        val amt = transferAmount.toLongOrNull() ?: 0L
                        if (fromId != toId && amt > 0L) {
                            onTransferWallets(fromId, toId, amt, transferNote.trim())
                            transferDialogOpen = false
                        }
                    }
                ) {
                    Text(stringResource(R.string.common_confirm))
                }
            },
            dismissButton = {
                TextButton(onClick = { transferDialogOpen = false }) {
                    Text(stringResource(R.string.common_cancel))
                }
            }
        )
    }
}
