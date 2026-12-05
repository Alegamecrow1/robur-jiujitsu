package com.roburjiujitsu.social;

import android.app.Activity;
import android.content.Intent;
import android.content.ActivityNotFoundException;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.os.CancellationSignal;
import android.webkit.*;
import android.widget.Toast;
import android.widget.FrameLayout;
import android.view.View;
import android.view.WindowInsets;
import android.os.Build;
import androidx.credentials.*;
import androidx.credentials.exceptions.GetCredentialException;
import androidx.credentials.exceptions.ClearCredentialException;
import androidx.webkit.*;
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption;
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential;
import org.json.JSONObject;
import java.util.Collections;
import java.io.ByteArrayInputStream;
import java.util.concurrent.Executor;

/** The entire React bundle is served from APK assets, never from Render. */
public final class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final String ORIGIN = "https://" + HOST;
    private WebView web;
    private ValueCallback<Uri[]> chooser;
    private CredentialManager credentials;
    private CancellationSignal signInCancellation;
    private final Executor mainExecutor = command -> runOnUiThread(command);
    private static final int PICK_FILE = 240;
    private boolean local(Uri uri) {
        return uri != null && "https".equals(uri.getScheme()) && HOST.equals(uri.getHost())
                && (uri.getPort() == -1 || uri.getPort() == 443) && uri.getUserInfo() == null;
    }
    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        getWindow().setStatusBarColor(Color.rgb(11,11,11));
        getWindow().setNavigationBarColor(Color.rgb(11,11,11));
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.rgb(11,11,11));
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(11,11,11));
        root.addView(web,new FrameLayout.LayoutParams(-1,-1));
        if (Build.VERSION.SDK_INT >= 35) {
            root.setOnApplyWindowInsetsListener((v, i) -> {
                android.graphics.Insets insets=i.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                v.setPadding(insets.left,insets.top,insets.right,insets.bottom);
                return i;
            });
        }
        setContentView(root);
        WebSettings s=web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setMediaPlaybackRequiresUserGesture(true);
        s.setSupportMultipleWindows(false);
        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web,false);
        WebViewAssetLoader loader=new WebViewAssetLoader.Builder()
            .setDomain(HOST)
            .addPathHandler("/",new WebViewAssetLoader.AssetsPathHandler(this))
            .build();
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r) {
                if (!local(r.getUrl())) return null;
                WebResourceResponse response=loader.shouldInterceptRequest(r.getUrl());
                if(response!=null && response.getData()!=null) return response;
                return new WebResourceResponse("text/plain","UTF-8",404,"Not Found",Collections.emptyMap(),new ByteArrayInputStream(new byte[0]));
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r) {
                if(!r.isForMainFrame()) return false;
                Uri uri=r.getUrl();
                if(local(uri)) return false;
                if(r.hasGesture() && ("https".equals(uri.getScheme()) || "http".equals(uri.getScheme()))) {
                    try {startActivity(new Intent(Intent.ACTION_VIEW,uri));}catch(ActivityNotFoundException e){Toast.makeText(MainActivity.this,"Nenhum navegador disponível.",Toast.LENGTH_SHORT).show();}
                }
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView w, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if(chooser!=null)chooser.onReceiveValue(null);
                chooser=cb;
                try { startActivityForResult(p.createIntent(),PICK_FILE);return true; }
                catch(ActivityNotFoundException e){chooser.onReceiveValue(null);chooser=null;return false;}
            }
            @Override public void onPermissionRequest(PermissionRequest r) {r.deny();}
        });
        credentials=CredentialManager.create(this);
        if(WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)){
            WebViewCompat.addWebMessageListener(web,"RoburAndroid",Collections.singleton(ORIGIN),(v,message,source,isMain,reply)->{
                if(!isMain || !local(source))return;
                String command=message.getData();
                if("signIn".equals(command)) signIn(reply);
                else if("signOut".equals(command)) {
                    credentials.clearCredentialStateAsync(new ClearCredentialStateRequest(),null,mainExecutor,new CredentialManagerCallback<Void,ClearCredentialException>(){
                        @Override public void onResult(Void ignored){}
                        @Override public void onError(ClearCredentialException e){}
                    });
                }
            });
        }else{
            Toast.makeText(this,"Atualize o Android System WebView para usar o login do Google.",Toast.LENGTH_LONG).show();
        }
        web.loadUrl(ORIGIN+"/index.html");
    }
    private void reply(JavaScriptReplyProxy proxy,String key,String value) {
        try{proxy.postMessage(new JSONObject().put(key,value).toString());}catch(Exception ignored){}
    }
    private void signIn(JavaScriptReplyProxy proxy) {
        if(signInCancellation!=null){reply(proxy,"code","auth/native-google-busy");return;}
        try{
            GetSignInWithGoogleOption option=new GetSignInWithGoogleOption.Builder(BuildConfig.WEB_CLIENT_ID).build();
            GetCredentialRequest request=new GetCredentialRequest.Builder().addCredentialOption(option).build();
            signInCancellation=new CancellationSignal();
            credentials.getCredentialAsync(this,request,signInCancellation,mainExecutor,
                new CredentialManagerCallback<GetCredentialResponse,GetCredentialException>(){
                    @Override public void onResult(GetCredentialResponse response){
                        signInCancellation=null;
                        try{
                            Credential c=response.getCredential();
                            if(c instanceof CustomCredential && GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL.equals(c.getType())){
                                GoogleIdTokenCredential token=GoogleIdTokenCredential.createFrom(c.getData());
                                reply(proxy,"idToken",token.getIdToken());
                            }else reply(proxy,"code","auth/native-credential-type");
                        }catch(Exception e){reply(proxy,"code","auth/native-token-invalid");}
                    }
                    @Override public void onError(GetCredentialException e){
                        signInCancellation=null;
                        reply(proxy,"code","auth/native-google-"+e.getClass().getSimpleName());
                    }
                });
        }catch(Exception e){signInCancellation=null;reply(proxy,"code","auth/native-google-setup");}
    }
    @Override protected void onActivityResult(int request,int result,Intent data){
        super.onActivityResult(request,result,data);
        if(request==PICK_FILE && chooser!=null){
            chooser.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result,data));
            chooser=null;
        }
    }
    @Override public void onBackPressed(){
        if(web!=null&&web.canGoBack())web.goBack();else super.onBackPressed();
    }
    @Override protected void onDestroy(){
        if(signInCancellation!=null)signInCancellation.cancel();
        if(chooser!=null){chooser.onReceiveValue(null);chooser=null;}
        if(web!=null){web.destroy();web=null;}
        super.onDestroy();
    }
}
