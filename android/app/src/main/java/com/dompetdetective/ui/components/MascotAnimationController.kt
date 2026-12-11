package com.dompetdetective.ui.components

import androidx.annotation.StringRes
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.SizeTransform
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.scaleIn
import androidx.compose.animation.scaleOut
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.dompetdetective.R
import java.text.NumberFormat
import java.util.Locale
import kotlin.math.roundToInt

enum class MascotMood {
    HAPPY,
    CURIOUS,
    CELEBRATING,
    THINKING
}

@Immutable
data class MascotUiText(
    @StringRes val resId: Int,
    val args: List<Any> = emptyList()
)

@Immutable
data class MascotUiState(
    val mood: MascotMood,
    val headline: MascotUiText,
    val message: MascotUiText,
    val progressPercent: Int
)

/**
 * Pure controller logic evaluating current balance relative to active savings goals
 * and monthly spending ratio to pick the detective mascot's emotional state.
 * Uses Android @StringRes references instead of hardcoded user-facing strings.
 */
object MascotExpressionController {
    fun evaluate(
        currentBalanceIdr: Long,
        activeGoalTargetIdr: Long?,
        activeGoalSavedIdr: Long?,
        activeGoalName: String?,
        monthlyIncomeIdr: Long,
        monthlyExpenseIdr: Long,
        isJuniorMode: Boolean = false,
        isProMode: Boolean = false,
        justCompletedGoalOrMission: Boolean = false,
        displayLocale: Locale = Locale.getDefault(),
        privacyMasked: Boolean = false
    ): MascotUiState {
        val target = activeGoalTargetIdr ?: 0L
        val saved = activeGoalSavedIdr ?: 0L
        val progressPercent = if (target > 0L) {
            ((saved.toDouble() / target.toDouble()) * 100.0).roundToInt().coerceIn(0, 100)
        } else 0

        if (justCompletedGoalOrMission || (target > 0L && saved >= target)) {
            val headlineRes = if (isJuniorMode) {
                R.string.mascot_headlines_goal_achieved_junior
            } else {
                R.string.mascot_headlines_goal_achieved_default
            }
            val message = if (!activeGoalName.isNullOrBlank()) {
                MascotUiText(R.string.mascot_messages_goal_reached_with_name, listOf(activeGoalName))
            } else {
                MascotUiText(R.string.mascot_messages_goal_reached_generic)
            }
            return MascotUiState(
                mood = MascotMood.CELEBRATING,
                headline = MascotUiText(headlineRes),
                message = message,
                progressPercent = 100
            )
        }

        val spendingRatio = when {
            monthlyIncomeIdr > 0L -> monthlyExpenseIdr.toDouble() / monthlyIncomeIdr.toDouble()
            monthlyExpenseIdr > 0L -> 1.2
            else -> 0.0
        }

        if (currentBalanceIdr < 0L || spendingRatio >= 0.85) {
            val headlineRes = if (isJuniorMode) {
                R.string.mascot_headlines_high_spending_junior
            } else {
                R.string.mascot_headlines_high_spending_default
            }
            val message = if (currentBalanceIdr < 0L) {
                MascotUiText(R.string.mascot_messages_negative_balance)
            } else {
                MascotUiText(
                    R.string.mascot_messages_high_spending_pct,
                    listOf((spendingRatio * 100).roundToInt())
                )
            }
            return MascotUiState(
                mood = MascotMood.THINKING,
                headline = MascotUiText(headlineRes),
                message = message,
                progressPercent = progressPercent
            )
        }

        val numberFormatter = NumberFormat.getIntegerInstance(displayLocale)
        fun formatIdrLocale(amount: Long): String {
            if (privacyMasked) return "Rp ••••••"
            val sign = if (amount < 0L) "-" else ""
            return "${sign}Rp${numberFormatter.format(kotlin.math.abs(amount))}"
        }

        if (target > 0L && currentBalanceIdr < (target * 0.4).toLong()) {
            val remaining = (target - saved).coerceAtLeast(0L)
            return MascotUiState(
                mood = MascotMood.CURIOUS,
                headline = MascotUiText(R.string.mascot_headlines_low_balance),
                message = MascotUiText(
                    R.string.mascot_messages_remaining_for_goal,
                    listOf(formatIdrLocale(remaining), activeGoalName.orEmpty())
                ),
                progressPercent = progressPercent
            )
        }

        val healthyHeadlineRes = if (isProMode) {
            R.string.mascot_headlines_healthy_pro
        } else {
            R.string.mascot_headlines_healthy_default
        }
        val healthyMessage = if (target > 0L && !activeGoalName.isNullOrBlank()) {
            MascotUiText(
                R.string.mascot_messages_healthy_with_goal,
                listOf(formatIdrLocale(currentBalanceIdr), activeGoalName, progressPercent)
            )
        } else {
            MascotUiText(
                R.string.mascot_messages_healthy_no_goal,
                listOf(formatIdrLocale(currentBalanceIdr))
            )
        }

        return MascotUiState(
            mood = MascotMood.HAPPY,
            headline = MascotUiText(healthyHeadlineRes),
            message = healthyMessage,
            progressPercent = progressPercent
        )
    }
}

@Composable
private fun MascotUiText.resolve(): String =
    if (args.isEmpty()) stringResource(id = resId) else stringResource(id = resId, *args.toTypedArray())

@StringRes
private fun moodContentDescriptionRes(mood: MascotMood): Int = when (mood) {
    MascotMood.HAPPY -> R.string.mascot_moods_happy
    MascotMood.CURIOUS -> R.string.mascot_moods_curious
    MascotMood.CELEBRATING -> R.string.mascot_moods_celebrating
    MascotMood.THINKING -> R.string.mascot_moods_thinking
}

/**
 * Jetpack Compose Material 3 Mascot Animation Controller.
 * Smoothly animates scale bounce, subtle float/tilt, and expression crossfade
 * whenever balance, spending ratio, or savings goal completion changes.
 */
@Composable
fun MascotAnimationController(
    uiState: MascotUiState,
    drawableForMood: (MascotMood) -> Int,
    modifier: Modifier = Modifier
) {
    val infiniteTransition = rememberInfiniteTransition(label = "mascotIdleLoop")

    val floatOffsetY by infiniteTransition.animateFloat(
        initialValue = 0f,
        targetValue = if (uiState.mood == MascotMood.CELEBRATING) -10f else -4f,
        animationSpec = infiniteRepeatable(
            animation = tween(
                durationMillis = if (uiState.mood == MascotMood.CELEBRATING) 550 else 1400,
                easing = FastOutSlowInEasing
            ),
            repeatMode = RepeatMode.Reverse
        ),
        label = "mascotFloatY"
    )

    val tiltDegrees by animateFloatAsState(
        targetValue = when (uiState.mood) {
            MascotMood.CELEBRATING -> 4f
            MascotMood.CURIOUS -> -3f
            MascotMood.THINKING -> -2f
            MascotMood.HAPPY -> 0f
        },
        animationSpec = spring(stiffness = Spring.StiffnessLow),
        label = "mascotTilt"
    )

    val accentColor = when (uiState.mood) {
        MascotMood.CELEBRATING -> Color(0xFFF59E0B)
        MascotMood.THINKING -> Color(0xFF64748B)
        MascotMood.CURIOUS -> Color(0xFF0EA5E9)
        MascotMood.HAPPY -> Color(0xFF10B981)
    }

    Surface(
        modifier = modifier.fillMaxWidth(),
        shape = RoundedCornerShape(24.dp),
        color = MaterialTheme.colorScheme.surface,
        border = BorderStroke(1.dp, accentColor.copy(alpha = 0.35f)),
        tonalElevation = 2.dp
    ) {
        Row(
            modifier = Modifier.padding(16.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            Box(
                modifier = Modifier
                    .size(88.dp)
                    .graphicsLayer {
                        translationY = floatOffsetY
                        rotationZ = tiltDegrees
                    },
                contentAlignment = Alignment.Center
            ) {
                AnimatedContent(
                    targetState = uiState.mood,
                    transitionSpec = {
                        (fadeIn(tween(240)) + scaleIn(initialScale = 0.88f, animationSpec = spring(dampingRatio = 0.65f)))
                            .togetherWith(fadeOut(tween(180)) + scaleOut(targetScale = 0.92f))
                            .using(SizeTransform(clip = false))
                    },
                    label = "mascotMoodTransition"
                ) { mood ->
                    val moodDesc = stringResource(id = moodContentDescriptionRes(mood))
                    Image(
                        painter = painterResource(id = drawableForMood(mood)),
                        contentDescription = stringResource(id = R.string.app_name) + " - " + moodDesc,
                        modifier = Modifier
                            .size(88.dp)
                            .clip(RoundedCornerShape(20.dp))
                    )
                }
            }

            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = uiState.headline.resolve(),
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.Bold,
                    color = MaterialTheme.colorScheme.onSurface
                )
                Spacer(modifier = Modifier.height(4.dp))
                Text(
                    text = uiState.message.resolve(),
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
        }
    }
}
