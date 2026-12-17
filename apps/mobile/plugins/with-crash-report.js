/**
 * Plugin de Expo (solo prototipo): si la app se cierra por una excepción, guarda el error en el teléfono
 * y en la siguiente apertura lo muestra en pantalla, con un botón para compartirlo. Sirve para diagnosticar
 * sin cable USB ni depuración. Cubre excepciones de Java/Kotlin y errores fatales de JavaScript
 * (React Native los relanza como JavascriptException); no cubre cierres nativos de C++.
 *
 * - Agrega CrashReport.kt (manejador global + CrashReportActivity) al paquete de la app.
 * - CrashReportActivity pasa a ser la actividad de inicio: si no hay error guardado, abre MainActivity al instante.
 */
const { withAndroidManifest, withDangerousMod, withMainApplication } = require('expo/config-plugins');
const fs = require('node:fs');
const path = require('node:path');

const kotlin = (pkg) => `package ${pkg}

import android.app.Activity
import android.app.Application
import android.content.Intent
import android.graphics.Color
import android.graphics.Typeface
import android.os.Build
import android.os.Bundle
import android.util.Log
import android.view.Gravity
import android.widget.Button
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import java.io.File
import java.util.Date

/** Generado por plugins/with-crash-report.js — no editar a mano. */
object CrashReport {
  const val FILE = "last-crash.txt"

  fun install(app: Application) {
    val previous = Thread.getDefaultUncaughtExceptionHandler()
    Thread.setDefaultUncaughtExceptionHandler { thread, error ->
      try {
        val device = "Android \${Build.VERSION.RELEASE} (API \${Build.VERSION.SDK_INT}) · \${Build.MANUFACTURER} \${Build.MODEL} · ABI \${Build.SUPPORTED_ABIS.joinToString()}"
        File(app.filesDir, FILE).writeText("\${Date()}\\n\$device\\nApp \${BuildConfig.VERSION_NAME} · hilo \${thread.name}\\n\\n\${Log.getStackTraceString(error)}")
      } catch (_: Throwable) {
      }
      previous?.uncaughtException(thread, error)
    }
  }
}

class CrashReportActivity : Activity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    val file = File(filesDir, CrashReport.FILE)
    if (!file.exists()) {
      startActivity(Intent(this, MainActivity::class.java))
      finish()
      overridePendingTransition(0, 0)
      return
    }
    val report = file.readText()
    val gold = Color.parseColor("#c9a640")
    val text = Color.parseColor("#ecdfb8")
    val root = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      setBackgroundColor(Color.parseColor("#16170f"))
      setPadding(32, 96, 32, 48)
    }
    root.addView(TextView(this).apply {
      this.text = "LA APP SE CERRÓ POR UN ERROR"
      setTextColor(gold); typeface = Typeface.MONOSPACE; textSize = 18f
    })
    root.addView(TextView(this).apply {
      this.text = "Sacale una captura a esta pantalla o tocá COMPARTIR y mandala por chat."
      setTextColor(text); typeface = Typeface.MONOSPACE; textSize = 13f; setPadding(0, 16, 0, 16)
    })
    val buttons = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; gravity = Gravity.START }
    buttons.addView(Button(this).apply {
      this.text = "COMPARTIR"
      setOnClickListener {
        startActivity(Intent.createChooser(Intent(Intent.ACTION_SEND).apply {
          type = "text/plain"; putExtra(Intent.EXTRA_TEXT, report)
        }, "Compartir error"))
      }
    })
    buttons.addView(Button(this).apply {
      this.text = "REINTENTAR"
      setOnClickListener {
        file.delete()
        startActivity(Intent(this@CrashReportActivity, MainActivity::class.java))
        finish()
      }
    })
    root.addView(buttons)
    root.addView(ScrollView(this).apply {
      addView(TextView(this@CrashReportActivity).apply {
        this.text = report
        setTextColor(text); typeface = Typeface.MONOSPACE; textSize = 11f; setTextIsSelectable(true); setPadding(0, 24, 0, 0)
      })
    }, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 0, 1f))
    setContentView(root)
  }
}
`;

const LAUNCHER = (f) =>
  (f.action || []).some((a) => a.$['android:name'] === 'android.intent.action.MAIN') &&
  (f.category || []).some((c) => c.$['android:name'] === 'android.intent.category.LAUNCHER');

module.exports = function withCrashReport(config) {
  const pkg = config.android?.package;
  if (!pkg) throw new Error('with-crash-report: falta android.package');

  config = withDangerousMod(config, [
    'android',
    async (c) => {
      const dir = path.join(c.modRequest.platformProjectRoot, 'app/src/main/java', ...pkg.split('.'));
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, 'CrashReport.kt'), kotlin(pkg));
      return c;
    },
  ]);

  config = withMainApplication(config, (c) => {
    if (!c.modResults.contents.includes('CrashReport.install(this)')) {
      c.modResults.contents = c.modResults.contents.replace(/super\.onCreate\(\)\n/, (m) => `${m}    CrashReport.install(this)\n`);
      if (!c.modResults.contents.includes('CrashReport.install(this)')) throw new Error('with-crash-report: no encontré super.onCreate() en MainApplication');
    }
    return c;
  });

  return withAndroidManifest(config, (c) => {
    const app = c.modResults.manifest.application[0];
    const activities = app.activity || [];
    const main = activities.find((a) => a.$['android:name'] === '.MainActivity');
    if (!main) throw new Error('with-crash-report: no encontré .MainActivity');
    const launcherFilter = (main['intent-filter'] || []).find(LAUNCHER);
    if (launcherFilter) main['intent-filter'] = main['intent-filter'].filter((f) => f !== launcherFilter);
    if (!activities.some((a) => a.$['android:name'] === '.CrashReportActivity')) {
      activities.unshift({
        $: { 'android:name': '.CrashReportActivity', 'android:exported': 'true', 'android:theme': '@android:style/Theme.Material.NoActionBar' },
        'intent-filter': [launcherFilter ?? { action: [{ $: { 'android:name': 'android.intent.action.MAIN' } }], category: [{ $: { 'android:name': 'android.intent.category.LAUNCHER' } }] }],
      });
    }
    app.activity = activities;
    return c;
  });
};
