import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  signInWithPopup,
  signInWithCredential,
  GoogleAuthProvider,
  onAuthStateChanged,
  User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export const SCOPES = ['https://www.googleapis.com/auth/gmail.send'];

export const app =
  getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);

const provider = new GoogleAuthProvider();
// Authentication only: no Gmail mailbox/send access requested.
provider.setCustomParameters({
  prompt: 'select_account',
});

// Flag to indicate if we are in the middle of a sign-in flow.
// Cache the OAuth access token strictly in memory (NEVER in localStorage or sessionStorage).
let cachedAccessToken: string | null = null;

export const initAuth = (
  onAuthSuccess?: (user: User, token: string | null) => void,
  onAuthFailure?: () => void
) => {
  return onAuthStateChanged(auth, async (user: User | null) => {
    if (user && user.emailVerified && user.providerData.some(p => p.providerId === 'google.com')) {
      onAuthSuccess?.(user, cachedAccessToken);
    } else {
      cachedAccessToken = null;
      if (onAuthFailure) onAuthFailure();
    }
  });
};

interface NativeGoogleBridge {
  postMessage: (message:string) => void;
  onmessage: ((event:{data:string}) => void) | null;
}
function requestNativeGoogleId(bridge:NativeGoogleBridge):Promise<string> {
  return new Promise((resolve,reject)=>{
    const finish=()=>{window.clearTimeout(timer);bridge.onmessage=null;};
    const timer=window.setTimeout(()=>{finish();reject(Object.assign(new Error('Tempo de login esgotado.'),{code:'auth/native-timeout'}))},120000);
    bridge.onmessage=event=>{
      finish();
      try {
        const reply=JSON.parse(event.data);
        if(typeof reply.idToken==='string'&&reply.idToken.length>0)resolve(reply.idToken);
        else reject(Object.assign(new Error('Não foi possível autenticar pelo Google no Android.'),{code:reply.code||'auth/native-google-failed'}));
      } catch {reject(Object.assign(new Error('Resposta inválida do Android.'),{code:'auth/native-google-failed'}));}
    };
    try {bridge.postMessage('signIn');}catch(e){finish();reject(e);}
  });
}

export const googleSignIn = async (): Promise<{
  user: User;
  accessToken: string | null;
} | null> => {
  try {
    const native = (window as Window & {RoburAndroid?: NativeGoogleBridge}).RoburAndroid;
    const result = native
      ? await signInWithCredential(auth, GoogleAuthProvider.credential(await requestNativeGoogleId(native)))
      : await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!result.user.emailVerified || !result.user.email) {
      await auth.signOut();
      throw new Error('Use uma conta Google com e-mail verificado.');
    }
    cachedAccessToken = credential?.accessToken ?? null;
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (error) {
    console.error('Erro no login com Google Gmail:', error);
    throw error;
  }
};

export const getAccessToken = async (): Promise<string | null> => {
  return cachedAccessToken;
};

export const logoutGoogle = async () => {
  try {
    await auth.signOut();
    (window as Window & {RoburAndroid?: NativeGoogleBridge}).RoburAndroid?.postMessage('signOut');
  } finally {
    cachedAccessToken = null;
  }
};

function encodeBase64Url(rawString: string): string {
  const utf8Bytes = new TextEncoder().encode(rawString);
  let binary = '';
  for (let i = 0; i < utf8Bytes.length; i++) {
    binary += String.fromCharCode(utf8Bytes[i]);
  }
  return window
    .btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

/**
 * Sends a real identity confirmation email using the authenticated user's Gmail API
 * (`https://gmail.googleapis.com/gmail/v1/users/me/messages/send`).
 * Must only be invoked after explicit user confirmation in the UI dialog.
 */
export async function sendRealGmailConfirmationMessage(params: {
  recipientEmail: string;
  athleteName: string;
  athleteHandle: string;
  unitDisplayName: string;
  verificationCode: string;
  accessToken?: string | null;
}): Promise<{ ok: boolean; messageId?: string; error?: string }> {
  const token = params.accessToken || cachedAccessToken;
  if (!token) {
    return {
      ok: false,
      error:
        'Sessão Google OAuth necessária para enviar o e-mail real pelo Gmail. Conecte a sua conta Google.',
    };
  }

  const subject = `Confirmacao de Conta Robur Jiu Jitsu - Codigo ${params.verificationCode}`;
  const bodyLines = [
    `Oss, ${params.athleteName} (@${params.athleteHandle})!`,
    '',
    `Recebemos o seu login na rede social oficial da ${params.unitDisplayName}.`,
    `Para confirmar que e realmente voce, utilize o codigo de verificacao abaixo na plataforma:`,
    '',
    `CODIGO DE CONFIRMACAO: ${params.verificationCode}`,
    '',
    `Sede Oficial selecionada: ${params.unitDisplayName}`,
    'Gloria e Brio! Robur Jiu Jitsu.',
  ];

  const mimeMessage = [
    `To: ${params.recipientEmail}`,
    `Subject: ${subject}`,
    'Content-Type: text/plain; charset="UTF-8"',
    'MIME-Version: 1.0',
    '',
    ...bodyLines,
  ].join('\r\n');

  const raw = encodeBase64Url(mimeMessage);

  try {
    const response = await fetch(
      'https://gmail.googleapis.com/gmail/v1/users/me/messages/send',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ raw }),
      }
    );

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      const apiMsg =
        errorData?.error?.message || `Erro HTTP ${response.status} ao enviar via Gmail API`;
      return {
        ok: false,
        error: apiMsg,
      };
    }

    const data = await response.json();
    return {
      ok: true,
      messageId: data.id,
    };
  } catch (err: unknown) {
    const msg =
      err instanceof Error ? err.message : 'Falha de rede ao contactar a API do Gmail.';
    return {
      ok: false,
      error: msg,
    };
  }
}
