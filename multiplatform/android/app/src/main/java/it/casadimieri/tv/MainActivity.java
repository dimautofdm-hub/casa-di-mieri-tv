package it.casadimieri.tv;

import android.app.Activity;
import android.content.*;
import android.content.pm.*;
import android.graphics.drawable.Drawable;
import android.provider.Settings;
import java.util.*;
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
    private FrameLayout bootOverlay;
    private boolean bootVisible=false;
    private int bootEpoch=0;
    private TextView status;
    private String configured = "";
    private URI allowed;
    private LinearLayout bar;
    private ScrollView apps;
    private GridLayout appGrid;
    private Button appButton;
    private boolean appMode = false;
    private boolean automaticFallback = false;
    private boolean foreground = false;
    private final android.os.Handler retryHandler = new android.os.Handler(android.os.Looper.getMainLooper());
    private final Runnable retryHome = () -> { if (foreground && automaticFallback && !configured.isEmpty()) openHome(); };
    private static final String ANDROID_PAGE = "/local/casa-di-mieri-tv-v03/android-tv.html";

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(Color.rgb(2,15,48));
        bar = new LinearLayout(this);
        bar.setPadding(16,8,16,8);
        Button home = button("Casa", v -> openHome());
        Button back = button("Indietro", v -> goBack());
        Button settings = button("Impostazioni", v -> configure());
        Button fullscreen = button("Schermo intero", v -> { showWeb(); bar.setVisibility(View.GONE); status.setVisibility(View.GONE); web.requestFocus(); });
        appButton = button("App", v -> showApps());
        Button defaultHome = button("Launcher predefinito", v -> chooseHome());
        bar.addView(home); bar.addView(appButton); bar.addView(back); bar.addView(settings); bar.addView(defaultHome); bar.addView(fullscreen);
        status = new TextView(this);
        status.setTextColor(Color.WHITE);
        status.setPadding(16,8,16,8);
        status.setText("Casa Di Mieri TV · Anteprima 3.0");
        root.addView(bar); root.addView(status);
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(2,15,48));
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
                if ("cdm-android".equals(req.getUrl().getScheme())) {
                    if (trustedAndroidPage(view.getUrl())) nativeAction(req.getUrl());
                    return true;
                }
                boolean ok = sameOrigin(req.getUrl().toString());
                if (!ok) status.setText("Navigazione esterna bloccata. Apri Impostazioni per cambiare server.");
                return !ok;
            }
            @Override public void onPageCommitVisible(WebView view, String url) {
                if (sameOrigin(url)) hideBoot();
            }
            @Override public void onPageFinished(WebView view, String url) {
                if (sameOrigin(url)) status.setText("Casa Di Mieri TV · " + allowed.getHost());
                if (trustedAndroidPage(url)) view.evaluateJavascript("window.cdmAndroidNative=true;", null);
            }
            @Override public void onReceivedError(WebView view, WebResourceRequest req, WebResourceError error) {
                if (req.isForMainFrame() && !appMode) showConnectionFallback();
            }
        });
        root.addView(web, new LinearLayout.LayoutParams(-1,0,1));
        apps = new ScrollView(this);
        apps.setFillViewport(true);
        apps.setVisibility(View.GONE);
        appGrid = new GridLayout(this);
        appGrid.setColumnCount(5);
        appGrid.setPadding(dp(16),dp(8),dp(16),dp(16));
        apps.addView(appGrid);
        root.addView(apps, new LinearLayout.LayoutParams(-1,0,1));
        FrameLayout shell = new FrameLayout(this);
        shell.setBackgroundColor(Color.rgb(2,15,48));
        shell.addView(root,new FrameLayout.LayoutParams(-1,-1));
        bootOverlay = new FrameLayout(this);
        bootOverlay.setBackgroundColor(Color.rgb(2,15,48));
        bootOverlay.setClickable(true);
        bootOverlay.setFocusable(true);
        ImageView splash = new ImageView(this);
        splash.setImageResource(R.drawable.cdm_splash);
        splash.setScaleType(ImageView.ScaleType.CENTER_CROP);
        bootOverlay.addView(splash,new FrameLayout.LayoutParams(-1,-1));
        LinearLayout loading = new LinearLayout(this);
        loading.setGravity(android.view.Gravity.CENTER);
        loading.setOrientation(LinearLayout.HORIZONTAL);
        int height = getResources().getDisplayMetrics().heightPixels;
        ProgressBar ring = new ProgressBar(this);
        ring.setIndeterminate(true);
        ring.setIndeterminateTintList(android.content.res.ColorStateList.valueOf(Color.rgb(255,220,145)));
        int ringSize = Math.round(height * .065f);
        loading.addView(ring,new LinearLayout.LayoutParams(ringSize,ringSize));
        TextView label = new TextView(this);
        label.setText("Connessione in corso…");
        label.setTextColor(Color.WHITE);
        label.setTextSize(android.util.TypedValue.COMPLEX_UNIT_PX,height*.035f);
        label.setShadowLayer(dp(3),0,dp(2),Color.BLACK);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-2,-2);
        lp.leftMargin = Math.round(getResources().getDisplayMetrics().widthPixels*.021f);
        loading.addView(label,lp);
        FrameLayout.LayoutParams loadingParams = new FrameLayout.LayoutParams(-1,-2,android.view.Gravity.BOTTOM | android.view.Gravity.CENTER_HORIZONTAL);
        loadingParams.bottomMargin = Math.round(height*.035f);
        bootOverlay.addView(loading,loadingParams);
        bootOverlay.setVisibility(View.GONE);
        shell.addView(bootOverlay,new FrameLayout.LayoutParams(-1,-1));
        setContentView(shell);
        configured = getPreferences(MODE_PRIVATE).getString("url","");
        if (configured.isEmpty()) showApps(); else openHome();
    }
    private void showBoot() {
        if(bootOverlay==null)return;
        final int epoch=++bootEpoch;
        bootVisible=true;
        bootOverlay.setAlpha(1f);
        bootOverlay.setVisibility(View.VISIBLE);
        bootOverlay.requestFocus();
        bootOverlay.postDelayed(() -> {
            if(bootVisible&&epoch==bootEpoch){
                showConnectionFallback();
            }
        },12000);
    }
    private void showConnectionFallback() {
        showApps();
        automaticFallback=true;
        status.setText("Home Assistant non raggiungibile · nuovo tentativo automatico");
        scheduleRetry();
    }
    private void scheduleRetry() {
        retryHandler.removeCallbacks(retryHome);
        if (foreground && automaticFallback) retryHandler.postDelayed(retryHome, 8000);
    }
    private void cancelRetry() {
        automaticFallback=false;
        retryHandler.removeCallbacks(retryHome);
    }
    private void hideBoot() {
        bootEpoch++;
        bootVisible=false;
        if(bootOverlay!=null){bootOverlay.setVisibility(View.GONE);bootOverlay.setAlpha(1f);}
        if(web!=null&&!appMode)web.requestFocus();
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
        cancelRetry();
        showWeb();
        allowed=validate(configured);
        if (allowed==null) { configure(); return; }
        status.setText("Connessione…");
        showBoot();
        web.loadUrl(configured+"?cdm_boot="+System.currentTimeMillis());
    }
    private void goBack() {
        if (appMode) { if (configured.isEmpty()) showApps(); else showWeb(); return; }
        if (trustedAndroidPage(web.getUrl())) {
            web.evaluateJavascript("(function(){var b=document.getElementById('back');if(b&&b.offsetWidth&&b.offsetHeight)b.click()})()",null);
            return;
        }
        if (web.canGoBack()) web.goBack();
    }
    @Override public void onBackPressed() { goBack(); }
    @Override public boolean dispatchKeyEvent(KeyEvent event) {
        if (event.getKeyCode()==KeyEvent.KEYCODE_TV_INPUT) {
            if(event.getAction()==KeyEvent.ACTION_UP) openInputs();
            return true;
        }
        if(bootVisible){
            if(event.getAction()==KeyEvent.ACTION_UP&&(event.getKeyCode()==KeyEvent.KEYCODE_BACK||event.getKeyCode()==KeyEvent.KEYCODE_MENU)){hideBoot();showApps();}
            return true;
        }
        if (event.getKeyCode()==KeyEvent.KEYCODE_MENU && event.getAction()==KeyEvent.ACTION_UP) {
            bar.setVisibility(View.VISIBLE); status.setVisibility(View.VISIBLE); showApps(); return true;
        }
        return super.dispatchKeyEvent(event);
    }
    private void openInputs() {
        if (!InputActivity.showInputs(this)) Toast.makeText(this,"Selettore sorgenti non disponibile",Toast.LENGTH_SHORT).show();
    }
    private int dp(int value) { return Math.round(value * getResources().getDisplayMetrics().density); }
    private void showWeb() {
        appMode=false;
        if(apps!=null) apps.setVisibility(View.GONE);
        if(web!=null) { web.setVisibility(View.VISIBLE); web.requestFocus(); }
        if(bar!=null) bar.setVisibility(View.GONE);
        if(status!=null) status.setVisibility(View.GONE);
    }
    private boolean trustedAndroidPage(String raw) {
        URI u = raw == null ? null : validate(raw);
        return u != null && sameOrigin(raw) && ANDROID_PAGE.equals(u.getPath());
    }
    private void nativeAction(Uri u) {
        if (!"open".equals(u.getHost()) || u.getPathSegments().size()!=1 || u.getQuery()!=null || u.getFragment()!=null) return;
        String action=u.getPathSegments().get(0);
        if ("apps".equals(action)) { showApps(); return; }
        if ("inputs".equals(action)) { openInputs(); return; }
        if ("settings".equals(action)) { configure(); return; }
        if ("home-settings".equals(action)) { chooseHome(); return; }
        String pkg;
        switch(action) {
            case "TV": pkg="com.mediatek.wwtv.tvcenter"; break;
            case "Netflix": pkg="com.netflix.ninja"; break;
            case "Prime Video": pkg="com.amazon.amazonvideo.livingroom"; break;
            case "YouTube": pkg="com.google.android.youtube.tv"; break;
            case "DAZN": pkg="com.dazn"; break;
            case "RaiPlay": pkg="it.rainet.androidtv"; break;
            case "Mediaset Infinity": pkg="it.mediaset.infinitytv"; break;
            case "Apple TV": pkg="com.apple.atve.androidtv.appletv"; break;
            case "Play Store": pkg="com.android.vending"; break;
            case "TiviMate (Android)": pkg="ar.tvplayer.tv"; break;
            case "Downloader": pkg="com.esaba.downloader"; break;
            case "MaxPlayer": pkg="tv.maxplayer.android"; break;
            default: return;
        }
        Intent intent=getPackageManager().getLeanbackLaunchIntentForPackage(pkg);
        if(intent==null) intent=getPackageManager().getLaunchIntentForPackage(pkg);
        boolean ok=false;
        if(intent!=null) try { startActivity(intent); ok=true; } catch(ActivityNotFoundException | SecurityException ignored) {}
        web.evaluateJavascript("if(window.cdmAndroidResult)window.cdmAndroidResult("+ok+");",null);
        if(!ok) Toast.makeText(this,"Applicazione non disponibile",Toast.LENGTH_SHORT).show();
    }
    private void chooseHome() {
        try {
            startActivity(new Intent(Settings.ACTION_HOME_SETTINGS));
        } catch (ActivityNotFoundException | SecurityException e) {
            new AlertDialog.Builder(this).setTitle("Launcher predefinito")
                .setMessage("La TV potrebbe non consentire il cambio della Home. Casa Di Mieri resta disponibile come app normale. Nessun launcher originale è stato disattivato.")
                .setPositiveButton("OK",null).show();
        }
    }
    private void showApps() {
        cancelRetry();
        hideBoot();
        appMode=true;
        bar.setVisibility(View.VISIBLE); status.setVisibility(View.VISIBLE);
        web.setVisibility(View.GONE); apps.setVisibility(View.VISIBLE);
        status.setText("Le tue app · Tieni premuto OK per aggiungere o rimuovere dai preferiti");
        appGrid.removeAllViews();
        PackageManager pm=getPackageManager();
        Map<String,ResolveInfo> found=new LinkedHashMap<>();
        for(String category:new String[]{Intent.CATEGORY_LEANBACK_LAUNCHER,Intent.CATEGORY_LAUNCHER}) {
            Intent query=new Intent(Intent.ACTION_MAIN).addCategory(category);
            for(ResolveInfo ri:pm.queryIntentActivities(query,0)) {
                if(ri.activityInfo==null || getPackageName().equals(ri.activityInfo.packageName)) continue;
                found.putIfAbsent(ri.activityInfo.packageName,ri);
            }
        }
        Set<String> favorites=new HashSet<>(getPreferences(MODE_PRIVATE).getStringSet("favorites",Collections.emptySet()));
        ArrayList<ResolveInfo> entries=new ArrayList<>(found.values());
        entries.sort((a,b)->{
            int priority=Boolean.compare(favorites.contains(b.activityInfo.packageName), favorites.contains(a.activityInfo.packageName));
            return priority!=0?priority:a.loadLabel(pm).toString().compareToIgnoreCase(b.loadLabel(pm).toString());
        });
        int width=Math.max(dp(100),(getResources().getDisplayMetrics().widthPixels-dp(72))/5);
        for(ResolveInfo ri:entries) {
            String pkg=ri.activityInfo.packageName;
            Button tile=button((favorites.contains(pkg)?"★ ":"")+ri.loadLabel(pm), v->{
                Intent launch=new Intent(Intent.ACTION_MAIN)
                    .setComponent(new ComponentName(pkg,ri.activityInfo.name))
                    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK|Intent.FLAG_ACTIVITY_RESET_TASK_IF_NEEDED);
                try { startActivity(launch); }
                catch(ActivityNotFoundException|SecurityException e) { Toast.makeText(this,"App non avviabile",Toast.LENGTH_SHORT).show(); }
            });
            Drawable icon=ri.loadIcon(pm);
            if(icon!=null) {
                icon.setBounds(0,0,dp(48),dp(48));
                tile.setCompoundDrawables(null,icon,null,null);
                tile.setCompoundDrawablePadding(dp(5));
            }
            tile.setMaxLines(2); tile.setTextSize(13);
            tile.setOnLongClickListener(v->{
                Set<String> updated=new HashSet<>(getPreferences(MODE_PRIVATE).getStringSet("favorites",Collections.emptySet()));
                if(!updated.add(pkg))updated.remove(pkg);
                getPreferences(MODE_PRIVATE).edit().putStringSet("favorites",updated).apply();
                showApps(); return true;
            });
            GridLayout.LayoutParams lp=new GridLayout.LayoutParams();
            lp.width=width; lp.height=dp(106); lp.setMargins(dp(4),dp(4),dp(4),dp(4));
            appGrid.addView(tile,lp);
        }
        if(appGrid.getChildCount()>0)appGrid.getChildAt(0).requestFocus(); else appButton.requestFocus();
    }
    @Override protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent); setIntent(intent);
        if(intent.hasCategory(Intent.CATEGORY_HOME)) {
            if(configured.isEmpty())showApps(); else openHome();
        }
    }
    @Override protected void onPause() { foreground=false; retryHandler.removeCallbacks(retryHome); web.onPause(); super.onPause(); }
    @Override protected void onResume() { super.onResume(); foreground=true; if(web!=null){web.onResume(); if(automaticFallback) scheduleRetry(); else if(!appMode&&!bootVisible)showWeb();} }
    @Override protected void onDestroy() { cancelRetry(); web.destroy(); super.onDestroy(); }
}
