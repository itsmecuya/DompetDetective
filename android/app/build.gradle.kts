plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("org.jetbrains.kotlin.plugin.compose")
    id("com.google.devtools.ksp")
}

val releaseKeystorePath = System.getenv("DD_RELEASE_KEYSTORE_PATH")?.trim().orEmpty()
val releaseKeyAlias = System.getenv("DD_RELEASE_KEY_ALIAS")?.trim().orEmpty()
val releaseKeyPassword = System.getenv("DD_RELEASE_KEY_PASSWORD") ?: ""
val releaseStorePassword = System.getenv("DD_RELEASE_STORE_PASSWORD") ?: ""
val hasOfficialReleaseSigning =
    releaseKeystorePath.isNotEmpty() &&
    releaseKeyAlias.isNotEmpty() &&
    releaseKeyPassword.isNotEmpty() &&
    releaseStorePassword.isNotEmpty() &&
    file(releaseKeystorePath).isFile

android {
    namespace = "com.dompetdetective"
    compileSdk = 36

    defaultConfig {
        applicationId = "com.dompetdetective"
        minSdk = 26
        targetSdk = 36
        versionCode = 200
        versionName = "2.0.0"
        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
    }

    signingConfigs {
        create("release") {
            if (hasOfficialReleaseSigning) {
                storeFile = file(releaseKeystorePath)
                storePassword = releaseStorePassword
                keyAlias = releaseKeyAlias
                keyPassword = releaseKeyPassword
                enableV1Signing = true
                enableV2Signing = true
                enableV3Signing = true
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            // Fail-closed: never fall back to debug signing on Release builds
            signingConfig = if (hasOfficialReleaseSigning) {
                signingConfigs.getByName("release")
            } else {
                null
            }
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }

    buildFeatures {
        compose = true
    }

    androidResources {
        generateLocaleConfig = false
    }
}

dependencies {
    val composeBom = platform("androidx.compose:compose-bom:2024.10.01")
    implementation(composeBom)

    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("androidx.activity:activity-compose:1.9.3")
    implementation("androidx.lifecycle:lifecycle-runtime-ktx:2.8.7")
    implementation("androidx.lifecycle:lifecycle-runtime-compose:2.8.7")
    implementation("androidx.lifecycle:lifecycle-viewmodel-compose:2.8.7")

    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.ui:ui-graphics")
    implementation("androidx.compose.ui:ui-tooling-preview")
    implementation("androidx.compose.material3:material3")
    implementation("androidx.compose.material:material-icons-extended")
    implementation("androidx.navigation:navigation-compose:2.8.4")

    // Offline-first Room database
    val roomVersion = "2.6.1"
    implementation("androidx.room:room-runtime:$roomVersion")
    implementation("androidx.room:room-ktx:$roomVersion")
    ksp("androidx.room:room-compiler:$roomVersion")

    // Preferences DataStore
    implementation("androidx.datastore:datastore-preferences:1.1.1")

    // Offline On-Device Receipt OCR (bundled Latin model — works offline)
    implementation("com.google.mlkit:text-recognition:16.0.1")

    // Offline Local Reminders (WorkManager)
    implementation("androidx.work:work-runtime-ktx:2.10.0")

    // Home Screen Widget (Jetpack Glance)
    implementation("androidx.glance:glance-appwidget:1.1.1")
    implementation("androidx.glance:glance-material3:1.1.1")

    debugImplementation("androidx.compose.ui:ui-tooling")
    testImplementation("junit:junit:4.13.2")
    testImplementation("org.json:json:20240303")
}

gradle.taskGraph.whenReady {
    val releaseTaskNames = setOf(
        "assembleRelease",
        "bundleRelease",
        "packageRelease",
        "packageReleaseBundle",
        "signReleaseBundle",
        "validateSigningRelease",
        "lintVitalRelease"
    )
    val runningReleaseTask = allTasks.any { task ->
        task.project == project && task.name in releaseTaskNames
    }
    if (runningReleaseTask && !hasOfficialReleaseSigning) {
        throw org.gradle.api.GradleException(
            "Official release signing credentials are missing or invalid. " +
            "Set DD_RELEASE_KEYSTORE_PATH (existing keystore file), DD_RELEASE_KEY_ALIAS, " +
            "DD_RELEASE_KEY_PASSWORD, and DD_RELEASE_STORE_PASSWORD before building a Release artifact."
        )
    }
}
