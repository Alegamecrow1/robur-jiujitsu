import React, { useEffect, useState } from 'react';
import {
  AcademyUnit,
  AthleteProfile,
  BeltColor,
  BeltStripes,
  RegisteredAthleteAccount,
} from '../types/robur';
import {
  ageCategoryFromBirthDate,
  birthDateAge,
  beltsForBirthDate,
  formatLocalDateIso,
  getAcademyClock,
  createRegisteredAthleteAccount,
  getOfficialIbjjfGraduationFacts,
  isValidRealGmailAddress,
  sanitizeHandle,
} from '../utils/socialLogic';
import { auth, googleSignIn, logoutGoogle } from '../services/gmailAuth';
import { RoburLogo } from './RoburLogo';
import { BjjBeltVisual } from './BjjBeltVisual';
import { AthleteAvatar } from './AthleteAvatar';
import {
  ArrowRight,
  Camera,
  CheckCircle2,
  MailCheck,
  MapPin,
  ShieldCheck,
  Trash2,
  UserPlus,
} from 'lucide-react';

interface AuthScreenProps {
  registeredAccounts: RegisteredAthleteAccount[];
  existingAthlete?: AthleteProfile | null;
  onRegisterAccount: (
    account: RegisteredAthleteAccount,
    oauthAccessToken?: string | null
  ) => void | Promise<void>;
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
  existingAthlete,
  onRegisterAccount,
  onCancelSwitch,
}) => {
  const [mode, setMode] = useState<'register' | 'login'>(auth.currentUser ? 'register' : 'login');
  // Real Account Creation state — avatar starts empty ('') until user uploads their own real photo
  const [regName, setRegName] = useState(existingAthlete?.name || '');
  const [regHandle, setRegHandle] = useState(existingAthlete?.handle || '');
  const [regEmail, setRegEmail] = useState(auth.currentUser?.email || '');
  const [regAvatar, setRegAvatar] = useState<string>(existingAthlete?.avatar || '');
  const [customAvatarName, setCustomAvatarName] = useState<string | null>(null);
  const [regUnit, setRegUnit] = useState<AcademyUnit>(existingAthlete?.unit || 'Robur Portugal');
  const [regTrainingClass, setRegTrainingClass] = useState<'Adulta' | 'Juvenil' | ''>(existingAthlete?.trainingClass === 'Adulta' ? 'Adulta' : existingAthlete?.trainingClass === 'Juvenil' ? 'Juvenil' : '');
  const [regBirthDate, setRegBirthDate] = useState(existingAthlete?.birthDate || '');
  const [regBelt, setRegBelt] = useState<BeltColor>(existingAthlete?.belt || 'Branca');
  const [regStripes, setRegStripes] = useState<BeltStripes>(existingAthlete?.stripes || 0);
  const [regBio, setRegBio] = useState(existingAthlete?.bio || '');
  const changeUnit = (unit: AcademyUnit) => { if (existingAthlete) return; setRegUnit(unit); };
  const [errorMessage, setErrorMessage] = useState('');
  const [isRegistering, setIsRegistering] = useState(false);
  const [connected, setConnected] = useState(Boolean(auth.currentUser?.emailVerified));
  useEffect(() => auth.onAuthStateChanged(user => {
    setConnected(Boolean(user?.emailVerified));
    setRegEmail(user?.email || '');
    if (user?.emailVerified) { setMode('register'); setRegName(old => old || user.displayName || ''); }
  }), []);
  const [isGoogleLoading, setIsGoogleLoading] = useState<boolean>(false);

  const ageClock = getAcademyClock(regUnit);
  const regAgeCategory = ageCategoryFromBirthDate(regBirthDate, ageClock);
  const regAge = birthDateAge(regBirthDate, ageClock);
  const availableBelts = beltsForBirthDate(regBirthDate, ageClock);
  const regBeltFacts = getOfficialIbjjfGraduationFacts(regBelt, regStripes);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMessage('');
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      const factor = Math.min(1, 600 / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * factor));
      canvas.height = Math.max(1, Math.round(img.height * factor));
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Imagem indisponível.');
      ctx.fillStyle = '#141414';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const data = canvas.toDataURL('image/jpeg', 0.8);
      if (data.length > 850000) throw new Error('Imagem demasiado grande.');
      setRegAvatar(data);
      setCustomAvatarName(file.name);
    } catch {
      setErrorMessage('Não foi possível carregar esta foto. Escolha uma imagem JPG ou PNG, ou continue sem foto.');
    } finally { URL.revokeObjectURL(url); }
  };

  const handleGoogleSignInClick = async () => {
    setErrorMessage('');
    setIsGoogleLoading(true);
    try {
      await googleSignIn();
      // The App's Firebase listener restores the real profile by UID.
    } catch (error: unknown) {
      const code=typeof error==='object'&&error!==null&&'code' in error?String(error.code):'';
      switch(code){
        case 'auth/unauthorized-domain':
          setErrorMessage('Este endereço ('+window.location.hostname+') ainda não está autorizado no Firebase Authentication. A administração precisa adicioná-lo em Configurações → Domínios autorizados. (auth/unauthorized-domain)');
          break;
        case 'auth/popup-blocked':
        case 'auth/operation-not-supported-in-this-environment':
        case 'auth/web-storage-unsupported':
          setErrorMessage('Abra o site diretamente no Chrome, Safari ou Edge, fora do WhatsApp/Instagram, e permita pop-ups e cookies necessários ao login. ('+code+')');
          break;
        case 'auth/popup-closed-by-user':
        case 'auth/cancelled-popup-request':
          setErrorMessage('A janela de login foi fechada ou cancelada. Toque novamente em Continuar com Google e conclua a seleção da conta. ('+code+')');
          break;
        case 'auth/network-request-failed':
          setErrorMessage('Não foi possível conectar ao Google. Verifique a internet e tente novamente. ('+code+')');
          break;
        case 'auth/operation-not-allowed':
          setErrorMessage('O login com Google precisa estar ativado no Firebase Authentication. Contacte a administração. ('+code+')');
          break;
        default:
          setErrorMessage('Não foi possível entrar com o Google'+(code?' ('+code+')':'')+'. Abra o site no navegador Chrome ou Safari e tente novamente. Se persistir, envie o código do erro à administração.');
      }
    } finally { setIsGoogleLoading(false); }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const user = auth.currentUser;
    if (!user?.emailVerified || !user.email || !isValidRealGmailAddress(user.email)) {
      setErrorMessage('Entre primeiro com uma conta Gmail verificada no botão Google.');
      return;
    }
    const cleanName = regName.trim();
    if (!cleanName || cleanName.length > 120) { setErrorMessage('Informe um nome completo de até 120 caracteres.'); return; }
    if (!regTrainingClass || !regAgeCategory) { setErrorMessage('Informe uma data de nascimento válida e a turma em que realmente treina.'); return; }
    if (!availableBelts.includes(regBelt)) { setErrorMessage('Selecione sua faixa atual entre as permitidas para sua idade.'); return; }
    const finalHandle = sanitizeHandle(regHandle, cleanName).slice(0, 64);
    if (regBio.trim().length > 600) { setErrorMessage('A biografia deve ter até 600 caracteres.'); return; }
    if (regAvatar.length > 850000 && !existingAthlete) { setErrorMessage('A foto está muito grande. Troque a imagem ou remova a foto para concluir.'); return; }
    if (registeredAccounts.some(acc => acc.athlete.id !== existingAthlete?.id && acc.athlete.handle.toLowerCase() === finalHandle.toLowerCase())) {
      setErrorMessage('Este nome de utilizador já está registado. Escolha outro.');
      return;
    }
    setIsRegistering(true);
    setErrorMessage('');
    try {
      const account = createRegisteredAthleteAccount({
        name: cleanName, handle: finalHandle, email: user.email, unit: regUnit,
        trainingClass: regTrainingClass, ageCategory: regAgeCategory, birthDate: regBirthDate,
        turmaCategory: regTrainingClass === 'Adulta' ? 'Turma Adulta' : 'Turma Juvenil',
        belt: regBelt, stripes: regStripes, bio: regBio.trim(), avatar: regAvatar,
        isGmailVerified: true,
      }, existingAthlete?.id || user.uid);
      await onRegisterAccount(account);
    } catch (err) {
      const code = typeof err === 'object' && err !== null && 'code' in err ? String(err.code) : '';
      if (code.includes('permission-denied')) {
        setErrorMessage('Cadastro bloqueado pelas permissões do Firebase (permission-denied). A administração precisa publicar as regras atualizadas do Firestore. Os seus dados continuam preenchidos.');
      } else if (code.includes('unauthenticated')) {
        setErrorMessage('A sessão Google expirou. Entre novamente com a sua conta.');
      } else if (/unavailable|deadline-exceeded|network/.test(code)) {
        setErrorMessage('Firebase temporariamente indisponível. Verifique a internet e tente novamente.');
      } else if (code.includes('invalid-argument')) {
        setErrorMessage('Algum dado do cadastro não foi aceito pelo Firebase. Revise a foto e os campos e tente novamente.');
      } else {
        setErrorMessage('Não foi possível concluir o cadastro' + (code ? ' (' + code + ')' : '') + '. Tente novamente ou contacte a administração.');
      }
      console.warn('Robur registration failed', code || 'unknown');
    } finally { setIsRegistering(false); }
  };

  return (
    <div className="robur-auth min-h-screen w-full bg-[#0B0B0B] text-[#F5F5F5] flex flex-col justify-between px-4 py-8 md:py-10">
      <div className="mx-auto w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center my-auto">
        {/* Left Brand Column — Official Robur Shield shown after the opening animation (no looping video) */}
        <div className="lg:col-span-5 flex flex-col items-center lg:items-start text-center lg:text-left space-y-6 robur-animate-opening-entrance">
            <div className="relative flex flex-col items-center lg:items-start">
              <RoburLogo
                size="hero"
                showMotto={true}
                subtitle="Rede Social Oficial"
                animated={true}
              />
            </div>

          <div className="space-y-3 max-w-md">
            <h1 className="robur-auth-title text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Uma equipe. Uma evolução.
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
              ). O Google verifica a sua identidade e o sistema exibe exclusivamente o check-in da sede a que pertence.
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
        <div className="robur-auth-card lg:col-span-7 w-full max-w-lg mx-auto">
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
                      Entrar
                    </button>
                  </div>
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
                      : connected
                      ? 'Conta Google verificada · Conclua o cadastro'
                      : 'Continuar com Google'}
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

              {mode === 'register' && connected ? (
                <form onSubmit={handleRegisterSubmit} noValidate className="space-y-4">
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
                        onClick={() => changeUnit('Robur Portugal')}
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
                          changeUnit('Sede Vila Laura - Salvador')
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
                        changeUnit(e.target.value as AcademyUnit)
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
                        maxLength={120}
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
                        maxLength={64}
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

                  <div className="rounded-md border border-emerald-700/60 bg-emerald-950/30 px-3 py-3 text-sm">
                    <div className="flex items-center gap-2 text-emerald-300"><MailCheck size={16}/> Gmail verificado</div>
                    <div className="mt-1 break-all text-white">{regEmail}</div>
                    <button type="button" className="mt-2 text-xs underline text-neutral-300" onClick={() => logoutGoogle().catch(() => setErrorMessage('Não foi possível sair.'))}>Usar outra conta Google</button>
                  </div>

                  <section className="rounded-xl border border-emerald-500/40 bg-[#0B0B0B] p-4 space-y-4">
                    <div><p className="text-[10px] uppercase tracking-widest font-bold text-emerald-300">Seu treinamento</p><h2 className="mt-1 text-lg font-bold text-white">Qual é a sua turma?</h2><p className="mt-1 text-xs text-neutral-300">Sua faixa não determina sua turma. Um aluno faixa cinza, por exemplo, pode escolher Turma Adulta ou Turma Juvenil e continuar faixa cinza.</p></div>
                    <div className="grid grid-cols-2 gap-3" role="group" aria-label="Turma de treino">
                      {(['Adulta','Juvenil'] as const).map(group => (
                        <button type="button" key={group} aria-pressed={regTrainingClass === group}
                          onClick={() => setRegTrainingClass(group)}
                          className={`min-h-[64px] rounded-xl border px-3 py-4 text-sm font-bold transition-colors ${regTrainingClass === group ? 'bg-[#238852] border-emerald-400 text-white' : 'bg-[#141414] border-white/15 text-neutral-300 hover:border-emerald-400'}`}>Turma {group}</button>
                      ))}
                    </div>
                    <p className="text-xs text-neutral-400">Os horários de treino estarão disponíveis na agenda da sua sede e turma.</p>
                    <div><label htmlFor="reg-birth-date" className="block text-xs font-semibold text-neutral-200 mb-2">Data de nascimento *</label>
                      <input id="reg-birth-date" type="date" required max={formatLocalDateIso(ageClock)} value={regBirthDate} onChange={e=>{setRegBirthDate(e.target.value);setErrorMessage('');if(!beltsForBirthDate(e.target.value,ageClock).includes(regBelt)){setRegBelt('Branca');setRegStripes(0)}}} className="w-full rounded-md bg-[#141414] border border-white/15 px-3 py-3 text-sm text-white"/>
                      {regAge!==null&&<p className="mt-2 text-sm font-bold text-emerald-300">Idade esportiva: {regAge} anos · {regAgeCategory}</p>}
                      <p className="mt-2 text-xs text-neutral-400">Data privada. A idade esportiva IBJJF é calculada pelo ano de nascimento. Selecione a faixa que você realmente recebeu; a idade não concede graduação.</p>
                    </div>
                  </section>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="reg-belt"
                        className="block text-xs font-medium text-neutral-300 mb-1"
                      >
                        Sua faixa atual (independente da turma)
                      </label>
                      <select
                        id="reg-belt"
                        data-testid="select-reg-belt"
                        disabled={!regAgeCategory}
                        value={regBelt}
                        onChange={(e) =>
                          setRegBelt(e.target.value as BeltColor)
                        }
                        className="w-full rounded-md border border-white/15 bg-[#0B0B0B] px-3 py-2 text-xs sm:text-sm text-white focus:border-[#238852] focus:outline-none"
                      >
                        {availableBelts.length === 0 && <option value={regBelt}>Informe a data de nascimento</option>}
                        {availableBelts.map((b) => (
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
                      maxLength={600}
                      type="text"
                      value={regBio}
                      onChange={(e) => setRegBio(e.target.value)}
                      placeholder="Ex: Guardeiro · Treino das 19h na Robur · Glória e Brio!"
                      className="w-full rounded-md border border-white/15 bg-[#0B0B0B] px-3 py-2 text-xs text-white placeholder:text-neutral-500 focus:border-[#238852] focus:outline-none"
                    />
                  </div>

                  {errorMessage && <div role="alert" aria-live="assertive" className="rounded-xl border border-red-500/50 bg-red-950/40 p-3 text-sm text-red-100">{errorMessage}</div>}
                  <button
                    type="submit"
                    disabled={isRegistering}
                    data-testid="submit-create-account"
                    className="robur-btn-glow w-full min-h-[44px] flex items-center justify-center gap-2 rounded-md bg-[#238852] hover:bg-[#165B36] px-4 py-3 text-sm font-semibold text-white transition-all cursor-pointer"
                  >
                    <UserPlus className="h-4 w-4" />
                    <span>
                      {isRegistering ? 'A guardar cadastro…' : 'Concluir cadastro · Oss!'}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </form>
              ) : (
                <div className="rounded-md border border-white/10 bg-[#0B0B0B] p-4 space-y-2">
                  <p className="text-sm font-semibold text-white">Entre com segurança</p>
                  <p className="text-xs text-neutral-400">Use o botão Google acima. O seu perfil é recuperado pelo Firebase, mesmo noutro dispositivo. Se ainda não tem perfil, poderá concluir o cadastro após entrar.</p>
                  {connected && <button type="button" onClick={() => setMode('register')} className="text-sm font-semibold text-emerald-300">Concluir meu cadastro</button>}
                </div>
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
