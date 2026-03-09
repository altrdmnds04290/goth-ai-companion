#!/bin/bash
# ============================================
# Gothic AI Assistant - Android Build Script
# Target: Android 14 (API 34)
# Device: Motorola G5 Stylus 2024
# ============================================

set -e

echo "🖤 Gothic AI Assistant - Android Build Pipeline"
echo "================================================"

# Colors
GREEN='\033[0;32m'
PURPLE='\033[0;35m'
RED='\033[0;31m'
NC='\033[0m'

step() { echo -e "\n${PURPLE}▸ $1${NC}"; }
success() { echo -e "${GREEN}✓ $1${NC}"; }
fail() { echo -e "${RED}✗ $1${NC}"; exit 1; }

# Check prerequisites
step "Checking prerequisites..."
command -v node >/dev/null 2>&1 || fail "Node.js not found. Install from nodejs.org"
command -v npx >/dev/null 2>&1 || fail "npx not found. Install Node.js"
command -v java >/dev/null 2>&1 || fail "Java not found. Install JDK 17+"

NODE_V=$(node -v)
success "Node.js $NODE_V"

# Check ANDROID_HOME
if [ -z "$ANDROID_HOME" ]; then
  if [ -d "$HOME/Android/Sdk" ]; then
    export ANDROID_HOME="$HOME/Android/Sdk"
  elif [ -d "$HOME/Library/Android/sdk" ]; then
    export ANDROID_HOME="$HOME/Library/Android/sdk"
  else
    fail "ANDROID_HOME not set. Install Android Studio first."
  fi
fi
success "Android SDK: $ANDROID_HOME"

# Install dependencies
step "Installing dependencies..."
npm install
success "Dependencies installed"

# Build the web app
step "Building PWA..."
npm run build
success "PWA built → dist/"

# Initialize Capacitor if needed
if [ ! -f "capacitor.config.ts" ]; then
  step "Initializing Capacitor..."
  npx cap init "Gothic AI" "app.lovable.gothicai" --web-dir dist
  success "Capacitor initialized"
fi

# Add Android platform if needed
if [ ! -d "android" ]; then
  step "Adding Android platform..."
  npx cap add android
  success "Android platform added"
fi

# Sync web → native
step "Syncing web assets to Android..."
npx cap sync android
success "Assets synced"

# Patch AndroidManifest for permissions
MANIFEST="android/app/src/main/AndroidManifest.xml"
if [ -f "$MANIFEST" ]; then
  step "Patching Android permissions..."
  
  # Check if permissions already added
  if ! grep -q "SYSTEM_ALERT_WINDOW" "$MANIFEST"; then
    sed -i '/<uses-permission android:name="android.permission.INTERNET"/a \
    <uses-permission android:name="android.permission.SYSTEM_ALERT_WINDOW" />\
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE" />\
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE_SPECIAL_USE" />\
    <uses-permission android:name="android.permission.RECORD_AUDIO" />\
    <uses-permission android:name="android.permission.QUERY_ALL_PACKAGES" />\
    <uses-permission android:name="android.permission.READ_CONTACTS" />\
    <uses-permission android:name="android.permission.SEND_SMS" />\
    <uses-permission android:name="android.permission.CALL_PHONE" />\
    <uses-permission android:name="android.permission.CAMERA" />\
    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />\
    <uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED" />' "$MANIFEST"
    success "Permissions patched"
  else
    success "Permissions already present"
  fi
fi

# Create Kotlin native bridge files
KOTLIN_DIR="android/app/src/main/java/app/lovable/gothicai"
if [ ! -d "$KOTLIN_DIR" ]; then
  mkdir -p "$KOTLIN_DIR"
fi

# NotificationListenerService
if [ ! -f "$KOTLIN_DIR/NyxNotificationListener.kt" ]; then
  step "Creating NotificationListenerService..."
  cat > "$KOTLIN_DIR/NyxNotificationListener.kt" << 'KOTLIN'
package app.lovable.gothicai

import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import android.content.Intent

class NyxNotificationListener : NotificationListenerService() {
    companion object {
        const val ACTION_NOTIFICATION = "app.lovable.gothicai.NOTIFICATION"
        const val EXTRA_TITLE = "title"
        const val EXTRA_TEXT = "text"
        const val EXTRA_PACKAGE = "package"
    }

    override fun onNotificationPosted(sbn: StatusBarNotification?) {
        sbn?.notification?.extras?.let { extras ->
            val title = extras.getCharSequence("android.title")?.toString() ?: ""
            val text = extras.getCharSequence("android.text")?.toString() ?: ""
            val pkg = sbn.packageName ?: ""
            
            val intent = Intent(ACTION_NOTIFICATION).apply {
                putExtra(EXTRA_TITLE, title)
                putExtra(EXTRA_TEXT, text)
                putExtra(EXTRA_PACKAGE, pkg)
            }
            sendBroadcast(intent)
        }
    }

    override fun onNotificationRemoved(sbn: StatusBarNotification?) {}
}
KOTLIN
  success "NotificationListener created"
fi

# NyxOverlayService for floating avatar
if [ ! -f "$KOTLIN_DIR/NyxOverlayService.kt" ]; then
  step "Creating OverlayService..."
  cat > "$KOTLIN_DIR/NyxOverlayService.kt" << 'KOTLIN'
package app.lovable.gothicai

import android.app.Service
import android.content.Intent
import android.graphics.PixelFormat
import android.os.IBinder
import android.view.Gravity
import android.view.WindowManager
import android.webkit.WebView
import android.webkit.WebViewClient
import android.webkit.WebSettings

class NyxOverlayService : Service() {
    private var windowManager: WindowManager? = null
    private var overlayView: WebView? = null

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        windowManager = getSystemService(WINDOW_SERVICE) as WindowManager
        
        overlayView = WebView(this).apply {
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.mixedContentMode = WebSettings.MIXED_CONTENT_ALWAYS_ALLOW
            setBackgroundColor(0x00000000)
            webViewClient = WebViewClient()
            loadUrl("file:///android_asset/public/nyx-overlay.html")
        }

        val params = WindowManager.LayoutParams(
            300, 400,
            WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
                WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL or
                WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
            PixelFormat.TRANSLUCENT
        ).apply {
            gravity = Gravity.BOTTOM or Gravity.END
            x = 20
            y = 100
        }

        windowManager?.addView(overlayView, params)
    }

    override fun onDestroy() {
        overlayView?.let { windowManager?.removeView(it) }
        super.onDestroy()
    }
}
KOTLIN
  success "OverlayService created"
fi

# AppControlPlugin for Capacitor
if [ ! -f "$KOTLIN_DIR/AppControlPlugin.kt" ]; then
  step "Creating AppControlPlugin..."
  cat > "$KOTLIN_DIR/AppControlPlugin.kt" << 'KOTLIN'
package app.lovable.gothicai

import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import android.content.Intent
import android.content.pm.PackageManager

@CapacitorPlugin(name = "AppControl")
class AppControlPlugin : Plugin() {
    
    @PluginMethod
    fun launchApp(call: PluginCall) {
        val packageName = call.getString("packageName") ?: run {
            call.reject("Package name required")
            return
        }
        try {
            val intent = context.packageManager.getLaunchIntentForPackage(packageName)
            if (intent != null) {
                context.startActivity(intent)
                call.resolve()
            } else {
                call.reject("App not found: $packageName")
            }
        } catch (e: Exception) {
            call.reject("Failed to launch: ${e.message}")
        }
    }

    @PluginMethod
    fun getInstalledApps(call: PluginCall) {
        val pm = context.packageManager
        val apps = pm.getInstalledApplications(PackageManager.GET_META_DATA)
        val result = apps
            .filter { pm.getLaunchIntentForPackage(it.packageName) != null }
            .map { 
                mapOf(
                    "packageName" to it.packageName,
                    "label" to pm.getApplicationLabel(it).toString()
                )
            }
        val ret = com.getcapacitor.JSObject()
        ret.put("apps", com.getcapacitor.JSArray(result))
        call.resolve(ret)
    }

    @PluginMethod
    fun openSettings(call: PluginCall) {
        val intent = Intent(android.provider.Settings.ACTION_SETTINGS)
        context.startActivity(intent)
        call.resolve()
    }
}
KOTLIN
  success "AppControlPlugin created"
fi

echo ""
echo "================================================"
echo -e "${GREEN}🖤 Build complete!${NC}"
echo ""
echo "Next steps:"
echo "  1. Open in Android Studio:  npx cap open android"
echo "  2. In Android Studio: Build → Build APK"
echo "  3. APK will be at: android/app/build/outputs/apk/debug/"
echo "  4. Transfer APK to your Moto G5 Stylus and install"
echo ""
echo "To run directly on connected device:"
echo "  npx cap run android"
echo ""
echo "To enable notification access:"
echo "  Settings → Apps → Special access → Notification access → Gothic AI"
echo ""
echo "To enable overlay:"
echo "  Settings → Apps → Special access → Display over other apps → Gothic AI"
echo "================================================"
