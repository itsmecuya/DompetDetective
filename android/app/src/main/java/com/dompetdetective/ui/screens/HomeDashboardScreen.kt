package com.dompetdetective.ui.screens

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.DocumentScanner
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.dompetdetective.R
import com.dompetdetective.domain.FinanceMath
import com.dompetdetective.ui.theme.AmberClue
import com.dompetdetective.ui.theme.NavyDeep
import com.dompetdetective.ui.theme.NeonGreen
import com.dompetdetective.ui.viewmodel.DompetUiState
import java.util.Locale

@Composable
fun HomeDashboardScreen(
    uiState: DompetUiState,
    onAddTransaction: (type: String) -> Unit,
    onScanReceipt: () -> Unit,
    onNavigateToTab: (tabId: String) -> Unit,
    onClearDemoData: () -> Unit,
    onOpenQrisDialog: () -> Unit,
    onSnoozeSupport: () -> Unit,
    onDismissSupportForever: () -> Unit
) {
    val locale = Locale.forLanguageTag(uiState.activeLanguage.languageTag)
    val firstGoal = uiState.goals.firstOrNull()
    val mascotRes = when {
        firstGoal != null && firstGoal.currentAmountIdr >= firstGoal.targetAmountIdr -> R.drawable.mascot_celebrating
        uiState.totalBalanceIdr < 0L -> R.drawable.mascot_thinking
        uiState.cases.isNotEmpty() -> R.drawable.mascot_curious
        else -> R.drawable.mascot_happy
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        if (uiState.prefs.demoActive) {
            item {
                Card(
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant),
                    shape = RoundedCornerShape(18.dp)
                ) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(14.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = stringResource(R.string.home_demo_banner_title),
                                style = MaterialTheme.typography.titleSmall,
                                fontWeight = FontWeight.Bold
                            )
                            Text(
                                text = stringResource(R.string.home_demo_banner_desc),
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                        TextButton(onClick = onClearDemoData) {
                            Text(stringResource(R.string.home_remove_demo_btn))
                        }
                    }
                }
            }
        }

        // Hero Mascot + Greeting
        item {
            Card(
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                shape = RoundedCornerShape(22.dp)
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(16.dp),
                    horizontalArrangement = Arrangement.spacedBy(14.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Image(
                        painter = painterResource(id = mascotRes),
                        contentDescription = stringResource(R.string.app_name),
                        contentScale = ContentScale.Crop,
                        modifier = Modifier
                            .size(64.dp)
                            .clip(RoundedCornerShape(18.dp))
                    )
                    Column(modifier = Modifier.weight(1f)) {
                        val displayNickname = if (uiState.prefs.nickname == "Detective") {
                            stringResource(R.string.default_detective_nickname)
                        } else {
                            uiState.prefs.nickname
                        }
                        Text(
                            text = stringResource(R.string.home_greeting_prefix, displayNickname),
                            style = MaterialTheme.typography.labelLarge,
                            color = NeonGreen,
                            fontWeight = FontWeight.Bold
                        )
                        Text(
                            text = stringResource(
                                if (firstGoal != null && firstGoal.currentAmountIdr >= firstGoal.targetAmountIdr) {
                                    R.string.mascot_headlines_goal_achieved_default
                                } else if (uiState.totalBalanceIdr < 0L) {
                                    R.string.mascot_headlines_low_balance
                                } else {
                                    R.string.mascot_headlines_healthy_default
                                }
                            ),
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.ExtraBold
                        )
                        Text(
                            text = stringResource(
                                R.string.mascot_messages_healthy_no_goal,
                                FinanceMath.formatIdr(uiState.totalBalanceIdr, locale, masked = uiState.prefs.privacyMaskEnabled)
                            ),
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }
            }
        }

        // Balance Card
        item {
            Card(
                colors = CardDefaults.cardColors(containerColor = NavyDeep),
                shape = RoundedCornerShape(22.dp)
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(18.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Text(
                            text = stringResource(R.string.home_current_balance_label),
                            color = Color.White.copy(alpha = 0.8f),
                            style = MaterialTheme.typography.labelLarge
                        )
                        Text(
                            text = stringResource(R.string.home_offline_vault),
                            color = Color(0xFF6EE7B7),
                            style = MaterialTheme.typography.labelMedium,
                            fontWeight = FontWeight.SemiBold
                        )
                    }
                    Text(
                        text = FinanceMath.formatIdr(uiState.totalBalanceIdr, locale, masked = uiState.prefs.privacyMaskEnabled),
                        color = Color.White,
                        style = MaterialTheme.typography.headlineMedium,
                        fontWeight = FontWeight.ExtraBold
                    )
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Column {
                            Text(
                                text = stringResource(R.string.home_today_income),
                                color = Color.White.copy(alpha = 0.7f),
                                style = MaterialTheme.typography.labelSmall
                            )
                            Text(
                                text = FinanceMath.formatIdr(uiState.todaySummary.incomeIdr, locale, masked = uiState.prefs.privacyMaskEnabled),
                                color = Color(0xFF6EE7B7),
                                fontWeight = FontWeight.Bold
                            )
                        }
                        Column(horizontalAlignment = Alignment.End) {
                            Text(
                                text = stringResource(R.string.home_today_expense),
                                color = Color.White.copy(alpha = 0.7f),
                                style = MaterialTheme.typography.labelSmall
                            )
                            Text(
                                text = FinanceMath.formatIdr(uiState.todaySummary.expenseIdr, locale, masked = uiState.prefs.privacyMaskEnabled),
                                color = Color(0xFFFCD34D),
                                fontWeight = FontWeight.Bold
                            )
                        }
                    }
                }
            }
        }

        // Quick Actions
        item {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Button(
                        onClick = { onAddTransaction("income") },
                        colors = ButtonDefaults.buttonColors(containerColor = NeonGreen),
                        modifier = Modifier.weight(1f)
                    ) {
                        Text(stringResource(R.string.home_quick_income))
                    }
                    Button(
                        onClick = { onAddTransaction("expense") },
                        colors = ButtonDefaults.buttonColors(containerColor = AmberClue),
                        modifier = Modifier.weight(1f)
                    ) {
                        Text(stringResource(R.string.home_quick_expense), color = NavyDeep)
                    }
                }
                OutlinedButton(
                    onClick = onScanReceipt,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Icon(
                        imageVector = Icons.Filled.DocumentScanner,
                        contentDescription = null,
                        tint = NeonGreen,
                        modifier = Modifier.size(18.dp)
                    )
                    Text(" ${stringResource(R.string.home_scan_receipt_btn)}")
                }
            }
        }

        // Weekly Bars Summary
        item {
            Card(
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                shape = RoundedCornerShape(20.dp)
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column {
                            Text(
                                text = stringResource(R.string.home_weekly_summary_title),
                                style = MaterialTheme.typography.titleSmall,
                                fontWeight = FontWeight.Bold
                            )
                            Text(
                                text = stringResource(R.string.home_weekly_summary_sub),
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                        TextButton(onClick = { onNavigateToTab("wallet") }) {
                            Text(stringResource(R.string.home_open_wallet))
                        }
                    }

                    val maxVal = uiState.weeklyBars
                        .maxOfOrNull { maxOf(it.incomeIdr, it.expenseIdr) }
                        ?.coerceAtLeast(1L) ?: 1L
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(84.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.Bottom
                    ) {
                        uiState.weeklyBars.forEach { bar ->
                            val incFrac = (bar.incomeIdr.toFloat() / maxVal.toFloat()).coerceIn(0.08f, 1f)
                            val expFrac = (bar.expenseIdr.toFloat() / maxVal.toFloat()).coerceIn(0.08f, 1f)
                            Column(
                                horizontalAlignment = Alignment.CenterHorizontally,
                                verticalArrangement = Arrangement.Bottom,
                                modifier = Modifier.weight(1f)
                            ) {
                                Row(
                                    horizontalArrangement = Arrangement.spacedBy(2.dp),
                                    verticalAlignment = Alignment.Bottom,
                                    modifier = Modifier.height(60.dp)
                                ) {
                                    Box(
                                        modifier = Modifier
                                            .size(width = 8.dp, height = (58 * incFrac).dp)
                                            .background(NeonGreen, RoundedCornerShape(4.dp))
                                    )
                                    Box(
                                        modifier = Modifier
                                            .size(width = 8.dp, height = (58 * expFrac).dp)
                                            .background(AmberClue, RoundedCornerShape(4.dp))
                                    )
                                }
                                Text(
                                    text = bar.dateIso.takeLast(2),
                                    style = MaterialTheme.typography.labelSmall
                                )
                            }
                        }
                    }
                }
            }
        }

        // Detective Rank & XP Card
        item {
            Card(
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                shape = RoundedCornerShape(20.dp)
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column {
                            Text(
                                text = "${stringResource(R.string.home_level_label, uiState.levelInfo.level)} · ${stringResource(R.string.home_streak_suffix, uiState.prefs.displayedStreakDays)}",
                                style = MaterialTheme.typography.labelMedium,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                            Text(
                                text = stringResource(uiState.levelInfo.titleRes),
                                style = MaterialTheme.typography.titleMedium,
                                fontWeight = FontWeight.Bold
                            )
                        }
                        Text(
                            text = "${uiState.levelInfo.currentXp} XP",
                            color = NeonGreen,
                            fontWeight = FontWeight.ExtraBold
                        )
                    }
                    LinearProgressIndicator(
                        progress = { uiState.levelInfo.progressPercent / 100f },
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(8.dp)
                            .clip(RoundedCornerShape(4.dp)),
                        color = NeonGreen
                    )
                    TextButton(onClick = { onNavigateToTab("missions") }) {
                        Text(stringResource(R.string.home_view_all))
                    }
                }
            }
        }

        // Latest Investigation Preview
        item {
            Card(
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                shape = RoundedCornerShape(20.dp)
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = stringResource(R.string.home_latest_investigation_title),
                            style = MaterialTheme.typography.titleSmall,
                            fontWeight = FontWeight.Bold
                        )
                        TextButton(onClick = { onNavigateToTab("investigate") }) {
                            Text(stringResource(R.string.home_open_case_board))
                        }
                    }
                    val topCase = uiState.cases.firstOrNull()
                    if (topCase != null) {
                        Text(
                            text = topCase.title,
                            fontWeight = FontWeight.Bold,
                            color = AmberClue
                        )
                        Text(text = topCase.headline, style = MaterialTheme.typography.bodyMedium)
                        Text(
                            text = topCase.detail,
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    } else {
                        Text(
                            text = stringResource(R.string.home_no_expenses_yet),
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }
            }
        }

        // Ethical, Non-Coercive Voluntary Support Prompt (Strictly Gated)
        if (uiState.showGentleSupportPrompt) {
            item {
                Card(
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant),
                    shape = RoundedCornerShape(20.dp)
                ) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(16.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Text(
                            text = stringResource(R.string.support_gentle_prompt_title),
                            style = MaterialTheme.typography.titleSmall,
                            fontWeight = FontWeight.Bold
                        )
                        Text(
                            text = stringResource(R.string.support_gentle_prompt_desc),
                            style = MaterialTheme.typography.bodySmall
                        )
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            Button(
                                onClick = onOpenQrisDialog,
                                colors = ButtonDefaults.buttonColors(containerColor = NeonGreen)
                            ) {
                                Text(stringResource(R.string.support_support_via_qris_btn))
                            }
                            OutlinedButton(onClick = onSnoozeSupport) {
                                Text(stringResource(R.string.support_later_btn))
                            }
                            TextButton(onClick = onDismissSupportForever) {
                                Text(stringResource(R.string.support_never_show_btn))
                            }
                        }
                    }
                }
            }
        }
    }
}
