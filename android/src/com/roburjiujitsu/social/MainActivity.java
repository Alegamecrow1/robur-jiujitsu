package com.roburjiujitsu.social;

import android.app.Activity;
import android.content.Intent;
import android.content.ActivityNotFoundException;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.view.Gravity;
import android.widget.Button;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

/** Launch the real HTTPS app using the device browser's Custom Tabs.
 * Google OAuth runs in the browser, never an embedded WebView.
 */
public final class MainActivity extends Activity {
    private static final String SITE = "https://roburjiujitsu.onrender.com/";
    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        int bg = Color.rgb(11,11,11);
        getWindow().setStatusBarColor(bg);
        getWindow().setNavigationBarColor(bg);
        LinearLayout screen = new LinearLayout(this);
        screen.setOrientation(LinearLayout.VERTICAL);
        screen.setGravity(Gravity.CENTER);
        screen.setPadding(dp(28),dp(48),dp(28),dp(48));
        screen.setBackgroundColor(bg);
        ImageView logo = new ImageView(this);
        logo.setImageResource(R.drawable.ic_robur);
        logo.setScaleType(ImageView.ScaleType.FIT_CENTER);
        logo.setContentDescription("Escudo Robur Jiu-Jitsu");
        screen.addView(logo,new LinearLayout.LayoutParams(dp(180),dp(180)));
        TextView title = new TextView(this);
        title.setText("Robur Jiu-Jitsu");
        title.setTextColor(Color.WHITE);
        title.setGravity(Gravity.CENTER);
        title.setTextSize(24);
        screen.addView(title);
        TextView subtitle = new TextView(this);
        subtitle.setText("Glória e Brio • Rede social oficial");
        subtitle.setTextColor(Color.rgb(185,200,188));
        subtitle.setGravity(Gravity.CENTER);
        subtitle.setPadding(0,dp(12),0,dp(20));
        screen.addView(subtitle);
        Button open = new Button(this);
        open.setText("Abrir aplicativo");
        open.setOnClickListener(v -> openSite());
        screen.addView(open,new LinearLayout.LayoutParams(-1,dp(52)));
        setContentView(screen);
        if(saved==null) openSite();
    }
    private int dp(int n) {
        return Math.round(n*getResources().getDisplayMetrics().density);
    }
    private void openSite() {
        Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(SITE));
        intent.addCategory(Intent.CATEGORY_BROWSABLE);
        Bundle options = new Bundle();
        options.putBinder("android.support.customtabs.extra.SESSION", null);
        options.putInt("android.support.customtabs.extra.TOOLBAR_COLOR", Color.rgb(11,11,11));
        options.putBoolean("android.support.customtabs.extra.TITLE_VISIBILITY_STATE", true);
        intent.putExtras(options);
        try {
            startActivity(intent);
        } catch(ActivityNotFoundException e) {
            Toast.makeText(this,"Instale um navegador, como Google Chrome, para acessar a Robur.",Toast.LENGTH_LONG).show();
        }
    }
}
