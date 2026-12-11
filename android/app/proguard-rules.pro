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
