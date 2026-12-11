package com.dompetdetective.widget

import android.content.Context
import android.content.Intent
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.glance.GlanceId
import androidx.glance.GlanceModifier
import androidx.glance.GlanceTheme
import androidx.glance.action.clickable
import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.GlanceAppWidgetReceiver
import androidx.glance.appwidget.action.actionStartActivity
import androidx.glance.appwidget.cornerRadius
import androidx.glance.appwidget.provideContent
import androidx.glance.appwidget.updateAll
import androidx.glance.background
import androidx.glance.layout.Alignment
import androidx.glance.layout.Box
import androidx.glance.layout.Column
import androidx.glance.layout.Row
import androidx.glance.layout.Spacer
import androidx.glance.layout.fillMaxSize
import androidx.glance.layout.fillMaxWidth
import androidx.glance.layout.height
import androidx.glance.layout.padding
import androidx.glance.layout.width
import androidx.glance.text.FontWeight
import androidx.glance.text.Text
import androidx.glance.text.TextStyle
import androidx.glance.unit.ColorProvider
import com.dompetdetective.MainActivity
import com.dompetdetective.R
import com.dompetdetective.data.local.DompetDatabase
import com.dompetdetective.data.local.DompetPreferencesDataStore
import com.dompetdetective.domain.WidgetSnapshot
import com.dompetdetective.domain.WidgetSnapshotCalculator
import com.dompetdetective.i18n.LocaleManager
import kotlinx.coroutines.flow.first
import java.util.Locale

object WidgetLaunchContract {
    const val EXTRA_QUICK_ADD_TYPE = "dompet_quick_add_type"
    const val EXTRA_OPEN_SCAN_RECEIPT = "dompet_open_scan_receipt"
}

object WidgetUpdater {
    suspend fun refreshAll(context: Context) {
        runCatching {
            DompetGlanceWidget().updateAll(context.applicationContext)
        }
    }
}

class DompetGlanceWidgetReceiver : GlanceAppWidgetReceiver() {
    override val glanceAppWidget: GlanceAppWidget = DompetGlanceWidget()
}

class DompetGlanceWidget : GlanceAppWidget() {
    override suspend fun provideGlance(context: Context, id: GlanceId) {
        val dao = DompetDatabase.getInstance(context).dompetDao()
        val prefs = DompetPreferencesDataStore(context).preferencesFlow.first()
        val lang = LocaleManager.resolveEffectiveLanguage(context, prefs.languagePreference)
        val localizedCtx = LocaleManager.localizedContext(context, lang)
        val locale = Locale.forLanguageTag(lang.languageTag)

        val wallets = dao.getWalletsOnce()
        val transactions = dao.getTransactionsOnce()
        val snapshot = WidgetSnapshotCalculator.calculate(
            wallets = wallets,
            transactions = transactions,
            prefs = prefs,
            locale = locale
        )

        provideContent {
            GlanceTheme {
                DompetWidgetContent(
                    context = localizedCtx,
                    snapshot = snapshot
                )
            }
        }
    }
}

@Composable
private fun DompetWidgetContent(
    context: Context,
    snapshot: WidgetSnapshot
) {
    val openHomeIntent = Intent(context, MainActivity::class.java).apply {
        flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
    }
    val quickExpenseIntent = Intent(context, MainActivity::class.java).apply {
        action = "com.dompetdetective.ACTION_WIDGET_QUICK_EXPENSE"
        flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
        putExtra(WidgetLaunchContract.EXTRA_QUICK_ADD_TYPE, "expense")
    }
    val quickIncomeIntent = Intent(context, MainActivity::class.java).apply {
        action = "com.dompetdetective.ACTION_WIDGET_QUICK_INCOME"
        flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
        putExtra(WidgetLaunchContract.EXTRA_QUICK_ADD_TYPE, "income")
    }

    val navyBg = Color(0xFF0F172A)
    val cardSurface = Color(0xFF1E293B)
    val emerald = Color(0xFF10B981)
    val amber = Color(0xFFF59E0B)
    val textWhite = Color(0xFFF8FAFC)
    val textMuted = Color(0xFFCBD5E1)

    Column(
        modifier = GlanceModifier
            .fillMaxSize()
            .background(navyBg)
            .cornerRadius(20.dp)
            .padding(14.dp)
            .clickable(actionStartActivity(openHomeIntent)),
        verticalAlignment = Alignment.Vertical.CenterVertically
    ) {
        Row(
            modifier = GlanceModifier.fillMaxWidth(),
            verticalAlignment = Alignment.Vertical.CenterVertically
        ) {
            Text(
                text = context.getString(R.string.widget_header_title),
                style = TextStyle(
                    color = ColorProvider(Color(0xFF6EE7B7)),
                    fontSize = 11.sp,
                    fontWeight = FontWeight.Bold
                ),
                modifier = GlanceModifier.defaultWeight()
            )
            Text(
                text = context.getString(R.string.widget_streak_badge, snapshot.streakDays),
                style = TextStyle(
                    color = ColorProvider(amber),
                    fontSize = 11.sp,
                    fontWeight = FontWeight.Bold
                )
            )
        }

        Spacer(modifier = GlanceModifier.height(4.dp))

        Text(
            text = snapshot.totalBalanceFormatted,
            style = TextStyle(
                color = ColorProvider(textWhite),
                fontSize = 20.sp,
                fontWeight = FontWeight.Bold
            ),
            maxLines = 1
        )

        Spacer(modifier = GlanceModifier.height(2.dp))

        Text(
            text = context.getString(R.string.widget_today_spend, snapshot.todayExpenseFormatted),
            style = TextStyle(
                color = ColorProvider(textMuted),
                fontSize = 11.sp
            ),
            maxLines = 1
        )

        Spacer(modifier = GlanceModifier.height(10.dp))

        Row(
            modifier = GlanceModifier.fillMaxWidth(),
            verticalAlignment = Alignment.Vertical.CenterVertically
        ) {
            Box(
                modifier = GlanceModifier
                    .defaultWeight()
                    .background(amber)
                    .cornerRadius(12.dp)
                    .clickable(actionStartActivity(quickExpenseIntent))
                    .padding(horizontal = 10.dp, vertical = 8.dp),
                contentAlignment = Alignment.Center
            ) {
                Text(
                    text = context.getString(R.string.widget_quick_expense_btn),
                    style = TextStyle(
                        color = ColorProvider(navyBg),
                        fontSize = 12.sp,
                        fontWeight = FontWeight.Bold
                    ),
                    maxLines = 1
                )
            }

            Spacer(modifier = GlanceModifier.width(8.dp))

            Box(
                modifier = GlanceModifier
                    .defaultWeight()
                    .background(cardSurface)
                    .cornerRadius(12.dp)
                    .clickable(actionStartActivity(quickIncomeIntent))
                    .padding(horizontal = 10.dp, vertical = 8.dp),
                contentAlignment = Alignment.Center
            ) {
                Text(
                    text = context.getString(R.string.widget_quick_income_btn),
                    style = TextStyle(
                        color = ColorProvider(emerald),
                        fontSize = 12.sp,
                        fontWeight = FontWeight.Bold
                    ),
                    maxLines = 1
                )
            }
        }
    }
}
