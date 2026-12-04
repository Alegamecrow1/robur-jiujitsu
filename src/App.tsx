/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import {
  AcademyUnit,
  ActivityNotification,
  AthleteProfile,
  BeltColor,
  BeltStripes,
  CalendarDateTrainingOverride,
  ChatConversation,
  FeedPost,
  NavTab,
  PostFilterStyle,
  PostReactions,
  RegisteredAthleteAccount,
  StoryItem,
  TrainingClassSession,
} from './types/robur';
import {
  INITIAL_TRAINING_SCHEDULE,
} from './data/mockData';
import {
  addCommentToPost,
  addOrUpdateTrainingSession,
  addReactionToPost,
  adminDeleteAthleteAccount,
  adminUpdateAthleteAccount,
  appendChatMessage,
  createNewPost,
  deleteTrainingSession,
  evaluateSessionCheckInAvailability,
  filterFeedPosts,
  getAthleteTurmaCategory,
  isAthleteAdmin,
  markStoryViewed,
  getSessionTurmaCategory,
  getAcademyClock,
  setCalendarDateTrainingStatus,
  toggleFollowAthlete,
  togglePostLike,
  togglePostSave,
  toggleStoryLike,
  TrainingSessionInput,
  voteStoryPoll,
} from './utils/socialLogic';
import { RoburLogo } from './components/RoburLogo';
import { BjjBeltVisual } from './components/BjjBeltVisual';
import { AthleteAvatar } from './components/AthleteAvatar';
import { AuthScreen } from './components/AuthScreen';
import {
  StoriesBar,
  generateVerticalStoryCardDataUrl,
} from './components/StoriesBar';
import { FeedPostCard } from './components/FeedPostCard';
import { CreatePostModal } from './components/CreatePostModal';
import { TatameScheduleView } from './components/TatameScheduleView';
import { CheckInDashboard } from './components/CheckInDashboard';
import { RoburBlogView } from './components/RoburBlogView';
import { DirectChatView } from './components/DirectChatView';
import { ProfileView } from './components/ProfileView';
import { AthleteDetailModal } from './components/AthleteDetailModal';
import { RoburPortugalAcademyView } from './components/RoburPortugalAcademyView';
import { RoburHeroOpening } from './components/RoburHeroOpening';
import { auth, initAuth, logoutGoogle } from './services/gmailAuth';
import {
  deleteAthletePublicFromFirestore,
  deleteFeedPostFromFirestore,
  deleteScheduleSessionFromFirestore,
  mergeRemoteAthletesIntoAccounts,
  subscribeToFirestoreCollections,
  loadAuthenticatedAthlete,
  registerAuthenticatedAthlete,
  deleteStoryFromFirestore,
  syncFeedPostToFirestore,
  syncScheduleSessionToFirestore,
  saveTrainingCheckIn,
  subscribeTrainingCheckIns,
  type TrainingCheckIn,
  syncStoryToFirestore,
  testConnection,
} from './services/firebaseDb';
import {
  Award,
  BookOpen,
  Calendar,
  Camera,
  Flame,
  Heart,
  Home,
  LogOut,
  MessageCircle,
  PlusSquare,
  Search,
  Shield,
  Sparkles,
  User,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';

const STORAGE_KEYS = {
  REGISTERED_ACCOUNTS: 'robur_registered_accounts_v9_reset',
  ACTIVE_USER: 'robur_active_user_v9_reset',
  FOLLOWED_IDS: 'robur_followed_ids_v9_reset',
  POSTS: 'robur_feed_posts_v9_reset',
  STORIES: 'robur_stories_v9_reset',
  CHATS: 'robur_chats_v9_reset',
  SCHEDULE: 'robur_schedule_v13_turmas_v9_reset',
  DATE_OVERRIDES: 'robur_date_overrides_v13_v9_reset',
  NOTIFICATIONS: 'robur_notifications_v9_reset',
  LEGACY_PURGED_FLAG: 'robur_legacy_purged_v9_reset',
};

function purgeLegacyAccountKeysOnce(): void {
  try {
    if (window.localStorage.getItem(STORAGE_KEYS.LEGACY_PURGED_FLAG) === '1') {
      return;
    }
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith('robur_') && !k.endsWith('_v9_reset')) {
        keysToRemove.push(k);
      }
    }
    for (const k of keysToRemove) {
      window.localStorage.removeItem(k);
    }
    window.localStorage.setItem(STORAGE_KEYS.LEGACY_PURGED_FLAG, '1');
  } catch {
    // Ignore storage access errors
  }
}

function loadFromStorage<T>(key: string, fallback: T): T {
  purgeLegacyAccountKeysOnce();
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('feed');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);
  const [feedUnitFilter, setFeedUnitFilter] = useState<'ALL' | AcademyUnit>('ALL');
  const [feedSearchQuery, setFeedSearchQuery] = useState<string>('');
  const [inspectedAthleteId, setInspectedAthleteId] = useState<string | null>(null);
  const [isActivityOpen, setIsActivityOpen] = useState<boolean>(false);

  // Real Registered User Accounts & Active Session (Starts 100% empty — zero fake accounts or random photos)
  const [registeredAccounts, setRegisteredAccounts] = useState<RegisteredAthleteAccount[]>([]);
  const [currentAthlete, setCurrentAthlete] = useState<AthleteProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authRetry, setAuthRetry] = useState(0);

  const [followedAthleteIds, setFollowedAthleteIds] = useState<string[]>(() =>
    loadFromStorage(STORAGE_KEYS.FOLLOWED_IDS, [])
  );

  const [stories, setStories] = useState<StoryItem[]>(() =>
    loadFromStorage(STORAGE_KEYS.STORIES, [])
  );
  const [posts, setPosts] = useState<FeedPost[]>(() =>
    loadFromStorage(STORAGE_KEYS.POSTS, [])
  );
  const [conversations, setConversations] = useState<ChatConversation[]>(() =>
    loadFromStorage(STORAGE_KEYS.CHATS, [])
  );
  const [activeConversationId, setActiveConversationId] = useState<string>('');
  const [scheduleSessions, setScheduleSessions] = useState<TrainingClassSession[]>(INITIAL_TRAINING_SCHEDULE);
  const [checkIns, setCheckIns] = useState<TrainingCheckIn[]>([]);
  const [checkInStatus, setCheckInStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [checkInError, setCheckInError] = useState('');
  const [checkInRetry, setCheckInRetry] = useState(0);
  const checkInScope = currentAthlete ? currentAthlete.id + '|' + currentAthlete.unit + '|' + currentAthlete.trainingClass : '';
  useEffect(() => {
    setCheckIns([]);
    setCheckInStatus('loading');
    setCheckInError('');
    if (!currentAthlete?.trainingClass || !auth.currentUser) return;
    let active = true;
    const timeout = window.setTimeout(() => {
      if (active) { setCheckInError('connection-timeout'); setCheckInStatus('error'); }
    }, 20000);
    const unsubscribe = subscribeTrainingCheckIns(currentAthlete, items => {
      if (active) {
        window.clearTimeout(timeout);
        setCheckIns(items);
        setCheckInError('');
        setCheckInStatus('ready');
      }
    }, error => {
      if (active) {
        window.clearTimeout(timeout);
        const code = typeof error === 'object' && error !== null && 'code' in error ? String(error.code) : 'connection-error';
        setCheckInError(code);
        setCheckInStatus('error');
      }
    });
    return () => { active = false; window.clearTimeout(timeout); unsubscribe(); };
  }, [checkInScope, checkInRetry]);
  const [dateOverrides, setDateOverrides] = useState<
    Record<string, CalendarDateTrainingOverride>
  >(() => loadFromStorage(STORAGE_KEYS.DATE_OVERRIDES, {}));
  const [notifications, setNotifications] = useState<ActivityNotification[]>(() =>
    loadFromStorage(STORAGE_KEYS.NOTIFICATIONS, [])
  );

  // Remove obsolete credential/profile caches, including old versioned keys.
  useEffect(() => {
    try {
      const keys = Object.keys(window.localStorage);
      for (const key of keys) {
        if (/^robur_.*(?:registered_accounts|active_user|password|credential)/i.test(key)) {
          window.localStorage.removeItem(key);
        }
      }
    } catch { /* storage may be disabled */ }
  }, []);

  // Firebase is the only authority for the session and the athlete's identity.
  useEffect(() => {
    let unsubFirestore: (() => void) | null = null;
    let generation = 0;
    const unsubscribeAuth = initAuth(
      (user) => {
        const attempt = ++generation;
        unsubFirestore?.();
        unsubFirestore = null;
        setAuthReady(false);
        setAuthError('');
        setCurrentAthlete(null);
        setRegisteredAccounts([]);
        setConversations([]);
        setFollowedAthleteIds([]);
        setNotifications([]);
        setPosts([]);
        setStories([]);
        loadAuthenticatedAthlete(user).then(profile => {
          if (attempt !== generation || auth.currentUser?.uid !== user.uid) return;
          setCurrentAthlete(profile);
          if (profile) setRegisteredAccounts([{ athlete: profile, email: user.email || '', createdAt: new Date().toISOString() }]);
          setAuthReady(true);
          testConnection().catch(() => {});
          unsubFirestore = subscribeToFirestoreCollections({
            onPostsUpdate: (remotePosts) => setPosts(remotePosts),
            onStoriesUpdate: (remoteStories) => setStories(remoteStories),
            onAthletesUpdate: (remoteAthletes) => setRegisteredAccounts(prev => mergeRemoteAthletesIntoAccounts(prev, remoteAthletes)),
            onScheduleUpdate: (remoteSessions) => setScheduleSessions(() => {
              const byId = new Map(INITIAL_TRAINING_SCHEDULE.map(s => [s.id, s]));
              for (const rs of remoteSessions) {
                const existing = byId.get(rs.id);
                byId.set(rs.id, { ...existing, ...rs, turmaCategory: getSessionTurmaCategory(rs) });
              }
              return Array.from(byId.values());
            }),
          });
        }).catch((err: unknown) => {
          if (attempt !== generation) return;
          const code = typeof err === 'object' && err !== null && 'code' in err ? String(err.code) : '';
          setAuthError(code.includes('permission-denied') ? 'O Firebase recusou o acesso ao perfil (permission-denied). A administração precisa verificar as regras publicadas no Firestore.' : 'Não foi possível verificar o seu perfil no Firebase. Tente novamente.');
          setAuthReady(true);
        });
      },
      () => {
        generation++;
        unsubFirestore?.();
        unsubFirestore = null;
        setCurrentAthlete(null);
        setRegisteredAccounts([]);
        setConversations([]);
        setFollowedAthleteIds([]);
        setNotifications([]);
        setPosts([]);
        setStories([]);
        setAuthError('');
        setAuthReady(true);
      }
    );
    return () => { generation++; unsubscribeAuth(); unsubFirestore?.(); };
  }, [authRetry]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEYS.FOLLOWED_IDS,
        JSON.stringify(followedAthleteIds)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [followedAthleteIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.POSTS, JSON.stringify(posts));
    } catch {
      // Ignore storage quota errors
    }
  }, [posts]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.STORIES, JSON.stringify(stories));
    } catch {
      // Ignore storage quota errors
    }
  }, [stories]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.CHATS, JSON.stringify(conversations));
    } catch {
      // Ignore storage quota errors
    }
  }, [conversations]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEYS.SCHEDULE,
        JSON.stringify(scheduleSessions)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [scheduleSessions]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEYS.DATE_OVERRIDES,
        JSON.stringify(dateOverrides)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [dateOverrides]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEYS.NOTIFICATIONS,
        JSON.stringify(notifications)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [notifications]);

  // Ensure every real registered athlete has a Direct conversation entry when logged in
  useEffect(() => {
    if (!currentAthlete) return;
    const otherRealAthletes = registeredAccounts
      .map((acc) => acc.athlete)
      .filter((a) => a.id !== currentAthlete.id);

    if (otherRealAthletes.length === 0) return;

    setConversations((prev) => {
      const updated = [...prev];
      let changed = false;

      for (const other of otherRealAthletes) {
        const existingIndex = updated.findIndex(
          (c) => c.participant.id === other.id
        );
        if (existingIndex === -1) {
          updated.push({
            id: `conv-${other.id}`,
            participant: other,
            unreadCount: 0,
            lastActivity: 'Conta Real',
            messages: [],
          });
          changed = true;
        } else if (
          updated[existingIndex].participant.avatar !== other.avatar ||
          updated[existingIndex].participant.name !== other.name ||
          updated[existingIndex].participant.belt !== other.belt
        ) {
          updated[existingIndex] = {
            ...updated[existingIndex],
            participant: other,
          };
          changed = true;
        }
      }

      return changed ? updated : prev;
    });
  }, [registeredAccounts, currentAthlete]);

  // All community athletes are STRICTLY real registered accounts (zero fake/random people)
  const allCommunityAthletes: AthleteProfile[] = React.useMemo(() => {
    return registeredAccounts.map((acc) =>
      currentAthlete && acc.athlete.id === currentAthlete.id
        ? currentAthlete
        : acc.athlete
    );
  }, [registeredAccounts, currentAthlete]);

  const pushActivity = (actor: AthleteProfile, text: string) => {
    const newItem: ActivityNotification = {
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      actorName: actor.name,
      actorHandle: actor.handle,
      actorAvatar: actor.avatar,
      actorBelt: actor.belt,
      text,
      timestamp: 'Agora mesmo',
      read: false,
    };
    setNotifications((prev) => [newItem, ...prev.slice(0, 19)]);
  };

  if (!authReady) {
    return <div role="status" className="min-h-screen grid place-items-center bg-[#0B0B0B] text-white">A verificar a sua conta Robur…</div>;
  }
  if (authError) {
    return <div className="min-h-screen grid place-items-center bg-[#0B0B0B] text-white p-5"><div className="space-y-4 max-w-sm text-center"><p role="alert">{authError}</p><button className="bg-[#238852] px-5 py-3 rounded" onClick={() => setAuthRetry(n => n+1)}>Tentar novamente</button><button className="block mx-auto underline" onClick={() => logoutGoogle().catch(() => {})}>Sair da conta Google</button></div></div>;
  }
  if (!currentAthlete || !auth.currentUser || (currentAthlete.trainingClass !== 'Adulta' && currentAthlete.trainingClass !== 'Juvenil') || !currentAthlete.ageCategory) {
    return <AuthScreen registeredAccounts={registeredAccounts} existingAthlete={currentAthlete}
      onRegisterAccount={async account => {
        const user = auth.currentUser;
        if (!user) throw new Error('Autenticação necessária.');
        const profile = await registerAuthenticatedAthlete(user, account.athlete);
        if (auth.currentUser?.uid !== user.uid) return;
        setRegisteredAccounts(prev => [{ ...account, athlete: profile }, ...prev.filter(a => a.athlete.id !== profile.id)]);
        setCurrentAthlete(profile);
        setActiveTab('feed');
      }}
      onAuthenticate={() => { /* Only Firebase auth can restore a session. */ }}
    />;
  }

  // Handlers for authenticated user
  const handleUpdateCurrentAthlete = (updated: AthleteProfile) => {
    if (updated.id !== currentAthlete.id) return;
    updated = { ...updated, trainingClass: currentAthlete.trainingClass, preferredSessionId: currentAthlete.preferredSessionId, turmaCategory: currentAthlete.turmaCategory, ageCategory: currentAthlete.ageCategory, email: currentAthlete.email, isAdmin: currentAthlete.isAdmin, isPrimaryAdmin: currentAthlete.isPrimaryAdmin, isGmailVerified: true };
    setCurrentAthlete(updated);
    setRegisteredAccounts((prev) =>
      prev.map((acc) =>
        acc.athlete.id === updated.id ? { ...acc, athlete: updated } : acc
      )
    );
    // Also update author avatar/belt on their existing posts and stories
    setPosts((prev) =>
      prev.map((p) =>
        p.athleteId === updated.id
          ? {
              ...p,
              athleteName: updated.name,
              athleteAvatar: updated.avatar,
              athleteBelt: updated.belt,
              athleteStripes: updated.stripes,
              athleteRole: updated.role,
            }
          : p
      )
    );
    setStories((prev) =>
      prev.map((s) =>
        s.athleteId === updated.id
          ? {
              ...s,
              athleteName: updated.name.split(' ')[0],
              athleteAvatar: updated.avatar,
              athleteBelt: updated.belt,
              athleteStripes: updated.stripes,
            }
          : s
      )
    );
  };

  const handleToggleFollow = (targetAthleteId: string) => {
    const isCurrentlyFollowing = followedAthleteIds.includes(targetAthleteId);
    const nextFollowed = toggleFollowAthlete(followedAthleteIds, targetAthleteId);
    setFollowedAthleteIds(nextFollowed);

    handleUpdateCurrentAthlete({
      ...currentAthlete,
      stats: {
        ...currentAthlete.stats,
        followingCount: Math.max(
          0,
          currentAthlete.stats.followingCount + (isCurrentlyFollowing ? -1 : 1)
        ),
      },
    });

    const target = allCommunityAthletes.find((a) => a.id === targetAthleteId);
    if (target && !isCurrentlyFollowing) {
      pushActivity(
        currentAthlete,
        `começou a seguir @${target.handle}.`
      );
    }
  };

  const handleToggleLike = (postId: string) => {
    setPosts((prev) => togglePostLike(prev, postId, currentAthlete.handle));
    const targetPost = posts.find((p) => p.id === postId);
    if (targetPost && !targetPost.isLiked) {
      pushActivity(
        currentAthlete,
        `curtiu a publicação de @${targetPost.athleteHandle}.`
      );
    }
  };

  const handleReactToPost = (postId: string, emoji: keyof PostReactions) => {
    setPosts((prev) => addReactionToPost(prev, postId, emoji));
    const targetPost = posts.find((p) => p.id === postId);
    if (targetPost) {
      pushActivity(
        currentAthlete,
        `reagiu à publicação de @${targetPost.athleteHandle}.`
      );
    }
  };

  const handleDeletePost = async (postId: string) => {
    const post = posts.find(p => p.id === postId);
    if (!post || !auth.currentUser || (post.athleteId !== currentAthlete.id && !isAthleteAdmin(currentAthlete))) return;
    try { await deleteFeedPostFromFirestore(postId); setPosts(prev => prev.filter(p => p.id !== postId)); }
    catch { window.alert('Não foi possível excluir a publicação. Verifique as suas permissões.'); }
  };

  const handleToggleSave = (postId: string) => {
    setPosts((prev) => togglePostSave(prev, postId));
  };

  const handleAddComment = (postId: string, commentText: string) => {
    setPosts((prev) => addCommentToPost(prev, postId, currentAthlete, commentText));
    const targetPost = posts.find((p) => p.id === postId);
    if (targetPost) {
      pushActivity(
        currentAthlete,
        `comentou na publicação de @${targetPost.athleteHandle}: "${commentText.slice(0, 40)}"`
      );
    }
  };

  const handleUpdateMatStatus = (newStatus: string) => {
    handleUpdateCurrentAthlete({
      ...currentAthlete,
      statusNoTatame: newStatus,
    });
  };

  const handlePublishStory = (
    storyInput: Omit<StoryItem, 'id' | 'timestamp' | 'viewed'>
  ) => {
    const newStory: StoryItem = {
      ...storyInput,
      id: `story-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: 'Agora mesmo',
      viewed: false,
      viewedByHandles: [],
      likesCount: 0,
      isLiked: false,
      likedByHandles: [],
    };
    setStories((prev) => [newStory, ...prev]);
    pushActivity(
      currentAthlete,
      `publicou um novo Story 24h (${newStory.matStatusTag || newStory.unit}).`
    );
  };

  const handlePublishQuickStatusStory = (statusText: string) => {
    const generatedMediaUrl = generateVerticalStoryCardDataUrl({
      headline: statusText.toUpperCase(),
      stickerTag: '🥋 STATUS NO TATAME · 24H',
      athleteName: currentAthlete.name,
      athleteHandle: currentAthlete.handle,
      belt: currentAthlete.belt,
      stripes: currentAthlete.stripes,
      unit: currentAthlete.unit,
      bgStart: '#07140D',
      bgEnd: '#165B36',
      accent: '#238852',
    });

    handlePublishStory({
      athleteId: currentAthlete.id,
      athleteName: currentAthlete.name.split(' ')[0],
      athleteHandle: currentAthlete.handle,
      athleteAvatar: currentAthlete.avatar,
      athleteBelt: currentAthlete.belt,
      athleteStripes: currentAthlete.stripes,
      unit: currentAthlete.unit,
      mediaUrl: generatedMediaUrl,
      mediaType: 'photo',
      filterStyle: 'normal',
      caption: `${statusText} — @${currentAthlete.handle} (${currentAthlete.unit})`,
      matStatusTag: statusText,
      pollQuestion: 'Quem cola no treino de hoje?',
      pollOptionA: 'Bora pro tatame 🥋',
      pollOptionB: 'Já confirmado 🔥',
      pollVotesA: 1,
      pollVotesB: 0,
    });
  };

  const handleMarkStoryViewed = (storyId: string) => {
    setStories((prev) => markStoryViewed(prev, storyId, currentAthlete.handle));
  };

  const handleToggleStoryLike = (storyId: string) => {
    setStories((prev) => toggleStoryLike(prev, storyId, currentAthlete.handle));
    const target = stories.find((s) => s.id === storyId);
    if (target && !target.isLiked) {
      pushActivity(
        currentAthlete,
        `curtiu o Story 24h de @${target.athleteHandle}.`
      );
    }
  };

  const handleVoteStoryPoll = (storyId: string, choice: 'A' | 'B') => {
    setStories((prev) => voteStoryPoll(prev, storyId, choice));
    const target = stories.find((s) => s.id === storyId);
    if (target) {
      pushActivity(
        currentAthlete,
        `votou na enquete do Story de @${target.athleteHandle}.`
      );
    }
  };

  const handleDeleteStory = async (storyId: string) => {
    const story = stories.find(s => s.id === storyId);
    if (!story || !auth.currentUser || (story.athleteId !== currentAthlete.id && !isAthleteAdmin(currentAthlete))) return;
    try { await deleteStoryFromFirestore(storyId); setStories(prev => prev.filter(s => s.id !== storyId)); }
    catch { window.alert('Não foi possível excluir o story. Verifique as suas permissões.'); }
  };

  const handleCreatePost = (input: {
    caption: string;
    mediaUrl: string;
    mediaType: 'photo' | 'video';
    location: AcademyUnit;
    techniqueTag?: string;
    filterStyle?: PostFilterStyle;
    alsoShareToStory: boolean;
  }) => {
    setPosts((prev) => {
      const next = createNewPost(prev, currentAthlete, {
        caption: input.caption,
        mediaUrl: input.mediaUrl,
        mediaType: input.mediaType,
        location: input.location,
        techniqueTag: input.techniqueTag,
        filterStyle: input.filterStyle,
      });
      if (auth.currentUser && next[0]) {
        syncFeedPostToFirestore(next[0]).catch(() => {});
      }
      return next;
    });

    if (input.alsoShareToStory) {
      const newStory: StoryItem = {
        id: `story-${Date.now()}`,
        athleteId: currentAthlete.id,
        athleteName: currentAthlete.name.split(' ')[0],
        athleteHandle: currentAthlete.handle,
        athleteAvatar: currentAthlete.avatar,
        athleteBelt: currentAthlete.belt,
        athleteStripes: currentAthlete.stripes,
        unit: input.location,
        mediaUrl: input.mediaUrl,
        caption: input.caption,
        timestamp: 'Agora mesmo',
        viewed: false,
        matStatusTag: currentAthlete.statusNoTatame,
      };
      setStories((prev) => [newStory, ...prev]);
      if (auth.currentUser) {
        syncStoryToFirestore(newStory).catch(() => {});
      }
    }

    pushActivity(
      currentAthlete,
      `publicou um novo treino no Feed (${input.location}).`
    );

    setIsCreateModalOpen(false);
    setActiveTab('feed');
  };

  const handleSendMessage = (conversationId: string, text: string) => {
    setConversations((prev) =>
      appendChatMessage(prev, conversationId, currentAthlete.id, text)
    );
  };

  const handleReplyToStory = (story: StoryItem, messageText: string) => {
    const matchingConv = conversations.find(
      (c) =>
        c.participant.id === story.athleteId ||
        c.participant.handle === story.athleteHandle
    );
    if (matchingConv) {
      handleSendMessage(
        matchingConv.id,
        `[Story: ${story.matStatusTag || 'Treino'}] ${messageText}`
      );
    }
  };

  const handleJumpToDirectWithAuthor = (athleteId: string) => {
    if (athleteId === currentAthlete.id) {
      setActiveTab('profile');
      return;
    }

    const existingConv = conversations.find(
      (c) => c.participant.id === athleteId
    );
    if (existingConv) {
      setActiveConversationId(existingConv.id);
      setConversations((prev) =>
        prev.map((c) => (c.id === existingConv.id ? { ...c, unreadCount: 0 } : c))
      );
      setActiveTab('chat');
      return;
    }

    const targetAthlete = allCommunityAthletes.find((a) => a.id === athleteId);
    if (targetAthlete) {
      const newConv: ChatConversation = {
        id: `conv-${targetAthlete.id}`,
        participant: targetAthlete,
        unreadCount: 0,
        lastActivity: 'Agora',
        messages: [],
      };
      setConversations((prev) => [newConv, ...prev]);
      setActiveConversationId(newConv.id);
    }
    setActiveTab('chat');
  };

  const handleInspectAthlete = (athleteId: string) => {
    setInspectedAthleteId(athleteId);
  };

  const handleSetDateTrainingStatus = (
    dateIso: string,
    hasTraining: boolean,
    note?: string
  ): { ok: boolean; error?: string } => {
    const result = setCalendarDateTrainingStatus(
      dateOverrides,
      currentAthlete,
      dateIso,
      hasTraining,
      note
    );
    if (!result.ok) {
      return { ok: false, error: result.error };
    }
    setDateOverrides(result.overrides);
    pushActivity(
      currentAthlete,
      hasTraining
        ? `confirmou que haverá treino na data ${dateIso.split('-').reverse().join('/')}.`
        : `definiu que não haverá treino na data ${dateIso.split('-').reverse().join('/')}.`
    );
    return { ok: true };
  };

  const handleToggleScheduleCheckIn = async (sessionId: string, dateIso?: string): Promise<void> => {
    const targetSession = scheduleSessions.find(s => s.id === sessionId);
    const user = auth.currentUser;
    if (!targetSession || !dateIso || !user) throw new Error('Treino ou sessão indisponível.');
    if (targetSession.unit !== currentAthlete.unit ||
        getSessionTurmaCategory(targetSession) !== getAthleteTurmaCategory(currentAthlete)) {
      throw new Error('Este treino não pertence à sua turma.');
    }
    const availability = evaluateSessionCheckInAvailability(targetSession, dateIso, getAcademyClock(currentAthlete.unit), dateOverrides);
    if (!availability.canCheckIn) throw new Error(availability.reason);
    const item = await saveTrainingCheckIn(currentAthlete, targetSession, dateIso);
    if (auth.currentUser?.uid !== user.uid) return;
    setCheckIns(prev => [...prev.filter(x => !(x.uid === item.uid && x.sessionId === item.sessionId && x.dateIso === item.dateIso)), item]);
  };

  // Only cloud-confirmed, dated records are displayed as current check-ins.
  const rosterProfiles = new Map(registeredAccounts.map(a => [a.athlete.id, a.athlete]));
  rosterProfiles.set(currentAthlete.id, currentAthlete);
  const visibleScheduleSessions = scheduleSessions.map(session => ({
    ...session,
    confirmedAttendees: checkIns.filter(c => c.sessionId === session.id && c.unit === currentAthlete.unit && c.trainingClass === currentAthlete.trainingClass).map(c => {
      const p = rosterProfiles.get(c.athleteId);
      return { athleteId: c.athleteId, athleteName: p?.name || 'Atleta Robur', athleteHandle: p?.handle || '', athleteBelt: p?.belt || 'Branca' as const, athleteStripes: p?.stripes || 0 as const, athleteAvatar: p?.avatar || '', confirmedAt: c.confirmedAt, dateIso: c.dateIso };
    }),
  }));

  const handleSaveScheduleSession = (
    input: TrainingSessionInput
  ): { ok: boolean; error?: string } => {
    const result = addOrUpdateTrainingSession(
      scheduleSessions,
      currentAthlete,
      input
    );
    if (!result.ok) {
      return { ok: false, error: result.error };
    }
    setScheduleSessions(result.sessions);
    if (auth.currentUser) {
      const saved = input.id
        ? result.sessions.find((s) => s.id === input.id)
        : result.sessions[0];
      if (saved) {
        syncScheduleSessionToFirestore(saved).catch(() => {});
      }
    }
    pushActivity(
      currentAthlete,
      input.id
        ? `alterou o treino "${input.title}" (${input.unit}).`
        : `adicionou um novo treino "${input.title}" em ${input.unit}.`
    );
    return { ok: true };
  };

  const handleDeleteScheduleSession = (
    sessionId: string
  ): { ok: boolean; error?: string } => {
    const target = scheduleSessions.find((s) => s.id === sessionId);
    const result = deleteTrainingSession(
      scheduleSessions,
      sessionId,
      currentAthlete
    );
    if (!result.ok) {
      return { ok: false, error: result.error };
    }
    setScheduleSessions(result.sessions);
    if (auth.currentUser) {
      deleteScheduleSessionFromFirestore(sessionId).catch(() => {});
    }
    if (target) {
      pushActivity(
        currentAthlete,
        `removeu o treino "${target.title}" (${target.unit}).`
      );
    }
    return { ok: true };
  };

  // Admin handlers for Alessandro Martins and authorized Administrators
  const handleAdminUpdateAthlete = (
    targetAthleteId: string,
    updates: {
      belt?: BeltColor;
      stripes?: BeltStripes;
      unit?: AcademyUnit;
      isAdmin?: boolean;
      name?: string;
    }
  ) => {
    const result = adminUpdateAthleteAccount(
      registeredAccounts,
      currentAthlete,
      targetAthleteId,
      updates
    );
    if (!result.ok) return;
    setRegisteredAccounts(result.accounts);

    const updatedAccount = result.accounts.find(
      (a) => a.athlete.id === targetAthleteId
    );
    if (!updatedAccount) return;
    const updatedProfile = updatedAccount.athlete;

    if (currentAthlete.id === targetAthleteId) {
      setCurrentAthlete(updatedProfile);
    }

    // Sync updated belt/stripes/name across existing posts, stories, and schedule check-ins
    setPosts((prev) =>
      prev.map((p) =>
        p.athleteId === targetAthleteId
          ? {
              ...p,
              athleteName: updatedProfile.name,
              athleteBelt: updatedProfile.belt,
              athleteStripes: updatedProfile.stripes,
              athleteRole: updatedProfile.role,
            }
          : p
      )
    );
    setStories((prev) =>
      prev.map((s) =>
        s.athleteId === targetAthleteId
          ? {
              ...s,
              athleteName: updatedProfile.name.split(' ')[0],
              athleteBelt: updatedProfile.belt,
              athleteStripes: updatedProfile.stripes,
            }
          : s
      )
    );
    setScheduleSessions((prev) =>
      prev.map((sess) => ({
        ...sess,
        confirmedAttendees: (sess.confirmedAttendees || []).map((att) =>
          att.athleteId === targetAthleteId
            ? {
                ...att,
                athleteName: updatedProfile.name,
                athleteBelt: updatedProfile.belt,
                athleteStripes: updatedProfile.stripes,
              }
            : att
        ),
      }))
    );
  };

  const handleAdminDeleteAthlete = (targetAthleteId: string) => {
    const result = adminDeleteAthleteAccount(
      registeredAccounts,
      currentAthlete,
      targetAthleteId
    );
    if (!result.ok) return;
    setRegisteredAccounts(result.accounts);
    if (auth.currentUser) {
      deleteAthletePublicFromFirestore(targetAthleteId).catch(() => {});
    }
    setPosts((prev) => prev.filter((p) => p.athleteId !== targetAthleteId));
    setStories((prev) => prev.filter((s) => s.athleteId !== targetAthleteId));
    setConversations((prev) =>
      prev.filter((c) => c.participant.id !== targetAthleteId)
    );
    setFollowedAthleteIds((prev) =>
      prev.filter((id) => id !== targetAthleteId)
    );
    setScheduleSessions((prev) =>
      prev.map((sess) => ({
        ...sess,
        confirmedAttendees: (sess.confirmedAttendees || []).filter(
          (att) => att.athleteId !== targetAthleteId
        ),
      }))
    );
  };

  const handleLogout = () => {
    logoutGoogle().then(() => {
      setCurrentAthlete(null);
      setRegisteredAccounts([]);
      setConversations([]);
      setFollowedAthleteIds([]);
      setNotifications([]);
    }).catch(() => window.alert('Não foi possível sair. Tente novamente.'));
  };

  const otherRegisteredAthletes = allCommunityAthletes.filter(
    (a) => a.id !== currentAthlete.id
  );
  const activeUserConversations = conversations.filter(
    (c) => c.participant.id !== currentAthlete.id
  );
  const totalUnreadChats = activeUserConversations.reduce(
    (acc, c) => acc + c.unreadCount,
    0
  );
  const filteredFeedPosts = filterFeedPosts(
    posts,
    feedUnitFilter,
    feedSearchQuery
  );

  const inspectedAthlete = inspectedAthleteId
    ? allCommunityAthletes.find((a) => a.id === inspectedAthleteId) || null
    : null;

  return (
    <div className="robur-shell min-h-screen bg-[#0B0B0B] text-[#F5F5F5] flex flex-col">
      {/* Top Bar Contract: 3 Clean Zones separated by gap-8 (Pure Instagram Social Navigation) */}
      <header className="robur-topbar sticky top-0 z-30 h-14 bg-[#0B0B0B]/95 backdrop-blur-md border-b border-white/15 px-4 lg:px-8 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Title */}
        <a
          href="#feed"
          onClick={(e) => {
            e.preventDefault();
            setActiveTab('feed');
          }}
          className="font-robur-script text-2xl tracking-wide text-white whitespace-nowrap shrink-0"
        >
          Robur Jiu Jitsu
        </a>

        {/* Zone 2: 5 Single-Line Navigation Links */}
        <nav
          aria-label="Navegação Principal"
          className="hidden lg:flex items-center gap-4 xl:gap-6 text-sm font-medium text-neutral-300"
        >
          <button
            type="button"
            onClick={() => setActiveTab('feed')}
            className={`hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'feed'
                ? 'text-white underline decoration-[#238852] decoration-2 underline-offset-8'
                : ''
            }`}
          >
            Feed
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('academia')}
            data-testid="nav-academia-top"
            className={`hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'academia'
                ? 'text-white underline decoration-[#238852] decoration-2 underline-offset-8'
                : ''
            }`}
          >
            Explorar &amp; Unidades
          </button>
          <button type="button" onClick={() => setActiveTab('blog')} aria-current={activeTab === 'blog' ? 'page' : undefined} data-testid="nav-blog-desktop" className={activeTab === 'blog' ? 'text-white underline decoration-[#238852] decoration-2 underline-offset-8' : 'hover:text-white transition-colors'}>Blog</button>
          <button
            type="button"
            onClick={() => setActiveTab('tatame')}
            data-testid="nav-checkin-desktop"
            className={`hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'tatame'
                ? 'text-white underline decoration-[#238852] decoration-2 underline-offset-8'
                : ''
            }`}
          >
            Check-in
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('chat')}
            data-testid="nav-chat-desktop"
            className={`hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'chat'
                ? 'text-white underline decoration-[#238852] decoration-2 underline-offset-8'
                : ''
            }`}
          >
            Direct {totalUnreadChats > 0 ? `(${totalUnreadChats})` : ''}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            className={`hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'profile'
                ? 'text-white underline decoration-[#238852] decoration-2 underline-offset-8'
                : ''
            }`}
          >
            @{currentAthlete.handle}
          </button>
        </nav>

        {/* Zone 3: Activity Heart Dropdown + Create New Post Social Action */}
        <div className="relative flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setIsActivityOpen((prev) => !prev)}
            aria-label="Notificações e Atividade"
            className="relative min-h-[34px] min-w-[34px] rounded-md bg-[#141414] hover:bg-white/10 border border-white/15 flex items-center justify-center text-neutral-200 hover:text-white transition-colors cursor-pointer"
          >
            <Heart
              className={`h-4 w-4 ${
                notifications.length > 0 ? 'text-rose-500 fill-rose-500' : ''
              }`}
            />
            {notifications.length > 0 && (
              <span className="absolute -top-1 -right-1 h-4 min-w-[16px] px-1 rounded-full bg-[#238852] text-[9px] font-bold text-white flex items-center justify-center tabular-nums">
                {notifications.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setIsCreateModalOpen(true)}
            className="robur-btn-glow inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#238852] hover:bg-[#165B36] rounded-md transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            <PlusSquare className="h-3.5 w-3.5" />
            <span>Publicar</span>
          </button>

          {/* Instagram Heart Activity Dropdown */}
          {isActivityOpen && (
            <div className="absolute right-0 top-11 w-80 rounded-lg bg-[#141414] border border-white/25 shadow-2xl p-3.5 z-50 space-y-2.5">
              <div className="flex items-center justify-between border-b border-white/10 pb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-white">
                  Atividade Recente ({notifications.length})
                </span>
                <button
                  type="button"
                  onClick={() => setIsActivityOpen(false)}
                  className="text-xs text-neutral-400 hover:text-white cursor-pointer"
                >
                  Fechar
                </button>
              </div>
              {notifications.length === 0 ? (
                <p className="text-xs text-neutral-400 py-3 text-center">
                  As curtidas, reações 🥋🔥 e novos cadastros reais aparecerão aqui.
                </p>
              ) : (
                <div className="max-h-64 overflow-y-auto space-y-2 divide-y divide-white/10">
                  {notifications.map((n) => (
                    <div key={n.id} className="pt-2 first:pt-0 flex items-start gap-2.5">
                      <AthleteAvatar
                        src={n.actorAvatar}
                        name={n.actorName}
                        handle={n.actorHandle}
                        sizeClass="h-7 w-7"
                      />
                      <div className="text-xs leading-snug">
                        <strong className="text-white">@{n.actorHandle}</strong>{' '}
                        <span className="text-neutral-300">{n.text}</span>
                        <p className="text-[10px] text-neutral-500 mt-0.5">
                          {n.timestamp}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </header>

      {/* SOCIAL NETWORK OPENING & OFFICIAL UNITS SHOWCASE */}
      <RoburHeroOpening
        activeTab={activeTab}
        currentAthlete={currentAthlete}
        selectedUnitFilter={feedUnitFilter}
        onSelectUnitForFeed={(unit) => {
          setFeedUnitFilter(unit);
          setActiveTab('feed');
        }}
        onOpenCreatePost={() => setIsCreateModalOpen(true)}
        onExploreCommunity={() => setActiveTab('academia')}
        onOpenBeltAnalyzer={() => setActiveTab('profile')}
      />

      {/* Main Responsive Multi-Column Container */}
      <div className="robur-workspace mx-auto w-full max-w-7xl flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 px-4 py-6 pb-24 lg:pb-10">
        {/* Left Sidebar (Instagram Desktop Navigation & Official Robur Shield Card) */}
        <aside
          aria-label="Menu Lateral da Rede Social"
          className="hidden lg:flex lg:col-span-3 flex-col gap-5"
        >
          <div className="sticky top-20 space-y-5">
            {/* Official Rectangular Shield Card */}
            <div className="rounded-lg bg-[#141414] border border-white/25 p-1 shadow-lg">
              <div className="rounded-md border border-white/10 bg-[#141414] p-5 flex flex-col items-center text-center">
                <RoburLogo
                  size="lg"
                  showMotto={true}
                  subtitle="Robur Portugal & Brasil"
                />
                <p className="mt-3 text-xs text-neutral-400 leading-relaxed">
                  Rede social 100% real da irmandade{' '}
                  <strong className="text-white">Robur Jiu Jitsu</strong>.
                </p>
              </div>
            </div>

            {/* Sidebar Navigation Menu */}
            <div className="rounded-lg bg-[#141414] border border-white/15 p-3 space-y-1.5">
              <button
                type="button"
                onClick={() => setActiveTab('feed')}
                className={`w-full min-h-[44px] flex items-center gap-3 px-3.5 py-2.5 rounded-md text-sm font-semibold transition-all cursor-pointer ${
                  activeTab === 'feed'
                    ? 'robur-btn-glow bg-[#238852] text-white'
                    : 'text-neutral-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                <Home className="h-4.5 w-4.5" />
                <span>Página Inicial (Feed)</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('academia')}
                data-testid="nav-academia-sidebar"
                className={`w-full min-h-[44px] flex items-center gap-3 px-3.5 py-2.5 rounded-md text-sm font-semibold transition-all cursor-pointer ${
                  activeTab === 'academia'
                    ? 'robur-btn-glow bg-[#238852] text-white'
                    : 'text-neutral-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                <Shield className="h-4.5 w-4.5" />
                <span>Explorar &amp; Membros ({allCommunityAthletes.length})</span>
              </button>

              <button type="button" onClick={() => setActiveTab('blog')} aria-current={activeTab === 'blog' ? 'page' : undefined} className={'w-full min-h-[44px] flex items-center gap-3 px-3.5 py-2.5 rounded-md text-sm font-semibold transition-all cursor-pointer ' + (activeTab === 'blog' ? 'robur-btn-glow bg-[#238852] text-white' : 'text-neutral-300 hover:bg-white/5 hover:text-white')}><BookOpen className="h-4.5 w-4.5"/><span>Blog oficial</span></button>
              <button
                type="button"
                onClick={() => setActiveTab('tatame')}
                data-testid="nav-checkin-sidebar"
                className={`w-full min-h-[44px] flex items-center gap-3 px-3.5 py-2.5 rounded-md text-sm font-semibold transition-all cursor-pointer ${
                  activeTab === 'tatame'
                    ? 'robur-btn-glow bg-[#238852] text-white'
                    : 'text-neutral-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                <Calendar className="h-4.5 w-4.5" />
                <span>Check-in</span>
              </button>

              <button
                type="button"
                onClick={() => setIsCreateModalOpen(true)}
                className="w-full min-h-[44px] flex items-center gap-3 px-3.5 py-2.5 rounded-md text-sm font-semibold text-neutral-300 hover:bg-white/5 hover:text-white transition-colors cursor-pointer"
              >
                <PlusSquare className="h-4.5 w-4.5 text-[#238852]" />
                <span>Criar Publicação</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('chat')}
                className={`w-full min-h-[44px] flex items-center justify-between px-3.5 py-2.5 rounded-md text-sm font-semibold transition-all cursor-pointer ${
                  activeTab === 'chat'
                    ? 'robur-btn-glow bg-[#238852] text-white'
                    : 'text-neutral-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3">
                  <MessageCircle className="h-4.5 w-4.5" />
                  <span>Mensagens (Direct)</span>
                </span>
                {totalUnreadChats > 0 && (
                  <span className="text-xs font-bold tabular-nums">
                    {totalUnreadChats}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('profile')}
                className={`w-full min-h-[44px] flex items-center gap-3 px-3.5 py-2.5 rounded-md text-sm font-semibold transition-all cursor-pointer ${
                  activeTab === 'profile'
                    ? 'robur-btn-glow bg-[#238852] text-white'
                    : 'text-neutral-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                <User className="h-4.5 w-4.5" />
                <span>Perfil (@{currentAthlete.handle})</span>
              </button>

              <div className="pt-2 mt-2 border-t border-white/10">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full min-h-[40px] flex items-center gap-3 px-3.5 py-2 rounded-md text-xs font-medium text-neutral-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
                >
                  <LogOut className="h-4 w-4 text-[#238852]" />
                  <span>+ Cadastrar / Trocar Conta Real</span>
                </button>
              </div>
            </div>

            {/* Active Logged-In Athlete Summary Mini Card */}
            <div className="rounded-lg bg-[#141414] border border-white/15 p-4 space-y-3">
              <div className="flex items-center gap-3">
                <div className="relative shrink-0">
                  <div className="robur-avatar-online-glow rounded-full p-[1px] border-2 border-[#238852]">
                    <AthleteAvatar
                      src={currentAthlete.avatar}
                      name={currentAthlete.name}
                      handle={currentAthlete.handle}
                      sizeClass="h-11 w-11"
                    />
                  </div>
                  <span className="robur-dot-online-glow absolute bottom-0 right-0 h-3 w-3 rounded-full ring-2 ring-[#141414]" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="text-xs font-bold text-white truncate">
                      @{currentAthlete.handle}
                    </p>
                    {isAthleteAdmin(currentAthlete) &&
                      currentAthlete.belt === 'Preta' && (
                        <span className="rounded bg-[#238852]/20 border border-[#238852] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-emerald-300">
                          ADM
                        </span>
                      )}
                  </div>
                  <p className="text-xs text-neutral-300 truncate">
                    {currentAthlete.name}
                  </p>
                  <p className="text-[11px] text-neutral-400 truncate">
                    {currentAthlete.unit}
                  </p>
                </div>
              </div>
              <BjjBeltVisual
                belt={currentAthlete.belt}
                stripes={currentAthlete.stripes}
                size="sm"
              />
            </div>
          </div>
        </aside>

        {/* Center Main Content Area */}
        <main className="robur-main lg:col-span-6 space-y-6">
          {activeTab === 'feed' && (
            <>
              {/* 24h Stories & Status no Tatame Bar */}
              <StoriesBar
                stories={stories}
                currentAthlete={currentAthlete}
                onUpdateMatStatus={handleUpdateMatStatus}
                onPublishStory={handlePublishStory}
                onMarkStoryViewed={handleMarkStoryViewed}
                onToggleStoryLike={handleToggleStoryLike}
                onVoteStoryPoll={handleVoteStoryPoll}
                onDeleteStory={handleDeleteStory}
                onReplyToStory={handleReplyToStory}
              />

              {/* Global Feed Header Connecting All Sedes (Portugal & Salvador - Bahia) */}
              <div className="space-y-3">
                <div className="rounded-lg bg-[#141414] border border-[#238852]/40 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
                  <div className="text-xs text-neutral-200">
                    <strong className="text-emerald-300 uppercase tracking-wider">
                      Feed Global Conectado:
                    </strong>{' '}
                    Unindo todos os atletas de{' '}
                    <strong className="text-white">
                      Robur Jiu Jitsu Portugal
                    </strong>{' '}
                    e{' '}
                    <strong className="text-white">
                      Robur Jiu Jitsu Brasil Salvador - Bahia
                    </strong>
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsCreateModalOpen(true)}
                    className="robur-btn-glow min-h-[36px] inline-flex items-center gap-1.5 rounded-md bg-[#238852] hover:bg-[#165B36] px-3.5 py-1.5 text-xs font-semibold text-white transition-all cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <PlusSquare className="h-3.5 w-3.5" />
                    <span>Publicar Treino</span>
                  </button>
                </div>

                {/* Search by Technique or Athlete Input */}
                {posts.length > 0 && (
                  <div className="relative">
                    <Search className="h-4 w-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={feedSearchQuery}
                      onChange={(e) => setFeedSearchQuery(e.target.value)}
                      placeholder="Pesquisar @atleta, faixa (ex: Verde, Azul, Preta) ou técnica..."
                      aria-label="Pesquisar publicações por técnica ou atleta"
                      className="w-full rounded-lg bg-[#141414] border border-white/15 pl-10 pr-9 py-2.5 text-xs text-white placeholder:text-neutral-500 focus:border-[#238852] focus:outline-none"
                    />
                    {feedSearchQuery && (
                      <button
                        type="button"
                        onClick={() => setFeedSearchQuery('')}
                        aria-label="Limpar pesquisa do feed"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white p-1 cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Feed Posts Stream OR Real-Account Instagram Onboarding Experience */}
              {filteredFeedPosts.length > 0 ? (
                <div className="space-y-6">
                  {filteredFeedPosts.map((post) => (
                    <FeedPostCard
                      key={post.id}
                      post={post}
                      currentAthlete={currentAthlete}
                      onToggleLike={handleToggleLike}
                      onToggleSave={handleToggleSave}
                      onAddComment={handleAddComment}
                      onReactToPost={handleReactToPost}
                      onDeletePost={handleDeletePost}
                      onMessageAuthor={handleJumpToDirectWithAuthor}
                      onInspectAthlete={handleInspectAthlete}
                    />
                  ))}
                </div>
              ) : posts.length === 0 ? (
                <div className="rounded-lg bg-[#141414] border border-[#238852]/50 p-1 shadow-xl">
                  <div className="rounded-md border border-white/10 bg-gradient-to-br from-[#141414] via-[#0B0B0B] to-[#165B36]/20 p-6 sm:p-7 space-y-5">
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-1.5">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-robur-display font-bold uppercase tracking-[0.25em] text-[#238852]">
                          <Sparkles className="h-3.5 w-3.5" />
                          <span>Feed 100% Real · Sem Pessoas Aleatórias</span>
                        </span>
                        <h2 className="text-lg sm:text-xl font-bold text-white">
                          Bem-vindo ao Tatame Digital, @{currentAthlete.handle}!
                        </h2>
                        <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
                          Esta rede social não mostra perfis falsos nem fotos de
                          pessoas aleatórias. Apenas as publicações criadas por ti e
                          pelos atletas que se cadastrarem aparecem aqui.
                        </p>
                      </div>
                      <AthleteAvatar
                        src={currentAthlete.avatar}
                        name={currentAthlete.name}
                        handle={currentAthlete.handle}
                        sizeClass="h-14 w-14"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <button
                        type="button"
                        onClick={() => setIsCreateModalOpen(true)}
                        className="robur-btn-glow rounded-lg bg-[#238852] hover:bg-[#165B36] p-4 text-left space-y-1.5 transition-all cursor-pointer"
                      >
                        <Camera className="h-5 w-5 text-white" />
                        <p className="text-xs font-bold text-white">
                          1. Publicar Foto ou Cartão
                        </p>
                        <p className="text-[11px] text-emerald-100 leading-snug">
                          Carrega uma foto real do teu treino ou gera um Cartão Oficial Robur com filtros.
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          handlePublishQuickStatusStory(
                            currentAthlete.statusNoTatame
                          )
                        }
                        className="rounded-lg bg-[#0B0B0B] hover:bg-white/5 border border-[#238852]/60 p-4 text-left space-y-1.5 transition-all cursor-pointer"
                      >
                        <Flame className="h-5 w-5 text-[#238852]" />
                        <p className="text-xs font-bold text-white">
                          2. Lançar Story 24h Agora
                        </p>
                        <p className="text-[11px] text-neutral-400 leading-snug">
                          Transforma o teu status &ldquo;{currentAthlete.statusNoTatame}&rdquo; num Story em 1 clique.
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={handleLogout}
                        className="rounded-lg bg-[#0B0B0B] hover:bg-white/5 border border-white/15 p-4 text-left space-y-1.5 transition-all cursor-pointer"
                      >
                        <UserPlus className="h-5 w-5 text-[#238852]" />
                        <p className="text-xs font-bold text-white">
                          3. Cadastrar Outro Atleta
                        </p>
                        <p className="text-[11px] text-neutral-400 leading-snug">
                          Cria outra conta real para seguir, reagir com 🥋🔥 e conversar no Direct.
                        </p>
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-lg bg-[#141414] border border-white/15 p-8 text-center space-y-3">
                  <p className="text-sm font-semibold text-white">
                    Nenhuma publicação encontrada para o filtro selecionado.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setFeedUnitFilter('ALL');
                      setFeedSearchQuery('');
                    }}
                    className="robur-btn-glow px-4 py-2 rounded-md bg-[#238852] text-xs font-semibold text-white cursor-pointer"
                  >
                    Ver Todas as Publicações
                  </button>
                </div>
              )}
            </>
          )}

          {activeTab === 'academia' && (
            <div className="space-y-6">
              <RoburPortugalAcademyView
                communityAthletes={allCommunityAthletes}
                currentAthleteId={currentAthlete.id}
                currentAthleteUnit={currentAthlete.unit}
                currentAthleteTurma={getAthleteTurmaCategory(currentAthlete)}
                followedAthleteIds={followedAthleteIds}
                onToggleFollowAthlete={handleToggleFollow}
                onMessageAthlete={handleJumpToDirectWithAuthor}
                onInspectAthlete={handleInspectAthlete}
                onSelectUnitFeed={(unit) => {
                  setFeedUnitFilter(unit);
                  setActiveTab('feed');
                }}
                onRegisterNewAccount={handleLogout}
              />
            </div>
          )}

          {activeTab === 'blog' && <RoburBlogView />}

          {activeTab === 'tatame' && (
            <CheckInDashboard
              sessions={visibleScheduleSessions}
              currentAthlete={currentAthlete}
              dateOverrides={dateOverrides}
              cloudStatus={checkInStatus}
              cloudError={checkInError}
              onRetry={() => setCheckInRetry(n => n + 1)}
              onConfirm={handleToggleScheduleCheckIn}
              onInspectAthlete={handleInspectAthlete}
              management={isAthleteAdmin(currentAthlete) ? (
                <TatameScheduleView
                  sessions={visibleScheduleSessions}
                  currentAthlete={currentAthlete}
                  dateOverrides={dateOverrides}
                  onToggleCheckIn={handleToggleScheduleCheckIn}
                  onSetDateTrainingStatus={handleSetDateTrainingStatus}
                  onSaveSession={handleSaveScheduleSession}
                  onDeleteSession={handleDeleteScheduleSession}
                  onInspectAthlete={handleInspectAthlete}
                />
              ) : undefined}
            />
          )}

          {activeTab === 'chat' && (
            <DirectChatView
              conversations={activeUserConversations}
              activeConversationId={activeConversationId}
              currentAthlete={currentAthlete}
              onSelectConversation={(id) => {
                setActiveConversationId(id);
                setConversations((prev) =>
                  prev.map((c) => (c.id === id ? { ...c, unreadCount: 0 } : c))
                );
              }}
              onSendMessage={handleSendMessage}
              onAddOrSwitchAccount={handleLogout}
            />
          )}

          {activeTab === 'profile' && (
            <ProfileView
              athlete={currentAthlete}
              allPosts={posts}
              onUpdateProfile={handleUpdateCurrentAthlete}
              onToggleLike={handleToggleLike}
              onToggleSave={handleToggleSave}
              onAddComment={handleAddComment}
              onReactToPost={handleReactToPost}
              onDeletePost={handleDeletePost}
              onSwitchAccount={handleLogout}
              onOpenCreatePost={() => setIsCreateModalOpen(true)}
              onInspectAthlete={handleInspectAthlete}
            />
          )}
        </main>

        {/* Right Sidebar (Instagram Web Style: Current Account Switcher, Real Registered Athletes Directory, IBJJF Analyzer Shortcut) */}
        <aside
          aria-label="Contas Reais Cadastradas e Analisador IBJJF"
          className="hidden lg:flex lg:col-span-3 flex-col gap-5"
        >
          <div className="sticky top-20 space-y-5">
            {/* Instagram-style Logged-in Account Row */}
            <div className="rounded-lg bg-[#141414] border border-white/15 p-4 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setActiveTab('profile')}
                className="flex items-center gap-3 min-w-0 text-left cursor-pointer"
              >
                <div className="robur-avatar-online-glow rounded-full p-[1px] border-2 border-[#238852] shrink-0">
                  <AthleteAvatar
                    src={currentAthlete.avatar}
                    name={currentAthlete.name}
                    handle={currentAthlete.handle}
                    sizeClass="h-11 w-11"
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white truncate">
                    @{currentAthlete.handle}
                  </p>
                  <p className="text-[11px] text-neutral-400 truncate">
                    {currentAthlete.name}
                  </p>
                </div>
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="text-xs font-semibold text-[#238852] hover:underline cursor-pointer shrink-0"
              >
                Trocar / +Conta
              </button>
            </div>

            {/* Real Registered Athletes List (Zero Fake Profiles) */}
            <div className="rounded-lg bg-[#141414] border border-white/15 p-4 space-y-3.5">
              <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                <h2 className="text-xs font-bold uppercase tracking-wider text-neutral-300">
                  Atletas Reais Cadastrados ({allCommunityAthletes.length})
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('academia')}
                  className="text-xs font-semibold text-[#238852] hover:underline cursor-pointer"
                >
                  Ver todos
                </button>
              </div>

              {otherRegisteredAthletes.length === 0 ? (
                <div className="rounded-md bg-[#0B0B0B] border border-white/10 p-3.5 space-y-2.5 text-center">
                  <p className="text-xs text-neutral-300 leading-relaxed">
                    És o primeiro atleta real cadastrado neste dispositivo. Não
                    existem contas aleatórias!
                  </p>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full py-1.5 px-3 rounded bg-[#238852]/20 hover:bg-[#238852] border border-[#238852]/50 text-xs font-semibold text-white transition-colors cursor-pointer"
                  >
                    + Cadastrar Outra Conta Real
                  </button>
                </div>
              ) : (
                <div className="space-y-3.5">
                  {otherRegisteredAthletes.slice(0, 6).map((member) => {
                    const isFollowing = followedAthleteIds.includes(member.id);
                    return (
                      <div
                        key={member.id}
                        className="flex items-center justify-between gap-2"
                      >
                        <button
                          type="button"
                          onClick={() => handleInspectAthlete(member.id)}
                          className="flex items-center gap-2.5 min-w-0 text-left group cursor-pointer"
                        >
                          <div className="relative shrink-0">
                            <div
                              className={`rounded-full p-[1px] ${
                                member.isOnline
                                  ? 'robur-avatar-online-glow border-2 border-[#238852]'
                                  : 'border border-white/20'
                              }`}
                            >
                              <AthleteAvatar
                                src={member.avatar}
                                name={member.name}
                                handle={member.handle}
                                sizeClass="h-9 w-9"
                              />
                            </div>
                            {member.isOnline && (
                              <span className="robur-dot-online-glow absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full ring-2 ring-[#141414]" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1">
                              <p className="text-xs font-semibold text-white group-hover:text-[#238852] transition-colors truncate">
                                @{member.handle}
                              </p>
                              {isAthleteAdmin(member) &&
                                member.belt === 'Preta' && (
                                  <span className="rounded bg-[#238852]/20 border border-[#238852] px-1 py-0.2 text-[9px] font-bold uppercase tracking-wider text-emerald-300">
                                    ADM
                                  </span>
                                )}
                            </div>
                            <p className="text-[10px] text-neutral-400 truncate">
                              Faixa {member.belt} · {member.unit}
                            </p>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleToggleFollow(member.id)}
                          className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-all cursor-pointer shrink-0 inline-flex items-center gap-1 ${
                            isFollowing
                              ? 'bg-[#0B0B0B] text-neutral-300 border border-white/15 hover:text-white'
                              : 'bg-[#238852] hover:bg-[#165B36] text-white'
                          }`}
                        >
                          {isFollowing ? (
                            <>
                              <UserCheck className="h-3 w-3 text-[#238852]" />
                              <span>A seguir</span>
                            </>
                          ) : (
                            <>
                              <UserPlus className="h-3 w-3" />
                              <span>Seguir</span>
                            </>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Official IBJJF Belt Rules & Philosophy Card */}
            <div className="rounded-lg bg-[#141414] border border-[#238852]/40 p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-white/10 pb-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-white">
                  <Award className="h-3.5 w-3.5 text-[#238852]" />
                  <span>Sistema Oficial IBJJF</span>
                </span>
              </div>
              <p className="text-xs text-neutral-300 leading-relaxed">
                Consulte os tempos mínimos reais da IBJJF para faixas{' '}
                <strong className="text-white">
                  Infanto-Juvenis (Cinza, Amarela, Laranja e Verde)
                </strong>{' '}
                e <strong className="text-white">Adulto (Branca a Preta)</strong> no
                analisador do seu Perfil.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab('profile')}
                className="robur-btn-glow w-full min-h-[38px] rounded-md bg-[#238852] hover:bg-[#165B36] text-xs font-semibold text-white transition-all cursor-pointer"
              >
                Abrir Analisador de Faixas IBJJF
              </button>
            </div>
          </div>
        </aside>
      </div>

      {/* Fixed Bottom Navigation Bar for Mobile (Instagram Mobile Layout with Dedicated Check-in Tab) */}
      <nav
        aria-label="Navegação Móvel Inferior"
        className="robur-mobile-nav lg:hidden fixed bottom-0 left-0 right-0 z-40 h-15 bg-[#0B0B0B]/95 backdrop-blur-md border-t border-white/15 grid grid-cols-7 items-center px-0.5"
      >
        <button
          type="button"
          onClick={() => setActiveTab('feed')}
          className={`min-h-[44px] flex flex-col items-center justify-center cursor-pointer ${
            activeTab === 'feed' ? 'text-[#238852]' : 'text-neutral-400 hover:text-white'
          }`}
        >
          <Home className="h-5 w-5" />
          <span className="text-[10px] font-medium mt-0.5">Feed</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('academia')}
          className={`min-h-[44px] flex flex-col items-center justify-center cursor-pointer ${
            activeTab === 'academia'
              ? 'text-[#238852]'
              : 'text-neutral-400 hover:text-white'
          }`}
        >
          <Shield className="h-5 w-5" />
          <span className="text-[10px] font-medium mt-0.5">Explorar</span>
        </button>

        <button type="button" onClick={() => setActiveTab('blog')} aria-current={activeTab === 'blog' ? 'page' : undefined} data-testid="nav-blog-mobile" className={'min-h-[44px] flex flex-col items-center justify-center cursor-pointer ' + (activeTab === 'blog' ? 'text-[#238852]' : 'text-neutral-400 hover:text-white')}><BookOpen className="h-5 w-5"/><span className="text-[10px] font-medium mt-0.5">Blog</span></button>
        <button
          type="button"
          onClick={() => setActiveTab('tatame')}
          data-testid="nav-checkin-mobile"
          className={`min-h-[44px] flex flex-col items-center justify-center cursor-pointer ${
            activeTab === 'tatame'
              ? 'text-[#238852]'
              : 'text-neutral-400 hover:text-white'
          }`}
        >
          <Calendar className="h-5 w-5" />
          <span className="text-[10px] font-medium mt-0.5">Check-in</span>
        </button>

        <button
          type="button"
          onClick={() => setIsCreateModalOpen(true)}
          aria-label="Criar Novo Post"
          className="min-h-[44px] flex flex-col items-center justify-center text-white cursor-pointer"
        >
          <div className="robur-btn-glow h-9 w-9 rounded-md bg-[#238852] flex items-center justify-center">
            <PlusSquare className="h-5 w-5 text-white" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('chat')}
          className={`relative min-h-[44px] flex flex-col items-center justify-center cursor-pointer ${
            activeTab === 'chat' ? 'text-[#238852]' : 'text-neutral-400 hover:text-white'
          }`}
        >
          <MessageCircle className="h-5 w-5" />
          <span className="text-[10px] font-medium mt-0.5">Direct</span>
          {totalUnreadChats > 0 && (
            <span className="absolute top-1 right-3 h-4 min-w-[16px] px-1 rounded-full bg-[#238852] text-[9px] font-bold text-white flex items-center justify-center tabular-nums">
              {totalUnreadChats}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('profile')}
          className={`min-h-[44px] flex flex-col items-center justify-center cursor-pointer ${
            activeTab === 'profile'
              ? 'text-[#238852]'
              : 'text-neutral-400 hover:text-white'
          }`}
        >
          <User className="h-5 w-5" />
          <span className="text-[10px] font-medium mt-0.5">Perfil</span>
        </button>
      </nav>

      {/* Create New Post Modal */}
      {isCreateModalOpen && (
        <CreatePostModal
          currentAthlete={currentAthlete}
          onClose={() => setIsCreateModalOpen(false)}
          onCreatePost={handleCreatePost}
        />
      )}

      {/* Inspect Teammate Athlete Card Modal */}
      {inspectedAthlete && (
        <AthleteDetailModal
          athlete={inspectedAthlete}
          currentAthlete={currentAthlete}
          athletePosts={posts.filter((p) => p.athleteId === inspectedAthlete.id)}
          onClose={() => setInspectedAthleteId(null)}
          onStartDirectChat={handleJumpToDirectWithAuthor}
          onAdminUpdateAthlete={handleAdminUpdateAthlete}
          onAdminDeleteAthlete={handleAdminDeleteAthlete}
        />
      )}
    </div>
  );
}
