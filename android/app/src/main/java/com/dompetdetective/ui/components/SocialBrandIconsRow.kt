package com.dompetdetective.ui.components

import android.app.Activity
import android.content.Context
import android.content.ContextWrapper
import android.content.Intent
import android.net.Uri
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.OpenInNew
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.dompetdetective.R
import com.dompetdetective.founder.FounderIdentity

private tailrec fun Context.findHostActivity(): Activity? = when (this) {
    is Activity -> this
    is ContextWrapper -> baseContext.findHostActivity()
    else -> null
}

private fun openFounderChannelUrl(context: Context, url: String) {
    val intent = Intent(Intent.ACTION_VIEW, Uri.parse(url))
    val activity = context.findHostActivity()
    if (activity == null) {
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    }
    runCatching {
        (activity ?: context).startActivity(intent)
    }
}

@Composable
fun InstagramBrandIcon(modifier: Modifier = Modifier) {
    Canvas(modifier = modifier) {
        val brush = Brush.linearGradient(
            colors = listOf(Color(0xFFF58529), Color(0xFFDD2A7B), Color(0xFF8134AF))
        )
        val strokeWidth = size.minDimension * 0.10f
        drawRoundRect(
            brush = brush,
            topLeft = Offset(size.width * 0.10f, size.height * 0.10f),
            size = Size(size.width * 0.80f, size.height * 0.80f),
            cornerRadius = CornerRadius(size.width * 0.24f, size.height * 0.24f),
            style = Stroke(width = strokeWidth)
        )
        drawCircle(
            brush = brush,
            radius = size.minDimension * 0.19f,
            style = Stroke(width = strokeWidth)
        )
        drawCircle(
            color = Color(0xFFDD2A7B),
            radius = size.minDimension * 0.065f,
            center = Offset(size.width * 0.72f, size.height * 0.28f)
        )
    }
}

@Composable
fun TikTokBrandIcon(
    primaryTint: Color = Color.White,
    modifier: Modifier = Modifier
) {
    Canvas(modifier = modifier) {
        val w = size.width
        val h = size.height
        val notePath = Path().apply {
            moveTo(w * 0.60f, h * 0.16f)
            lineTo(w * 0.60f, h * 0.65f)
            cubicTo(w * 0.60f, h * 0.80f, w * 0.46f, h * 0.88f, w * 0.34f, h * 0.84f)
            cubicTo(w * 0.22f, h * 0.80f, w * 0.19f, h * 0.65f, w * 0.28f, h * 0.56f)
            cubicTo(w * 0.34f, h * 0.50f, w * 0.42f, h * 0.51f, w * 0.47f, h * 0.54f)
        }
        drawPath(
            path = notePath,
            color = Color(0xFF25F4EE),
            style = Stroke(width = w * 0.11f, cap = StrokeCap.Round)
        )
        drawPath(
            path = notePath,
            color = primaryTint,
            style = Stroke(width = w * 0.085f, cap = StrokeCap.Round)
        )
        drawArc(
            color = Color(0xFFFE2C55),
            startAngle = 90f,
            sweepAngle = 95f,
            useCenter = false,
            topLeft = Offset(w * 0.60f, h * 0.06f),
            size = Size(w * 0.28f, h * 0.28f),
            style = Stroke(width = w * 0.10f, cap = StrokeCap.Round)
        )
    }
}

@Composable
fun WhatsAppBrandIcon(modifier: Modifier = Modifier) {
    Canvas(modifier = modifier) {
        val w = size.width
        val h = size.height
        drawCircle(color = Color(0xFF25D366), radius = w * 0.43f)
        val tail = Path().apply {
            moveTo(w * 0.24f, h * 0.72f)
            lineTo(w * 0.14f, h * 0.90f)
            lineTo(w * 0.36f, h * 0.84f)
            close()
        }
        drawPath(tail, color = Color(0xFF25D366))
        val phone = Path().apply {
            moveTo(w * 0.36f, h * 0.34f)
            cubicTo(w * 0.34f, h * 0.48f, w * 0.52f, h * 0.66f, w * 0.66f, h * 0.64f)
        }
        drawPath(
            path = phone,
            color = Color.White,
            style = Stroke(width = w * 0.12f, cap = StrokeCap.Round)
        )
    }
}

@Composable
fun GitHubBrandIcon(modifier: Modifier = Modifier) {
    Canvas(modifier = modifier) {
        val w = size.width
        val h = size.height
        // Octocat silhouette crest
        drawCircle(color = Color.White, radius = w * 0.42f)
        val earLeft = Path().apply {
            moveTo(w * 0.24f, h * 0.28f)
            lineTo(w * 0.20f, h * 0.10f)
            lineTo(w * 0.38f, h * 0.19f)
            close()
        }
        val earRight = Path().apply {
            moveTo(w * 0.76f, h * 0.28f)
            lineTo(w * 0.80f, h * 0.10f)
            lineTo(w * 0.62f, h * 0.19f)
            close()
        }
        drawPath(earLeft, color = Color.White)
        drawPath(earRight, color = Color.White)
        drawCircle(color = Color(0xFF0F1E3D), radius = w * 0.22f, center = Offset(w * 0.50f, h * 0.56f))
        drawRect(
            color = Color(0xFF0F1E3D),
            topLeft = Offset(w * 0.36f, h * 0.68f),
            size = Size(w * 0.28f, h * 0.24f)
        )
    }
}

@Composable
fun YouTubeBrandIcon(modifier: Modifier = Modifier) {
    Canvas(modifier = modifier) {
        val w = size.width
        val h = size.height
        drawRoundRect(
            color = Color(0xFFFF0000),
            topLeft = Offset(w * 0.06f, h * 0.18f),
            size = Size(w * 0.88f, h * 0.64f),
            cornerRadius = CornerRadius(w * 0.20f, h * 0.20f)
        )
        val play = Path().apply {
            moveTo(w * 0.41f, h * 0.33f)
            lineTo(w * 0.67f, h * 0.50f)
            lineTo(w * 0.41f, h * 0.67f)
            close()
        }
        drawPath(play, color = Color.White)
    }
}

@Composable
fun WebsiteBrandIcon(modifier: Modifier = Modifier) {
    Canvas(modifier = modifier) {
        val w = size.width
        val h = size.height
        val stroke = w * 0.085f
        drawCircle(
            color = Color(0xFF34D399),
            radius = w * 0.40f,
            style = Stroke(width = stroke)
        )
        drawOval(
            color = Color(0xFF34D399),
            topLeft = Offset(w * 0.31f, h * 0.10f),
            size = Size(w * 0.38f, h * 0.80f),
            style = Stroke(width = stroke * 0.85f)
        )
        drawLine(
            color = Color(0xFF6EE7B7),
            start = Offset(w * 0.12f, h * 0.50f),
            end = Offset(w * 0.88f, h * 0.50f),
            strokeWidth = stroke * 0.85f
        )
    }
}

@Composable
fun SaweriaBrandIcon(modifier: Modifier = Modifier) {
    Canvas(modifier = modifier) {
        val w = size.width
        val h = size.height
        drawRoundRect(
            color = Color(0xFFF59E0B),
            topLeft = Offset(w * 0.08f, h * 0.08f),
            size = Size(w * 0.84f, h * 0.84f),
            cornerRadius = CornerRadius(w * 0.24f, h * 0.24f)
        )
        drawCircle(
            color = Color(0xFF0F1E3D),
            radius = w * 0.26f,
            style = Stroke(width = w * 0.08f)
        )
        // Crown coin sparkle accent
        drawCircle(color = Color(0xFF0F1E3D), radius = w * 0.09f)
    }
}

@Composable
fun TrakteerBrandIcon(modifier: Modifier = Modifier) {
    Canvas(modifier = modifier) {
        val w = size.width
        val h = size.height
        drawRoundRect(
            color = Color(0xFFBE123C),
            topLeft = Offset(w * 0.08f, h * 0.08f),
            size = Size(w * 0.84f, h * 0.84f),
            cornerRadius = CornerRadius(w * 0.24f, h * 0.24f)
        )
        // Ice-cream dome + treat cup emblem
        drawArc(
            color = Color(0xFFFFF1F2),
            startAngle = 180f,
            sweepAngle = 180f,
            useCenter = true,
            topLeft = Offset(w * 0.26f, h * 0.24f),
            size = Size(w * 0.48f, h * 0.44f)
        )
        val cup = Path().apply {
            moveTo(w * 0.30f, h * 0.50f)
            lineTo(w * 0.70f, h * 0.50f)
            lineTo(w * 0.62f, h * 0.80f)
            lineTo(w * 0.38f, h * 0.80f)
            close()
        }
        drawPath(cup, color = Color(0xFFFFE4E6))
        drawCircle(
            color = Color(0xFFFDE047),
            radius = w * 0.075f,
            center = Offset(w * 0.63f, h * 0.26f)
        )
    }
}

private data class FounderChannelSpec(
    val categoryLabel: String,
    val platformName: String,
    val handleText: String,
    val url: String,
    val contentDescriptionText: String,
    val badgeColor: Color,
    val icon: @Composable () -> Unit
)

/**
 * Full-width vertical list of official Founder channels, pairing recognizable custom Canvas
 * brand logos with category grouping (Social, Website, Support/Donations, Contact).
 */
@Composable
fun FounderSocialChannelsSection(
    onOpenUrl: ((String) -> Unit)? = null,
    modifier: Modifier = Modifier
) {
    val context = LocalContext.current
    val instagramCd = stringResource(R.string.about_instagram_aria)
    val tiktokCd = stringResource(R.string.about_tiktok_aria)
    val whatsappCd = stringResource(R.string.about_whatsapp_aria)

    val channels = listOf(
        FounderChannelSpec(
            categoryLabel = "Social",
            platformName = "GitHub",
            handleText = FounderIdentity.GITHUB_HANDLE,
            url = FounderIdentity.GITHUB_URL,
            contentDescriptionText = "GitHub ${FounderIdentity.GITHUB_HANDLE}",
            badgeColor = Color.White.copy(alpha = 0.14f),
            icon = { GitHubBrandIcon(modifier = Modifier.size(24.dp)) }
        ),
        FounderChannelSpec(
            categoryLabel = "Social",
            platformName = "Instagram",
            handleText = FounderIdentity.INSTAGRAM_HANDLE,
            url = FounderIdentity.INSTAGRAM_URL,
            contentDescriptionText = instagramCd,
            badgeColor = Color.White.copy(alpha = 0.12f),
            icon = { InstagramBrandIcon(modifier = Modifier.size(24.dp)) }
        ),
        FounderChannelSpec(
            categoryLabel = "Social",
            platformName = "TikTok",
            handleText = FounderIdentity.TIKTOK_HANDLE,
            url = FounderIdentity.TIKTOK_URL,
            contentDescriptionText = tiktokCd,
            badgeColor = Color(0xFF090D16),
            icon = { TikTokBrandIcon(primaryTint = Color.White, modifier = Modifier.size(24.dp)) }
        ),
        FounderChannelSpec(
            categoryLabel = "Social",
            platformName = "YouTube",
            handleText = FounderIdentity.YOUTUBE_HANDLE,
            url = FounderIdentity.YOUTUBE_URL,
            contentDescriptionText = "YouTube ${FounderIdentity.YOUTUBE_HANDLE}",
            badgeColor = Color(0xFFFF0000).copy(alpha = 0.18f),
            icon = { YouTubeBrandIcon(modifier = Modifier.size(24.dp)) }
        ),
        FounderChannelSpec(
            categoryLabel = "Website",
            platformName = "Website",
            handleText = FounderIdentity.WEBSITE_DISPLAY,
            url = FounderIdentity.WEBSITE_URL,
            contentDescriptionText = "Website ${FounderIdentity.WEBSITE_DISPLAY}",
            badgeColor = Color(0xFF10B981).copy(alpha = 0.18f),
            icon = { WebsiteBrandIcon(modifier = Modifier.size(24.dp)) }
        ),
        FounderChannelSpec(
            categoryLabel = "Support / Donations",
            platformName = "Saweria",
            handleText = FounderIdentity.SAWERIA_HANDLE,
            url = FounderIdentity.SAWERIA_URL,
            contentDescriptionText = "Saweria ${FounderIdentity.SAWERIA_HANDLE}",
            badgeColor = Color(0xFFF59E0B).copy(alpha = 0.18f),
            icon = { SaweriaBrandIcon(modifier = Modifier.size(24.dp)) }
        ),
        FounderChannelSpec(
            categoryLabel = "Support / Donations",
            platformName = "Trakteer",
            handleText = FounderIdentity.TRAKTEER_HANDLE,
            url = FounderIdentity.TRAKTEER_URL,
            contentDescriptionText = "Trakteer ${FounderIdentity.TRAKTEER_HANDLE}",
            badgeColor = Color(0xFFFB7185).copy(alpha = 0.18f),
            icon = { TrakteerBrandIcon(modifier = Modifier.size(24.dp)) }
        ),
        FounderChannelSpec(
            categoryLabel = "Contact",
            platformName = "WhatsApp",
            handleText = FounderIdentity.WHATSAPP_DISPLAY,
            url = FounderIdentity.WHATSAPP_URL,
            contentDescriptionText = whatsappCd,
            badgeColor = Color(0xFF25D366).copy(alpha = 0.18f),
            icon = { WhatsAppBrandIcon(modifier = Modifier.size(24.dp)) }
        )
    )

    Column(
        modifier = modifier.fillMaxWidth(),
        verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        channels.groupBy { it.categoryLabel }.forEach { (groupName, groupChannels) ->
            Text(
                text = groupName.uppercase(),
                color = Color(0xFFFCD34D),
                style = MaterialTheme.typography.labelSmall,
                fontWeight = FontWeight.ExtraBold
            )
            groupChannels.forEach { channel ->
                Surface(
                    onClick = {
                        if (onOpenUrl != null) {
                            onOpenUrl(channel.url)
                        } else {
                            openFounderChannelUrl(context, channel.url)
                        }
                    },
                    shape = RoundedCornerShape(14.dp),
                    color = Color.White.copy(alpha = 0.08f),
                    border = BorderStroke(1.dp, Color.White.copy(alpha = 0.14f)),
                    modifier = Modifier
                        .fillMaxWidth()
                        .semantics {
                            role = Role.Button
                            contentDescription = channel.contentDescriptionText
                        }
                ) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(horizontal = 14.dp, vertical = 12.dp),
                        horizontalArrangement = Arrangement.spacedBy(12.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Surface(
                            shape = RoundedCornerShape(12.dp),
                            color = channel.badgeColor,
                            modifier = Modifier.size(42.dp)
                        ) {
                            Box(contentAlignment = Alignment.Center, modifier = Modifier.fillMaxSize()) {
                                channel.icon()
                            }
                        }

                        Column(
                            modifier = Modifier.weight(1f),
                            verticalArrangement = Arrangement.spacedBy(2.dp)
                        ) {
                            Text(
                                text = channel.platformName,
                                color = Color.White,
                                style = MaterialTheme.typography.titleSmall,
                                fontWeight = FontWeight.Bold
                            )
                            Text(
                                text = channel.handleText,
                                color = Color(0xFF6EE7B7),
                                style = MaterialTheme.typography.bodySmall,
                                fontWeight = FontWeight.SemiBold
                            )
                        }

                        Icon(
                            imageVector = Icons.AutoMirrored.Filled.OpenInNew,
                            contentDescription = null,
                            tint = Color.White.copy(alpha = 0.72f),
                            modifier = Modifier.size(18.dp)
                        )
                    }
                }
            }
        }
    }
}

@Composable
fun SocialBrandIconsRow(modifier: Modifier = Modifier) {
    val context = LocalContext.current
    val instagramCd = stringResource(R.string.about_instagram_aria)
    val tiktokCd = stringResource(R.string.about_tiktok_aria)
    val whatsappCd = stringResource(R.string.about_whatsapp_aria)

    Row(
        modifier = modifier,
        horizontalArrangement = Arrangement.spacedBy(12.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Surface(
            onClick = { openFounderChannelUrl(context, FounderIdentity.INSTAGRAM_URL) },
            shape = RoundedCornerShape(14.dp),
            color = MaterialTheme.colorScheme.surfaceVariant,
            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline),
            modifier = Modifier
                .size(48.dp)
                .semantics {
                    role = Role.Button
                    contentDescription = instagramCd
                }
        ) {
            Box(contentAlignment = Alignment.Center, modifier = Modifier.fillMaxSize()) {
                InstagramBrandIcon(modifier = Modifier.size(24.dp))
            }
        }

        val tiktokTint = MaterialTheme.colorScheme.onSurface
        Surface(
            onClick = { openFounderChannelUrl(context, FounderIdentity.TIKTOK_URL) },
            shape = RoundedCornerShape(14.dp),
            color = MaterialTheme.colorScheme.surfaceVariant,
            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline),
            modifier = Modifier
                .size(48.dp)
                .semantics {
                    role = Role.Button
                    contentDescription = tiktokCd
                }
        ) {
            Box(contentAlignment = Alignment.Center, modifier = Modifier.fillMaxSize()) {
                TikTokBrandIcon(primaryTint = tiktokTint, modifier = Modifier.size(24.dp))
            }
        }

        Surface(
            onClick = { openFounderChannelUrl(context, FounderIdentity.WHATSAPP_URL) },
            shape = RoundedCornerShape(14.dp),
            color = MaterialTheme.colorScheme.surfaceVariant,
            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline),
            modifier = Modifier
                .size(48.dp)
                .semantics {
                    role = Role.Button
                    contentDescription = whatsappCd
                }
        ) {
            Box(contentAlignment = Alignment.Center, modifier = Modifier.fillMaxSize()) {
                WhatsAppBrandIcon(modifier = Modifier.size(24.dp))
            }
        }
    }
}
