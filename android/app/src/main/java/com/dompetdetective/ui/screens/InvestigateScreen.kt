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
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Slider
import androidx.compose.material3.Tab
import androidx.compose.material3.TabRow
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import com.dompetdetective.R
import com.dompetdetective.data.local.CanonicalCategories
import com.dompetdetective.domain.FinanceMath
import com.dompetdetective.ui.theme.AmberClue
import com.dompetdetective.ui.theme.NeonGreen
import com.dompetdetective.ui.viewmodel.DompetUiState
import java.util.Locale

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun InvestigateScreen(
    uiState: DompetUiState,
    onSolveCase: (caseId: String) -> Unit,
    onCreateGoal: (
        name: String,
        targetAmountIdr: Long,
        startingAmountIdr: Long,
        targetDateIso: String?,
        iconKey: String
    ) -> Unit,
    onDepositGoal: (goalId: String, amountIdr: Long) -> Unit,
    onDeleteGoal: (goalId: String) -> Unit
) {
    val locale = Locale.forLanguageTag(uiState.activeLanguage.languageTag)
    var selectedTab by remember { mutableIntStateOf(0) }

    Column(modifier = Modifier.fillMaxSize()) {
        TabRow(selectedTabIndex = selectedTab) {
            Tab(
                selected = selectedTab == 0,
                onClick = { selectedTab = 0 },
                text = { Text(stringResource(R.string.investigate_tabs_mysteries, uiState.cases.size.toString())) }
            )
            Tab(
                selected = selectedTab == 1,
                onClick = { selectedTab = 1 },
                text = { Text(stringResource(R.string.investigate_tabs_savings, uiState.goals.size.toString())) }
            )
            Tab(
                selected = selectedTab == 2,
                onClick = { selectedTab = 2 },
                text = { Text(stringResource(R.string.investigate_tabs_timemachine)) }
            )
        }

        when (selectedTab) {
            0 -> {
                LazyColumn(
                    modifier = Modifier.fillMaxSize(),
                    contentPadding = PaddingValues(16.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    item {
                        Text(
                            text = stringResource(R.string.investigate_mystery_banner_kicker),
                            style = MaterialTheme.typography.labelMedium,
                            color = NeonGreen,
                            fontWeight = FontWeight.Bold
                        )
                        Text(
                            text = stringResource(R.string.investigate_mystery_banner_title),
                            style = MaterialTheme.typography.titleLarge,
                            fontWeight = FontWeight.ExtraBold
                        )
                        Text(
                            text = stringResource(R.string.investigate_mystery_banner_sub),
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }

                    if (uiState.cases.isEmpty()) {
                        item {
                            Card(shape = RoundedCornerShape(18.dp)) {
                                Column(modifier = Modifier.padding(16.dp)) {
                                    Text(
                                        text = stringResource(R.string.investigate_no_clues_title),
                                        fontWeight = FontWeight.Bold
                                    )
                                    Text(
                                        text = stringResource(R.string.investigate_no_clues_sub),
                                        style = MaterialTheme.typography.bodySmall,
                                        color = MaterialTheme.colorScheme.onSurfaceVariant
                                    )
                                }
                            }
                        }
                    } else {
                        items(uiState.cases, key = { it.id }) { c ->
                            val solved = uiState.prefs.solvedCaseIds.contains(c.id)
                            Card(
                                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                                shape = RoundedCornerShape(18.dp)
                            ) {
                                Column(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .padding(16.dp),
                                    verticalArrangement = Arrangement.spacedBy(6.dp)
                                ) {
                                    Text(
                                        text = c.title,
                                        color = AmberClue,
                                        fontWeight = FontWeight.Bold,
                                        style = MaterialTheme.typography.labelLarge
                                    )
                                    Text(
                                        text = c.headline,
                                        fontWeight = FontWeight.ExtraBold,
                                        style = MaterialTheme.typography.titleSmall
                                    )
                                    Text(
                                        text = c.detail,
                                        style = MaterialTheme.typography.bodySmall,
                                        color = MaterialTheme.colorScheme.onSurfaceVariant
                                    )
                                    c.potentialMonthlySavingsIdr?.let { saveAmt ->
                                        Text(
                                            text = stringResource(
                                                R.string.investigate_potential_savings,
                                                FinanceMath.formatIdr(saveAmt, locale, masked = uiState.prefs.privacyMaskEnabled)
                                            ),
                                            color = NeonGreen,
                                            fontWeight = FontWeight.Bold,
                                            style = MaterialTheme.typography.labelMedium
                                        )
                                    }
                                    Button(
                                        onClick = { if (!solved) onSolveCase(c.id) },
                                        enabled = !solved,
                                        colors = ButtonDefaults.buttonColors(containerColor = NeonGreen),
                                        modifier = Modifier.padding(top = 4.dp)
                                    ) {
                                        Text(
                                            stringResource(
                                                if (solved) R.string.investigate_clue_reviewed else R.string.investigate_mark_clue_reviewed
                                            )
                                        )
                                    }
                                }
                            }
                        }
                    }
                }
            }
            1 -> {
                var showForm by remember { mutableStateOf(false) }
                var name by remember { mutableStateOf("") }
                var targetText by remember { mutableStateOf("") }
                var startText by remember { mutableStateOf("0") }
                var iconKey by remember { mutableStateOf("headphones") }

                LazyColumn(
                    modifier = Modifier.fillMaxSize(),
                    contentPadding = PaddingValues(16.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    item {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    text = stringResource(R.string.investigate_savings_title),
                                    style = MaterialTheme.typography.titleMedium,
                                    fontWeight = FontWeight.ExtraBold
                                )
                                Text(
                                    text = stringResource(R.string.investigate_savings_sub),
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                            }
                            OutlinedButton(onClick = { showForm = !showForm }) {
                                Text(
                                    stringResource(
                                        if (showForm) R.string.investigate_close_form else R.string.investigate_new_dream_goal
                                    )
                                )
                            }
                        }
                    }

                    if (showForm) {
                        item {
                            Card(shape = RoundedCornerShape(18.dp)) {
                                Column(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .padding(14.dp),
                                    verticalArrangement = Arrangement.spacedBy(8.dp)
                                ) {
                                    Text(
                                        text = stringResource(R.string.investigate_create_goal_title),
                                        fontWeight = FontWeight.Bold
                                    )
                                    OutlinedTextField(
                                        value = name,
                                        onValueChange = { name = it.take(50) },
                                        label = { Text(stringResource(R.string.investigate_goal_name_label)) },
                                        placeholder = { Text(stringResource(R.string.investigate_goal_name_placeholder)) },
                                        singleLine = true,
                                        modifier = Modifier.fillMaxWidth()
                                    )
                                    FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                        listOf("headphones", "bicycle", "laptop", "books", "emergency", "camera", "travel", "gift").forEach { key ->
                                            FilterChip(
                                                selected = iconKey == key,
                                                onClick = { iconKey = key },
                                                label = { Text(stringResource(CanonicalCategories.dreamIconLabelRes(key))) }
                                            )
                                        }
                                    }
                                    OutlinedTextField(
                                        value = targetText,
                                        onValueChange = { targetText = it.filter(Char::isDigit).take(12) },
                                        label = { Text(stringResource(R.string.investigate_target_amount_label)) },
                                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                                        singleLine = true,
                                        modifier = Modifier.fillMaxWidth()
                                    )
                                    OutlinedTextField(
                                        value = startText,
                                        onValueChange = { startText = it.filter(Char::isDigit).take(12) },
                                        label = { Text(stringResource(R.string.investigate_starting_savings_label)) },
                                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                                        singleLine = true,
                                        modifier = Modifier.fillMaxWidth()
                                    )
                                    Button(
                                        onClick = {
                                            val tAmt = targetText.toLongOrNull() ?: 0L
                                            val sAmt = startText.toLongOrNull() ?: 0L
                                            if (name.trim().length >= 2 && tAmt > 0L) {
                                                onCreateGoal(name.trim(), tAmt, sAmt, null, iconKey)
                                                name = ""
                                                targetText = ""
                                                startText = "0"
                                                showForm = false
                                            }
                                        },
                                        colors = ButtonDefaults.buttonColors(containerColor = NeonGreen)
                                    ) {
                                        Text(stringResource(R.string.investigate_save_goal_btn))
                                    }
                                }
                            }
                        }
                    }

                    if (uiState.goals.isEmpty()) {
                        item {
                            Text(
                                text = stringResource(R.string.investigate_empty_wishlist_title),
                                fontWeight = FontWeight.Bold
                            )
                            Text(
                                text = stringResource(R.string.investigate_empty_wishlist_sub),
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                    } else {
                        items(uiState.goals, key = { it.id }) { g ->
                            val pct = FinanceMath.goalProgressPercent(g)
                            Card(shape = RoundedCornerShape(18.dp)) {
                                Column(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .padding(14.dp),
                                    verticalArrangement = Arrangement.spacedBy(8.dp)
                                ) {
                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        horizontalArrangement = Arrangement.SpaceBetween
                                    ) {
                                        Column(modifier = Modifier.weight(1f)) {
                                            Text(text = g.name, fontWeight = FontWeight.ExtraBold)
                                            Text(
                                                text = stringResource(CanonicalCategories.dreamIconLabelRes(g.iconKey)),
                                                style = MaterialTheme.typography.labelSmall,
                                                color = NeonGreen
                                            )
                                        }
                                        Text(text = "$pct%", fontWeight = FontWeight.ExtraBold, color = NeonGreen)
                                    }
                                    LinearProgressIndicator(
                                        progress = { pct / 100f },
                                        color = NeonGreen,
                                        modifier = Modifier.fillMaxWidth()
                                    )
                                    Text(
                                        text = "${FinanceMath.formatIdr(g.currentAmountIdr, locale, masked = uiState.prefs.privacyMaskEnabled)} / ${FinanceMath.formatIdr(g.targetAmountIdr, locale, masked = uiState.prefs.privacyMaskEnabled)}",
                                        style = MaterialTheme.typography.bodySmall
                                    )
                                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                        Button(
                                            onClick = { onDepositGoal(g.id, 10_000L) },
                                            colors = ButtonDefaults.buttonColors(containerColor = NeonGreen)
                                        ) {
                                            Text("+${FinanceMath.formatIdr(10_000L, locale)}")
                                        }
                                        OutlinedButton(onClick = { onDepositGoal(g.id, 25_000L) }) {
                                            Text("+${FinanceMath.formatIdr(25_000L, locale)}")
                                        }
                                        TextButton(onClick = { onDeleteGoal(g.id) }) {
                                            Text(stringResource(R.string.common_delete))
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
            else -> {
                var selectedGoalId by remember(uiState.goals) {
                    mutableStateOf(uiState.goals.firstOrNull()?.id)
                }
                var dailyPaceFloat by remember { mutableFloatStateOf(10_000f) }
                val activeGoal = uiState.goals.firstOrNull { it.id == selectedGoalId } ?: uiState.goals.firstOrNull()

                LazyColumn(
                    modifier = Modifier.fillMaxSize(),
                    contentPadding = PaddingValues(16.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    item {
                        Text(
                            text = stringResource(R.string.investigate_time_machine_kicker),
                            color = NeonGreen,
                            fontWeight = FontWeight.Bold,
                            style = MaterialTheme.typography.labelMedium
                        )
                        Text(
                            text = stringResource(R.string.investigate_time_machine_title),
                            style = MaterialTheme.typography.titleLarge,
                            fontWeight = FontWeight.ExtraBold
                        )
                        Text(
                            text = stringResource(R.string.investigate_time_machine_sub),
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }

                    if (activeGoal == null) {
                        item {
                            Text(
                                text = stringResource(R.string.investigate_need_goal_for_tm),
                                style = MaterialTheme.typography.bodyMedium
                            )
                        }
                    } else {
                        item {
                            FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                uiState.goals.forEach { g ->
                                    FilterChip(
                                        selected = g.id == activeGoal.id,
                                        onClick = { selectedGoalId = g.id },
                                        label = { Text(g.name) }
                                    )
                                }
                            }
                            val remaining = (activeGoal.targetAmountIdr - activeGoal.currentAmountIdr).coerceAtLeast(0L)
                            val dailyIdr = dailyPaceFloat.toLong().coerceAtLeast(1_000L)
                            val scenarios = FinanceMath.simulateTimeMachine(remaining, dailyIdr)

                            Card(shape = RoundedCornerShape(18.dp), modifier = Modifier.padding(top = 8.dp)) {
                                Column(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .padding(16.dp),
                                    verticalArrangement = Arrangement.spacedBy(8.dp)
                                ) {
                                    Text(
                                        text = stringResource(R.string.investigate_estimated_arrival_for, activeGoal.name),
                                        fontWeight = FontWeight.Bold
                                    )
                                    Text(
                                        text = stringResource(
                                            R.string.investigate_remaining_label,
                                            FinanceMath.formatIdr(remaining, locale, masked = uiState.prefs.privacyMaskEnabled)
                                        ),
                                        style = MaterialTheme.typography.bodySmall
                                    )
                                    Text(
                                        text = "${stringResource(R.string.investigate_daily_pace_label)} ${FinanceMath.formatIdr(dailyIdr, locale, masked = uiState.prefs.privacyMaskEnabled)}",
                                        fontWeight = FontWeight.Bold,
                                        color = NeonGreen
                                    )
                                    Slider(
                                        value = dailyPaceFloat,
                                        onValueChange = { dailyPaceFloat = it },
                                        valueRange = 2_000f..50_000f
                                    )
                                    scenarios.forEach { sc ->
                                        Row(
                                            modifier = Modifier.fillMaxWidth(),
                                            horizontalArrangement = Arrangement.SpaceBetween
                                        ) {
                                            Text(
                                                text = "${stringResource(sc.labelRes)} (${FinanceMath.formatIdr(sc.dailyAmountIdr, locale)})",
                                                style = MaterialTheme.typography.bodySmall
                                            )
                                            Text(
                                                text = if (sc.daysToGoal == 0) {
                                                    stringResource(R.string.investigate_reached_today)
                                                } else {
                                                    stringResource(
                                                        R.string.investigate_arrives_on,
                                                        sc.daysToGoal.toString(),
                                                        FinanceMath.formatDateLocalized(sc.estimatedDateIso, locale)
                                                    )
                                                },
                                                fontWeight = FontWeight.Bold,
                                                style = MaterialTheme.typography.bodySmall
                                            )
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
