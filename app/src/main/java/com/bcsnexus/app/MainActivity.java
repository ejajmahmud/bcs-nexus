package com.bcsnexus.app;

import android.app.Activity;
import android.os.Bundle;
import android.view.WindowInsets;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import java.io.IOException;
import java.util.HashMap;
import java.util.Map;

public final class MainActivity extends Activity {
    private WebView browser;
    private static final String ORIGIN = "https://nexus.invalid/";
    private static final Map<String,String> FILES = new HashMap<>();
    static {
        FILES.put("index.html", "text/html");
        FILES.put("sittings.js", "text/javascript");
        FILES.put("sittings-ui.js", "text/javascript");
        FILES.put("study-pack.js", "text/javascript");
        FILES.put("reader.js", "text/javascript");
        FILES.put("previous.js", "text/javascript");
        FILES.put("review.js", "text/javascript");
        FILES.put("plan.js", "text/javascript");
        FILES.put("annual.png", "image/png");
        FILES.put("studio.png", "image/png");
        FILES.put("latin.woff2", "font/woff2");
        FILES.put("bengali.woff2", "font/woff2");
        FILES.put("studio.css", "text/css");
        FILES.put("samir.ttf", "font/ttf");
        FILES.put("app.css", "text/css");
        FILES.put("app.js", "text/javascript");
        FILES.put("icons.js", "text/javascript");
        FILES.put("bank.js", "text/javascript");
        FILES.put("checks.js", "text/javascript");
    }

    @Override protected void onCreate(Bundle savedState) {
        super.onCreate(savedState);
        browser = new WebView(this);
        FrameLayout frame = new FrameLayout(this);
        frame.addView(browser);
        frame.setOnApplyWindowInsetsListener((view, insets) -> {
            if (android.os.Build.VERSION.SDK_INT >= 30) {
                android.graphics.Insets bars = insets.getInsets(WindowInsets.Type.systemBars()
                    | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                view.setPadding(bars.left, bars.top, bars.right, bars.bottom);
            }
            return insets;
        });
        browser.getSettings().setAllowFileAccess(false);
        browser.getSettings().setAllowContentAccess(false);
        browser.getSettings().setDomStorageEnabled(true);
        browser.getSettings().setJavaScriptEnabled(true);
        browser.getSettings().setBlockNetworkLoads(true);
        browser.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                return true;
            }

            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
                String url = req.getUrl().toString();
                String file = url.startsWith(ORIGIN) ? url.substring(ORIGIN.length()) : "";
                if (file.matches("facsimiles/[a-zA-Z0-9-]{3,60}[.]webp")) {
                    try {
                        return new WebResourceResponse("image/webp", null, getAssets().open(file));
                    } catch (IOException missing) {
                        return new WebResourceResponse("text/plain", "UTF-8", null);
                    }
                }
                if (file.matches("plates/p[0-9]{1,4}[.](png|jpg)")) {
                    String type = file.endsWith(".png") ? "image/png" : "image/jpeg";
                    try {
                        return new WebResourceResponse(type, null, getAssets().open(file));
                    } catch (IOException missing) {
                        return new WebResourceResponse("text/plain", "UTF-8", null);
                    }
                }
                if (FILES.containsKey(file)) {
                    try {
                        return new WebResourceResponse(FILES.get(file), file.endsWith(".ttf") || file.endsWith(".woff2") || file.endsWith(".png") ? null : "UTF-8", getAssets().open(file));
                    } catch (IOException ignored) {
                        // A missing resource must fail locally.
                    }
                }
                return new WebResourceResponse("text/plain", "UTF-8", null);
            }
        });
        setContentView(frame);
        if (android.os.Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::navigateBack);
        }
        browser.loadUrl(ORIGIN + "index.html");
    }

    @SuppressWarnings("deprecation")
    @Override public void onBackPressed() {
        navigateBack();
    }

    private void navigateBack() {
        browser.evaluateJavascript("window.nexusBack ? window.nexusBack() : false", result -> {
            if (!"true".equals(result)) finish();
        });
    }

    @Override protected void onDestroy() {
        ((FrameLayout)browser.getParent()).removeView(browser);
        browser.destroy();
        super.onDestroy();
    }
}
