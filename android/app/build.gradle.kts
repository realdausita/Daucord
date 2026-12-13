plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

val appVersionName = (project.findProperty("appVersionName") as String?) ?: "1.1.82"
val appVersionCode = (project.findProperty("appVersionCode") as String?)?.toIntOrNull() ?: 1

android {
    namespace = "com.daucord.android"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.daucord.android"
        minSdk = 29
        targetSdk = 35
        versionName = appVersionName
        versionCode = appVersionCode
    }

    signingConfigs {
        create("release") {
            val keystore = System.getenv("DAUCORD_KEYSTORE")
            if (!keystore.isNullOrBlank()) {
                storeFile = file(keystore)
                storePassword = System.getenv("DAUCORD_KEYSTORE_PASSWORD")
                keyAlias = System.getenv("DAUCORD_KEY_ALIAS") ?: "daucord"
                keyPassword = System.getenv("DAUCORD_KEY_PASSWORD")
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            signingConfig = signingConfigs.getByName("release")
        }
        debug {
            signingConfig = signingConfigs.getByName("debug")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    implementation("androidx.activity:activity-ktx:1.9.3")
    implementation("androidx.webkit:webkit:1.12.1")
}
