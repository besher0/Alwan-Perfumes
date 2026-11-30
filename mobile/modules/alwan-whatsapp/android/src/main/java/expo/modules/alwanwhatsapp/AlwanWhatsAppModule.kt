package expo.modules.alwanwhatsapp

import android.content.ActivityNotFoundException
import android.content.ClipData
import android.content.Intent
import android.net.Uri
import androidx.core.content.FileProvider
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File

class AlwanPdfProvider : FileProvider()

class AlwanWhatsAppModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("AlwanWhatsApp")

    AsyncFunction("sharePdf") { fileUri: String, phone: String ->
      require(Regex("^[1-9][0-9]{7,14}$").matches(phone)) {
        "رقم الزبون غير صالح"
      }
      val activity = appContext.currentActivity
        ?: throw IllegalStateException("تعذر فتح واتساب. حاول من داخل التطبيق.")
      val uri = Uri.parse(fileUri)
      require(uri.scheme == "file") { "ملف PDF غير صالح" }
      val file = File(requireNotNull(uri.path)).canonicalFile
      val printDir = File(activity.cacheDir, "Print").canonicalFile
      require(file.isFile && file.length() > 0 && file.extension.equals("pdf", ignoreCase = true)
        && file.path.startsWith(printDir.path + File.separator)) {
        "لم يتم العثور على ملف PDF صالح"
      }
      val contentUri = FileProvider.getUriForFile(
        activity, activity.packageName + ".alwan.whatsapp.files", file
      )

      // WhatsApp's recipient hint is not a public API contract. The user
      // must confirm the recipient and send the document inside WhatsApp.
      val send = Intent(Intent.ACTION_SEND).apply {
        type = "application/pdf"
        putExtra(Intent.EXTRA_STREAM, contentUri)
        putExtra("jid", phone + "@s.whatsapp.net")
        clipData = ClipData.newRawUri("ملخص علوان للعطور", contentUri)
        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
      }

      // Prefer personal WhatsApp. If it is unavailable, try Business.
      // Never silently fall back to a general share picker.
      var launched = false
      for (target in listOf("com.whatsapp", "com.whatsapp.w4b")) {
        try {
          activity.startActivity(Intent(send).setPackage(target))
          launched = true
          break
        } catch (_: ActivityNotFoundException) {
          // Try the other WhatsApp package.
        }
      }
      if (!launched) {
        throw IllegalStateException("لم يتم العثور على واتساب أو واتساب للأعمال على الجهاز.")
      }
    }
  }
}
