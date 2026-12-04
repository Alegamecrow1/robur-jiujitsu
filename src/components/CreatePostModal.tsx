import React, { useEffect, useState } from 'react';
import { AcademyUnit, AthleteProfile, PostFilterStyle } from '../types/robur';
import { BjjBeltVisual } from './BjjBeltVisual';
import { AthleteAvatar } from './AthleteAvatar';
import { getFilterCssClass } from './FeedPostCard';
import {getYouTubeVideoId,canonicalYouTubeUrl} from '../utils/youtubeVideo';
import {parseDriveVideoLink,driveVideoUrl} from '../utils/driveVideo';
import { Camera, Send, Sparkles, Type, Upload, X } from 'lucide-react';

interface CreatePostModalProps {
  currentAthlete: AthleteProfile;
  onClose: () => void;
  onCreatePost: (input: {
    caption: string;
    mediaUrl: string;
    mediaType: 'photo' | 'video';
    filterStyle: PostFilterStyle;
    location: AcademyUnit;
    techniqueTag?: string;
    alsoShareToStory: boolean;
  }) => Promise<void>;
}

const TECHNIQUE_PRESETS = [
  'Treino Concluído · Glória e Brio',
  'Passagem de Guarda & Pressão',
  'Guarda De La Riva & Raspagem',
  'Graduação Oficial IBJJF',
  'Campeonato · Pódio Robur',
];

const INSTAGRAM_FILTERS: { id: PostFilterStyle; label: string }[] = [
  { id: 'normal', label: 'Original' },
  { id: 'emerald', label: 'Verde Robur' },
  { id: 'bw', label: 'P&B Brio' },
  { id: 'contrast', label: 'Tatame Forte' },
  { id: 'warm', label: 'Ouro Vintage' },
];

const CARD_THEMES = [
  {
    id: 'emerald',
    label: 'Esmeralda Robur',
    bgStart: '#0B0B0B',
    bgEnd: '#165B36',
    accent: '#238852',
  },
  {
    id: 'gold',
    label: 'Ouro & Brio',
    bgStart: '#0B0B0B',
    bgEnd: '#422006',
    accent: '#EAB308',
  },
  {
    id: 'carbon',
    label: 'No-Gi Carbono',
    bgStart: '#09090B',
    bgEnd: '#1E293B',
    accent: '#38BDF8',
  },
];

export function generateTatameCardDataUrl(opts: {
  athleteName: string;
  athleteHandle: string;
  belt: string;
  stripes: number;
  unit: string;
  headline: string;
  bgStart: string;
  bgEnd: string;
  accent: string;
}): string {
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 720;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Background gradient
  const grad = ctx.createLinearGradient(0, 0, 960, 720);
  grad.addColorStop(0, opts.bgStart);
  grad.addColorStop(1, opts.bgEnd);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 960, 720);

  // Double border frame inspired by Robur Shield
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 4;
  ctx.strokeRect(32, 32, 896, 656);
  ctx.strokeStyle = opts.accent;
  ctx.lineWidth = 2;
  ctx.strokeRect(46, 46, 868, 628);

  // Geometric wireframe diamond emblem in background
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(480, 110);
  ctx.lineTo(720, 360);
  ctx.lineTo(480, 610);
  ctx.lineTo(240, 360);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();

  // Top Header
  ctx.fillStyle = opts.accent;
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ROBUR JIU JITSU · GLÓRIA E BRIO', 480, 120);

  ctx.fillStyle = '#A3A3A3';
  ctx.font = '600 18px sans-serif';
  ctx.fillText(opts.unit.toUpperCase(), 480, 152);

  // Main Headline (wrapped up to 2 lines)
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 42px sans-serif';
  const words = (opts.headline || 'TREINO CONCLUÍDO NO TATAME').toUpperCase().split(' ');
  const mid = Math.ceil(words.length / 2);
  const line1 = words.slice(0, mid).join(' ');
  const line2 = words.slice(mid).join(' ');
  if (line2) {
    ctx.fillText(line1, 480, 330);
    ctx.fillText(line2, 480, 388);
  } else {
    ctx.fillText(line1, 480, 360);
  }

  // Athlete Identity & Belt Badge at Bottom
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText(`@${opts.athleteHandle} (${opts.athleteName})`, 480, 540);

  ctx.fillStyle = opts.accent;
  ctx.font = 'bold 22px sans-serif';
  const degreeText = opts.stripes === 0 ? 'Lisa' : `${opts.stripes}º Grau`;
  ctx.fillText(`FAIXA ${opts.belt.toUpperCase()} · ${degreeText.toUpperCase()}`, 480, 580);

  return canvas.toDataURL('image/png');
}

export const CreatePostModal: React.FC<CreatePostModalProps> = ({
  currentAthlete,
  onClose,
  onCreatePost,
}) => {
  const [sourceMode, setSourceMode] = useState<'upload' | 'card' | 'youtube'>('upload');
  const [videoProvider,setVideoProvider]=useState<'drive'|'youtube'>('drive');
  const [driveLink,setDriveLink]=useState('');
  const driveFile=parseDriveVideoLink(driveLink);
  const [youtubeLink,setYoutubeLink]=useState('');
  const youtubeId=getYouTubeVideoId(youtubeLink);
  const [uploadedMediaUrl, setUploadedMediaUrl] = useState<string>('');
  const [customUploadName, setCustomUploadName] = useState<string | null>(null);
  const [mediaType, setMediaType] = useState<'photo' | 'video'>('photo');
  const [filterStyle, setFilterStyle] = useState<PostFilterStyle>('normal');
  const [location, setLocation] = useState<AcademyUnit>(currentAthlete.unit);
  const [techniqueTag, setTechniqueTag] = useState('Treino Concluído · Glória e Brio');
  const [cardHeadline, setCardHeadline] = useState('Treino Concluído · Glória e Brio');
  const [cardThemeId, setCardThemeId] = useState('emerald');
  const [generatedCardUrl, setGeneratedCardUrl] = useState<string>('');
  const [caption, setCaption] = useState('');
  const [alsoShareToStory, setAlsoShareToStory] = useState(false);
  const [publishing,setPublishing]=useState(false);
  const publishingRef=React.useRef(false);
  const [validationError, setValidationError] = useState('');

  useEffect(() => {
    const theme = CARD_THEMES.find((t) => t.id === cardThemeId) || CARD_THEMES[0];
    const dataUrl = generateTatameCardDataUrl({
      athleteName: currentAthlete.name,
      athleteHandle: currentAthlete.handle,
      belt: currentAthlete.belt,
      stripes: currentAthlete.stripes,
      unit: location,
      headline: cardHeadline || techniqueTag,
      bgStart: theme.bgStart,
      bgEnd: theme.bgEnd,
      accent: theme.accent,
    });
    setGeneratedCardUrl(dataUrl);
  }, [currentAthlete, location, cardHeadline, techniqueTag, cardThemeId]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const isVideo = file.type.startsWith('video/');
    if(file.size>(isVideo?500*1024:10*1024*1024)){setValidationError(isVideo?'Vídeo acima de 500 KB. Comprima o vídeo ou escolha uma foto.':'Fotos de até 10 MB são aceitas e comprimidas automaticamente.');return;}
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setUploadedMediaUrl(reader.result);
        setMediaType(isVideo ? 'video' : 'photo');
        setCustomUploadName(file.name);
        setValidationError('');
      }
    };
    reader.readAsDataURL(file);
  };

  const activeMediaUrl =
    sourceMode === 'youtube' ? (videoProvider==='drive'?(driveFile?driveVideoUrl(driveFile):''):(youtubeId?canonicalYouTubeUrl(youtubeId):'')) : sourceMode === 'upload' ? uploadedMediaUrl : generatedCardUrl;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if(publishingRef.current)return;
    if (sourceMode === 'upload' && !uploadedMediaUrl) {
      setValidationError(
        'Carregue uma foto ou vídeo real do seu dispositivo (ou mude para "Criar Card de Treino"). Não usamos fotos aleatórias.'
      );
      return;
    }
    if(sourceMode==='youtube'&&!activeMediaUrl){setValidationError(videoProvider==='drive'?'Cole o link de um arquivo de vídeo do Google Drive, não de uma pasta.':'Cole um link válido de um vídeo do YouTube.');return;}
    if (!caption.trim()) {
      setValidationError('Escreva uma legenda sobre o seu treino antes de publicar.');
      return;
    }

    publishingRef.current=true;setPublishing(true);setValidationError('');
    try{await onCreatePost({
      caption: caption.trim(),
      mediaUrl: activeMediaUrl,
      mediaType: sourceMode === 'youtube' ? 'video' : sourceMode === 'card' ? 'photo' : mediaType,
      filterStyle,
      location,
      techniqueTag: techniqueTag.trim() || undefined,
      alsoShareToStory:sourceMode!=='youtube'&&alsoShareToStory,
    });}catch(err){const code=typeof err==='object'&&err!==null&&'code' in err?String(err.code):'';setValidationError(code.includes('permission-denied')||code.includes('unauthorized')?'O Firebase recusou o envio. Confira as regras publicadas do Firestore. Sua publicação não foi confirmada.':code.includes('quota')?'Limite de armazenamento atingido. A publicação não foi confirmada.':err instanceof Error?err.message:'Não foi possível publicar. Tente novamente.');}finally{publishingRef.current=false;setPublishing(false);}
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Nova Publicação no Feed"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-xs p-4 overflow-y-auto"
    >
      <div className="w-full max-w-lg rounded-lg bg-[#141414] border border-white/25 p-1 shadow-2xl my-auto">
        <div className="rounded-md border border-white/10 bg-[#141414] p-5 space-y-4">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div>
              <h2 className="text-base font-bold text-white">
                Criar Publicação · @{currentAthlete.handle}
              </h2>
              <p className="text-xs text-neutral-400">
                Carregue uma foto/vídeo real da sua galeria ou crie um Card Oficial de Treino
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={publishing}
              aria-label="Fechar janela de nova publicação"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-md text-neutral-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Author Preview Row */}
          <div className="flex items-center justify-between bg-[#0B0B0B] p-3 rounded-md border border-white/10">
            <div className="flex items-center gap-2.5 min-w-0">
              <AthleteAvatar
                src={currentAthlete.avatar}
                name={currentAthlete.name}
                size="sm"
                isOnline={true}
              />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-white truncate">
                  {currentAthlete.name}
                </p>
                <p className="text-[11px] text-neutral-400 truncate">
                  @{currentAthlete.handle}
                </p>
              </div>
            </div>
            <BjjBeltVisual
              belt={currentAthlete.belt}
              stripes={currentAthlete.stripes}
              size="xs"
            />
          </div>

          {/* Mode Switcher: Real Device Upload vs Instagram Story/Post Typography Card */}
          <div className="grid grid-cols-3 gap-2 bg-[#0B0B0B] p-1 rounded-md border border-white/15">
            <button
              type="button"
              onClick={() => {
                setSourceMode('upload');
                setValidationError('');
              }}
              className={`min-h-[36px] inline-flex items-center justify-center gap-1.5 rounded text-xs font-semibold transition-colors cursor-pointer ${
                sourceMode === 'upload'
                  ? 'bg-[#238852] text-white'
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              <Camera className="h-3.5 w-3.5" />
              <span>Galeria</span>
            </button>

            <button
              type="button"
              data-testid="tab-create-tatame-card"
              onClick={() => {
                setSourceMode('card');
                setValidationError('');
              }}
              className={`min-h-[36px] inline-flex items-center justify-center gap-1.5 rounded text-xs font-semibold transition-colors cursor-pointer ${
                sourceMode === 'card'
                  ? 'bg-[#238852] text-white'
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              <Type className="h-3.5 w-3.5" />
              <span>Card</span>
            </button>
            <button type="button" disabled={publishing} onClick={()=>{setSourceMode('youtube');setValidationError('');setAlsoShareToStory(false)}} className={'min-h-[40px] rounded text-xs font-semibold '+(sourceMode==='youtube'?'bg-[#238852] text-white':'text-neutral-300 hover:text-white')}>▶ Vídeo longo</button>
          </div>

          {validationError && (
            <div
              role="alert"
              className="rounded border border-red-500/40 bg-red-950/40 px-3 py-2 text-xs text-red-200"
            >
              {validationError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <fieldset disabled={publishing} className="space-y-4 min-w-0 disabled:opacity-70">
            {sourceMode === 'youtube' ? (
              <div className="rounded-xl border border-emerald-600/50 bg-[#101b14] p-4 space-y-3">
                <h3 className="font-bold text-white">Publicar vídeo longo</h3>
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" onClick={()=>{setVideoProvider('drive');setValidationError('')}} className={'rounded-lg px-3 py-2 text-sm font-bold '+(videoProvider==='drive'?'bg-[#238852] text-white':'bg-black/30 text-neutral-300')}>Google Drive</button>
                  <button type="button" onClick={()=>{setVideoProvider('youtube');setValidationError('')}} className={'rounded-lg px-3 py-2 text-sm font-bold '+(videoProvider==='youtube'?'bg-[#238852] text-white':'bg-black/30 text-neutral-300')}>YouTube</button>
                </div>
                {videoProvider==='drive'?<div className="space-y-3">
                  <p className="text-xs text-neutral-300">Vídeos muito longos (inclusive 5 horas): envie ao Google Drive, copie o link do arquivo e cole abaixo. O limite depende do espaço disponível na sua conta.</p>
                  <a href="https://drive.google.com/drive/my-drive" target="_blank" rel="noopener noreferrer" className="inline-flex rounded-lg bg-[#238852] px-4 py-2 text-sm font-bold text-white">Enviar vídeo no Google Drive ↗</a>
                  <p className="text-xs text-neutral-300">No Drive: Compartilhar → Acesso geral → Qualquer pessoa com o link → Leitor. Use essa opção somente se puder compartilhar o vídeo com terceiros; para acesso restrito, autorize os espectadores individualmente no Drive.</p>
                  <label htmlFor="drive-post-url" className="block text-xs font-semibold text-white">Link do arquivo de vídeo</label>
                  <input id="drive-post-url" type="url" placeholder="https://drive.google.com/file/d/..." maxLength={2048} value={driveLink} onChange={e=>{setDriveLink(e.target.value);setValidationError('')}} className="w-full rounded-lg border border-white/15 bg-black/30 px-3 py-3 text-sm text-white"/>
                  {driveFile&&<p className="text-xs text-emerald-300">Link válido. Confirme que o vídeo está processado e acessível aos espectadores.</p>}
                  <p className="text-[11px] text-neutral-400">O arquivo permanece no seu Google Drive. A Robur salva o link e a legenda na sua conta. O acesso depende das permissões do Drive.</p>
                </div>:<div className="space-y-3">
                <p className="text-xs text-neutral-300">Envie o vídeo ao YouTube como público ou não listado e permita a incorporação. Depois cole o link aqui. Ideal para aulas e campeonatos de até 5 horas (sujeito aos limites do YouTube).</p>
                <a href="https://studio.youtube.com/" target="_blank" rel="noopener noreferrer" className="inline-flex rounded-lg bg-[#238852] px-4 py-2 text-sm font-bold text-white">Enviar vídeo no YouTube ↗</a>
                <label htmlFor="youtube-post-url" className="block text-xs font-semibold text-white">Link do vídeo</label>
                <input id="youtube-post-url" type="url" placeholder="https://youtu.be/..." maxLength={2048} value={youtubeLink} onChange={e=>{setYoutubeLink(e.target.value);setValidationError('')}} className="w-full rounded-lg border border-white/15 bg-black/30 px-3 py-3 text-sm text-white"/>
                {youtubeId&&<div className="text-xs text-emerald-300">Link válido. A reprodução depende da disponibilidade do vídeo no YouTube.</div>}
                <p className="text-[11px] text-neutral-400">Vídeos não listados podem ser vistos por qualquer pessoa com o link. A publicação ficará na sua conta Robur, mas o arquivo ficará no YouTube.</p>
                </div>}
              </div>
            ) : sourceMode === 'upload' ? (
              <div className="space-y-3">
                {uploadedMediaUrl ? (
                  <div className="relative aspect-[4/3] w-full rounded-md overflow-hidden border border-[#238852] bg-[#0B0B0B]">
                    {mediaType === 'video' ? (
                      <video
                        src={uploadedMediaUrl}
                        controls
                        className={`h-full w-full object-cover ${getFilterCssClass(
                          filterStyle
                        )}`}
                      />
                    ) : (
                      <img
                        src={uploadedMediaUrl}
                        alt="Pré-visualização do teu post"
                        className={`h-full w-full object-cover ${getFilterCssClass(
                          filterStyle
                        )}`}
                      />
                    )}
                    <label className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1.5 rounded bg-black/80 hover:bg-[#238852] border border-white/20 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer">
                      <Upload className="h-3.5 w-3.5" />
                      <span>Trocar Ficheiro</span>
                      <input
                        type="file"
                        accept="image/*,video/*"
                        onChange={handleFileUpload}
                        className="hidden"
                      />
                    </label>
                  </div>
                ) : (
                  <label className="flex flex-col items-center justify-center gap-2.5 rounded-lg bg-[#0B0B0B] border-2 border-dashed border-[#238852]/60 hover:border-[#238852] p-8 text-center cursor-pointer transition-colors">
                    <div className="h-12 w-12 rounded-full bg-[#238852]/20 border border-[#238852] flex items-center justify-center text-[#238852]">
                      <Upload className="h-6 w-6" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs sm:text-sm font-bold text-white">
                        Selecione uma foto ou vídeo real do seu dispositivo
                      </p>
                      <p className="text-[11px] text-neutral-400">
                        Fotos até 10 MB (compressão automática). Vídeos até 500 KB. Publicações permanentes no plano gratuito.
                      </p>
                    </div>
                    <span className="mt-1 inline-flex items-center gap-1.5 rounded-md bg-[#238852] px-4 py-2 text-xs font-semibold text-white">
                      Escolher Foto ou Vídeo da Galeria
                    </span>
                    <input
                      type="file"
                      accept="image/*,video/*"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>
                )}
                {customUploadName && (
                  <p className="text-[11px] text-[#238852] truncate">
                    Ficheiro selecionado: {customUploadName}
                  </p>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <div className="aspect-[4/3] w-full rounded-md overflow-hidden border border-[#238852] bg-[#0B0B0B]">
                  {generatedCardUrl && (
                    <img
                      src={generatedCardUrl}
                      alt="Cartão Visual de Treino"
                      className={`h-full w-full object-cover ${getFilterCssClass(
                        filterStyle
                      )}`}
                    />
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label
                      htmlFor="card-headline"
                      className="block text-[11px] font-medium text-neutral-300 mb-1"
                    >
                      Frase em Destaque no Card
                    </label>
                    <input
                      id="card-headline"
                      type="text"
                      value={cardHeadline}
                      onChange={(e) => setCardHeadline(e.target.value)}
                      placeholder="Ex: Treino das 19h Concluído"
                      className="w-full rounded bg-[#0B0B0B] border border-white/15 px-2.5 py-1.5 text-xs text-white focus:border-[#238852] focus:outline-none"
                    />
                  </div>
                  <div>
                    <span className="block text-[11px] font-medium text-neutral-300 mb-1">
                      Cor do Card
                    </span>
                    <div className="flex items-center gap-1.5">
                      {CARD_THEMES.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setCardThemeId(t.id)}
                          className={`px-2.5 py-1.5 rounded text-[11px] font-semibold border cursor-pointer ${
                            cardThemeId === t.id
                              ? 'border-[#238852] bg-[#238852]/20 text-white'
                              : 'border-white/10 bg-[#0B0B0B] text-neutral-400 hover:text-white'
                          }`}
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Instagram Visual Filters Bar */}
            {activeMediaUrl && (
              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-neutral-300">
                  <Sparkles className="h-3.5 w-3.5 text-[#238852]" />
                  <span>Filtro Estilo Instagram:</span>
                </span>
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                  {INSTAGRAM_FILTERS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setFilterStyle(f.id)}
                      className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        filterStyle === f.id
                          ? 'bg-[#238852] text-white'
                          : 'bg-[#0B0B0B] text-neutral-400 hover:text-white border border-white/10'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Location & Technique */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="post-location"
                  className="block text-xs font-medium text-neutral-300 mb-1"
                >
                  Unidade Oficial
                </label>
                <select
                  id="post-location"
                  value={location}
                  onChange={(e) => setLocation(e.target.value as AcademyUnit)}
                  className="w-full rounded-md border border-white/15 bg-[#0B0B0B] px-3 py-2 text-xs text-white focus:border-[#238852] focus:outline-none"
                >
                  <option value="Robur Portugal">CT Robur Portugal</option>
                  <option value="Sede Vila Laura - Salvador">
                    CT Sede Vila Laura - Salvador
                  </option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="post-technique"
                  className="block text-xs font-medium text-neutral-300 mb-1"
                >
                  Etiqueta de Treino / Técnica
                </label>
                <input
                  id="post-technique"
                  type="text"
                  value={techniqueTag}
                  onChange={(e) => setTechniqueTag(e.target.value)}
                  placeholder="Ex: Raspagem De La Riva"
                  className="w-full rounded-md border border-white/15 bg-[#0B0B0B] px-3 py-2 text-xs text-white placeholder:text-neutral-500 focus:border-[#238852] focus:outline-none"
                />
              </div>
            </div>

            {/* Quick Technique Selection Buttons */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {TECHNIQUE_PRESETS.map((tech) => (
                <button
                  key={tech}
                  type="button"
                  onClick={() => {
                    setTechniqueTag(tech);
                    if (sourceMode === 'card') setCardHeadline(tech);
                  }}
                  className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    techniqueTag === tech
                      ? 'bg-[#238852] text-white'
                      : 'bg-[#0B0B0B] text-neutral-400 hover:text-white border border-white/10'
                  }`}
                >
                  {tech}
                </button>
              ))}
            </div>

            {/* Caption */}
            <div>
              <label
                htmlFor="post-caption"
                className="block text-xs font-medium text-neutral-300 mb-1"
              >
                Legenda da Publicação *
              </label>
              <textarea
                id="post-caption"
                data-testid="input-post-caption"
                maxLength={2200}
                rows={2}
                value={caption}
                onChange={(e) => {
                  setCaption(e.target.value);
                  if (validationError) setValidationError('');
                }}
                placeholder="Como foi o treino de hoje? Deixe o seu Oss e #GloriaEBrio..."
                className="w-full rounded-md border border-white/15 bg-[#0B0B0B] px-3 py-2 text-sm text-white placeholder:text-neutral-500 focus:border-[#238852] focus:outline-none"
              />
            </div>

            {/* Checkbox: Also share to 24h Stories */}
            <label className="flex items-center gap-2 text-xs text-neutral-300 cursor-pointer select-none">
              <input
                type="checkbox"
                disabled={sourceMode==='youtube'}
                checked={sourceMode!=='youtube'&&alsoShareToStory}
                onChange={(e) => setAlsoShareToStory(e.target.checked)}
                className="h-4 w-4 rounded border-white/25 bg-[#0B0B0B] accent-[#238852]"
              />
              <span>Partilhar também nos Stories (opcional). A publicação do perfil não expira.</span>
            </label>

            {/* Submit Actions */}
            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[40px] px-4 py-2 rounded-md border border-white/15 bg-[#0B0B0B] text-xs font-semibold text-neutral-300 hover:text-white transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                data-testid="submit-create-post"
                className="robur-btn-glow min-h-[40px] inline-flex items-center gap-1.5 px-5 py-2 rounded-md bg-[#238852] hover:bg-[#165B36] text-xs font-semibold text-white shadow-md transition-all cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" />
                <span>{publishing?'Salvando na sua conta…':'Publicar no Feed · Oss!'}</span>
              </button>
            </div>
            </fieldset>
            {publishing&&<p role="status" className="text-sm text-emerald-300">Enviando mídia e aguardando confirmação do Firebase. Não feche esta tela.</p>}
          </form>
        </div>
      </div>
    </div>
  );
};
