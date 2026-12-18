package de.dsolutions.musikwerkzeug;

import android.os.Bundle;
import android.view.WindowManager;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(AwakePlugin.class);
        registerPlugin(MusicMidiPlugin.class);
        super.onCreate(savedInstanceState);
        // Keep the screen on by default (the app's "Display bleibt an" setting can turn it off).
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    }
}
