package it.casadimieri.app;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Context;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.text.InputType;
import android.view.View;
import android.webkit.CookieManager;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.TextView;
import java.net.URI;
import java.util.Locale;

public class MainActivity extends Activity {
    private WebView web;
    private SharedPreferences prefs;
    private LinearLayout root;
    private String entry = "";
    private TextView status;

    static String valid(String raw) {
        try {
            URI u = new URI(raw.trim());
            if (!"https".equalsIgnoreCase(u.getScheme()) || u.getHost() == null ||
                u.getUserInfo() != null || u.getQuery() != null || u.getFragment() != null) return null;
            return u.toASCIIString();
        } catch (Exception e) { return null; }
    }

    private boolean sameOrigin(String raw) {
        try {
            URI a = new URI(entry), b = new URI(raw);
            int ap = a.getPort() < 0 ? 443 : a.getPort(), bp = b.getPort() < 0 ? 443 : b.getPort();
            return "https".equalsIgnoreCase(b.getScheme()) && b.getUserInfo() == null &&
                   a.getHost().equalsIgnoreCase(b.getHost()) && ap == bp;
        } catch (Exception e) { return false; }
    }

    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        prefs = getSharedPreferences("cdm", Context.MODE_PRIVATE);
        entry = prefs.getString("entry", "");
        root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(Color.rgb(6,21,47));
        root.setPadding(12,12,12,12);
        setContentView(root);

        LinearLayout bar = new LinearLayout(this);
        Button setup = new Button(this); setup.setText("Connessione");
        setup.setOnClickListener(v -> settings());
        Button reload = new Button(this); reload.setText("Ricarica");
        reload.setOnClickListener(v -> { if(valid(entry)!=null) web.loadUrl(entry); });
        bar.addView(setup); bar.addView(reload); root.addView(bar);
        status = new TextView(this); status.setTextColor(Color.WHITE);
        root.addView(status);
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(6,21,47));
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setAllowFileAccess(false);
        web.getSettings().setAllowContentAccess(false);
        web.getSettings().setMixedContentMode(android.webkit.WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        web.getSettings().setMediaPlaybackRequiresUserGesture(true);
        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web, false);
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView w, WebResourceRequest req) {
                return req.isForMainFrame() && !sameOrigin(req.getUrl().toString());
            }
            @Override public void onPageFinished(WebView w, String url) { CookieManager.getInstance().flush(); status.setText(""); }
            @Override public void onReceivedError(WebView w, WebResourceRequest req, android.webkit.WebResourceError error) {
                if(req.isForMainFrame()) status.setText("Connessione non riuscita. Controlla rete e indirizzo HTTPS.");
            }
        });
        root.addView(web, new LinearLayout.LayoutParams(-1,0,1));
        if(valid(entry)!=null) web.loadUrl(entry);
        else { status.setText("Collega Home Assistant per iniziare."); setup.requestFocus(); settings(); }
    }

    private void settings() {
        LinearLayout form=new LinearLayout(this);form.setOrientation(LinearLayout.VERTICAL);form.setPadding(24,16,24,16);
        TextView hint=new TextView(this);
        hint.setText("Inserisci l'indirizzo HTTPS del tuo Home Assistant, oppure il link completo alla dashboard Casa Di Mieri. Certificato valido richiesto.");
        form.addView(hint);
        EditText field=new EditText(this); field.setSingleLine(true); field.setInputType(InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_VARIATION_URI); field.setText(entry); field.setHint("https://homeassistant.example"); form.addView(field);
        AlertDialog d=new AlertDialog.Builder(this).setTitle("Collega la tua casa").setView(form).setNegativeButton("Annulla",null).setPositiveButton("Connetti",null).setNeutralButton("Scollega",null).create();
        d.setOnShowListener(v -> {
            d.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(x -> {
                String url=valid(field.getText().toString());
                if(url==null){field.setError("Indirizzo HTTPS valido richiesto");return;}
                if(!entry.isEmpty()&&!sameOrigin(url)) {
                    web.stopLoading(); web.loadUrl("about:blank");
                    CookieManager.getInstance().removeAllCookies(done -> {
                        android.webkit.WebStorage.getInstance().deleteAllData();
                        saveAndLoad(url);
                    });
                } else saveAndLoad(url);
                d.dismiss();
            });
            d.getButton(AlertDialog.BUTTON_NEUTRAL).setOnClickListener(x -> {
                entry="";prefs.edit().remove("entry").apply();web.stopLoading();web.loadUrl("about:blank");
                CookieManager.getInstance().removeAllCookies(null);android.webkit.WebStorage.getInstance().deleteAllData();
                status.setText("Scollegato.");d.dismiss();
            });
        });d.show();
    }

    private void saveAndLoad(String url){entry=url;prefs.edit().putString("entry",url).apply();web.loadUrl(entry);}
    @Override public void onBackPressed(){if(web!=null&&web.canGoBack())web.goBack();else super.onBackPressed();}
    @Override protected void onDestroy(){if(web!=null){root.removeView(web);web.destroy();}super.onDestroy();}
}
