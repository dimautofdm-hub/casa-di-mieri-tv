package it.casadimieri.tv;

import android.app.Activity;
import android.app.AlertDialog;
import android.os.Bundle;
import android.net.Uri;
import android.graphics.Color;
import android.view.KeyEvent;
import android.view.View;
import android.webkit.*;
import android.widget.*;
import java.net.URI;
import java.util.Locale;

public class MainActivity extends Activity {
    private WebView web;
    private TextView status;
    private String configured = "";
    private URI allowed;
    private LinearLayout bar;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(Color.rgb(16,45,70));
        bar = new LinearLayout(this);
        bar.setPadding(16,8,16,8);
        Button home = button("Casa", v -> openHome());
        Button back = button("Indietro", v -> goBack());
        Button settings = button("Impostazioni", v -> configure());
        Button fullscreen = button("Schermo intero", v -> bar.setVisibility(View.GONE));
        bar.addView(home); bar.addView(back); bar.addView(settings); bar.addView(fullscreen);
        status = new TextView(this);
        status.setTextColor(Color.WHITE);
        status.setPadding(16,8,16,8);
        status.setText("Casa Di Mieri TV · Anteprima 3.0");
        root.addView(bar); root.addView(status);
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(16,45,70));
        web.setFocusable(true); web.setFocusableInTouchMode(true);
        WebSettings ws = web.getSettings();
        ws.setJavaScriptEnabled(true);
        ws.setDomStorageEnabled(true);
        ws.setAllowFileAccess(false);
        ws.setAllowContentAccess(false);
        ws.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        ws.setMediaPlaybackRequiresUserGesture(true);
        ws.setSupportMultipleWindows(false);
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                if (!req.isForMainFrame()) return false;
                boolean ok = sameOrigin(req.getUrl().toString());
                if (!ok) status.setText("Navigazione esterna bloccata. Apri Impostazioni per cambiare server.");
                return !ok;
            }
            @Override public void onPageFinished(WebView view, String url) {
                if (sameOrigin(url)) status.setText("Casa Di Mieri TV · " + allowed.getHost());
            }
            @Override public void onReceivedError(WebView view, WebResourceRequest req, WebResourceError error) {
                if (req.isForMainFrame()) status.setText("Pagina non raggiungibile. Verifica rete, indirizzo e percorso.");
            }
        });
        root.addView(web, new LinearLayout.LayoutParams(-1,0,1));
        setContentView(root);
        configured = getPreferences(MODE_PRIVATE).getString("url","");
        if (configured.isEmpty()) settings.requestFocus(); else openHome();
    }
    private Button button(String text, View.OnClickListener action) {
        Button b = new Button(this); b.setText(text); b.setAllCaps(false);
        b.setFocusable(true); b.setOnClickListener(action); return b;
    }
    private static boolean privateV4(String host) {
        String[] parts = host.split("\\.",-1);
        if (parts.length != 4) return false;
        int[] a = new int[4];
        try {
            for (int i=0;i<4;i++) {
                if (!parts[i].matches("0|[1-9][0-9]{0,2}")) return false;
                a[i] = Integer.parseInt(parts[i]); if (a[i]>255) return false;
            }
        } catch (Exception e) { return false; }
        return a[0]==10 || (a[0]==172 && a[1]>=16 && a[1]<=31) || (a[0]==192 && a[1]==168);
    }
    private static URI validate(String value) {
        try {
            URI u = new URI(value.trim());
            String s = u.getScheme(), h = u.getHost();
            if (h==null || u.getRawUserInfo()!=null || u.getPort()==0 || u.getPort()>65535) return null;
            if ("https".equalsIgnoreCase(s) || ("http".equalsIgnoreCase(s) && privateV4(h))) return u;
        } catch (Exception ignored) {}
        return null;
    }
    private static int port(URI u) {
        return u.getPort()!=-1 ? u.getPort() : "https".equalsIgnoreCase(u.getScheme())?443:80;
    }
    private boolean sameOrigin(String raw) {
        URI u = validate(raw);
        return u!=null && allowed!=null && u.getScheme().equalsIgnoreCase(allowed.getScheme())
            && u.getHost().equalsIgnoreCase(allowed.getHost()) && port(u)==port(allowed);
    }
    private void configure() {
        EditText input = new EditText(this);
        input.setSingleLine(true); input.setInputType(android.text.InputType.TYPE_CLASS_TEXT | android.text.InputType.TYPE_TEXT_VARIATION_URI);
        input.setHint("https://server/percorso"); input.setText(configured);
        AlertDialog dlg = new AlertDialog.Builder(this).setTitle("Collegamento Home Assistant")
            .setMessage("Inserisci l'indirizzo completo della pagina casa. HTTPS consigliato; HTTP solo per IP privati sulla LAN. Non inserire token o password nell'URL.")
            .setView(input).setNegativeButton("Annulla", null).setPositiveButton("Salva", null).create();
        dlg.setOnShowListener(x -> dlg.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(v -> {
            URI u = validate(input.getText().toString());
            if (u==null || u.getRawQuery()!=null || u.getRawFragment()!=null) { input.setError("URL HTTPS o IP privato valido, senza query o frammenti"); return; }
            configured=u.toASCIIString();
            getPreferences(MODE_PRIVATE).edit().putString("url",configured).apply();
            dlg.dismiss(); openHome();
        }));
        dlg.show();
    }
    private void openHome() {
        allowed=validate(configured);
        if (allowed==null) { configure(); return; }
        status.setText("Connessione…");
        web.loadUrl(configured);
        web.requestFocus();
    }
    private void goBack() {
        if (bar.getVisibility()!=View.VISIBLE) { bar.setVisibility(View.VISIBLE); return; }
        if (web.canGoBack()) web.goBack(); else bar.getChildAt(0).requestFocus();
    }
    @Override public void onBackPressed() { goBack(); }
    @Override public boolean dispatchKeyEvent(KeyEvent event) {
        if (event.getKeyCode()==KeyEvent.KEYCODE_MENU && event.getAction()==KeyEvent.ACTION_UP) {
            bar.setVisibility(View.VISIBLE); configure(); return true;
        }
        return super.dispatchKeyEvent(event);
    }
    @Override protected void onPause() { web.onPause(); super.onPause(); }
    @Override protected void onResume() { super.onResume(); if(web!=null)web.onResume(); }
    @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }
}
