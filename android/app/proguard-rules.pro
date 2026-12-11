# Dompet Detective — Release ProGuard / R8 Rules
# Keeps Room, DataStore, and Kotlin/Compose metadata intact while shrinking APK safely.

-keep class * extends androidx.room.RoomDatabase
-keep @androidx.room.Entity class *
-dontwarn androidx.room.paging.**

# Keep Kotlin metadata & coroutines
-keepattributes *Annotation*,Signature,InnerClasses,EnclosingMethod
-keepclassmembers class * {
    @androidx.annotation.Keep *;
}

# Keep Founder & Backup data contracts serialized cleanly
-keep class com.dompetdetective.data.local.** { *; }
-keep class com.dompetdetective.data.backup.** { *; }
-keep class com.dompetdetective.founder.** { *; }

# Keep WorkManager Workers & Jetpack Glance AppWidgetReceiver
-keep class * extends androidx.work.CoroutineWorker { public <init>(...); }
-keep class * extends androidx.glance.appwidget.GlanceAppWidgetReceiver { public <init>(...); }
-keep class com.dompetdetective.reminders.** { *; }
-keep class com.dompetdetective.widget.** { *; }
-keep class com.dompetdetective.ocr.** { *; }

# Avoid false-positive missing compile-only annotations from ML Kit
-dontwarn com.google.errorprone.annotations.**
-dontwarn javax.annotation.**
