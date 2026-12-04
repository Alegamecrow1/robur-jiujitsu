import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addCommentToPost,
  addOrUpdateTrainingSession,
  addReactionToPost,
  appendChatMessage,
  canModifyTrainingSchedule,
  createNewPost,
  createRegisteredAthleteAccount,
  deleteTrainingSession,
  evaluateSessionCheckInAvailability,
  filterFeedPosts,
  filterSessionsForDate,
  getBeltVisualConfig,
  getOfficialIbjjfGraduationFacts,
  getSessionAttendeesForDate,
  groupStoriesByAthlete,
  isAthleteConfirmedInSession,
  markStoryViewed,
  toggleFollowAthlete,
  togglePostLike,
  togglePostSave,
  toggleScheduleCheckIn,
  toggleStoryLike,
  voteStoryPoll,
} from './socialLogic';
import {
  AthleteProfile,
  ChatConversation,
  FeedPost,
  StoryItem,
  TrainingClassSession,
} from '../types/robur';

const mockAuthor: AthleteProfile = {
  id: 'athlete-1',
  name: 'Alexandre Santos',
  handle: 'alexandre.robur',
  role: 'Atleta',
  avatar: '',
  belt: 'Roxa',
  stripes: 2,
  unit: 'Sede Vila Laura - Salvador',
  bio: 'Guardeiro Robur Jiu Jitsu',
  statusNoTatame: 'Treino das 18h concluído 🥋',
  stats: {
    followersCount: 0,
    followingCount: 0,
  },
};

const samplePosts: FeedPost[] = [
  {
    id: 'post-1',
    athleteId: 'athlete-1',
    athleteName: 'Alexandre Santos',
    athleteHandle: 'alexandre.robur',
    athleteRole: 'Atleta',
    athleteAvatar: '',
    athleteBelt: 'Roxa',
    athleteStripes: 2,
    location: 'Sede Vila Laura - Salvador',
    mediaUrl: 'data:image/png;base64,iVBORw0KGgo=',
    mediaType: 'photo',
    caption: 'Treino forte hoje!',
    likesCount: 0,
    isLiked: false,
    isSaved: false,
    timestamp: 'AGORA MESMO',
    comments: [],
  },
];

test('getBeltVisualConfig supports adult and juvenile IBJJF belts accurately', () => {
  const blackBelt = getBeltVisualConfig('Preta', 3);
  assert.equal(blackBelt.tipBarBgHex, '#B91C1C');
  assert.equal(blackBelt.hasInstructorRedBar, true);
  assert.equal(blackBelt.isJuvenileBelt, false);
  assert.equal(blackBelt.stripesCount, 3);

  const juvenileGreen = getBeltVisualConfig('Verde', 4);
  assert.equal(juvenileGreen.isJuvenileBelt, true);
  assert.equal(juvenileGreen.tipBarBgHex, '#111111');
  assert.equal(juvenileGreen.stripesCount, 4);
  assert.equal(juvenileGreen.label, 'Faixa Verde (Juvenil) · 4º Grau');
});

test('createRegisteredAthleteAccount defaults to empty avatar when user does not upload photo', () => {
  const account = createRegisteredAthleteAccount(
    {
      name: 'Tiago Mendes',
      handle: '@tiago_robur',
      email: 'tiago@roburbjj.com',
      unit: 'Robur Portugal',
      belt: 'Verde',
      stripes: 2,
      bio: 'Atleta juvenil da Robur Portugal',
    },
    'athlete-tiago-1'
  );

  assert.equal(account.athlete.name, 'Tiago Mendes');
  assert.equal(account.athlete.handle, 'tiago_robur');
  assert.equal(account.athlete.avatar, '');
  assert.equal(account.athlete.role, 'Atleta Juvenil');

  assert.equal(Object.hasOwn(account, 'password'), false);
});

test('toggleFollowAthlete adds and removes athlete IDs accurately', () => {
  const initial: string[] = [];
  const afterFollow = toggleFollowAthlete(initial, 'athlete-2');
  assert.deepEqual(afterFollow, ['athlete-2']);

  const afterUnfollow = toggleFollowAthlete(afterFollow, 'athlete-2');
  assert.deepEqual(afterUnfollow, []);
});

test('togglePostLike tracks liker handle and count accurately', () => {
  const liked = togglePostLike(samplePosts, 'post-1', 'alexandre.robur');
  assert.equal(liked[0].isLiked, true);
  assert.equal(liked[0].likesCount, 1);
  assert.deepEqual(liked[0].likedByHandles, ['alexandre.robur']);

  const unliked = togglePostLike(liked, 'post-1', 'alexandre.robur');
  assert.equal(unliked[0].isLiked, false);
  assert.equal(unliked[0].likesCount, 0);
  assert.deepEqual(unliked[0].likedByHandles, []);
});

test('addReactionToPost increments quick reactions on post', () => {
  const reacted = addReactionToPost(samplePosts, 'post-1', 'oss');
  assert.equal(reacted[0].reactions?.oss, 1);
});

test('addCommentToPost appends trimmed comment and ignores empty strings', () => {
  const ignored = addCommentToPost(samplePosts, 'post-1', mockAuthor, '   ');
  assert.equal(ignored[0].comments.length, 0);

  const updated = addCommentToPost(
    samplePosts,
    'post-1',
    mockAuthor,
    '  Oss! Glória e Brio!  ',
    'c-99'
  );
  assert.equal(updated[0].comments.length, 1);
  assert.equal(updated[0].comments[0].id, 'c-99');
  assert.equal(updated[0].comments[0].text, 'Oss! Glória e Brio!');
});

test('togglePostSave flips saved status on target post', () => {
  const saved = togglePostSave(samplePosts, 'post-1');
  assert.equal(saved[0].isSaved, true);
});

test('createNewPost prepends new post with author belt, filter, and unit metadata', () => {
  const posts = createNewPost(
    samplePosts,
    mockAuthor,
    {
      caption: 'Rola das 20h na Robur Portugal!',
      mediaUrl: 'data:image/png;base64,123',
      filterStyle: 'emerald',
      location: 'Robur Portugal',
      techniqueTag: 'Guarda De La Riva',
    },
    'post-new'
  );
  assert.equal(posts.length, 2);
  assert.equal(posts[0].id, 'post-new');
  assert.equal(posts[0].filterStyle, 'emerald');
  assert.equal(posts[0].location, 'Robur Portugal');
  assert.equal(posts[0].likesCount, 0);
});

test('appendChatMessage adds message and clears unread count', () => {
  const convs: ChatConversation[] = [
    {
      id: 'conv-1',
      participant: mockAuthor,
      unreadCount: 2,
      lastActivity: 'Ontem',
      messages: [],
    },
  ];
  const updated = appendChatMessage(convs, 'conv-1', 'athlete-1', 'Bom treino hoje!', 'm-1');
  assert.equal(updated[0].unreadCount, 0);
  assert.equal(updated[0].messages.length, 1);
});

test('toggleScheduleCheckIn toggles check-in state cleanly', () => {
  const sessions: TrainingClassSession[] = [
    {
      id: 's-1',
      title: 'Treino Gi',
      timeRange: '19:00 - 20:30',
      dayOfWeek: 'Hoje',
      instructorName: 'Prof. Diego Lopez Martinez',
      instructorBelt: 'Faixa Preta 3º Grau',
      unit: 'Sede Vila Laura - Salvador',
      modality: 'Gi (Kimono)',
      isCheckedIn: false,
      focusTopic: 'Passagem de meia-guarda',
    },
  ];

  const checkedIn = toggleScheduleCheckIn(sessions, 's-1');
  assert.equal(checkedIn[0].isCheckedIn, true);
});

test('getOfficialIbjjfGraduationFacts returns real IBJJF minimum time and age rules', () => {
  const blueFacts = getOfficialIbjjfGraduationFacts('Azul', 2);
  assert.equal(blueFacts.nextMilestoneLabel, 'Faixa Azul · 3º Grau');
  assert.ok(blueFacts.minimumTimeFact.includes('2 anos'));

  const greenJuvenileFacts = getOfficialIbjjfGraduationFacts('Verde', 4);
  assert.ok(greenJuvenileFacts.systemCategory.includes('Juvenil'));
});

test('filterFeedPosts filters by unit and technique/author search query', () => {
  const posts: FeedPost[] = [
    ...samplePosts,
    {
      ...samplePosts[0],
      id: 'post-2',
      athleteName: 'Tiago Mendes',
      athleteHandle: 'tiago.robur',
      location: 'Robur Portugal',
      techniqueTag: 'Berimbolo',
      caption: 'Treino duro em Portugal!',
    },
  ];

  const onlyPortugal = filterFeedPosts(posts, 'Robur Portugal', '');
  assert.equal(onlyPortugal.length, 1);
  assert.equal(onlyPortugal[0].id, 'post-2');
});

test('groupStoriesByAthlete groups multiple slides per athlete and tracks likes, views, and polls', () => {
  const sampleStories: StoryItem[] = [
    {
      id: 'st-2',
      athleteId: 'athlete-1',
      athleteName: 'Alexandre',
      athleteHandle: 'alexandre.robur',
      athleteAvatar: '',
      athleteBelt: 'Roxa',
      athleteStripes: 2,
      unit: 'Sede Vila Laura - Salvador',
      mediaUrl: 'data:image/png;base64,2',
      caption: 'Segundo slide',
      timestamp: 'Agora',
      viewed: false,
      pollQuestion: 'Vais treinar às 19h?',
      pollOptionA: 'Sim 🥋',
      pollOptionB: 'Oss 🔥',
      pollVotesA: 1,
      pollVotesB: 0,
    },
    {
      id: 'st-1',
      athleteId: 'athlete-1',
      athleteName: 'Alexandre',
      athleteHandle: 'alexandre.robur',
      athleteAvatar: '',
      athleteBelt: 'Roxa',
      athleteStripes: 2,
      unit: 'Sede Vila Laura - Salvador',
      mediaUrl: 'data:image/png;base64,1',
      caption: 'Primeiro slide',
      timestamp: 'Há 5 min',
      viewed: true,
    },
  ];

  const groups = groupStoriesByAthlete(sampleStories, 'athlete-1');
  assert.equal(groups.length, 1);
  assert.equal(groups[0].slides.length, 2);
  assert.equal(groups[0].slides[0].id, 'st-1');
  assert.equal(groups[0].slides[1].id, 'st-2');
  assert.equal(groups[0].hasUnviewed, true);
  assert.equal(groups[0].firstUnviewedIndex, 1);

  const afterView = markStoryViewed(sampleStories, 'st-2', 'tiago.robur');
  assert.equal(afterView[0].viewed, true);
  assert.deepEqual(afterView[0].viewedByHandles, ['tiago.robur']);

  const afterLike = toggleStoryLike(afterView, 'st-2', 'tiago.robur');
  assert.equal(afterLike[0].isLiked, true);
  assert.equal(afterLike[0].likesCount, 1);

  const afterVote = voteStoryPoll(afterLike, 'st-2', 'B');
  assert.equal(afterVote[0].pollVotesB, 1);
  assert.equal(afterVote[0].userVote, 'B');
});

test('toggleScheduleCheckIn records real athlete in confirmedAttendees strictly for their own Sede and keeps check-in saved one-way (only ir, never não ir)', async () => {
  const { mergeStoredScheduleWithOfficialDefaults } = await import('./socialLogic');
  const sessions: TrainingClassSession[] = [
    {
      id: 'sched-br-adulto-gi',
      title: 'Jiu-Jitsu Adulto — Gi (Com Kimono)',
      timeRange: '19:00 às 20:30',
      dayOfWeek: 'Segunda e Quarta',
      instructorName: 'Prof. Diego Lopez (Fundador da Robur Jiu Jitsu)',
      instructorBelt: 'Faixa Preta 3º Grau',
      unit: 'Sede Vila Laura - Salvador',
      modality: 'Gi (Kimono)',
      isCheckedIn: false,
      focusTopic: 'Passagem de guarda e defesa pessoal',
      confirmedAttendees: [],
    },
    {
      id: 'sched-pt-adulto',
      title: 'Jiu-Jitsu Adulto',
      timeRange: '19:00 às 20:30',
      dayOfWeek: 'Segunda a Sexta',
      instructorName: 'Mestre Marcos Nunes',
      instructorBelt: 'Faixa Preta 4º Grau',
      unit: 'Robur Portugal',
      modality: 'Jiu-Jitsu Adulto',
      isCheckedIn: false,
      focusTopic: 'Passagem de guarda e defesa pessoal',
      confirmedAttendees: [],
    },
  ];

  // mockAuthor belongs to 'Sede Vila Laura - Salvador': trying to check in to 'Robur Portugal' is blocked ("o treino do chekin tem que ser de acordo com a sede")
  const wrongSedeAttempt = toggleScheduleCheckIn(
    sessions,
    'sched-pt-adulto',
    mockAuthor
  );
  assert.equal(wrongSedeAttempt[1].isCheckedIn, false);
  assert.equal(wrongSedeAttempt[1].confirmedAttendees?.length, 0);

  // Checking in to own Sede ('Sede Vila Laura - Salvador') succeeds and saves ("guarda e ver que fez")
  const afterConfirm = toggleScheduleCheckIn(
    sessions,
    'sched-br-adulto-gi',
    mockAuthor
  );
  assert.equal(afterConfirm[0].isCheckedIn, true);
  assert.equal(afterConfirm[0].confirmedAttendees?.length, 1);
  assert.equal(
    afterConfirm[0].confirmedAttendees?.[0].athleteHandle,
    'alexandre.robur'
  );
  assert.equal(isAthleteConfirmedInSession(afterConfirm[0], mockAuthor), true);

  // Rule: "so tem o cheking da pessoa ir não tem de não ir" -> clicking again keeps the check-in saved and never removes the athlete
  const afterSecondClick = toggleScheduleCheckIn(
    afterConfirm,
    'sched-br-adulto-gi',
    mockAuthor
  );
  assert.equal(afterSecondClick[0].isCheckedIn, true);
  assert.equal(afterSecondClick[0].confirmedAttendees?.length, 1);
  assert.equal(
    isAthleteConfirmedInSession(afterSecondClick[0], mockAuthor),
    true
  );

  // Saved check-ins are preserved when merging with official defaults
  const merged = mergeStoredScheduleWithOfficialDefaults(
    afterSecondClick,
    sessions
  );
  assert.equal(merged[0].isCheckedIn, true);
  assert.equal(merged[0].confirmedAttendees?.length, 1);
});

test('Alessandro Martins is recognized as Supreme Admin and can manage schedules, change belts, add admins, and delete accounts', async () => {
  const {
    adminDeleteAthleteAccount,
    adminUpdateAthleteAccount,
    isAthleteAdmin,
    isPrimaryAdminIdentity,
  } = await import('./socialLogic');

  // Only Alessandro Martins (or admins he promotes) is an Admin by default
  assert.equal(
    isPrimaryAdminIdentity({ name: 'Alessandro Martins' }),
    false
  );
  assert.equal(
    isPrimaryAdminIdentity({ email: 'alemqsantos@gmail.com' }),
    false
  );
  assert.equal(
    isPrimaryAdminIdentity({ name: 'Outro Atleta', belt: 'Preta' } as never),
    false
  );

  const alessandroAccount = createRegisteredAthleteAccount(
    {
      name: 'Alessandro Martins',
      handle: 'alessandro.martins',
      email: 'alemqsantos@gmail.com',
      unit: 'Robur Portugal',
      belt: 'Branca',
      stripes: 2,
      bio: 'Administrador Geral Robur Jiu Jitsu',
    },
    'admin-alessandro'
  );
  assert.equal(alessandroAccount.athlete.isAdmin, false);
  alessandroAccount.athlete.isAdmin = true;
  alessandroAccount.athlete.isPrimaryAdmin = true; // Simulated verified server-side privileges.
  assert.equal(isAthleteAdmin(alessandroAccount.athlete), true);
  assert.equal(canModifyTrainingSchedule(alessandroAccount.athlete), true);

  const regularBlackBeltAccount = createRegisteredAthleteAccount(
    {
      name: 'Pedro Costa',
      handle: 'pedro.robur',
      email: 'pedro.costa@gmail.com',
      unit: 'Sede Vila Laura - Salvador',
      belt: 'Preta',
      stripes: 1,
      bio: 'Atleta Salvador',
    },
    'athlete-pedro'
  );
  // Even a Black Belt is NOT an admin unless promoted by Alessandro Martins
  assert.equal(regularBlackBeltAccount.athlete.isAdmin, false);
  assert.equal(canModifyTrainingSchedule(regularBlackBeltAccount.athlete), false);

  const baseSessions: TrainingClassSession[] = [
    {
      id: 'sched-br-1',
      title: 'Robur Jiu Jitsu Brasil Salvador — Treino 18h',
      timeRange: '18:00 - 19:15 (BRT)',
      dayOfWeek: 'Segunda a Sexta',
      instructorName: 'Prof. Diego Lopez Martinez',
      instructorBelt: 'Faixa Preta 3º Grau',
      unit: 'Sede Vila Laura - Salvador',
      modality: 'Gi (Kimono)',
      isCheckedIn: false,
      focusTopic: 'Passagem Toreando',
    },
  ];

  // Non-admin cannot add or modify training sessions
  const deniedResult = addOrUpdateTrainingSession(
    baseSessions,
    regularBlackBeltAccount.athlete,
    {
      title: 'Novo Treino No-Gi Portugal',
      unit: 'Robur Portugal',
      timeRange: '21:00 - 22:15 (WET)',
      dayOfWeek: 'Terça e Quinta',
      modality: 'No-Gi (Submission)',
      instructorName: 'Mestre Marcos Nunes',
      instructorBelt: 'Faixa Preta 4º Grau',
      focusTopic: 'Luta agarrada e guilhotina',
    },
    'sched-new-pt'
  );
  assert.equal(deniedResult.ok, false);
  assert.equal(deniedResult.sessions.length, 1);

  // Alessandro Martins (Admin) can add and edit sessions freely
  const allowedByAdmin = addOrUpdateTrainingSession(
    baseSessions,
    alessandroAccount.athlete,
    {
      title: 'Novo Treino No-Gi Portugal',
      unit: 'Robur Portugal',
      timeRange: '21:00 - 22:15 (WET)',
      dayOfWeek: 'Terça e Quinta',
      modality: 'No-Gi (Submission)',
      instructorName: 'Mestre Marcos Nunes',
      instructorBelt: 'Faixa Preta 4º Grau',
      focusTopic: 'Luta agarrada e guilhotina',
    },
    'sched-new-pt'
  );
  assert.equal(allowedByAdmin.ok, true);
  assert.equal(allowedByAdmin.sessions.length, 2);

  // Alessandro Martins can change any athlete's belt, stripes, unit, and promote them to Admin
  const accountsList = [alessandroAccount, regularBlackBeltAccount];
  const afterBeltAndAdminChange = adminUpdateAthleteAccount(
    accountsList,
    alessandroAccount.athlete,
    'athlete-pedro',
    {
      belt: 'Roxa',
      stripes: 4,
      unit: 'Robur Portugal',
      isAdmin: true,
    }
  );
  assert.equal(afterBeltAndAdminChange.ok, true);
  const updatedPedro = afterBeltAndAdminChange.accounts.find(
    (a) => a.athlete.id === 'athlete-pedro'
  );
  assert.equal(updatedPedro?.athlete.belt, 'Roxa');
  assert.equal(updatedPedro?.athlete.stripes, 4);
  assert.equal(updatedPedro?.athlete.unit, 'Robur Portugal');
  assert.equal(updatedPedro?.athlete.isAdmin, true);

  // Secret Admin visibility rule: "n aparece que sou adm so aparece que e adm se for faixa preta"
  // Since Pedro is Faixa Roxa and Admin, his visible role is 'Atleta' (NOT 'Administrador')
  assert.equal(updatedPedro?.athlete.role, 'Atleta');

  // When Pedro is changed to Faixa Preta while being Admin, his visible role becomes 'Administrador'
  const pedroAsBlackBeltAdmin = adminUpdateAthleteAccount(
    afterBeltAndAdminChange.accounts,
    alessandroAccount.athlete,
    'athlete-pedro',
    { belt: 'Preta' }
  );
  const pedroBlackBelt = pedroAsBlackBeltAdmin.accounts.find(
    (a) => a.athlete.id === 'athlete-pedro'
  );
  assert.equal(pedroBlackBelt?.athlete.role, 'Administrador');

  // Hierarchy rule: "somente eu conssigo tirar de adm alguem de adm nenhum adm conssegue"
  // Create a third athlete and promote them to Admin
  const thirdAccount = createRegisteredAthleteAccount(
    {
      name: 'Lucas Silva',
      handle: 'lucas.robur',
      email: 'lucas.silva@gmail.com',
      unit: 'Robur Portugal',
      belt: 'Azul',
      stripes: 2,
      bio: 'Atleta Portugal',
      isAdmin: true,
    },
    'athlete-lucas'
  );
  // Since Lucas is Faixa Azul (not Preta), his visible role stays 'Atleta' even though he is Admin
  assert.equal(thirdAccount.athlete.isAdmin, true);
  assert.equal(thirdAccount.athlete.role, 'Atleta');

  const threeAccounts = [
    ...pedroAsBlackBeltAdmin.accounts,
    thirdAccount,
  ];

  // Secondary Admin (Pedro) tries to remove Lucas from Admin -> DENIED!
  const demoteBySecondaryAdmin = adminUpdateAthleteAccount(
    threeAccounts,
    pedroBlackBelt!.athlete,
    'athlete-lucas',
    { isAdmin: false }
  );
  assert.equal(demoteBySecondaryAdmin.ok, false);

  // Only Alessandro Martins can remove Lucas from Admin -> ALLOWED!
  const demoteByAlessandro = adminUpdateAthleteAccount(
    threeAccounts,
    alessandroAccount.athlete,
    'athlete-lucas',
    { isAdmin: false }
  );
  assert.equal(demoteByAlessandro.ok, true);
  const demotedLucas = demoteByAlessandro.accounts.find(
    (a) => a.athlete.id === 'athlete-lucas'
  );
  assert.equal(demotedLucas?.athlete.isAdmin, false);

  // Now that Pedro was promoted to Admin by Alessandro Martins, Pedro can delete a training session
  const deletedByNewAdmin = deleteTrainingSession(
    allowedByAdmin.sessions,
    'sched-new-pt',
    updatedPedro!.athlete
  );
  assert.equal(deletedByNewAdmin.ok, true);
  assert.equal(deletedByNewAdmin.sessions.length, 1);

  // Alessandro Martins can delete (excluir) any athlete account
  const afterDeletePedro = adminDeleteAthleteAccount(
    afterBeltAndAdminChange.accounts,
    alessandroAccount.athlete,
    'athlete-pedro'
  );
  assert.equal(afterDeletePedro.ok, true);
  assert.equal(afterDeletePedro.accounts.length, 1);
  assert.equal(afterDeletePedro.accounts[0].athlete.id, 'admin-alessandro');
});

test('isValidRealGmailAddress and filterSessionsByAthleteSede enforce real @gmail.com and exclusive Sede check-in', async () => {
  const {
    isValidRealGmailAddress,
    generateGmailVerificationCode,
    filterSessionsByAthleteSede,
  } = await import('./socialLogic');

  assert.equal(isValidRealGmailAddress('atleta.robur@gmail.com'), true);
  assert.equal(isValidRealGmailAddress('  MESTRE.MARCOS@GMAIL.COM '), true);
  assert.equal(isValidRealGmailAddress('atleta@roburbjj.com'), false);
  assert.equal(isValidRealGmailAddress('invalido@hotmail.com'), false);
  assert.equal(isValidRealGmailAddress('ab@gmail.com'), false);

  const code = generateGmailVerificationCode(42);
  assert.equal(code.length, 6);

  const mixedSessions: TrainingClassSession[] = [
    {
      id: 'pt-1',
      title: 'Robur Jiu Jitsu Portugal — Treino 19h',
      timeRange: '19:00 - 20:30 (WET)',
      dayOfWeek: 'Segunda a Sexta',
      instructorName: 'Mestre Marcos Nunes',
      instructorBelt: 'Faixa Preta 4º Grau',
      unit: 'Robur Portugal',
      modality: 'Jiu-Jitsu Adulto',
      isCheckedIn: false,
      focusTopic: 'Passagem de guarda',
    },
    {
      id: 'br-1',
      title: 'Robur Jiu Jitsu Brasil Salvador — Treino 19h',
      timeRange: '19:00 - 20:30 (BRT)',
      dayOfWeek: 'Segunda a Sexta',
      instructorName: 'Prof. Diego Lopez Martinez',
      instructorBelt: 'Faixa Preta 3º Grau',
      unit: 'Sede Vila Laura - Salvador',
      modality: 'Gi (Kimono)',
      isCheckedIn: false,
      focusTopic: 'Raspagem De La Riva',
    },
  ];

  const onlyPortugal = filterSessionsByAthleteSede(
    mixedSessions,
    'Robur Portugal'
  );
  assert.equal(onlyPortugal.length, 1);
  assert.equal(onlyPortugal[0].id, 'pt-1');

  const onlyBrasil = filterSessionsByAthleteSede(
    mixedSessions,
    'Sede Vila Laura - Salvador'
  );
  assert.equal(onlyBrasil.length, 1);
  assert.equal(onlyBrasil[0].id, 'br-1');

  const { INITIAL_TRAINING_SCHEDULE } = await import('../data/mockData');
  const officialSalvador = filterSessionsByAthleteSede(
    INITIAL_TRAINING_SCHEDULE,
    'Sede Vila Laura - Salvador'
  );
  assert.equal(officialSalvador.length, 5);
  assert.deepEqual(
    officialSalvador.map((s) => s.id),
    [
      'sched-br-infantil',
      'sched-br-juvenil',
      'sched-br-adulto-gi',
      'sched-br-adulto-nogi',
      'sched-br-adulto-combate',
    ]
  );
  assert.equal(officialSalvador[0].dayOfWeek, 'Terça e Quinta');
  assert.equal(officialSalvador[0].timeRange, '18:00 às 19:00');
  assert.equal(officialSalvador[1].dayOfWeek, 'Segunda e Quarta');
  assert.equal(officialSalvador[1].timeRange, '18:00 às 19:00');
  assert.equal(officialSalvador[2].dayOfWeek, 'Segunda e Quarta');
  assert.equal(officialSalvador[2].timeRange, '19:00 às 20:30');
  assert.equal(officialSalvador[3].dayOfWeek, 'Terça e Quinta');
  assert.equal(officialSalvador[3].timeRange, '19:00 às 20:30');
  assert.equal(officialSalvador[4].dayOfWeek, 'Sexta-feira');
  assert.equal(officialSalvador[4].timeRange, '19:00 às 20:30');
});

test('filterSessionsForDate, evaluateSessionCheckInAvailability, and toggleScheduleCheckIn separate check-ins by calendar day and block check-in when training time has passed', async () => {
  const { INITIAL_TRAINING_SCHEDULE } = await import('../data/mockData');

  // 2026-12-01 is Tuesday (Terça-feira) -> Salvador should have Infantil (18:00-19:00) and Adulto No-Gi (19:00-20:30)
  const tuesdaySalvador = filterSessionsForDate(
    INITIAL_TRAINING_SCHEDULE,
    'Sede Vila Laura - Salvador',
    '2026-12-01'
  );
  assert.deepEqual(
    tuesdaySalvador.map((s) => s.id),
    ['sched-br-infantil', 'sched-br-adulto-nogi']
  );

  // 2026-12-04 is Friday (Sexta-feira) -> Salvador should only have Combate Livre (19:00-20:30)
  const fridaySalvador = filterSessionsForDate(
    INITIAL_TRAINING_SCHEDULE,
    'Sede Vila Laura - Salvador',
    '2026-12-04'
  );
  assert.deepEqual(
    fridaySalvador.map((s) => s.id),
    ['sched-br-adulto-combate']
  );

  // Before the 20:30 cutoff on Friday 2026-12-04 (at 18:30), check-in is allowed
  const beforeTime = new Date(2026, 11, 4, 18, 30, 0);
  const availBefore = evaluateSessionCheckInAvailability(
    fridaySalvador[0],
    '2026-12-04',
    beforeTime
  );
  assert.equal(availBefore.canCheckIn, true);
  assert.equal(availBefore.hasTimePassed, false);

  const afterCheckInFriday = toggleScheduleCheckIn(
    INITIAL_TRAINING_SCHEDULE,
    'sched-br-adulto-combate',
    mockAuthor,
    '2026-12-04',
    beforeTime
  );
  const combateSession = afterCheckInFriday.find(
    (s) => s.id === 'sched-br-adulto-combate'
  )!;
  assert.equal(
    isAthleteConfirmedInSession(combateSession, mockAuthor, '2026-12-04'),
    true
  );
  // Separated by day: not confirmed on next Friday 2026-12-11
  assert.equal(
    isAthleteConfirmedInSession(combateSession, mockAuthor, '2026-12-11'),
    false
  );
  assert.equal(
    getSessionAttendeesForDate(combateSession, '2026-12-04').length,
    1
  );
  assert.equal(
    getSessionAttendeesForDate(combateSession, '2026-12-11').length,
    0
  );

  // Once the horario has passed on Friday 2026-12-04 (at 20:45 > 20:30), check-in is blocked!
  const afterTime = new Date(2026, 11, 4, 20, 45, 0);
  const availAfter = evaluateSessionCheckInAvailability(
    fridaySalvador[0],
    '2026-12-04',
    afterTime
  );
  assert.equal(availAfter.canCheckIn, false);
  assert.equal(availAfter.hasTimePassed, true);
  assert.equal(availAfter.status, 'encerrado');

  // Trying to check in after 20:30 on 2026-12-04 must be blocked
  const blockedAttempt = toggleScheduleCheckIn(
    INITIAL_TRAINING_SCHEDULE,
    'sched-br-adulto-combate',
    mockAuthor,
    '2026-12-04',
    afterTime
  );
  const blockedSession = blockedAttempt.find(
    (s) => s.id === 'sched-br-adulto-combate'
  )!;
  assert.equal(
    isAthleteConfirmedInSession(blockedSession, mockAuthor, '2026-12-04'),
    false
  );
});

test('canChangeDateTrainingStatus, setCalendarDateTrainingStatus, splitSessionsByTurma, and getVisibleConfirmedCheckInsForSede enforce Alessandro-only date toggle and Turma Juvenil then Turma Adulta structure', async () => {
  const { INITIAL_TRAINING_SCHEDULE } = await import('../data/mockData');
  const {
    canChangeDateTrainingStatus,
    setCalendarDateTrainingStatus,
    splitSessionsByTurma,
    filterSessionsByAthleteSede,
    getVisibleConfirmedCheckInsForSede,
  } = await import('./socialLogic');

  const alessandro = {
    name: 'Alessandro Martins',
    handle: 'alessandro.martins.robur',
    email: 'alemqsantos@gmail.com',
    isPrimaryAdmin: true,
    isAdmin: true,
  };
  const otherAdmin = {
    name: 'Pedro Costa',
    handle: 'pedro.costa',
    email: 'pedro.costa@gmail.com',
    isAdmin: true,
  };
  const regularAthlete = {
    name: 'Lucas Silva',
    handle: 'lucas.silva',
    email: 'lucas.silva@gmail.com',
    isAdmin: false,
  };

  // ONLY Alessandro Martins can change whether a date will have training or not
  assert.equal(canChangeDateTrainingStatus(alessandro), true);
  assert.equal(canChangeDateTrainingStatus(otherAdmin), false);
  assert.equal(canChangeDateTrainingStatus(regularAthlete), false);

  const deniedByOtherAdmin = setCalendarDateTrainingStatus(
    {},
    otherAdmin,
    '2026-12-04',
    false
  );
  assert.equal(deniedByOtherAdmin.ok, false);
  assert.equal(Object.keys(deniedByOtherAdmin.overrides).length, 0);

  const suspendedByAlessandro = setCalendarDateTrainingStatus(
    {},
    alessandro,
    '2026-12-04',
    false,
    'Sem treino nesta data definido por Alessandro Martins'
  );
  assert.equal(suspendedByAlessandro.ok, true);
  assert.equal(suspendedByAlessandro.overrides['2026-12-04'].hasTraining, false);

  // When Alessandro suspends training on 2026-12-04, check-in is blocked even before 20:30
  const beforeTime = new Date(2026, 11, 4, 15, 0, 0);
  const blockedByDateOverride = toggleScheduleCheckIn(
    INITIAL_TRAINING_SCHEDULE,
    'sched-br-adulto-combate',
    mockAuthor,
    '2026-12-04',
    beforeTime,
    suspendedByAlessandro.overrides
  );
  const combateBlocked = blockedByDateOverride.find(
    (s) => s.id === 'sched-br-adulto-combate'
  )!;
  assert.equal(
    isAthleteConfirmedInSession(combateBlocked, mockAuthor, '2026-12-04'),
    false
  );

  // Salvador schedule splits into 1º Turma Juvenil (Infantil & Juvenil) and 2º Turma Adulta (Gi, No-Gi, Combate Livre)
  const salvadorSessions = filterSessionsByAthleteSede(
    INITIAL_TRAINING_SCHEDULE,
    'Sede Vila Laura - Salvador'
  );
  const { turmaJuvenilSessions, turmaAdultaSessions } =
    splitSessionsByTurma(salvadorSessions);

  assert.deepEqual(
    turmaJuvenilSessions.map((s) => s.title),
    ['Jiu-Jitsu Infantil', 'Jiu-Jitsu Juvenil']
  );
  assert.deepEqual(
    turmaAdultaSessions.map((s) => s.title),
    [
      'Jiu-Jitsu Adulto — Gi (Com Kimono)',
      'Jiu-Jitsu Adulto — No-Gi (Sem Kimono)',
      'Jiu-Jitsu Adulto — Combate Livre',
    ]
  );

  // Visible check-ins list shows everyone who checked in (adult athlete checks into Turma Adulta, juvenile athlete checks into Turma Juvenil)
  const juvenilAthlete: AthleteProfile = {
    ...mockAuthor,
    id: 'ath-juvenil-1',
    name: 'Pedro Juvenil',
    handle: 'pedro.juvenil.robur',
    belt: 'Verde',
    turmaCategory: 'Turma Juvenil',
    role: 'Atleta Juvenil',
  };
  const afterValidCheckIn = toggleScheduleCheckIn(
    INITIAL_TRAINING_SCHEDULE,
    'sched-br-juvenil',
    juvenilAthlete,
    '2026-12-07',
    beforeTime
  );
  const visibleCheckIns = getVisibleConfirmedCheckInsForSede(
    afterValidCheckIn,
    'Sede Vila Laura - Salvador'
  );
  assert.equal(visibleCheckIns.length, 1);
  assert.equal(visibleCheckIns[0].sessionTitle, 'Jiu-Jitsu Juvenil');
  assert.equal(visibleCheckIns[0].turmaCategory, 'Turma Juvenil');
  assert.equal(visibleCheckIns[0].attendee.athleteHandle, juvenilAthlete.handle);
});

test('analyzeCalendarDayAndCreateCheckIns, analyzeWeekCalendarAndCreateCheckIns, and analyzeCalendarForCheckInCreation analyze calendar dates, weekdays, and horarios to create daily check-ins', async () => {
  const { INITIAL_TRAINING_SCHEDULE } = await import('../data/mockData');
  const {
    analyzeCalendarDayAndCreateCheckIns,
    analyzeWeekCalendarAndCreateCheckIns,
    analyzeCalendarForCheckInCreation,
  } = await import('./socialLogic');

  // Monday 2026-12-07 at 18:15 -> 1º Turma Juvenil (18:00 às 19:00) and 2º Turma Adulta Gi (19:00 às 20:30) are both open
  const mondayAt1815 = new Date(2026, 11, 7, 18, 15, 0);
  const mondayAnalysis = analyzeCalendarDayAndCreateCheckIns(
    INITIAL_TRAINING_SCHEDULE,
    'Sede Vila Laura - Salvador',
    '2026-12-07',
    mondayAt1815
  );
  assert.equal(mondayAnalysis.dayInfo.weekdayFull, 'Segunda-feira');
  assert.equal(mondayAnalysis.turmaJuvenilSlots.length, 1);
  assert.equal(mondayAnalysis.turmaJuvenilSlots[0].session.title, 'Jiu-Jitsu Juvenil');
  assert.equal(mondayAnalysis.turmaJuvenilSlots[0].availability.canCheckIn, true);
  assert.equal(mondayAnalysis.turmaAdultaSlots.length, 1);
  assert.equal(
    mondayAnalysis.turmaAdultaSlots[0].session.title,
    'Jiu-Jitsu Adulto — Gi (Com Kimono)'
  );
  assert.equal(mondayAnalysis.turmaAdultaSlots[0].availability.canCheckIn, true);
  assert.equal(mondayAnalysis.openSlotsCount, 2);

  // Monday 2026-12-07 at 19:15 -> 1º Turma Juvenil (18:00 às 19:00) has passed (closed), while 2º Turma Adulta (19:00 às 20:30) is still open!
  const mondayAt1915 = new Date(2026, 11, 7, 19, 15, 0);
  const mondayLateAnalysis = analyzeCalendarDayAndCreateCheckIns(
    INITIAL_TRAINING_SCHEDULE,
    'Sede Vila Laura - Salvador',
    '2026-12-07',
    mondayAt1915
  );
  assert.equal(mondayLateAnalysis.turmaJuvenilSlots[0].availability.canCheckIn, false);
  assert.equal(mondayLateAnalysis.turmaAdultaSlots[0].availability.canCheckIn, true);
  assert.equal(mondayLateAnalysis.openSlotsCount, 1);
  assert.equal(mondayLateAnalysis.closedSlotsCount, 1);

  // Weekly analysis returns 7 days with Monday-Friday having active training sessions
  const weekPlans = analyzeWeekCalendarAndCreateCheckIns(
    INITIAL_TRAINING_SCHEDULE,
    'Sede Vila Laura - Salvador',
    mondayAt1815,
    0
  );
  assert.equal(weekPlans.length, 7);
  const activeWeekdays = weekPlans.filter((d) => d.hasTrainingOnDay);
  assert.equal(activeWeekdays.length, 5); // Seg, Ter, Qua, Qui, Sex

  // Calendar creation blueprint analyzes date + weekday + turma to return exact horarios & modalities
  const thursdayJuvenilBlueprint = analyzeCalendarForCheckInCreation(
    '2026-12-10', // Quinta-feira
    'Sede Vila Laura - Salvador',
    'Turma Juvenil',
    mondayAt1815
  );
  assert.equal(thursdayJuvenilBlueprint.weekdayFull, 'Quinta-feira');
  assert.equal(thursdayJuvenilBlueprint.dayOfWeek, 'Terça e Quinta');
  assert.equal(thursdayJuvenilBlueprint.timeRange, '18:00 às 19:00');
  assert.equal(thursdayJuvenilBlueprint.title, 'Jiu-Jitsu Infantil');

  const fridayAdultoBlueprint = analyzeCalendarForCheckInCreation(
    '2026-12-11', // Sexta-feira
    'Sede Vila Laura - Salvador',
    'Turma Adulta',
    mondayAt1815
  );
  assert.equal(fridayAdultoBlueprint.weekdayFull, 'Sexta-feira');
  assert.equal(fridayAdultoBlueprint.dayOfWeek, 'Sexta-feira');
  assert.equal(fridayAdultoBlueprint.timeRange, '19:00 às 20:30');
  assert.equal(fridayAdultoBlueprint.title, 'Jiu-Jitsu Adulto — Combate Livre');
});

test('filterSessionsByAthleteSedeAndTurma strictly shows only Turma Adulta to adult athletes and only Turma Juvenil to juvenile athletes', async () => {
  const { INITIAL_TRAINING_SCHEDULE } = await import('../data/mockData');
  const {
    createRegisteredAthleteAccount,
    filterSessionsByAthleteSedeAndTurma,
    getAthleteTurmaCategory,
    toggleScheduleCheckIn,
    isAthleteConfirmedInSession,
  } = await import('./socialLogic');

  const adultAccount = createRegisteredAthleteAccount({
    name: 'Carlos Adulto',
    handle: 'carlos.adulto',
    email: 'carlos.adulto@gmail.com',
    unit: 'Sede Vila Laura - Salvador',
    belt: 'Azul',
    stripes: 2,
    turmaCategory: 'Turma Adulta',
  });
  const juvenilAccount = createRegisteredAthleteAccount({
    name: 'Lucas Juvenil',
    handle: 'lucas.juvenil',
    email: 'lucas.juvenil@gmail.com',
    unit: 'Sede Vila Laura - Salvador',
    belt: 'Verde',
    stripes: 1,
    turmaCategory: 'Turma Juvenil',
  });

  assert.equal(getAthleteTurmaCategory(adultAccount.athlete), 'Turma Adulta');
  assert.equal(getAthleteTurmaCategory(juvenilAccount.athlete), 'Turma Juvenil');

  const adultVisibleSessions = filterSessionsByAthleteSedeAndTurma(
    INITIAL_TRAINING_SCHEDULE,
    adultAccount.athlete.unit,
    getAthleteTurmaCategory(adultAccount.athlete)
  );
  assert.deepEqual(
    adultVisibleSessions.map((s) => s.title),
    [
      'Jiu-Jitsu Adulto — Gi (Com Kimono)',
      'Jiu-Jitsu Adulto — No-Gi (Sem Kimono)',
      'Jiu-Jitsu Adulto — Combate Livre',
    ]
  );

  const juvenilVisibleSessions = filterSessionsByAthleteSedeAndTurma(
    INITIAL_TRAINING_SCHEDULE,
    juvenilAccount.athlete.unit,
    getAthleteTurmaCategory(juvenilAccount.athlete)
  );
  assert.deepEqual(
    juvenilVisibleSessions.map((s) => s.title),
    ['Jiu-Jitsu Infantil', 'Jiu-Jitsu Juvenil']
  );

  // Adult athlete cannot check in to Turma Juvenil session, only Turma Adulta
  const beforeTime = new Date(2026, 11, 7, 15, 0, 0);
  const blockedJuvenilForAdult = toggleScheduleCheckIn(
    INITIAL_TRAINING_SCHEDULE,
    'sched-br-juvenil',
    adultAccount.athlete,
    '2026-12-07',
    beforeTime
  );
  const juvSession = blockedJuvenilForAdult.find((s) => s.id === 'sched-br-juvenil')!;
  assert.equal(
    isAthleteConfirmedInSession(juvSession, adultAccount.athlete, '2026-12-07'),
    false
  );

  const allowedAdultForAdult = toggleScheduleCheckIn(
    INITIAL_TRAINING_SCHEDULE,
    'sched-br-adulto-gi',
    adultAccount.athlete,
    '2026-12-07',
    beforeTime
  );
  const adultSession = allowedAdultForAdult.find((s) => s.id === 'sched-br-adulto-gi')!;
  assert.equal(
    isAthleteConfirmedInSession(adultSession, adultAccount.athlete, '2026-12-07'),
    true
  );
});









test('names, handles and unverified profile emails cannot grant administrator rights', async () => {
  const { isAthleteAdmin, isPrimaryAdminIdentity } = await import('./socialLogic');
  const imposter = { name: 'Alessandro Martins', handle: 'alessandro.martins', email: 'alemqsantos@gmail.com', isAdmin: false };
  assert.equal(isPrimaryAdminIdentity(imposter), false);
  assert.equal(isAthleteAdmin(imposter), false);
});


test('juvenile belt athlete can select adult training independently of age', () => {
  const account = createRegisteredAthleteAccount({ name: 'Atleta de teste', handle: 'atleta_teste', email: 'test@example.com', unit: 'Robur Portugal', belt: 'Verde', stripes: 2, trainingClass: 'Adulta', preferredSessionId: 'adult-slot', ageCategory: 'Infantil/Juvenil (4 a 15 anos)' });
  assert.equal(account.athlete.turmaCategory, 'Turma Adulta');
  assert.equal(account.athlete.belt, 'Verde');
  assert.equal(account.athlete.ageCategory, 'Infantil/Juvenil (4 a 15 anos)');
  assert.equal(account.athlete.preferredSessionId, 'adult-slot');
});


test('gray belt can choose either adult or juvenile training without changing belt or age', async () => {
  const { getAthleteTurmaCategory, filterSessionsByAthleteSedeAndTurma, getSessionTurmaCategory } = await import('./socialLogic');
  const { INITIAL_TRAINING_SCHEDULE } = await import('../data/mockData');
  for (const trainingClass of ['Adulta', 'Juvenil'] as const) {
    const expected = trainingClass === 'Adulta' ? 'Turma Adulta' : 'Turma Juvenil';
    const slots = filterSessionsByAthleteSedeAndTurma(INITIAL_TRAINING_SCHEDULE, 'Sede Vila Laura - Salvador', expected);
    assert.ok(slots.length > 0);
    const { athlete } = createRegisteredAthleteAccount({ name: 'Atleta teste', handle: 'teste_cinza', email: 'teste@example.com', unit: 'Sede Vila Laura - Salvador', belt: 'Cinza', stripes: 1, ageCategory: 'Infantil/Juvenil (4 a 15 anos)', trainingClass, preferredSessionId: slots[0].id });
    assert.equal(athlete.belt, 'Cinza');
    assert.equal(getAthleteTurmaCategory(athlete), expected);
    assert.equal(getAthleteTurmaCategory({ ...athlete, turmaCategory: undefined }), expected);
    assert.ok(slots.every(s => getSessionTurmaCategory(s) === expected));
  }
});


test('training class registration does not require a preferred schedule', () => {
  const { athlete } = createRegisteredAthleteAccount({ name: 'Atleta teste', handle: 'teste_sem_horario', email: 'teste@example.com', unit: 'Sede Vila Laura - Salvador', belt: 'Cinza', stripes: 0, ageCategory: 'Infantil/Juvenil (4 a 15 anos)', trainingClass: 'Adulta' });
  assert.equal(athlete.turmaCategory, 'Turma Adulta');
  assert.equal(athlete.preferredSessionId, undefined);
});


test('check-in follows the selected class even when belt and age suggest a different group', async () => {
  const { INITIAL_TRAINING_SCHEDULE } = await import('../data/mockData');
  const { filterSessionsByAthleteSedeAndTurma, getAthleteTurmaCategory, getSessionTurmaCategory, getAcademyClock } = await import('./socialLogic');
  for (const trainingClass of ['Adulta', 'Juvenil'] as const) {
    const athlete: AthleteProfile = { ...mockAuthor, belt: trainingClass === 'Adulta' ? 'Cinza' : 'Preta', trainingClass };
    const group = getAthleteTurmaCategory(athlete);
    const visible = filterSessionsByAthleteSedeAndTurma(INITIAL_TRAINING_SCHEDULE, athlete.unit, group);
    assert.equal(group, 'Turma ' + trainingClass);
    assert.ok(visible.length > 0 && visible.every(s => s.unit === athlete.unit && getSessionTurmaCategory(s) === group));
  }
  const instant = new Date('2026-12-05T01:00:00Z');
  assert.equal(getAcademyClock('Sede Vila Laura - Salvador', instant).getDate(), 4);
  assert.equal(getAcademyClock('Robur Portugal', instant).getDate(), 5);
});
test('no check-in on a date when a session does not run', async () => {
  const { INITIAL_TRAINING_SCHEDULE } = await import('../data/mockData');
  const gi = INITIAL_TRAINING_SCHEDULE.find(s => s.id === 'sched-br-adulto-gi')!;
  assert.equal(evaluateSessionCheckInAvailability(gi, '2026-12-04', new Date(2026, 11, 4, 15)).canCheckIn, false);
});


test('training history counts only the athlete own unique dated check-ins, excluding future dates', async () => {
  const {buildTrainingHistory}=await import('./trainingHistory');
  const base={uid:'u1',athleteId:'a1',sessionId:'s1',unit:'Sede Vila Laura - Salvador' as const,trainingClass:'Adulta' as const,confirmedAt:'2026-12-01T12:00:00Z'};
  const result=buildTrainingHistory([
    {...base,dateIso:'2026-11-25'},
    {...base,dateIso:'2026-12-02'},
    {...base,dateIso:'2026-12-02'},
    {...base,dateIso:'2026-12-03',sessionId:'s2'},
    {...base,dateIso:'2026-12-07'},
    {...base,dateIso:'2026-12-01',uid:'u2'},
    {...base,dateIso:'2026-12-01',athleteId:'a2'},
    {...base,dateIso:'2026-02-30'}
  ],'u1','a1','2026-12-04','2026-12');
  assert.equal(result.total,3);
  assert.equal(result.monthly.length,2);
  assert.equal(result.days.size,2);
  assert.equal(result.upcoming.length,1);
  assert.equal(result.streak,2);
  assert.equal(result.chart[5].count,2);
});


test('IBJJF birthday eligibility includes all youth variants without automatic promotion', async () => {
  const {beltsForBirthDate,birthDateAge,getBeltVisualConfig}=await import('./socialLogic');
  const now=new Date(2026,11,4);
  assert.equal(birthDateAge('2013-12-30',now),13);
  assert.equal(birthDateAge('2013-02-30',now),null);
  assert.deepEqual(beltsForBirthDate('2021-01-01',now),['Branca','Cinza e Branca','Cinza','Cinza e Preta']);
  assert.ok(!beltsForBirthDate('2014-01-01',now).includes('Verde'));
  assert.ok(beltsForBirthDate('2013-01-01',now).includes('Verde e Branca'));
  assert.ok(!beltsForBirthDate('2013-01-01',now).includes('Azul'));
  assert.deepEqual(beltsForBirthDate('2010-01-01',now),['Branca','Azul','Roxa']);
  assert.equal(getBeltVisualConfig('Cinza e Branca',0).centerStripeHex,'#F8FAFC');
  assert.equal(getBeltVisualConfig('Verde e Preta',0).centerStripeHex,'#111111');
});


test('reopening a Saturday does not activate unrelated weekday classes', async () => {
  const {INITIAL_TRAINING_SCHEDULE}=await import('../data/mockData');
  const {doesSessionRunOnDate}=await import('./socialLogic');
  const unit='Sede Vila Laura - Salvador';
  const sat='2026-12-05';
  const overrides={[sat]:{dateIso:sat,hasTraining:true,updatedBy:'Administrador',updatedAt:'2026-12-04'}};
  assert.equal(filterSessionsForDate(INITIAL_TRAINING_SCHEDULE,unit,sat,overrides,'Turma Adulta').length,0);
  const gi=INITIAL_TRAINING_SCHEDULE.find(s=>s.id==='sched-br-adulto-gi')!;
  assert.equal(doesSessionRunOnDate(gi,sat,overrides),false);
  assert.equal(evaluateSessionCheckInAvailability(gi,sat,new Date(2026,11,4,17,43),overrides).canCheckIn,false);
  const extra={...gi,id:'test-saturday',dayOfWeek:'Sábado'};
  assert.deepEqual(filterSessionsForDate([...INITIAL_TRAINING_SCHEDULE,extra],unit,sat,overrides,'Turma Adulta').map(s=>s.id),['test-saturday']);
  assert.equal(filterSessionsForDate(INITIAL_TRAINING_SCHEDULE,unit,'2026-12-04',{},'Turma Adulta')[0]?.id,'sched-br-adulto-combate');
});


test('YouTube publication links are canonicalized and restricted to YouTube hosts',async()=>{
 const {getYouTubeVideoId,canonicalYouTubeUrl,youtubeEmbedUrl}=await import('./youtubeVideo');
 const id='abcdefghijk';
 assert.equal(getYouTubeVideoId('https://youtu.be/'+id+'?si=abc'),id);
 assert.equal(getYouTubeVideoId(canonicalYouTubeUrl(id)),id);
 assert.equal(getYouTubeVideoId(youtubeEmbedUrl(id)),id);
 assert.equal(getYouTubeVideoId('https://youtube.com.evil.test/watch?v='+id),null);
 assert.equal(getYouTubeVideoId('https://evil.test/'+id),null);
 assert.equal(getYouTubeVideoId('javascript:alert(1)'),null);
});

test('Google Drive video links preserve resource keys and reject other hosts and folders',async()=>{
 const {parseDriveVideoLink,driveVideoUrl}=await import('./driveVideo');
 const id='abcDEF1234567890';
 const link='https://drive.google.com/file/d/'+id+'/view?usp=sharing&resourcekey=0-Abc123';
 const file=parseDriveVideoLink(link);
 assert.deepEqual(file,{id,resourceKey:'0-Abc123'});
 assert.equal(driveVideoUrl(file!,true),'https://drive.google.com/file/d/'+id+'/preview?resourcekey=0-Abc123');
 assert.equal(parseDriveVideoLink('https://drive.google.com.evil.test/file/d/'+id+'/view'),null);
 assert.equal(parseDriveVideoLink('https://drive.google.com/drive/folders/'+id),null);
 assert.equal(parseDriveVideoLink('https://drive.google.com/open?id='+id)?.id,id);
});
