package com.dompetdetective.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Tab
import androidx.compose.material3.TabRow
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringArrayResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.dompetdetective.R
import com.dompetdetective.ui.theme.AmberClue
import com.dompetdetective.ui.theme.NeonGreen
import com.dompetdetective.ui.viewmodel.DompetUiState

private data class QuizSpec(
    val id: String,
    val topicRes: Int,
    val questionRes: Int,
    val optionsRes: Int,
    val correctIndex: Int,
    val explanationRes: Int
)

private data class EscapeStageSpec(
    val titleRes: Int,
    val storyRes: Int,
    val clueRes: Int,
    val options: List<Pair<Int, Int>>,
    val correctIndex: Int
)

@Composable
fun MissionsScreen(
    uiState: DompetUiState,
    onClaimMission: (missionId: String) -> Unit,
    onCompleteQuiz: (quizId: String, earnedXp: Int) -> Unit,
    onSolveEscapeRoom: () -> Unit
) {
    var selectedTab by remember { mutableIntStateOf(0) }

    val missionResPairs: Map<String, Pair<Int, Int>> = remember {
        mapOf(
            "mission-log-today" to (R.string.missions_items_mission_log_today_title to R.string.missions_items_mission_log_today_description),
            "mission-solve-case" to (R.string.missions_items_mission_solve_case_title to R.string.missions_items_mission_solve_case_description),
            "mission-quiz-daily" to (R.string.missions_items_mission_quiz_daily_title to R.string.missions_items_mission_quiz_daily_description),
            "challenge-7d-savings" to (R.string.missions_items_challenge_7d_savings_title to R.string.missions_items_challenge_7d_savings_description),
            "challenge-30d-budget" to (R.string.missions_items_challenge_30d_budget_title to R.string.missions_items_challenge_30d_budget_description)
        )
    }

    val quizzes = remember {
        listOf(
            QuizSpec(
                id = "quiz-needs-wants-1",
                topicRes = R.string.missions_quizzes_quiz_needs_wants_1_topic,
                questionRes = R.string.missions_quizzes_quiz_needs_wants_1_question,
                optionsRes = R.array.missions_quizzes_quiz_needs_wants_1_options,
                correctIndex = 1,
                explanationRes = R.string.missions_quizzes_quiz_needs_wants_1_explanation
            ),
            QuizSpec(
                id = "quiz-saving-first",
                topicRes = R.string.missions_quizzes_quiz_saving_first_topic,
                questionRes = R.string.missions_quizzes_quiz_saving_first_question,
                optionsRes = R.array.missions_quizzes_quiz_saving_first_options,
                correctIndex = 0,
                explanationRes = R.string.missions_quizzes_quiz_saving_first_explanation
            ),
            QuizSpec(
                id = "quiz-emergency-fund",
                topicRes = R.string.missions_quizzes_quiz_emergency_fund_topic,
                questionRes = R.string.missions_quizzes_quiz_emergency_fund_question,
                optionsRes = R.array.missions_quizzes_quiz_emergency_fund_options,
                correctIndex = 0,
                explanationRes = R.string.missions_quizzes_quiz_emergency_fund_explanation
            )
        )
    }

    val escapeStages = remember {
        listOf(
            EscapeStageSpec(
                titleRes = R.string.missions_escape_stages_0_title,
                storyRes = R.string.missions_escape_stages_0_story,
                clueRes = R.string.missions_escape_stages_0_clue,
                options = listOf(
                    R.string.missions_escape_stages_0_options_0_label to R.string.missions_escape_stages_0_options_0_feedback,
                    R.string.missions_escape_stages_0_options_1_label to R.string.missions_escape_stages_0_options_1_feedback,
                    R.string.missions_escape_stages_0_options_2_label to R.string.missions_escape_stages_0_options_2_feedback
                ),
                correctIndex = 1
            ),
            EscapeStageSpec(
                titleRes = R.string.missions_escape_stages_1_title,
                storyRes = R.string.missions_escape_stages_1_story,
                clueRes = R.string.missions_escape_stages_1_clue,
                options = listOf(
                    R.string.missions_escape_stages_1_options_0_label to R.string.missions_escape_stages_1_options_0_feedback,
                    R.string.missions_escape_stages_1_options_1_label to R.string.missions_escape_stages_1_options_1_feedback,
                    R.string.missions_escape_stages_1_options_2_label to R.string.missions_escape_stages_1_options_2_feedback
                ),
                correctIndex = 1
            ),
            EscapeStageSpec(
                titleRes = R.string.missions_escape_stages_2_title,
                storyRes = R.string.missions_escape_stages_2_story,
                clueRes = R.string.missions_escape_stages_2_clue,
                options = listOf(
                    R.string.missions_escape_stages_2_options_0_label to R.string.missions_escape_stages_2_options_0_feedback,
                    R.string.missions_escape_stages_2_options_1_label to R.string.missions_escape_stages_2_options_1_feedback,
                    R.string.missions_escape_stages_2_options_2_label to R.string.missions_escape_stages_2_options_2_feedback
                ),
                correctIndex = 1
            )
        )
    }

    Column(modifier = Modifier.fillMaxSize()) {
        // Rank Header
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
                Column {
                    Text(
                        text = stringResource(R.string.missions_rank_header, uiState.levelInfo.level.toString(), "5"),
                        style = MaterialTheme.typography.labelMedium,
                        color = NeonGreen,
                        fontWeight = FontWeight.Bold
                    )
                    Text(
                        text = stringResource(uiState.levelInfo.titleRes),
                        style = MaterialTheme.typography.titleLarge,
                        fontWeight = FontWeight.ExtraBold
                    )
                }
                Text(
                    text = "${uiState.levelInfo.currentXp} XP",
                    color = NeonGreen,
                    fontWeight = FontWeight.ExtraBold,
                    style = MaterialTheme.typography.titleMedium
                )
            }
            LinearProgressIndicator(
                progress = { uiState.levelInfo.progressPercent / 100f },
                color = NeonGreen,
                modifier = Modifier.fillMaxWidth()
            )
            Text(
                text = stringResource(R.string.missions_streak_gentle, uiState.prefs.displayedStreakDays.toString()),
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }

        TabRow(selectedTabIndex = selectedTab) {
            Tab(
                selected = selectedTab == 0,
                onClick = { selectedTab = 0 },
                text = { Text(stringResource(R.string.missions_tabs_missions)) }
            )
            Tab(
                selected = selectedTab == 1,
                onClick = { selectedTab = 1 },
                text = { Text(stringResource(R.string.missions_tabs_academy)) }
            )
        }

        if (selectedTab == 0) {
            LazyColumn(
                modifier = Modifier.fillMaxSize(),
                contentPadding = PaddingValues(16.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                item {
                    Text(
                        text = stringResource(R.string.missions_challenges_title),
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Bold
                    )
                }
                items(uiState.missions, key = { it.id }) { m ->
                    val pair = missionResPairs[m.id]
                    val title = if (pair != null) stringResource(pair.first) else m.id
                    val desc = if (pair != null) stringResource(pair.second) else m.descriptionKey
                    Card(shape = RoundedCornerShape(18.dp)) {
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
                                Text(text = title, fontWeight = FontWeight.Bold, modifier = Modifier.weight(1f))
                                Text(
                                    text = "+${m.xpReward} XP",
                                    color = NeonGreen,
                                    fontWeight = FontWeight.ExtraBold
                                )
                            }
                            Text(
                                text = desc,
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                            Text(
                                text = "${m.progressCount}/${m.targetCount}",
                                style = MaterialTheme.typography.labelSmall,
                                color = AmberClue
                            )
                            Button(
                                onClick = { onClaimMission(m.id) },
                                enabled = !m.claimed && m.completed && m.progressCount >= m.targetCount && m.xpReward > 0,
                                colors = ButtonDefaults.buttonColors(containerColor = NeonGreen)
                            ) {
                                Text(
                                    if (m.claimed) {
                                        stringResource(R.string.missions_claimed)
                                    } else {
                                        stringResource(R.string.missions_claim_xp, m.xpReward.toString())
                                    }
                                )
                            }
                        }
                    }
                }
            }
        } else {
            var escapeStageIdx by remember { mutableIntStateOf(0) }
            var escapeFeedbackRes by remember { mutableStateOf<Int?>(null) }
            var escapeCompletedLocal by remember(uiState.prefs.escapeRoomSolved) {
                mutableStateOf(uiState.prefs.escapeRoomSolved)
            }

            LazyColumn(
                modifier = Modifier.fillMaxSize(),
                contentPadding = PaddingValues(16.dp),
                verticalArrangement = Arrangement.spacedBy(14.dp)
            ) {
                item {
                    Text(
                        text = stringResource(R.string.missions_academy_tabs_quizzes),
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.ExtraBold
                    )
                }

                items(quizzes, key = { it.id }) { q ->
                    val options = stringArrayResource(q.optionsRes)
                    val completed = uiState.prefs.completedQuizIds.contains(q.id)
                    var selectedOption by remember(q.id) { mutableStateOf<Int?>(null) }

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
                                Text(
                                    text = stringResource(q.topicRes),
                                    color = NeonGreen,
                                    fontWeight = FontWeight.Bold,
                                    style = MaterialTheme.typography.labelLarge
                                )
                                if (completed) {
                                    Text(
                                        text = stringResource(R.string.missions_quiz_completed),
                                        color = NeonGreen,
                                        style = MaterialTheme.typography.labelMedium,
                                        fontWeight = FontWeight.Bold
                                    )
                                }
                            }
                            Text(text = stringResource(q.questionRes), fontWeight = FontWeight.SemiBold)
                            options.forEachIndexed { idx, optLabel ->
                                OutlinedButton(
                                    onClick = {
                                        selectedOption = idx
                                        if (idx == q.correctIndex && !completed) {
                                            onCompleteQuiz(q.id, 30)
                                        }
                                    },
                                    modifier = Modifier.fillMaxWidth()
                                ) {
                                    Text(optLabel)
                                }
                            }
                            selectedOption?.let { chosen ->
                                val prefix = stringResource(
                                    if (chosen == q.correctIndex) R.string.missions_quiz_correct_prefix else R.string.missions_quiz_wrong_prefix
                                )
                                Text(
                                    text = "$prefix${stringResource(q.explanationRes)}",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = if (chosen == q.correctIndex) NeonGreen else AmberClue
                                )
                            }
                        }
                    }
                }

                // Financial Escape Room
                item {
                    Text(
                        text = stringResource(R.string.missions_escape_title),
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.ExtraBold,
                        modifier = Modifier.padding(top = 8.dp)
                    )
                    Card(shape = RoundedCornerShape(18.dp)) {
                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(16.dp),
                            verticalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            if (escapeCompletedLocal) {
                                Text(
                                    text = stringResource(R.string.missions_escape_unlocked_title),
                                    fontWeight = FontWeight.ExtraBold,
                                    color = NeonGreen
                                )
                                Text(
                                    text = stringResource(R.string.missions_escape_unlocked_desc),
                                    style = MaterialTheme.typography.bodySmall
                                )
                                OutlinedButton(onClick = {
                                    escapeStageIdx = 0
                                    escapeFeedbackRes = null
                                    escapeCompletedLocal = false
                                }) {
                                    Text(stringResource(R.string.missions_escape_replay))
                                }
                            } else {
                                val st = escapeStages[escapeStageIdx]
                                Text(
                                    text = stringResource(
                                        R.string.missions_escape_stage_of,
                                        (escapeStageIdx + 1).toString(),
                                        escapeStages.size.toString()
                                    ),
                                    color = AmberClue,
                                    fontWeight = FontWeight.Bold,
                                    style = MaterialTheme.typography.labelLarge
                                )
                                Text(text = stringResource(st.titleRes), fontWeight = FontWeight.ExtraBold)
                                Text(text = stringResource(st.storyRes), style = MaterialTheme.typography.bodySmall)
                                Text(
                                    text = "${stringResource(R.string.missions_escape_clue_prefix)} ${stringResource(st.clueRes)}",
                                    style = MaterialTheme.typography.bodySmall,
                                    fontWeight = FontWeight.SemiBold
                                )
                                st.options.forEachIndexed { idx, (labelRes, fbRes) ->
                                    OutlinedButton(
                                        onClick = {
                                            escapeFeedbackRes = fbRes
                                            if (idx == st.correctIndex) {
                                                if (escapeStageIdx + 1 < escapeStages.size) {
                                                    escapeStageIdx += 1
                                                    escapeFeedbackRes = null
                                                } else {
                                                    escapeCompletedLocal = true
                                                    onSolveEscapeRoom()
                                                }
                                            }
                                        },
                                        modifier = Modifier.fillMaxWidth()
                                    ) {
                                        Text(stringResource(labelRes))
                                    }
                                }
                                escapeFeedbackRes?.let { res ->
                                    Text(
                                        text = stringResource(res),
                                        style = MaterialTheme.typography.bodySmall,
                                        color = AmberClue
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
