package it.casadimieri.tv;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.ActivityNotFoundException;
import android.os.Bundle;
import android.widget.Toast;

/** Handle the system input-selector intent independently of the HOME activity. */
public class InputActivity extends Activity {
    static boolean showInputs(Context context) {
        Intent intent = new Intent("com.mitv.tvhome.atv.app.tv.INPUTSOURCE_POPUP")
            .setPackage("com.mitv.tvhome.atv");
        try { context.startActivity(intent); return true; }
        catch (ActivityNotFoundException | SecurityException e) { return false; }
    }

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        if (!showInputs(this)) Toast.makeText(this, "Selettore sorgenti non disponibile", Toast.LENGTH_SHORT).show();
        finish();
    }
}
