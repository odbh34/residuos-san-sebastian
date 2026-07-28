package pe.gob.sansebastian.mobile

import android.app.NotificationChannel
import android.app.NotificationManager
import android.os.Build
import android.os.Bundle
import io.flutter.embedding.android.FlutterActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodChannel

class MainActivity : FlutterActivity() {
    private val CHANNEL = "pe.gob.sansebastian.mobile/notifications"

    override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
        super.configureFlutterEngine(flutterEngine)
        MethodChannel(flutterEngine.dartExecutor.binaryMessenger, CHANNEL).setMethodCallHandler { call, result ->
            if (call.method == "createNotificationChannel") {
                val channelId = call.argument<String>("channelId") ?: "FOREGROUND_DEFAULT"
                val channelName = call.argument<String>("channelName") ?: "Servicio en segundo plano"
                val channelDescription = call.argument<String>("channelDescription") ?: "Notificaciones del servicio de ubicación"

                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    val channel = NotificationChannel(
                        channelId,
                        channelName,
                        NotificationManager.IMPORTANCE_LOW
                    )
                    channel.description = channelDescription
                    val manager = getSystemService(NotificationManager::class.java)
                    manager.createNotificationChannel(channel)
                }
                result.success(true)
            } else {
                result.notImplemented()
            }
        }
    }
}
