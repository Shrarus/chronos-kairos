import groovy.json.JsonSlurper

plugins {
    id("com.android.application") version "9.5.3"
}

/* The version is only in desktop/package.json. 2.1.0 becomes 2010099, 2.1.0-beta.3 becomes 2010033:
   Android only accepts updates with a higher number, and this way a pre-release is always below the finished version. */
val wurzel = layout.projectDirectory.dir("..")
val fassung = (JsonSlurper().parseText(providers.fileContents(wurzel.file("desktop/package.json")).asText.get()) as Map<*, *>)["version"] as String
val nummer = Regex("""(\d+)\.(\d+)\.(\d+)(?:-(alpha|beta|rc)\.(\d+))?""").matchEntire(fassung)
    ?.destructured?.let { (a, b, c, art, n) ->
        check(b.toInt() < 100 && c.toInt() < 100 && (n.isEmpty() || n.toInt() < 30)) { "Version $fassung does not fit into the numbering" }
        a.toInt() * 1_000_000 + b.toInt() * 10_000 + c.toInt() * 100 +
            when (art) { "alpha" -> n.toInt(); "beta" -> 30 + n.toInt(); "rc" -> 60 + n.toInt(); else -> 99 }
    } ?: error("The version $fassung in desktop/package.json does not have the form 2.1.0 or 2.1.0-beta.1")

android {
    namespace = "io.github.shrarus.kairos"
    compileSdk = 37
    enableKotlin = false

    defaultConfig {
        applicationId = "io.github.shrarus.kairos"
        minSdk = 26
        targetSdk = 37
        versionCode = nummer
        versionName = fassung
    }
    androidResources {
        localeFilters += "en"
    }
    buildFeatures {
        buildConfig = true
    }
    buildTypes {
        release {
            // The app is signed afterwards, outside Gradle, see README.md. This way the key never gets into the build.
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"))
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    dependenciesInfo {
        // An encrypted list for Google Play. Useless here, and nobody else could read it.
        includeInApk = false
    }
    lint {
        checkReleaseBuilds = false // runs as a step of its own in the workflow
    }
}

dependencies {
    implementation("androidx.core:core:1.18.0")
    implementation("androidx.webkit:webkit:1.18.0")
    testImplementation("junit:junit:4.13.2")
}

/* ---- Web page and icons ---- come unchanged from the root folder during the build. Nothing exists twice in the project. */
abstract class Uebernehmen : DefaultTask() {
    @get:Inject
    abstract val dateien: FileSystemOperations

    @get:InputFiles
    @get:PathSensitive(PathSensitivity.RELATIVE)
    abstract val quelle: ConfigurableFileCollection

    /** Subfolder in the target */
    @get:Input
    abstract val unter: Property<String>

    /** New names where the old ones do not work as the name of an Android resource */
    @get:Input
    abstract val namen: MapProperty<String, String>

    @get:OutputDirectory
    abstract val ziel: DirectoryProperty

    @TaskAction
    fun los() {
        val neu = namen.get()
        dateien.sync {
            from(quelle)
            into(ziel.dir(unter))
            rename { neu[it] ?: it }
        }
    }
}

val bilder = mapOf("maskable-512.png" to "zeichen.png", "mono-512.png" to "zeichen_einfarbig.png", "shortcut-map.png" to "kurz_karte.png",
    "shortcut-today.png" to "kurz_heute.png", "shortcut-new.png" to "kurz_neu.png", "shortcut-ai.png" to "kurz_ki.png")
androidComponents {
    onVariants { art ->
        val name = art.name.replaceFirstChar(Char::uppercase)
        val webseite = tasks.register<Uebernehmen>("webseite$name") {
            description = "Copies the web page into the app"
            quelle.from(fileTree(wurzel) { include("index.html", "manifest.webmanifest", "css/**", "js/**", "fonts/**", "icons/**") })
            unter = "web"
        }
        val zeichen = tasks.register<Uebernehmen>("zeichen$name") {
            description = "Copies the icons for the app and the shortcuts"
            quelle.from(bilder.keys.map { wurzel.file("icons/$it") })
            namen = bilder
            unter = "drawable-nodpi"
        }
        art.sources.assets?.addGeneratedSourceDirectory(webseite, Uebernehmen::ziel)
        art.sources.res?.addGeneratedSourceDirectory(zeichen, Uebernehmen::ziel)
    }
}

/* For the workflow: ./gradlew -q fassung */
tasks.register("fassung") {
    val text = "$fassung $nummer"
    doLast { println(text) }
}
