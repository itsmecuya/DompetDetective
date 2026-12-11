package com.dompetdetective.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

val NavyDeep = Color(0xFF0F1E3D)
val NavyCard = Color(0xFF132242)
val NavySurfaceDark = Color(0xFF0B1528)
val NeonGreen = Color(0xFF059669)
val EmeraldBright = Color(0xFF10B981)
val AmberClue = Color(0xFFF59E0B)
val RoseAlert = Color(0xFFE11D48)
val LightBackground = Color(0xFFF8FAFC)
val LightSurface = Color(0xFFFFFFFF)
val MutedSlate = Color(0xFF64748B)

private val LightColors = lightColorScheme(
    primary = NeonGreen,
    onPrimary = Color.White,
    secondary = NavyDeep,
    onSecondary = Color.White,
    tertiary = AmberClue,
    background = LightBackground,
    onBackground = NavyDeep,
    surface = LightSurface,
    onSurface = NavyDeep,
    surfaceVariant = Color(0xFFF1F5F9),
    onSurfaceVariant = MutedSlate,
    error = RoseAlert
)

private val DarkColors = darkColorScheme(
    primary = EmeraldBright,
    onPrimary = NavyDeep,
    secondary = AmberClue,
    onSecondary = NavyDeep,
    tertiary = AmberClue,
    background = NavySurfaceDark,
    onBackground = Color.White,
    surface = NavyCard,
    onSurface = Color.White,
    surfaceVariant = NavyDeep,
    onSurfaceVariant = Color(0xFF94A3B8),
    error = Color(0xFFFB7185)
)

@Composable
fun DompetTheme(
    darkTheme: Boolean = false,
    content: @Composable () -> Unit
) {
    MaterialTheme(
        colorScheme = if (darkTheme) DarkColors else LightColors,
        content = content
    )
}
