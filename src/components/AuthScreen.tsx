import React, { useState } from 'react';
import {
  AcademyUnit,
  AthleteProfile,
  BeltColor,
  BeltStripes,
  RegisteredAthleteAccount,
} from '../types/robur';
import {
  ADULT_BELTS,
  authenticateRegisteredAccount,
  createRegisteredAthleteAccount,
  generateGmailVerificationCode,
  getOfficialIbjjfGraduationFacts,
  isValidRealGmailAddress,
  JUVENILE_BELTS,
  sanitizeHandle,
} from '../utils/socialLogic';
import { googleSignIn } from '../services/gmailAuth';
import { RoburLogo } from './RoburLogo';
import { RoburOpeningSplashOverlay } from './RoburHeroOpening';
import { BjjBeltVisual } from './BjjBeltVisual';
import { AthleteAvatar } from './AthleteAvatar';
import {
  ArrowRight,
  Camera,
  CheckCircle2,
  LogIn,
  MailCheck,
  MapPin,
  RotateCcw,
  ShieldCheck,
  Trash2,
  UserPlus,
} from 'lucide-react';

interface AuthScreenProps {
  registeredAccounts: RegisteredAthleteAccount[];
  onRegisterAccount: (
    account: RegisteredAthleteAccount,
    oauthAccessToken?: string | null
  ) => void;
  onAuthenticate: (
    athlete: AthleteProfile,
    oauthAccessToken?: string | null
  ) => void;
  onResetAllAccounts?: () => void;
  onCancelSwitch?: () => void;
}

const STRIPE_OPTIONS: BeltStripes[] = [0, 1, 2, 3, 4];
const UNIT_OPTIONS: AcademyUnit[] = [
  'Robur Portugal',
  'Sede Vila Laura - Salvador',
];

export const AuthScreen: React.FC<AuthScreenProps> = ({
  registeredAccounts,
  onRegisterAccount,
  onAuthenticate,
  onResetAllAccounts,
  onCancelSwitch,
}) => {
  const [mode, setMode] = useState<'register' | 'login'>('register');
  const [showOpeningSplash, setShowOpeningSplash] = useState<boolean>(() => {
    if (
      typeof window !== 'undefined' &&
      window.location.search.includes('autostart=1')
    ) {
      return false;
    }
    return true;
  });

  // Login form state
  const [loginIdentifier, setLoginIdentifier] = useState(
    registeredAccounts[0]?.athlete.handle || ''
  );
  const [loginPassword, setLoginPassword] = useState('');

  // Real Account Creation state — avatar starts empty ('') until user uploads their own real photo
  const [regName, setRegName] = useState('');
  const [regHandle, setRegHandle] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regAvatar, setRegAvatar] = useState<string>('');
  const [customAvatarName, setCustomAvatarName] = useState<string | null>(null);
  const [regUnit, setRegUnit] = useState<AcademyUnit>('Robur Portugal');
  const [regBeltCategory, setRegBeltCategory] = useState<'juvenil' | 'adulto'>(
    'adulto'
  );
  const [regBelt, setRegBelt] = useState<BeltColor>('Branca');
  const [regStripes, setRegStripes] = useState<BeltStripes>(0);
  const [regBio, setRegBio] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [oauthAccessToken, setOauthAccessToken] = useState<string | null>(null);
  const [isGoogleLoading, setIsGoogleLoading] = useState<boolean>(false);

  const regBeltFacts = getOfficialIbjjfGraduationFacts(regBelt, regStripes);

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setRegAvatar(reader.result);
        setCustomAvatarName(file.name);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleGoogleSignInClick = async () => {
    setErrorMessage('');
    setIsGoogleLoading(true);
    try {
      const result = await googleSignIn();
      if (!result) return;
      const googleEmail = (result.user.email || '').trim().toLowerCase();
      setOauthAccessToken(result.accessToken);

      // Check if an account already exists with this Gmail address
      const existing = registeredAccounts.find(
        (acc) => acc.email.toLowerCase() === googleEmail
      );
      if (existing) {
        onAuthenticate(existing.athlete, result.accessToken);
        return;
      }

      // Otherwise prefill the registration form with their real Google Gmail and ask them to pick their Sede & Belt
      setMode('register');
      if (result.user.displayName && !regName) {
        setRegName(result.user.displayName);
      }
      if (googleEmail) {
        setRegEmail(googleEmail);
      }
      if (!regPassword) {
        setRegPassword('gmail-oauth-robur');
      }
    } catch {
      setErrorMessage(
        'Não foi possível concluir a janela Google OAuth. Preencha o seu @gmail.com real abaixo para criar a conta e confirmar após o login.'
      );
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = regName.trim();
    if (!cleanName) {
      setErrorMessage('Informe o seu nome completo real para criar a conta.');
      return;
    }

    const cleanEmail = regEmail.trim().toLowerCase();
    if (!isValidRealGmailAddress(cleanEmail)) {
      setErrorMessage(
        'O cadastro exige um endereço Gmail real (ex: seuemail@gmail.com) para enviar a mensagem de confirmação após o login.'
      );
      return;
    }

    const finalHandle = sanitizeHandle(regHandle, cleanName);
    if (!regPassword || regPassword.trim().length < 4) {
      setErrorMessage(
        'Defina uma palavra-passe com pelo menos 4 caracteres para proteger a sua conta.'
      );
      return;
    }

    const handleTaken = registeredAccounts.some(
      (acc) =>
        acc.athlete.handle.toLowerCase() === finalHandle.toLowerCase() ||
        acc.email.toLowerCase() === cleanEmail
    );
    if (handleTaken) {
      setErrorMessage(
        `O @${finalHandle} ou o Gmail ${cleanEmail} já está registado. Escolha outro @utilizador ou entre na sua conta.`
      );
      return;
    }

    const verificationCode = generateGmailVerificationCode();
    const officialUnitTitle =
      regUnit === 'Robur Portugal'
        ? 'Robur Jiu Jitsu Portugal'
        : 'Robur Jiu Jitsu Brasil Salvador';

    const newAccount = createRegisteredAthleteAccount({
      name: cleanName,
      handle: finalHandle,
      email: cleanEmail,
      password: regPassword,
      unit: regUnit,
      turmaCategory:
        regBeltCategory === 'juvenil' ? 'Turma Juvenil' : 'Turma Adulta',
      belt: regBelt,
      stripes: regStripes,
      bio:
        regBio.trim() ||
        `Atleta Faixa ${regBelt} (${regStripes}º Grau) · ${officialUnitTitle} · Glória e Brio! 🥋`,
      avatar: regAvatar,
      isGmailVerified: false,
      gmailVerificationCode: verificationCode,
    });

    onRegisterAccount(newAccount, oauthAccessToken);
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginIdentifier.trim() || !loginPassword) {
      setErrorMessage(
        'Introduza o seu @utilizador (ou Gmail) e a sua palavra-passe.'
      );
      return;
    }

    if (registeredAccounts.length === 0) {
      setErrorMessage(
        'Nenhuma conta foi criada ainda. Clique em "Criar Conta" para fazer o seu registo real.'
      );
      return;
    }

    const matched = authenticateRegisteredAccount(
      registeredAccounts,
      loginIdentifier,
      loginPassword
    );
    if (!matched) {
      setErrorMessage(
        'Credenciais incorretas. Verifique o seu @utilizador/Gmail e palavra-passe.'
      );
      return;
    }

    onAuthenticate(matched.athlete, oauthAccessToken);
  };

  return (
    <div className="min-h-screen w-full bg-[#0B0B0B] text-[#F5F5F5] flex flex-col justify-between px-4 py-8 md:py-10">
      {showOpeningSplash && (
        <RoburOpeningSplashOverlay
          onComplete={() => setShowOpeningSplash(false)}
        />
      )}
      <div className="mx-auto w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center my-auto">
        {/* Left Brand Column — Official Robur Shield shown after the opening animation (no looping video) */}
        <div className="lg:col-span-5 flex flex-col items-center lg:items-start text-center lg:text-left space-y-6 robur-animate-opening-entrance">
          {!showOpeningSplash && (
            <div className="relative flex flex-col items-center lg:items-start">
              <RoburLogo
                size="hero"
                showMotto={true}
                subtitle="Rede Social Oficial"
                animated={true}
              />
            </div>
          )}

          <div className="space-y-3 max-w-md">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Apenas atletas reais. Confirmação por Gmail e Check-in da sua Sede.
            </h1>
            <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
              Ao criar a sua conta com o seu{' '}
              <strong className="text-white">Gmail real (@gmail.com)</strong>,
              você escolhe a sua sede oficial (
              <strong className="text-white">Robur Jiu Jitsu Portugal</strong>{' '}
              ou{' '}
              <strong className="text-white">
                Robur Jiu Jitsu Brasil Salvador
              </strong>
              ). O sistema envia uma mensagem de confirmação pelo Gmail após o
              login e exibe exclusivamente o check-in da sede a que pertence.
            </p>
          </div>

          <div className="w-full max-w-md rounded-md bg-[#141414] border border-white/20 p-[3px]">
            <div className="rounded-[4px] border border-white/10 bg-[#0B0B0B]/80 p-4 space-y-2 text-left">
              <p className="text-[11px] font-robur-display font-bold uppercase tracking-wider text-[#238852]">
                CHECK-IN EXCLUSIVO DA SUA SEDE &amp; GMAIL VERIFICADO
              </p>
              <p className="text-xs text-neutral-300 leading-relaxed">
                O Feed da rede social é compartilhado por toda a irmandade, mas
                a área de <strong className="text-white">Check-in</strong>{' '}
                mostra apenas os treinos da sede que você escolheu no cadastro.
              </p>
            </div>
          </div>
        </div>

        {/* Right Instagram-Style Sign Up / Login Card */}
        <div className="lg:col-span-7 w-full max-w-lg mx-auto">
          <div className="rounded-lg bg-[#141414] border border-white/30 p-1 shadow-[0_20px_50px_rgba(0,0,0,0.85)]">
            <div className="rounded-md border border-white/15 bg-[#141414] p-5 sm:p-7">
              {/* Top Mode Switcher */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4 mb-4">
                <div>
                  <span className="font-robur-script text-2xl text-white">
                    Robur
                  </span>
                  <span className="ml-2 font-robur-display text-[10px] font-bold tracking-[0.3em] text-[#238852] uppercase">
                    GRAM
                  </span>
                  <p className="text-xs text-neutral-400 mt-0.5">
                    {mode === 'register'
                      ? 'Cadastre a sua conta real com Gmail e escolha a sua Sede'
                      : 'Entre na sua conta real cadastrada'}
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  {onCancelSwitch && (
                    <button
                      type="button"
                      onClick={onCancelSwitch}
                      className="px-2.5 py-1.5 text-xs font-medium text-neutral-400 hover:text-white cursor-pointer"
                    >
                      Voltar ao Feed
                    </button>
                  )}
                  <div className="flex items-center gap-1 bg-[#0B0B0B] p-1 rounded-md border border-white/10">
                    <button
                      type="button"
                      data-testid="tab-create-account"
                      onClick={() => {
                        setMode('register');
                        setErrorMessage('');
                      }}
                      className={`px-3.5 py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        mode === 'register'
                          ? 'bg-[#238852] text-white'
                          : 'text-neutral-400 hover:text-white'
                      }`}
                    >
                      Criar Conta
                    </button>
                    <button
                      type="button"
                      data-testid="tab-login-account"
                      onClick={() => {
                        setMode('login');
                        setErrorMessage('');
                      }}
                      className={`px-3.5 py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        mode === 'login'
                          ? 'bg-[#238852] text-white'
                          : 'text-neutral-400 hover:text-white'
                      }`}
                    >
                      Entrar ({registeredAccounts.length})
                    </button>
                  </div>
                  {onResetAllAccounts && registeredAccounts.length > 0 && (
                    <button
                      type="button"
                      onClick={onResetAllAccounts}
                      title="Resetar todas as contas cadastradas neste dispositivo"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-rose-950/80 hover:bg-rose-900 border border-rose-500/40 text-[11px] font-bold text-rose-200 transition-colors cursor-pointer"
                    >
                      <RotateCcw className="h-3 w-3" />
                      <span>Resetar Contas</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Official Sign in with Google / Gmail OAuth Button */}
              <div className="mb-4">
                <button
                  type="button"
                  onClick={handleGoogleSignInClick}
                  disabled={isGoogleLoading}
                  className="gsi-material-button w-full min-h-[42px] rounded-md bg-white hover:bg-neutral-100 text-[#1f1f1f] font-semibold text-xs px-4 py-2.5 flex items-center justify-center gap-3 border border-white/20 shadow transition-all cursor-pointer"
                >
                  <div className="gsi-material-button-icon w-4 h-4 shrink-0">
                    <svg
                      version="1.1"
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 48 48"
                      className="block w-full h-full"
                    >
                      <path
                        fill="#EA4335"
                        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                      />
                      <path
                        fill="#4285F4"
                        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                      />
                      <path
                        fill="#34A853"
                        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                      />
                      <path fill="none" d="M0 0h48v48H0z" />
                    </svg>
                  </div>
                  <span className="gsi-material-button-contents">
                    {isGoogleLoading
                      ? 'Conectando ao Google Gmail...'
                      : oauthAccessToken
                      ? 'Gmail Conectado com Sucesso · Conclua Abaixo'
                      : 'Sign in with Google (Conectar Gmail Real)'}
                  </span>
                </button>
              </div>

              {errorMessage && (
                <div
                  role="alert"
                  className="mb-4 rounded border border-red-500/40 bg-red-950/40 px-3 py-2.5 text-xs text-red-200"
                >
                  {errorMessage}
                </div>
              )}

              {mode === 'register' ? (
                <form onSubmit={handleRegisterSubmit} className="space-y-4">
                  {/* STEP 1: Mandatory Sede Question at Account Creation ("assim que eu criar a conta pergunta qual sua sede") */}
                  <div className="rounded-lg bg-[#0B0B0B] border border-[#238852]/60 p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="reg-unit"
                        className="text-xs font-bold uppercase tracking-wider text-emerald-300 flex items-center gap-1.5"
                      >
                        <MapPin className="h-3.5 w-3.5 text-[#238852]" />
                        <span>Qual é a sua Sede Oficial da Robur? *</span>
                      </label>
                      <span className="text-[10px] text-neutral-400">
                        Define o seu Check-in exclusivo
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setRegUnit('Robur Portugal')}
                        className={`p-3 rounded-md border text-left transition-all cursor-pointer flex items-start justify-between gap-2 ${
                          regUnit === 'Robur Portugal'
                            ? 'bg-[#238852]/20 border-[#238852] text-white shadow-[0_0_15px_rgba(35,136,82,0.3)]'
                            : 'bg-[#141414] border-white/15 text-neutral-300 hover:text-white'
                        }`}
                      >
                        <div>
                          <p className="text-xs font-bold text-white">
                            Robur Jiu Jitsu Portugal
                          </p>
                          <p className="text-[10px] text-neutral-400 mt-0.5">
                            Mestre Marcos Nunes · Europa
                          </p>
                        </div>
                        {regUnit === 'Robur Portugal' && (
                          <CheckCircle2 className="h-4 w-4 text-[#238852] shrink-0" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setRegUnit('Sede Vila Laura - Salvador')
                        }
                        className={`p-3 rounded-md border text-left transition-all cursor-pointer flex items-start justify-between gap-2 ${
                          regUnit === 'Sede Vila Laura - Salvador'
                            ? 'bg-[#238852]/20 border-[#238852] text-white shadow-[0_0_15px_rgba(35,136,82,0.3)]'
                            : 'bg-[#141414] border-white/15 text-neutral-300 hover:text-white'
                        }`}
                      >
                        <div>
                          <p className="text-xs font-bold text-white">
                            Robur Jiu Jitsu Brasil Salvador
                          </p>
                          <p className="text-[10px] text-neutral-400 mt-0.5">
                            Prof. Diego Lopez (Fundador da Robur Jiu Jitsu) · Vila Laura
                          </p>
                        </div>
                        {regUnit === 'Sede Vila Laura - Salvador' && (
                          <CheckCircle2 className="h-4 w-4 text-[#238852] shrink-0" />
                        )}
                      </button>
                    </div>

                    <select
                      id="reg-unit"
                      data-testid="select-reg-unit"
                      value={regUnit}
                      onChange={(e) =>
                        setRegUnit(e.target.value as AcademyUnit)
                      }
                      aria-label="Qual é a sua Sede Oficial da Robur"
                      className="w-full rounded-md border border-white/15 bg-[#141414] px-3 py-2 text-xs text-white focus:border-[#238852] focus:outline-none"
                    >
                      {UNIT_OPTIONS.map((u) => (
                        <option key={u} value={u}>
                          {u === 'Robur Portugal'
                            ? 'Robur Jiu Jitsu Portugal'
                            : 'Robur Jiu Jitsu Brasil Salvador'}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Real Photo Upload Only (Empty by default — "se n tem conta n tem foto") */}
                  <div className="rounded-md bg-[#0B0B0B] border border-white/10 p-3 flex flex-col sm:flex-row items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <AthleteAvatar
                        src={regAvatar}
                        name={regName}
                        size="lg"
                        isOnline={true}
                      />
                      <div>
                        <p className="text-xs font-bold text-white">
                          {regAvatar
                            ? 'Foto de Perfil Real Carregada'
                            : 'Sem Foto de Perfil (Opcional)'}
                        </p>
                        <p className="text-[11px] text-neutral-400">
                          {customAvatarName
                            ? `Ficheiro: ${customAvatarName}`
                            : 'Carregue uma foto real sua ou mantenha apenas as suas iniciais.'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {regAvatar && (
                        <button
                          type="button"
                          onClick={() => {
                            setRegAvatar('');
                            setCustomAvatarName(null);
                          }}
                          className="inline-flex items-center gap-1 rounded-md bg-[#141414] hover:bg-red-950/50 border border-white/15 px-2.5 py-1.5 text-xs text-neutral-300 hover:text-red-200 transition-colors cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Remover</span>
                        </button>
                      )}
                      <label className="robur-btn-glow inline-flex items-center gap-1.5 rounded-md bg-[#238852] hover:bg-[#165B36] px-3 py-1.5 text-xs font-semibold text-white transition-all cursor-pointer">
                        <Camera className="h-3.5 w-3.5" />
                        <span>
                          {regAvatar ? 'Trocar Foto' : 'Carregar Foto Real'}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleAvatarUpload}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>

                  {/* Name & @Handle */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="reg-name"
                        className="block text-xs font-medium text-neutral-300 mb-1"
                      >
                        Nome Completo *
                      </label>
                      <input
                        id="reg-name"
                        data-testid="input-reg-name"
                        type="text"
                        required
                        value={regName}
                        onChange={(e) => {
                          setRegName(e.target.value);
                          if (errorMessage) setErrorMessage('');
                        }}
                        placeholder="O teu nome real"
                        className="w-full rounded-md border border-white/15 bg-[#0B0B0B] px-3 py-2 text-xs sm:text-sm text-white placeholder:text-neutral-500 focus:border-[#238852] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="reg-handle"
                        className="block text-xs font-medium text-neutral-300 mb-1"
                      >
                        Nome de Utilizador (@) *
                      </label>
                      <input
                        id="reg-handle"
                        data-testid="input-reg-handle"
                        type="text"
                        value={regHandle}
                        onChange={(e) => {
                          setRegHandle(e.target.value);
                          if (errorMessage) setErrorMessage('');
                        }}
                        placeholder={
                          regName.trim()
                            ? sanitizeHandle('', regName)
                            : 'teu.utilizador'
                        }
                        className="w-full rounded-md border border-white/15 bg-[#0B0B0B] px-3 py-2 text-xs sm:text-sm text-white placeholder:text-neutral-500 focus:border-[#238852] focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Real Gmail & Password */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="reg-email"
                        className="block text-xs font-medium text-neutral-300 mb-1 flex items-center gap-1"
                      >
                        <MailCheck className="h-3.5 w-3.5 text-[#238852]" />
                        <span>Gmail Real (@gmail.com) *</span>
                      </label>
                      <input
                        id="reg-email"
                        data-testid="input-reg-email"
                        type="email"
                        required
                        value={regEmail}
                        onChange={(e) => {
                          setRegEmail(e.target.value);
                          if (errorMessage) setErrorMessage('');
                        }}
                        placeholder="teu.email@gmail.com"
                        className="w-full rounded-md border border-white/15 bg-[#0B0B0B] px-3 py-2 text-xs sm:text-sm text-white placeholder:text-neutral-500 focus:border-[#238852] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="reg-password"
                        className="block text-xs font-medium text-neutral-300 mb-1"
                      >
                        Palavra-passe *
                      </label>
                      <input
                        id="reg-password"
                        data-testid="input-reg-password"
                        type="password"
                        required
                        value={regPassword}
                        onChange={(e) => {
                          setRegPassword(e.target.value);
                          if (errorMessage) setErrorMessage('');
                        }}
                        placeholder="Mínimo 4 caracteres"
                        className="w-full rounded-md border border-white/15 bg-[#0B0B0B] px-3 py-2 text-xs sm:text-sm text-white placeholder:text-neutral-500 focus:border-[#238852] focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Category Switcher: Turma Juvenil vs Turma Adulta */}
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <span className="block text-xs font-medium text-neutral-300">
                        Qual é a Tua Turma &amp; Graduação Oficial IBJJF? *
                      </span>
                      <span className="text-[10px] text-emerald-400 font-semibold">
                        O Check-in mostra apenas a tua turma
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 bg-[#0B0B0B] p-1 rounded-md border border-white/15">
                      <button
                        type="button"
                        data-testid="btn-cat-juvenil"
                        onClick={() => {
                          setRegBeltCategory('juvenil');
                          setRegBelt('Verde');
                        }}
                        className={`py-1.5 px-2 rounded text-xs font-semibold transition-colors cursor-pointer ${
                          regBeltCategory === 'juvenil'
                            ? 'bg-[#238852] text-white'
                            : 'text-neutral-400 hover:text-white'
                        }`}
                      >
                        Turma Juvenil (4–15 anos)
                      </button>
                      <button
                        type="button"
                        data-testid="btn-cat-adulto"
                        onClick={() => {
                          setRegBeltCategory('adulto');
                          setRegBelt('Azul');
                        }}
                        className={`py-1.5 px-2 rounded text-xs font-semibold transition-colors cursor-pointer ${
                          regBeltCategory === 'adulto'
                            ? 'bg-[#238852] text-white'
                            : 'text-neutral-400 hover:text-white'
                        }`}
                      >
                        Turma Adulta (16+ &amp; Adulto)
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="reg-belt"
                        className="block text-xs font-medium text-neutral-300 mb-1"
                      >
                        A Tua Faixa Atual
                      </label>
                      <select
                        id="reg-belt"
                        data-testid="select-reg-belt"
                        value={regBelt}
                        onChange={(e) =>
                          setRegBelt(e.target.value as BeltColor)
                        }
                        className="w-full rounded-md border border-white/15 bg-[#0B0B0B] px-3 py-2 text-xs sm:text-sm text-white focus:border-[#238852] focus:outline-none"
                      >
                        {(regBeltCategory === 'juvenil'
                          ? JUVENILE_BELTS
                          : ADULT_BELTS
                        ).map((b) => (
                          <option key={b} value={b}>
                            Faixa {b}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="reg-stripes"
                        className="block text-xs font-medium text-neutral-300 mb-1"
                      >
                        Graus na Faixa (0 a 4)
                      </label>
                      <select
                        id="reg-stripes"
                        data-testid="select-reg-stripes"
                        value={regStripes}
                        onChange={(e) =>
                          setRegStripes(Number(e.target.value) as BeltStripes)
                        }
                        className="w-full rounded-md border border-white/15 bg-[#0B0B0B] px-3 py-2 text-xs sm:text-sm text-white focus:border-[#238852] focus:outline-none"
                      >
                        {STRIPE_OPTIONS.map((s) => (
                          <option key={s} value={s}>
                            {s === 0
                              ? 'Sem graus (Lisa)'
                              : `${s}º Grau (${s} listras)`}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Live Visual Belt Preview & Official IBJJF Fact */}
                  <div className="rounded-md bg-[#0B0B0B] border border-white/10 p-3 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-1 text-[11px]">
                      <span className="text-neutral-400">
                        Faixa exibida ao lado do teu @ no Feed:
                      </span>
                      <span className="text-[#238852] font-semibold">
                        Idade IBJJF: {regBeltFacts.minimumAgeFact}
                      </span>
                    </div>
                    <BjjBeltVisual belt={regBelt} stripes={regStripes} size="lg" />
                    <div className="pt-1 flex items-start gap-1.5 text-[11px] text-neutral-300">
                      <ShieldCheck className="h-3.5 w-3.5 text-[#238852] shrink-0 mt-0.5" />
                      <span>
                        <strong>Regra oficial IBJJF:</strong>{' '}
                        {regBeltFacts.minimumTimeFact}
                      </span>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="reg-bio"
                      className="block text-xs font-medium text-neutral-300 mb-1"
                    >
                      Bio do Perfil (Opcional)
                    </label>
                    <input
                      id="reg-bio"
                      data-testid="input-reg-bio"
                      type="text"
                      value={regBio}
                      onChange={(e) => setRegBio(e.target.value)}
                      placeholder="Ex: Guardeiro · Treino das 19h na Robur · Glória e Brio!"
                      className="w-full rounded-md border border-white/15 bg-[#0B0B0B] px-3 py-2 text-xs text-white placeholder:text-neutral-500 focus:border-[#238852] focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    data-testid="submit-create-account"
                    className="robur-btn-glow w-full min-h-[44px] flex items-center justify-center gap-2 rounded-md bg-[#238852] hover:bg-[#165B36] px-4 py-3 text-sm font-semibold text-white transition-all cursor-pointer"
                  >
                    <UserPlus className="h-4 w-4" />
                    <span>
                      Cadastrar com Gmail &amp; Confirmar Identidade · Oss!
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </form>
              ) : (
                <form onSubmit={handleLoginSubmit} className="space-y-4">
                  {registeredAccounts.length > 0 ? (
                    <div className="rounded-md bg-[#0B0B0B] border border-white/10 p-3 space-y-2">
                      <p className="text-[11px] text-neutral-400">
                        Contas reais cadastradas neste dispositivo (
                        {registeredAccounts.length}):
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {registeredAccounts.map((acc) => (
                          <button
                            key={acc.athlete.id}
                            type="button"
                            onClick={() => {
                              setLoginIdentifier(acc.athlete.handle);
                              setErrorMessage('');
                            }}
                            className="inline-flex items-center gap-2 rounded bg-[#141414] hover:border-[#238852] border border-white/15 px-2.5 py-1.5 text-xs text-white cursor-pointer"
                          >
                            <AthleteAvatar
                              src={acc.athlete.avatar}
                              name={acc.athlete.name}
                              size="xs"
                              isOnline={true}
                            />
                            <span>@{acc.athlete.handle}</span>
                            <span className="text-[10px] text-[#238852]">
                              ({acc.athlete.belt})
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-md bg-[#0B0B0B] border border-white/10 p-4 text-center space-y-2">
                      <p className="text-xs font-semibold text-white">
                        Ainda não existe nenhuma conta cadastrada.
                      </p>
                      <p className="text-[11px] text-neutral-400">
                        Não usamos contas fictícias. Clique em &ldquo;Criar
                        Conta&rdquo; acima para registar o primeiro atleta real.
                      </p>
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="login-identifier"
                      className="block text-xs font-medium text-neutral-300 mb-1"
                    >
                      Nome de Utilizador (@) ou Gmail Real (@gmail.com)
                    </label>
                    <input
                      id="login-identifier"
                      data-testid="input-login-identifier"
                      type="text"
                      value={loginIdentifier}
                      onChange={(e) => setLoginIdentifier(e.target.value)}
                      placeholder="Ex: @teu.utilizador ou teu.email@gmail.com"
                      className="w-full rounded-md border border-white/15 bg-[#0B0B0B] px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-500 focus:border-[#238852] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="login-password"
                      className="block text-xs font-medium text-neutral-300 mb-1"
                    >
                      Palavra-passe
                    </label>
                    <input
                      id="login-password"
                      data-testid="input-login-password"
                      type="password"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="A sua palavra-passe"
                      className="w-full rounded-md border border-white/15 bg-[#0B0B0B] px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-500 focus:border-[#238852] focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    data-testid="submit-login-account"
                    className="robur-btn-glow w-full min-h-[44px] flex items-center justify-center gap-2 rounded-md bg-[#238852] hover:bg-[#165B36] px-4 py-3 text-sm font-semibold text-white transition-all cursor-pointer"
                  >
                    <LogIn className="h-4 w-4" />
                    <span>Entrar na Minha Conta</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>

      <footer className="mt-8 text-center text-xs text-neutral-500">
        Robur Jiu Jitsu Social · Robur Jiu Jitsu Portugal &amp; Robur Jiu Jitsu
        Brasil Salvador · Glória e Brio
      </footer>
    </div>
  );
};
