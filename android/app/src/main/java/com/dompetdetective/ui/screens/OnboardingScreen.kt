package com.dompetdetective.ui.screens

import androidx.compose.foundation.Image
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.dompetdetective.R
import com.dompetdetective.data.local.ExperienceMode
import com.dompetdetective.i18n.LocaleManager
import com.dompetdetective.i18n.SupportedAppLanguage
import com.dompetdetective.ui.theme.NeonGreen

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun OnboardingScreen(
    initialMode: ExperienceMode,
    initialNickname: String,
    languagePreference: String,
    activeLanguage: SupportedAppLanguage,
    onSelectManualLanguage: (SupportedAppLanguage) -> Unit,
    onReturnAutoLanguage: () -> Unit,
    onComplete: (nickname: String, mode: ExperienceMode) -> Unit
) {
    val defaultNickname = stringResource(R.string.default_detective_nickname)
    var nickname by remember(initialNickname, defaultNickname) {
        mutableStateOf(if (initialNickname == "Detective") defaultNickname else initialNickname)
    }
    var selectedMode by remember(initialMode) { mutableStateOf(initialMode) }

    Surface(modifier = Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .windowInsetsPadding(WindowInsets.safeDrawing)
                .imePadding()
                .verticalScroll(rememberScrollState())
                .padding(20.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(14.dp)
            ) {
                Image(
                    painter = painterResource(id = R.drawable.mascot_happy),
                    contentDescription = stringResource(R.string.app_name),
                    contentScale = ContentScale.Crop,
                    modifier = Modifier
                        .size(72.dp)
                        .clip(RoundedCornerShape(20.dp))
                )
                Column {
                    Text(
                        text = stringResource(R.string.app_name),
                        style = MaterialTheme.typography.headlineSmall,
                        fontWeight = FontWeight.ExtraBold
                    )
                    Text(
                        text = stringResource(R.string.app_tagline),
                        style = MaterialTheme.typography.bodyMedium,
                        color = NeonGreen,
                        fontWeight = FontWeight.SemiBold
                    )
                }
            }

            Text(
                text = stringResource(R.string.onboarding_headline),
                style = MaterialTheme.typography.titleLarge,
                fontWeight = FontWeight.Bold
            )
            Text(
                text = stringResource(R.string.onboarding_description),
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
            Text(
                text = stringResource(R.string.onboarding_privacy_note),
                style = MaterialTheme.typography.labelMedium,
                color = NeonGreen,
                fontWeight = FontWeight.SemiBold
            )

            OutlinedTextField(
                value = nickname,
                onValueChange = { nickname = it.take(32) },
                label = { Text(stringResource(R.string.onboarding_nickname_label)) },
                placeholder = { Text(stringResource(R.string.onboarding_nickname_placeholder)) },
                singleLine = true,
                modifier = Modifier.fillMaxWidth()
            )

            Text(
                text = stringResource(R.string.onboarding_choose_mode_label),
                style = MaterialTheme.typography.titleSmall,
                fontWeight = FontWeight.Bold
            )

            listOf(
                Triple(ExperienceMode.JUNIOR, R.string.modes_junior_title, R.string.modes_junior_subtitle),
                Triple(ExperienceMode.TEEN, R.string.modes_teen_title, R.string.modes_teen_subtitle),
                Triple(ExperienceMode.PRO, R.string.modes_pro_title, R.string.modes_pro_subtitle)
            ).forEach { (mode, titleRes, subRes) ->
                val isSelected = selectedMode == mode
                Card(
                    modifier = Modifier
                        .fillMaxWidth()
                        .border(
                            width = if (isSelected) 2.dp else 1.dp,
                            color = if (isSelected) NeonGreen else MaterialTheme.colorScheme.outlineVariant,
                            shape = RoundedCornerShape(16.dp)
                        )
                        .clickable { selectedMode = mode },
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                    shape = RoundedCornerShape(16.dp)
                ) {
                    Column(modifier = Modifier.padding(14.dp)) {
                        Text(
                            text = stringResource(titleRes),
                            style = MaterialTheme.typography.titleSmall,
                            fontWeight = FontWeight.Bold
                        )
                        Text(
                            text = stringResource(subRes),
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }
            }

            Text(
                text = stringResource(R.string.onboarding_language_label),
                style = MaterialTheme.typography.titleSmall,
                fontWeight = FontWeight.Bold
            )
            FlowRow(
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                FilterChip(
                    selected = languagePreference == LocaleManager.PREF_AUTO,
                    onClick = onReturnAutoLanguage,
                    label = { Text(stringResource(R.string.profile_language_auto_source)) }
                )
                SupportedAppLanguage.entries.forEach { lang ->
                    FilterChip(
                        selected = languagePreference != LocaleManager.PREF_AUTO && activeLanguage == lang,
                        onClick = { onSelectManualLanguage(lang) },
                        label = { Text(lang.nativeName) }
                    )
                }
            }

            Spacer(modifier = Modifier.height(6.dp))

            Button(
                onClick = { onComplete(nickname, selectedMode) },
                colors = ButtonDefaults.buttonColors(containerColor = NeonGreen),
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .height(52.dp)
            ) {
                Text(
                    text = stringResource(R.string.onboarding_start_button),
                    fontWeight = FontWeight.Bold
                )
            }
        }
    }
}
