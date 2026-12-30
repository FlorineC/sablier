package fr.sablier.app;

import android.os.Bundle;

import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        // Plugin maison : notification permanente pendant qu'un minuteur tourne.
        registerPlugin(TimerPlugin.class);
        super.onCreate(savedInstanceState);
        // Retour : l'appli ferme d'abord sa fenêtre ou la vue maximisée (ui/keyboard.ts), sinon elle passe en arrière-plan.
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                getBridge().getWebView().evaluateJavascript("!!(window.sablierRetour && window.sablierRetour())", (handled) -> {
                    if (!"true".equals(handled)) moveTaskToBack(true);
                });
            }
        });
    }
}
