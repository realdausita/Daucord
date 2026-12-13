package com.daucord.android

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Bundle
import android.webkit.CookieManager
import android.webkit.PermissionRequest
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebChromeClient.FileChooserParams
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.ComponentActivity
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.content.ContextCompat
import androidx.webkit.WebViewCompat

class MainActivity : ComponentActivity() {
    private lateinit var webView: WebView
    private var filePathCallback: ValueCallback<Array<Uri>>? = null
    private var fallbackInjection: String? = null

    private val fileChooserLauncher =
        registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
            val callback = filePathCallback
            filePathCallback = null
            if (callback == null) return@registerForActivityResult
            val uris = if (result.resultCode == RESULT_OK && result.data != null) {
                FileChooserParams.parseResult(result.resultCode, result.data)
            } else {
                null
            }
            callback.onReceiveValue(uris)
        }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        webView = WebView(this)
        setContentView(webView)

        with(webView.settings) {
            javaScriptEnabled = true
            domStorageEnabled = true
            allowFileAccess = false
            allowContentAccess = false
            mediaPlaybackRequiresUserGesture = false
            mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
        }

        CookieManager.getInstance().setAcceptCookie(true)
        CookieManager.getInstance().setAcceptThirdPartyCookies(webView, true)

        webView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView?, request: WebResourceRequest?): Boolean {
                val url = request?.url ?: return false
                val host = url.host ?: ""
                return if (host == "discord.com" || host.endsWith(".discord.com")) {
                    false
                } else {
                    openExternal(url)
                    true
                }
            }

            override fun onPageStarted(view: WebView?, url: String?, favicon: android.graphics.Bitmap?) {
                super.onPageStarted(view, url, favicon)
                val injection = fallbackInjection
                if (injection != null && url != null && url.contains("discord.com")) {
                    view?.evaluateJavascript(injection) {}
                }
            }
        }

        webView.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(
                webView: WebView?,
                callback: ValueCallback<Array<Uri>>?,
                params: FileChooserParams?
            ): Boolean {
                filePathCallback?.onReceiveValue(null)
                filePathCallback = callback
                return try {
                    val intent = params?.createIntent()
                    if (intent == null) {
                        filePathCallback = null
                        false
                    } else {
                        fileChooserLauncher.launch(intent)
                        true
                    }
                } catch (e: Exception) {
                    filePathCallback = null
                    false
                }
            }

            override fun onPermissionRequest(request: PermissionRequest?) {
                if (request == null) return
                val granted = request.resources.filter { resource ->
                    (resource == PermissionRequest.RESOURCE_AUDIO_CAPTURE && hasPermission(Manifest.permission.RECORD_AUDIO)) ||
                        (resource == PermissionRequest.RESOURCE_VIDEO_CAPTURE && hasPermission(Manifest.permission.CAMERA))
                }.toTypedArray()
                if (granted.isNotEmpty()) request.grant(granted) else request.deny()
            }
        }

        webView.setDownloadListener { url, _, _, _, _ ->
            openExternal(Uri.parse(url))
        }

        setupInjection()

        if (savedInstanceState == null) {
            webView.loadUrl("https://discord.com/channels/@me")
        } else {
            webView.restoreState(savedInstanceState)
        }

        requestVoicePermissions()
    }

    private fun setupInjection() {
        val bundle = try {
            assets.open("daucord.js").bufferedReader().use { it.readText() }
        } catch (e: Exception) {
            ""
        }
        if (bundle.isBlank()) return

        val script = POLYFILL + "\n" + bundle
        try {
            WebViewCompat.addDocumentStartJavaScript(webView, script, setOf("https://*.discord.com/*"))
        } catch (e: Exception) {
            // Older WebView providers do not support document-start scripts;
            // fall back to injecting on page start.
            fallbackInjection = script
        }
    }

    private fun hasPermission(permission: String): Boolean =
        ContextCompat.checkSelfPermission(this, permission) == PackageManager.PERMISSION_GRANTED

    private fun requestVoicePermissions() {
        val missing = listOf(Manifest.permission.RECORD_AUDIO, Manifest.permission.CAMERA)
            .filter { !hasPermission(it) }
            .toTypedArray()
        if (missing.isNotEmpty()) {
            requestPermissions(missing, REQUEST_VOICE_PERMISSIONS)
        }
    }

    private fun openExternal(uri: Uri) {
        try {
            startActivity(Intent(Intent.ACTION_VIEW, uri).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
        } catch (e: Exception) {
            // No handler installed; ignore.
        }
    }

    override fun onBackPressed() {
        if (::webView.isInitialized && webView.canGoBack()) {
            webView.goBack()
        } else {
            super.onBackPressed()
        }
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        if (::webView.isInitialized) webView.saveState(outState)
    }

    override fun onPause() {
        super.onPause()
        if (::webView.isInitialized) webView.onPause()
    }

    override fun onResume() {
        super.onResume()
        if (::webView.isInitialized) webView.onResume()
    }

    override fun onDestroy() {
        if (::webView.isInitialized) webView.destroy()
        super.onDestroy()
    }

    companion object {
        private const val REQUEST_VOICE_PERMISSIONS = 1001

        // Minimal userscript-manager polyfills so the standalone userscript bundle can run
        // in a plain WebView (no Tampermonkey/Violentmonkey present).
        private const val POLYFILL = """
window.unsafeWindow = window;
window.GM_xmlhttpRequest = function(details) {
  var controller = new AbortController();
  var timer = null;
  if (details.timeout) {
    timer = setTimeout(function() {
      try { controller.abort(); } catch (e) {}
      if (details.ontimeout) details.ontimeout();
    }, details.timeout);
  }
  var done = function() { if (timer) clearTimeout(timer); };
  fetch(details.url, {
    method: details.method || "GET",
    headers: details.headers || undefined,
    body: details.data || undefined,
    signal: controller.signal,
    credentials: "include"
  }).then(async function(res) {
    done();
    var headersStr = "";
    res.headers.forEach(function(v, k) { headersStr += k + ": " + v + "\r\n"; });
    var out = { responseText: "", responseHeaders: headersStr, status: res.status, statusText: res.statusText, finalUrl: res.url };
    try {
      if (details.responseType === "blob") out.response = await res.blob();
      else if (details.responseType === "arrayBuffer") out.response = await res.arrayBuffer();
      else if (details.responseType === "json") out.response = JSON.parse(await res.text());
      else { out.responseText = await res.text(); out.response = out.responseText; }
    } catch (e) { /* keep empty response */ }
    if (details.onload) details.onload(out);
  }).catch(function(err) {
    done();
    if (details.onerror) details.onerror({ error: String(err) });
  });
  return { abort: function() { try { controller.abort(); } catch (e) {} } };
};
"""
    }
}
