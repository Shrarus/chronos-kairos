import groovy.json.JsonSlurper

plugins {
    id("com.android.application") version "9.5.3"
}

/* Die Fassung steht nur in programm/package.json. Aus 2.1.0 wird 2010099, aus 2.1.0-beta.3 wird 2010033:
   Android nimmt nur Aktualisierungen mit höherer Zahl an, und eine Vorabfassung liegt damit immer unter der fertigen. */
val wurzel = layout.projectDirectory.dir("..")
val fassung = (JsonSlurper().parseText(providers.fileContents(wurzel.file("programm/package.json")).asText.get()) as Map<*, *>)["version"] as String
val nummer = Regex("""(\d+)\.(\d+)\.(\d+)(?:-(alpha|beta|rc)\.(\d+))?""").matchEntire(fassung)
    ?.destructured?.let { (a, b, c, art, n) ->
        check(b.toInt() < 100 && c.toInt() < 100 && (n.isEmpty() || n.toInt() < 30)) { "Fassung $fassung passt nicht in die Zählung" }
        a.toInt() * 1_000_000 + b.toInt() * 10_000 + c.toInt() * 100 +
            when (art) { "alpha" -> n.toInt(); "beta" -> 30 + n.toInt(); "rc" -> 60 + n.toInt(); else -> 99 }
    } ?: error("Die Fassung $fassung in programm/package.json hat nicht die Form 2.1.0 oder 2.1.0-beta.1")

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
        localeFilters += "de"
    }
    buildFeatures {
        buildConfig = true
    }
    buildTypes {
        release {
            // Unterschrieben wird danach, außerhalb von Gradle, siehe README.md. So kommt der Schlüssel nie in den Bau.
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
        // Verschlüsselte Liste für Google Play. Hier nutzlos, und niemand sonst könnte sie lesen.
        includeInApk = false
    }
    lint {
        checkReleaseBuilds = false // läuft im Workflow als eigener Schritt
    }
}

dependencies {
    implementation("androidx.core:core:1.18.0")
    implementation("androidx.webkit:webkit:1.18.0")
    testImplementation("junit:junit:4.13.2")
}

/* ---- Webseite und Zeichen ---- kommen beim Bauen unverändert aus dem Wurzelordner. Im Projekt liegt nichts doppelt. */
abstract class Uebernehmen : DefaultTask() {
    @get:Inject
    abstract val dateien: FileSystemOperations

    @get:InputFiles
    @get:PathSensitive(PathSensitivity.RELATIVE)
    abstract val quelle: ConfigurableFileCollection

    /** Unterordner im Ziel */
    @get:Input
    abstract val unter: Property<String>

    /** Neue Namen, wo die alten als Name einer Android-Ressource nicht gehen */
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

val bilder = mapOf("maske-512.png" to "zeichen.png", "mono-512.png" to "zeichen_einfarbig.png", "kurz-karte.png" to "kurz_karte.png",
    "kurz-heute.png" to "kurz_heute.png", "kurz-neu.png" to "kurz_neu.png", "kurz-ki.png" to "kurz_ki.png")
androidComponents {
    onVariants { art ->
        val name = art.name.replaceFirstChar(Char::uppercase)
        val webseite = tasks.register<Uebernehmen>("webseite$name") {
            description = "Kopiert die Webseite in die App"
            quelle.from(fileTree(wurzel) { include("index.html", "manifest.webmanifest", "css/**", "js/**", "fonts/**", "icons/**") })
            unter = "web"
        }
        val zeichen = tasks.register<Uebernehmen>("zeichen$name") {
            description = "Kopiert die Zeichen für App und Kurzbefehle"
            quelle.from(bilder.keys.map { wurzel.file("icons/$it") })
            namen = bilder
            unter = "drawable-nodpi"
        }
        art.sources.assets?.addGeneratedSourceDirectory(webseite, Uebernehmen::ziel)
        art.sources.res?.addGeneratedSourceDirectory(zeichen, Uebernehmen::ziel)
    }
}

/* Für den Workflow: ./gradlew -q fassung */
tasks.register("fassung") {
    val text = "$fassung $nummer"
    doLast { println(text) }
}
