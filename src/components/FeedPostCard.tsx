import React, { useRef, useState } from 'react';
import { AthleteProfile, FeedPost, PostFilterStyle, PostReactions } from '../types/robur';
import { isAthleteAdmin } from '../utils/socialLogic';
import { BjjBeltVisual } from './BjjBeltVisual';
import { AthleteAvatar } from './AthleteAvatar';
import {
  Bookmark,
  Heart,
  MapPin,
  MessageCircle,
  Send,
  Trash2,
} from 'lucide-react';

interface FeedPostCardProps {
  post: FeedPost;
  currentAthlete: AthleteProfile;
  onToggleLike: (postId: string) => void;
  onToggleSave: (postId: string) => void;
  onAddComment: (postId: string, commentText: string) => void;
  onReactToPost?: (postId: string, reactionKey: keyof PostReactions) => void;
  onDeletePost?: (postId: string) => void;
  onMessageAuthor?: (athleteId: string) => void;
  onInspectAthlete?: (athleteId: string) => void;
}

const QUICK_COMMENT_CHIPS = [
  'Oss! 🥋',
  'Glória e Brio! 🔥',
  'Técnica pura no tatame! 💪',
];

export function getFilterCssClass(filter?: PostFilterStyle): string {
  switch (filter) {
    case 'emerald':
      return 'contrast-115 saturate-125 hue-rotate-[-8deg]';
    case 'bw':
      return 'grayscale contrast-125';
    case 'contrast':
      return 'contrast-135 brightness-95 saturate-110';
    case 'warm':
      return 'sepia-[.25] contrast-110 saturate-125';
    default:
      return '';
  }
}

export const FeedPostCard: React.FC<FeedPostCardProps> = ({
  post,
  currentAthlete,
  onToggleLike,
  onToggleSave,
  onAddComment,
  onReactToPost,
  onDeletePost,
  onMessageAuthor,
  onInspectAthlete,
}) => {
  const [commentText, setCommentText] = useState('');
  const [showAllComments, setShowAllComments] = useState(true);
  const [showHeartBurst, setShowHeartBurst] = useState(false);
  const [isHeartPulsing, setIsHeartPulsing] = useState(false);
  const [floatingEmoji, setFloatingEmoji] = useState<string | null>(null);
  const commentInputRef = useRef<HTMLInputElement | null>(null);
  const pulseTimeoutRef = useRef<number | null>(null);

  const triggerHeartbeatAnimation = () => {
    if (pulseTimeoutRef.current) {
      window.clearTimeout(pulseTimeoutRef.current);
    }
    setIsHeartPulsing(false);
    window.requestAnimationFrame(() => {
      setIsHeartPulsing(true);
      pulseTimeoutRef.current = window.setTimeout(() => {
        setIsHeartPulsing(false);
      }, 700);
    });
  };

  const handleLikeButtonClick = () => {
    const willBeLiked = !post.isLiked;
    onToggleLike(post.id);
    if (willBeLiked) {
      triggerHeartbeatAnimation();
    } else {
      setIsHeartPulsing(false);
    }
  };

  const handleDoubleTapLike = () => {
    if (!post.isLiked) {
      onToggleLike(post.id);
    }
    triggerHeartbeatAnimation();
    setShowHeartBurst(true);
    window.setTimeout(() => setShowHeartBurst(false), 750);
  };

  const handleQuickReaction = (key: keyof PostReactions, emoji: string) => {
    onReactToPost?.(post.id, key);
    setFloatingEmoji(emoji);
    window.setTimeout(() => setFloatingEmoji(null), 650);
  };

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    onAddComment(post.id, commentText);
    setCommentText('');
    setShowAllComments(true);
  };

  const reactions = post.reactions || {
    oss: 0,
    fire: 0,
    strength: 0,
    trophy: 0,
  };

  const isOwnPost = post.athleteId === currentAthlete.id;
  const canDeletePost = isOwnPost || isAthleteAdmin(currentAthlete);
  const likedHandles = post.likedByHandles || [];
  const primaryLiker =
    likedHandles[0] || (post.isLiked ? currentAthlete.handle : null);

  return (
    <article
      className="robur-post rounded-lg bg-[#141414] border border-white/15 overflow-hidden shadow-lg transition-colors hover:border-white/25"
      data-testid={`post-card-${post.id}`}
    >
      {/* INSTAGRAM POST HEADER: Real Avatar/Monogram, @handle + Belt Tag, Location */}
      <div className="flex items-center justify-between gap-3 px-3.5 py-3 border-b border-white/10">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => onInspectAthlete?.(post.athleteId)}
            aria-label={`Ver perfil de ${post.athleteName}`}
            className="cursor-pointer transition-transform hover:scale-105"
          >
            <AthleteAvatar
              src={post.athleteAvatar}
              name={post.athleteName}
              size="sm"
              isOnline={true}
            />
          </button>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <button
                type="button"
                onClick={() => onInspectAthlete?.(post.athleteId)}
                className="text-xs sm:text-sm font-bold text-white hover:text-[#238852] transition-colors truncate cursor-pointer"
              >
                {post.athleteHandle}
              </button>
              <span className="text-xs text-neutral-400 hidden sm:inline">
                ({post.athleteName})
              </span>
              <BjjBeltVisual
                belt={post.athleteBelt}
                stripes={post.athleteStripes}
                size="xs"
                showTextLabel={true}
              />
            </div>

            <div className="flex items-center gap-1 text-[11px] text-neutral-300 mt-0.5">
              <MapPin className="h-3 w-3 text-[#238852] shrink-0" />
              <span className="truncate">{post.location}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {canDeletePost && onDeletePost && (
            <button
              type="button"
              onClick={() => onDeletePost(post.id)}
              aria-label="Eliminar publicação"
              title={
                isOwnPost
                  ? 'Eliminar a tua publicação'
                  : 'Eliminar publicação (ADM)'
              }
              className="p-2 rounded-full text-neutral-400 hover:text-red-400 hover:bg-white/5 transition-colors cursor-pointer"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* INSTAGRAM MEDIA VIEWPORT (Double-Tap to Like + Filter Support) */}
      <div
        onDoubleClick={handleDoubleTapLike}
        className="robur-post-media relative aspect-[4/3] w-full bg-[#0B0B0B] overflow-hidden select-none cursor-pointer"
      >
        {post.mediaType === 'video' && post.mediaUrl.startsWith('data:video') ? (
          <video
            src={post.mediaUrl}
            controls
            className={`h-full w-full object-cover ${getFilterCssClass(
              post.filterStyle
            )}`}
          />
        ) : (
          <img
            src={post.mediaUrl}
            alt={`Publicação de ${post.athleteName} na ${post.location}`}
            className={`h-full w-full object-cover transition-transform duration-500 ${getFilterCssClass(
              post.filterStyle
            )}`}
          />
        )}

        {/* Double-Tap Heart Burst Overlay (Instagram Style) */}
        {showHeartBurst && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/25">
            <div className="rounded-full bg-[#0B0B0B]/85 border-2 border-[#238852] p-5 shadow-2xl">
              <Heart className="h-14 w-14 robur-heart-pulse fill-[#238852] text-[#238852]" />
            </div>
          </div>
        )}

        {/* Floating Quick Emoji Reaction Burst */}
        {floatingEmoji && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="text-5xl animate-bounce drop-shadow-2xl">
              {floatingEmoji}
            </div>
          </div>
        )}

        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />

        {post.techniqueTag && (
          <div className="pointer-events-none absolute bottom-3 left-3.5 rounded bg-black/75 border border-white/15 px-2.5 py-1 text-[11px] font-medium text-neutral-200 backdrop-blur-xs">
            <span className="text-[#238852] font-bold">🥋</span>{' '}
            <span>{post.techniqueTag}</span>
          </div>
        )}
      </div>

      {/* INSTAGRAM ACTION BAR & ADDICTIVE QUICK REACTIONS */}
      <div className="px-3.5 pt-3 pb-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={handleLikeButtonClick}
              data-testid={`like-btn-${post.id}`}
              aria-label={
                post.isLiked
                  ? `Remover gosto da publicação de ${post.athleteName}`
                  : `Gostar da publicação de ${post.athleteName}`
              }
              className={`relative min-h-[36px] inline-flex items-center justify-center transition-colors duration-300 cursor-pointer ${
                isHeartPulsing
                  ? 'text-rose-500'
                  : post.isLiked
                  ? 'text-[#238852]'
                  : 'text-white hover:text-neutral-300'
              }`}
            >
              {isHeartPulsing && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-full bg-rose-500/25 animate-ping"
                />
              )}
              <Heart
                className={`h-6 w-6 transition-colors duration-300 ${
                  isHeartPulsing
                    ? 'robur-heart-pulse fill-rose-500 text-rose-500'
                    : post.isLiked
                    ? 'fill-[#238852] text-[#238852] drop-shadow-[0_0_8px_rgba(35,136,82,0.7)]'
                    : ''
                }`}
              />
            </button>

            <button
              type="button"
              onClick={() => {
                setShowAllComments(true);
                commentInputRef.current?.focus();
              }}
              aria-label={`Comentar na publicação (${post.comments.length})`}
              className="min-h-[36px] inline-flex items-center justify-center text-white hover:text-neutral-300 transition-colors cursor-pointer"
            >
              <MessageCircle className="h-6 w-6" />
            </button>

            {onMessageAuthor && !isOwnPost && (
              <button
                type="button"
                onClick={() => onMessageAuthor(post.athleteId)}
                aria-label={`Enviar mensagem no Direct para ${post.athleteName}`}
                className="min-h-[36px] inline-flex items-center justify-center text-white hover:text-[#238852] transition-colors cursor-pointer"
              >
                <Send className="h-5.5 w-5.5" />
              </button>
            )}
          </div>

          {/* Addictive 1-Tap Tatame Emoji Reaction Pills */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleQuickReaction('oss', '🥋')}
              className="inline-flex items-center gap-1 rounded-full bg-[#0B0B0B] hover:bg-[#238852]/25 border border-white/10 px-2.5 py-1 text-xs font-semibold text-white transition-transform active:scale-110 cursor-pointer"
              title="Reagir com Oss!"
            >
              <span>🥋</span>
              {reactions.oss > 0 && (
                <span className="text-[11px] text-[#238852] tabular-nums">
                  {reactions.oss}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => handleQuickReaction('fire', '🔥')}
              className="inline-flex items-center gap-1 rounded-full bg-[#0B0B0B] hover:bg-[#238852]/25 border border-white/10 px-2.5 py-1 text-xs font-semibold text-white transition-transform active:scale-110 cursor-pointer"
              title="Reagir com Fogo!"
            >
              <span>🔥</span>
              {reactions.fire > 0 && (
                <span className="text-[11px] text-[#238852] tabular-nums">
                  {reactions.fire}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => handleQuickReaction('strength', '💪')}
              className="inline-flex items-center gap-1 rounded-full bg-[#0B0B0B] hover:bg-[#238852]/25 border border-white/10 px-2.5 py-1 text-xs font-semibold text-white transition-transform active:scale-110 cursor-pointer"
              title="Reagir com Pressão!"
            >
              <span>💪</span>
              {reactions.strength > 0 && (
                <span className="text-[11px] text-[#238852] tabular-nums">
                  {reactions.strength}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => handleQuickReaction('trophy', '🏆')}
              className="inline-flex items-center gap-1 rounded-full bg-[#0B0B0B] hover:bg-[#238852]/25 border border-white/10 px-2.5 py-1 text-xs font-semibold text-white transition-transform active:scale-110 cursor-pointer"
              title="Reagir com Campeão!"
            >
              <span>🏆</span>
              {reactions.trophy > 0 && (
                <span className="text-[11px] text-[#238852] tabular-nums">
                  {reactions.trophy}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => onToggleSave(post.id)}
              aria-label={
                post.isSaved
                  ? `Remover publicação guardada de ${post.athleteName}`
                  : `Guardar publicação de ${post.athleteName}`
              }
              className={`min-h-[36px] ml-1 inline-flex items-center justify-center transition-colors cursor-pointer ${
                post.isSaved ? 'text-[#238852]' : 'text-white hover:text-neutral-300'
              }`}
            >
              <Bookmark
                className={`h-6 w-6 ${
                  post.isSaved ? 'fill-[#238852] text-[#238852]' : ''
                }`}
              />
            </button>
          </div>
        </div>

        {/* REAL INSTAGRAM LIKES LINE (Only real registered users, no random handles) */}
        <div className="text-xs text-neutral-200">
          {post.likesCount > 0 && primaryLiker ? (
            <>
              Curtido por{' '}
              <span className="font-bold text-white">@{primaryLiker}</span>
              {post.likesCount > 1 && (
                <>
                  {' '}
                  e{' '}
                  <strong className="font-bold text-white tabular-nums">
                    {post.likesCount - 1}{' '}
                    {post.likesCount - 1 === 1 ? 'outra pessoa' : 'outras pessoas'}
                  </strong>
                </>
              )}
            </>
          ) : (
            <span className="text-neutral-400">
              0 curtidas · Dê duplo toque na foto para curtir
            </span>
          )}
        </div>

        {/* INSTAGRAM INLINE CAPTION: bold handle + caption text */}
        <div className="text-xs sm:text-sm text-neutral-200 leading-relaxed">
          <button
            type="button"
            onClick={() => onInspectAthlete?.(post.athleteId)}
            className="font-bold text-white hover:text-[#238852] mr-2 cursor-pointer"
          >
            {post.athleteHandle}
          </button>
          <span>{post.caption}</span>
        </div>

        {/* INSTAGRAM COMMENTS SECTION */}
        {post.comments.length > 0 && (
          <div className="space-y-1.5 pt-0.5">
            <button
              type="button"
              onClick={() => setShowAllComments((prev) => !prev)}
              className="text-xs text-neutral-400 hover:text-neutral-200 cursor-pointer"
            >
              {showAllComments
                ? `Ocultar comentários (${post.comments.length})`
                : `Ver todos os ${post.comments.length} comentários`}
            </button>

            {showAllComments && (
              <div className="space-y-1.5 pt-1">
                {post.comments.map((comment) => (
                  <div
                    key={comment.id}
                    className="flex items-start justify-between gap-2 text-xs leading-relaxed"
                  >
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => onInspectAthlete?.(comment.athleteId)}
                        className="font-bold text-white hover:text-[#238852] mr-1.5 cursor-pointer"
                      >
                        {comment.athleteHandle}
                      </button>
                      <BjjBeltVisual
                        belt={comment.athleteBelt}
                        stripes={comment.athleteStripes}
                        size="xs"
                        showTextLabel={false}
                        className="mr-1.5"
                      />
                      <span className="text-neutral-200">{comment.text}</span>
                    </div>
                    <span className="text-[10px] text-neutral-500 shrink-0">
                      {comment.timestamp}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* INSTAGRAM TIMESTAMP */}
        <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-500 pt-0.5">
          {post.timestamp}
        </p>

        {/* Quick One-Tap BJJ Comment Chips + Instagram Bottom Comment Bar */}
        <div className="pt-2.5 border-t border-white/10 space-y-2">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {QUICK_COMMENT_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => onAddComment(post.id, chip)}
                className="px-2.5 py-1 rounded-full bg-[#0B0B0B] hover:bg-[#238852]/20 border border-white/10 text-[11px] font-medium text-neutral-300 hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                + {chip}
              </button>
            ))}
          </div>

          <form
            onSubmit={handleCommentSubmit}
            className="flex items-center justify-between gap-2 pt-0.5"
          >
            <input
              ref={commentInputRef}
              type="text"
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Adicione um comentário..."
              aria-label={`Comentar na publicação de ${post.athleteName}`}
              className="flex-1 bg-transparent text-xs text-white placeholder:text-neutral-500 focus:outline-none py-1.5"
            />
            <button
              type="submit"
              disabled={!commentText.trim()}
              className={`text-xs font-bold transition-colors cursor-pointer px-2 py-1 ${
                commentText.trim()
                  ? 'text-[#238852] hover:text-white'
                  : 'text-[#238852]/40 cursor-not-allowed'
              }`}
            >
              Publicar
            </button>
          </form>
        </div>
      </div>
    </article>
  );
};
