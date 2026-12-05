import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Bell,
  BellRing,
  Bot,
  Film,
  Gamepad2,
  Home,
  LogOut,
  Menu,
  MessageCircle,
  Moon,
  Newspaper,
  Palette,
  PlusSquare,
  Shield,
  Sun,
  Trophy,
  User as UserIcon,
  X,
} from 'lucide-react';
import { AdminPanelView } from './components/AdminPanelView';
import { AuthScreen } from './components/AuthScreen';
import { Avatar } from './components/Avatar';
import { CallOverlay } from './components/CallOverlay';
import { ChallengesView } from './components/ChallengesView';
import { ChatsWorkspace } from './components/ChatsWorkspace';
import { type CreateKind, CreateModal } from './components/CreateModal';
import { DesignStudioView } from './components/DesignStudioView';
import { FeedView } from './components/FeedView';
import { GamesView } from './components/GamesView';
import type { ChessVoiceSignalPayload } from './hooks/useChessVoice';
import { GrapAiView } from './components/GrapAiView';
import { OmanNewsView } from './components/OmanNewsView';
import { ProfileView } from './components/ProfileView';
import { ReelsView } from './components/ReelsView';
import { PWAInstallButton } from './components/PWAInstallButton';
import { ReportBlockModal, type ReportTarget } from './components/ReportBlockModal';
import { ShareToChatModal } from './components/ShareToChatModal';
import { StoryViewerModal } from './components/StoryViewerModal';
import type {
  BoardRoomSnapshot,
  CallRecord,
  ChallengeItem,
  ChatMessage,
  ChessChallengeItem,
  ChessTournament,
  Conversation,
  FriendStreak,
  GameScoreEntry,
  ModerationReport,
  OmanNewsBulletin,
  PostItem,
  StoryItem,
  User,
} from './types';
import { apiRequest, getAuthToken, setAuthToken } from './utils/api';

type AppTab =
  | 'feed'
  | 'reels'
  | 'chats'
  | 'studio'
  | 'oman-news'
  | 'games'
  | 'challenges'
  | 'grap-ai'
  | 'profile'
  | 'admin';

export default function App() {
  const [darkMode, setDarkMode] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [me, setMe] = useState<User | null>(null);

  const [users, setUsers] = useState<User[]>([]);
  const [posts, setPosts] = useState<PostItem[]>([]);
  const [stories, setStories] = useState<StoryItem[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [calls, setCalls] = useState<CallRecord[]>([]);
  const [streaks, setStreaks] = useState<FriendStreak[]>([]);
  const [challenges, setChallenges] = useState<ChallengeItem[]>([]);
  const [gameScores, setGameScores] = useState<GameScoreEntry[]>([]);
  const [chessTournaments, setChessTournaments] = useState<ChessTournament[]>([]);
  const [chessChallenges, setChessChallenges] = useState<ChessChallengeItem[]>([]);
  const [reports, setReports] = useState<ModerationReport[]>([]);
  const [omanNewsBulletins, setOmanNewsBulletins] = useState<OmanNewsBulletin[]>([]);
  const [boardRoomsList, setBoardRoomsList] = useState<BoardRoomSnapshot[]>([]);
  const [activeBoardRoom, setActiveBoardRoom] = useState<BoardRoomSnapshot | null>(null);
  const [onlineUserIds, setOnlineUserIds] = useState<string[]>([]);
  const [typingMap, setTypingMap] = useState<Record<string, string[]>>({});

  const [activeTab, setActiveTab] = useState<AppTab>('feed');
  const [showMobileMore, setShowMobileMore] = useState(false);
  const [profileUserId, setProfileUserId] = useState<string | null>(null);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);

  // Modals & Overlays
  const [createKind, setCreateKind] = useState<CreateKind | null>(null);
  const [storyAuthorId, setStoryAuthorId] = useState<string | null>(null);
  const [sharePost, setSharePost] = useState<PostItem | null>(null);
  const [reportTarget, setReportTarget] = useState<ReportTarget | null>(null);

  // Calling state
  const [activeCall, setActiveCall] = useState<CallRecord | null>(null);
  const [incomingCall, setIncomingCall] = useState<CallRecord | null>(null);

  const [toast, setToast] = useState<string | null>(null);
  const [notifPermission, setNotifPermission] = useState<NotificationPermission | 'unsupported'>(() =>
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported'
  );
  const wsRef = useRef<WebSocket | null>(null);
  const boardVoiceSignalHandlerRef = useRef<((payload: ChessVoiceSignalPayload) => void) | null>(null);
  const usersRef = useRef<User[]>([]);
  const conversationsRef = useRef<Conversation[]>([]);
  const activeTabRef = useRef<AppTab>('feed');
  const activeConvRef = useRef<string | null>(null);

  useEffect(() => {
    usersRef.current = users;
  }, [users]);

  useEffect(() => {
    conversationsRef.current = conversations;
  }, [conversations]);

  useEffect(() => {
    activeTabRef.current = activeTab;
  }, [activeTab]);

  useEffect(() => {
    activeConvRef.current = activeConversationId;
  }, [activeConversationId]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((curr) => (curr === msg ? null : curr)), 3500);
  }, []);

  const requestNotifications = useCallback(async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      showToast('متصفحك الحالي لا يدعم إشعارات النظام.');
      return;
    }
    try {
      const result = await Notification.requestPermission();
      setNotifPermission(result);
      if (result === 'granted') {
        showToast('تم تفعيل إشعارات الرسائل والمكالمات بنجاح.');
      } else if (result === 'denied') {
        const inIframe = window.self !== window.top;
        showToast(
          inIframe
            ? 'المتصفح يمنع الإشعارات داخل المعاينة؛ افتح رابط التطبيق مباشرة أو ثبّته لتفعيلها.'
            : 'الإشعارات محظورة من المتصفح؛ فعّل «السماح» من أيقونة القفل بجانب الرابط ثم أعد المحاولة.'
        );
      }
    } catch {
      showToast('تعذر طلب إذن الإشعارات.');
    }
  }, [showToast]);

  const playSoftPing = useCallback(() => {
    try {
      const ctx = new AudioContext();
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(392, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.014, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0004, now + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.24);
      setTimeout(() => ctx.close().catch(() => {}), 350);
    } catch {
      // Ignore if AudioContext not allowed before user gesture
    }
  }, []);

  const showDeviceNotification = useCallback(
    (opts: {
      title: string;
      body: string;
      tag: string;
      convId?: string;
      requireInteraction?: boolean;
    }) => {
      if (typeof window === 'undefined' || !('Notification' in window)) return;
      if (Notification.permission !== 'granted') return;

      const options: NotificationOptions = {
        body: opts.body,
        icon: '/pwa-512x512.png',
        badge: '/pwa-192x192.png',
        tag: opts.tag,
        requireInteraction: Boolean(opts.requireInteraction),
      };

      const openTarget = () => {
        try {
          window.focus();
        } catch {
          // ignore
        }
        if (opts.convId) {
          setActiveConversationId(opts.convId);
          setActiveTab('chats');
        }
      };

      try {
        const n = new Notification(opts.title, options);
        n.onclick = () => {
          n.close();
          openTarget();
        };
      } catch {
        navigator.serviceWorker?.getRegistration().then((reg) => {
          reg?.showNotification(opts.title, options).catch(() => {});
        });
      }
    },
    []
  );

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
  }, [darkMode]);

  const handleLogout = useCallback(() => {
    setAuthToken(null);
    setToken(null);
    setMe(null);
    wsRef.current?.close();
    wsRef.current = null;
    setActiveCall(null);
    setIncomingCall(null);
  }, []);

  const loadBootstrap = useCallback(async () => {
    const data = await apiRequest<{
      me: User;
      users: User[];
      posts: PostItem[];
      stories: StoryItem[];
      conversations: Conversation[];
      messages: ChatMessage[];
      calls: CallRecord[];
      streaks?: FriendStreak[];
      challenges?: ChallengeItem[];
      gameScores?: GameScoreEntry[];
      chessTournaments?: ChessTournament[];
      chessChallenges?: ChessChallengeItem[];
      reports?: ModerationReport[];
      omanNewsBulletins?: OmanNewsBulletin[];
      onlineUserIds: string[];
    }>('/api/bootstrap');
    setMe(data.me);
    setUsers(data.users);
    setPosts(data.posts);
    setStories(data.stories);
    setConversations(data.conversations);
    setMessages(data.messages);
    setCalls(data.calls);
    setStreaks(Array.isArray(data.streaks) ? data.streaks : []);
    setChallenges(Array.isArray(data.challenges) ? data.challenges : []);
    setGameScores(Array.isArray(data.gameScores) ? data.gameScores : []);
    setChessTournaments(Array.isArray(data.chessTournaments) ? data.chessTournaments : []);
    setChessChallenges(Array.isArray(data.chessChallenges) ? data.chessChallenges : []);
    setReports(Array.isArray(data.reports) ? data.reports : []);
    setOmanNewsBulletins(
      Array.isArray(data.omanNewsBulletins) ? data.omanNewsBulletins : []
    );
    setOnlineUserIds(data.onlineUserIds);
  }, []);

  const handleAuthenticated = useCallback(
    async (newToken: string, user: User) => {
      setAuthToken(newToken);
      setToken(newToken);
      setMe(user);
      setProfileUserId(user.id);
      await loadBootstrap();
    },
    [loadBootstrap]
  );

  // WebSocket Connection & Real-Time Event Listeners
  useEffect(() => {
    if (!token || !me) return;

    let closedByUser = false;
    let reconnectTimer: number | null = null;

    const connect = () => {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${protocol}//${window.location.host}/ws`);
      wsRef.current = ws;

      ws.onopen = () => {
        const currentToken = getAuthToken();
        if (currentToken) {
          ws.send(JSON.stringify({ type: 'auth', token: currentToken }));
        }
      };

      ws.onmessage = (event) => {
        let data: Record<string, any>;
        try {
          data = JSON.parse(String(event.data));
        } catch {
          return;
        }

        switch (data.type) {
          case 'auth:ok':
          case 'presence:update':
            if (Array.isArray(data.onlineUserIds)) {
              setOnlineUserIds(data.onlineUserIds);
            }
            break;

          case 'session:revoked':
            showToast(data.reason || 'تم إنهاء الجلسة.');
            handleLogout();
            break;

          case 'user:created':
            setUsers((prev) =>
              prev.some((u) => u.id === data.user.id) ? prev : [...prev, data.user]
            );
            break;

          case 'user:updated':
            setUsers((prev) => prev.map((u) => (u.id === data.user.id ? data.user : u)));
            setMe((curr) => (curr && curr.id === data.user.id ? { ...curr, ...data.user } : curr));
            break;

          case 'user:deleted':
            if (data.userId === me.id) {
              handleLogout();
              return;
            }
            setUsers((prev) => prev.filter((u) => u.id !== data.userId));
            setPosts((prev) => prev.filter((p) => p.authorId !== data.userId));
            setStories((prev) => prev.filter((s) => s.authorId !== data.userId));
            setGameScores((prev) => prev.filter((g) => g.userId !== data.userId));
            if (Array.isArray(data.removedConvs)) {
              setConversations((prev) =>
                prev.filter((c) => !data.removedConvs.includes(c.id))
              );
            }
            break;

          case 'post:created':
            setPosts((prev) =>
              prev.some((p) => p.id === data.post.id) ? prev : [data.post, ...prev]
            );
            break;

          case 'post:updated':
            setPosts((prev) => prev.map((p) => (p.id === data.post.id ? data.post : p)));
            break;

          case 'post:deleted':
            setPosts((prev) => prev.filter((p) => p.id !== data.postId));
            break;

          case 'story:created':
            setStories((prev) =>
              prev.some((s) => s.id === data.story.id) ? prev : [data.story, ...prev]
            );
            break;

          case 'story:updated':
            setStories((prev) => prev.map((s) => (s.id === data.story.id ? data.story : s)));
            break;

          case 'story:deleted':
            setStories((prev) => prev.filter((s) => s.id !== data.storyId));
            break;

          case 'conversation:created':
            setConversations((prev) =>
              prev.some((c) => c.id === data.conversation.id)
                ? prev
                : [data.conversation, ...prev]
            );
            break;

          case 'conversation:updated':
            setConversations((prev) => {
              const exists = prev.some((c) => c.id === data.conversation.id);
              const next = exists
                ? prev.map((c) => (c.id === data.conversation.id ? data.conversation : c))
                : [data.conversation, ...prev];
              return [...next].sort(
                (a, b) => (b.lastMessageAt || b.updatedAt) - (a.lastMessageAt || a.updatedAt)
              );
            });
            break;

          case 'conversation:deleted':
            setConversations((prev) => prev.filter((c) => c.id !== data.conversationId));
            setMessages((prev) => prev.filter((m) => m.conversationId !== data.conversationId));
            setActiveConversationId((curr) => (curr === data.conversationId ? null : curr));
            break;

          case 'message:created': {
            const incomingMsg = data.message as ChatMessage;
            setMessages((prev) =>
              prev.some((m) => m.id === incomingMsg.id) ? prev : [...prev, incomingMsg]
            );
            if (incomingMsg.senderId !== me.id && incomingMsg.kind !== 'call_event') {
              const sender = usersRef.current.find((u) => u.id === incomingMsg.senderId);
              const conv = conversationsRef.current.find((c) => c.id === incomingMsg.conversationId);
              const senderLabel = sender?.fullName || 'رسالة جديدة';
              const title =
                conv?.type === 'group' ? `${conv.name} · ${senderLabel}` : senderLabel;
              const preview =
                incomingMsg.kind === 'audio'
                  ? 'رسالة صوتية'
                  : incomingMsg.kind === 'image'
                    ? 'أرسل صورة'
                    : incomingMsg.kind === 'video'
                      ? 'أرسل مقطع فيديو'
                      : incomingMsg.kind === 'shared_post'
                        ? 'شارك منشوراً'
                        : incomingMsg.text || 'رسالة جديدة';

              const isBackgrounded =
                document.visibilityState !== 'visible' || !document.hasFocus();
              const viewingThisChat =
                !isBackgrounded &&
                activeTabRef.current === 'chats' &&
                activeConvRef.current === incomingMsg.conversationId;

              if (!viewingThisChat) {
                playSoftPing();
                if (isBackgrounded) {
                  showDeviceNotification({
                    title,
                    body: preview,
                    tag: `msg-${incomingMsg.conversationId}`,
                    convId: incomingMsg.conversationId,
                  });
                } else {
                  showToast(`${title}: ${preview.slice(0, 45)}`);
                }
              }
            }
            break;
          }

          case 'message:deleted':
            setMessages((prev) => prev.filter((m) => m.id !== data.messageId));
            break;

          case 'messages:read':
            setMessages((prev) =>
              prev.map((m) =>
                m.conversationId === data.conversationId && !m.readBy.includes(data.userId)
                  ? { ...m, readBy: [...m.readBy, data.userId] }
                  : m
              )
            );
            break;

          case 'typing':
            setTypingMap((prev) => {
              const current = prev[data.conversationId] || [];
              const next = data.isTyping
                ? Array.from(new Set([...current, data.userId]))
                : current.filter((id) => id !== data.userId);
              return { ...prev, [data.conversationId]: next };
            });
            break;

          case 'streak:updated': {
            const updatedStreak = data.streak as FriendStreak | undefined;
            if (updatedStreak?.id) {
              setStreaks((prev) => {
                const exists = prev.some((s) => s.id === updatedStreak.id);
                return exists
                  ? prev.map((s) => (s.id === updatedStreak.id ? updatedStreak : s))
                  : [...prev, updatedStreak];
              });
            }
            break;
          }

          case 'challenge:created': {
            const created = data.challenge as ChallengeItem | undefined;
            if (created?.id) {
              setChallenges((prev) =>
                prev.some((c) => c.id === created.id) ? prev : [created, ...prev]
              );
              if (created.creatorId !== me.id) {
                showToast(`تحدٍ جديد: ${created.title}`);
              }
            }
            break;
          }

          case 'challenge:updated': {
            const updated = data.challenge as ChallengeItem | undefined;
            if (updated?.id) {
              setChallenges((prev) => {
                const exists = prev.some((c) => c.id === updated.id);
                return exists
                  ? prev.map((c) => (c.id === updated.id ? updated : c))
                  : [updated, ...prev];
              });
            }
            break;
          }

          case 'challenge:deleted': {
            if (typeof data.challengeId === 'string') {
              setChallenges((prev) => prev.filter((c) => c.id !== data.challengeId));
            }
            break;
          }

          case 'chess_tournament:created': {
            const created = data.tournament as ChessTournament | undefined;
            if (created?.id) {
              setChessTournaments((prev) =>
                prev.some((t) => t.id === created.id) ? prev : [created, ...prev]
              );
            }
            break;
          }

          case 'chess_tournament:updated': {
            const updated = data.tournament as ChessTournament | undefined;
            if (updated?.id) {
              setChessTournaments((prev) =>
                prev.some((t) => t.id === updated.id)
                  ? prev.map((t) => (t.id === updated.id ? updated : t))
                  : [updated, ...prev]
              );
            }
            break;
          }

          case 'chess_tournament:deleted': {
            if (typeof data.tournamentId === 'string') {
              setChessTournaments((prev) =>
                prev.filter((t) => t.id !== data.tournamentId)
              );
            }
            break;
          }

          case 'chess_challenge:created': {
            const created = data.challenge as ChessChallengeItem | undefined;
            if (created?.id) {
              setChessChallenges((prev) =>
                prev.some((c) => c.id === created.id) ? prev : [created, ...prev]
              );
            }
            break;
          }

          case 'chess_challenge:updated': {
            const updated = data.challenge as ChessChallengeItem | undefined;
            if (updated?.id) {
              setChessChallenges((prev) =>
                prev.some((c) => c.id === updated.id)
                  ? prev.map((c) => (c.id === updated.id ? updated : c))
                  : [updated, ...prev]
              );
            }
            break;
          }

          case 'chess_challenge:deleted': {
            if (typeof data.challengeId === 'string') {
              setChessChallenges((prev) =>
                prev.filter((c) => c.id !== data.challengeId)
              );
            }
            break;
          }

          case 'report:created': {
            const rep = data.report as ModerationReport | undefined;
            if (rep?.id) {
              setReports((prev) =>
                prev.some((r) => r.id === rep.id) ? prev : [rep, ...prev]
              );
              showToast(
                rep.kind === 'block'
                  ? `طلب حظر جديد: ${rep.reason.slice(0, 36)}`
                  : `بلاغ جديد: ${rep.reason.slice(0, 36)}`
              );
            }
            break;
          }

          case 'report:updated': {
            const rep = data.report as ModerationReport | undefined;
            if (rep?.id) {
              setReports((prev) =>
                prev.some((r) => r.id === rep.id)
                  ? prev.map((r) => (r.id === rep.id ? rep : r))
                  : [rep, ...prev]
              );
            }
            break;
          }

          case 'game:leaderboard_updated': {
            if (Array.isArray(data.gameScores)) {
              setGameScores(data.gameScores as GameScoreEntry[]);
            }
            break;
          }

          case 'board:rooms_list': {
            if (Array.isArray(data.rooms)) {
              setBoardRoomsList(data.rooms as BoardRoomSnapshot[]);
            }
            break;
          }

          case 'board:room_state': {
            const boardSnap = data.room as BoardRoomSnapshot | undefined;
            if (boardSnap?.id) {
              setActiveBoardRoom((curr) =>
                curr && curr.id !== boardSnap.id ? curr : boardSnap
              );
            }
            break;
          }

          case 'board:voice_signal': {
            if (
              typeof data.roomId === 'string' &&
              typeof data.fromUserId === 'string' &&
              data.signal &&
              typeof data.signal === 'object'
            ) {
              boardVoiceSignalHandlerRef.current?.({
                roomId: data.roomId,
                fromUserId: data.fromUserId,
                signal: data.signal as ChessVoiceSignalPayload['signal'],
              });
            }
            break;
          }

          case 'oman-news:bulletin_created': {
            const created = data.bulletin as OmanNewsBulletin | undefined;
            if (created?.id) {
              setOmanNewsBulletins((prev) =>
                prev.some((b) => b.id === created.id) ? prev : [created, ...prev]
              );
              if (created.authorId !== me.id) {
                showToast(`خبر عُماني مثبت: ${created.title}`);
              }
            }
            break;
          }

          case 'oman-news:bulletin_deleted': {
            if (typeof data.bulletinId === 'string') {
              setOmanNewsBulletins((prev) =>
                prev.filter((b) => b.id !== data.bulletinId)
              );
            }
            break;
          }

          // Call Events
          case 'call:created':
            setActiveCall(data.call);
            setCalls((prev) => [data.call, ...prev]);
            break;

          case 'call:incoming': {
            const incoming = data.call as CallRecord;
            setIncomingCall(incoming);
            setCalls((prev) =>
              prev.some((c) => c.id === incoming.id) ? prev : [incoming, ...prev]
            );
            try {
              navigator.vibrate?.([220, 120, 220, 120, 220]);
            } catch {
              // ignore vibrate unsupported
            }
            if (document.visibilityState !== 'visible' || !document.hasFocus()) {
              const caller = usersRef.current.find((u) => u.id === incoming.callerId);
              const conv = conversationsRef.current.find((c) => c.id === incoming.conversationId);
              const callerTitle =
                conv?.type === 'group'
                  ? conv.name
                  : caller?.fullName || 'مكالمة واردة';
              showDeviceNotification({
                title:
                  incoming.callType === 'video'
                    ? `مكالمة فيديو واردة من ${callerTitle}`
                    : `مكالمة صوتية واردة من ${callerTitle}`,
                body: 'اضغط هنا للرد أو الرفض في inwhatgrap',
                tag: `call-${incoming.id}`,
                requireInteraction: true,
              });
            }
            break;
          }

          case 'call:accepted':
            setActiveCall((curr) =>
              curr && curr.id === data.call.id ? data.call : curr
            );
            setIncomingCall((curr) => (curr && curr.id === data.call.id ? null : curr));
            setCalls((prev) => prev.map((c) => (c.id === data.call.id ? data.call : c)));
            break;

          case 'call:rejected':
          case 'call:ended':
            setActiveCall((curr) => (curr && curr.id === data.call.id ? null : curr));
            setIncomingCall((curr) => (curr && curr.id === data.call.id ? null : curr));
            setCalls((prev) => prev.map((c) => (c.id === data.call.id ? data.call : c)));
            if (data.type === 'call:rejected') {
              showToast('تم رفض المكالمة.');
            }
            break;
        }
      };

      ws.onclose = () => {
        if (!closedByUser) {
          reconnectTimer = window.setTimeout(connect, 2000);
        }
      };
    };

    connect();

    return () => {
      closedByUser = true;
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      wsRef.current?.close();
    };
  }, [token, me?.id, handleLogout, showToast, playSoftPing, showDeviceNotification]);

  // Actions
  const handleToggleFollow = async (targetUserId: string) => {
    await apiRequest(`/api/users/${targetUserId}/follow`, { method: 'POST' });
  };

  const handleStartDirectChat = async (targetUserId: string) => {
    const res = await apiRequest<{ conversation: Conversation }>('/api/conversations/direct', {
      method: 'POST',
      body: JSON.stringify({ targetUserId }),
    });
    setConversations((prev) =>
      prev.some((c) => c.id === res.conversation.id) ? prev : [res.conversation, ...prev]
    );
    setActiveConversationId(res.conversation.id);
    setActiveTab('chats');
  };

  const handleStartCall = (convId: string, callType: 'audio' | 'video') => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({ type: 'call:start', conversationId: convId, callType })
      );
    } else {
      showToast('جاري إعادة الاتصال بالخادم، حاول بعد لحظة.');
    }
  };

  const handleStartDirectCall = async (targetUserId: string, callType: 'audio' | 'video') => {
    const res = await apiRequest<{ conversation: Conversation }>('/api/conversations/direct', {
      method: 'POST',
      body: JSON.stringify({ targetUserId }),
    });
    setConversations((prev) =>
      prev.some((c) => c.id === res.conversation.id) ? prev : [res.conversation, ...prev]
    );
    handleStartCall(res.conversation.id, callType);
  };

  const handleAcceptIncomingCall = (call: CallRecord) => {
    setIncomingCall(null);
    setActiveCall({ ...call, status: 'active', answeredAt: Date.now() });
    wsRef.current?.send(JSON.stringify({ type: 'call:accept', callId: call.id }));
  };

  const handleRejectIncomingCall = (call: CallRecord) => {
    setIncomingCall(null);
    wsRef.current?.send(JSON.stringify({ type: 'call:reject', callId: call.id }));
  };

  const handleHangupActiveCall = (call: CallRecord) => {
    setActiveCall(null);
    wsRef.current?.send(JSON.stringify({ type: 'call:hangup', callId: call.id }));
  };

  const handleSendTyping = (convId: string, isTyping: boolean) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'typing', conversationId: convId, isTyping }));
    }
  };

  const handleReplyToStoryAuthor = async (authorId: string, text: string) => {
    const { conversation } = await apiRequest<{ conversation: Conversation }>(
      '/api/conversations/direct',
      {
        method: 'POST',
        body: JSON.stringify({ targetUserId: authorId }),
      }
    );
    await apiRequest(`/api/conversations/${conversation.id}/messages`, {
      method: 'POST',
      body: JSON.stringify({ kind: 'text', text }),
    });
    showToast('تم إرسال ردك في المحادثة المباشرة');
  };

  // Admin handlers
  const handleAdminUpdateUser = async (userId: string, patch: Partial<User>) => {
    await apiRequest(`/api/admin/users/${userId}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    showToast('تم تحديث صلاحيات المستخدم');
  };

  const handleAdminDeleteUser = async (userId: string) => {
    await apiRequest(`/api/admin/users/${userId}`, { method: 'DELETE' });
    setUsers((prev) => prev.filter((u) => u.id !== userId));
    if (profileUserId === userId) {
      setProfileUserId(me?.id || null);
      setActiveTab('admin');
    }
    showToast('تم حذف الحساب نهائياً');
  };

  const handleDeletePost = async (postId: string) => {
    try {
      await apiRequest(`/api/posts/${postId}`, { method: 'DELETE' });
      setPosts((prev) => prev.filter((p) => p.id !== postId));
      showToast('تم حذف المحتوى');
    } catch (err) {
      if (err instanceof Error && err.message.includes('المنشور غير موجود')) {
        setPosts((prev) => prev.filter((p) => p.id !== postId));
      } else {
        showToast(err instanceof Error ? err.message : 'تعذر حذف المحتوى.');
      }
    }
  };

  const handleDeleteStory = async (storyId: string) => {
    try {
      await apiRequest(`/api/stories/${storyId}`, { method: 'DELETE' });
      setStories((prev) => prev.filter((s) => s.id !== storyId));
      showToast('تم حذف القصة');
    } catch (err) {
      if (err instanceof Error && err.message.includes('غير موجود')) {
        setStories((prev) => prev.filter((s) => s.id !== storyId));
      } else {
        showToast(err instanceof Error ? err.message : 'تعذر حذف القصة.');
      }
    }
  };

  const handleDeleteConversation = async (convId: string) => {
    try {
      await apiRequest(`/api/admin/conversations/${convId}`, { method: 'DELETE' });
      setConversations((prev) => prev.filter((c) => c.id !== convId));
      showToast('تم حذف المحادثة/القروب');
    } catch (err) {
      if (err instanceof Error && err.message.includes('غير موجود')) {
        setConversations((prev) => prev.filter((c) => c.id !== convId));
      } else {
        showToast(err instanceof Error ? err.message : 'تعذر حذف المحادثة.');
      }
    }
  };

  if (!token || !me) {
    return (
      <AuthScreen
        darkMode={darkMode}
        onToggleDark={() => setDarkMode((d) => !d)}
        onAuthenticated={handleAuthenticated}
      />
    );
  }

  const unreadTotal = messages.filter(
    (m) => m.senderId !== me.id && !m.readBy.includes(me.id)
  ).length;

  const viewedProfileUser = users.find((u) => u.id === (profileUserId || me.id)) || me;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 pb-20 md:pb-0">
      {/* Three-Zone Top Bar */}
      <header className="sticky top-0 z-30 bg-white/90 dark:bg-zinc-900/90 backdrop-blur-md border-b border-slate-200 dark:border-zinc-800">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('feed')}
            className="flex items-center gap-2.5 shrink-0"
          >
            <img
              src="/pwa-512x512.png"
              alt="inwhatgrap"
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-xl object-cover"
            />
            <span className="text-lg font-bold tracking-tight font-['Plus_Jakarta_Sans'] whitespace-nowrap">
              inwhatgrap
            </span>
          </button>

          {/* Zone 2: Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-3.5 lg:gap-4 text-sm font-medium overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => setActiveTab('feed')}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                activeTab === 'feed'
                  ? 'border-emerald-600 text-slate-900 dark:text-white font-semibold'
                  : 'border-transparent text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              الرئيسية
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('reels')}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                activeTab === 'reels'
                  ? 'border-rose-500 text-slate-900 dark:text-white font-semibold'
                  : 'border-transparent text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              الريلز
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('chats')}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors flex items-center gap-1.5 ${
                activeTab === 'chats'
                  ? 'border-emerald-600 text-slate-900 dark:text-white font-semibold'
                  : 'border-transparent text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <span>الدردشة</span>
              {unreadTotal > 0 && (
                <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-emerald-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {unreadTotal}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('studio')}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors flex items-center gap-1 ${
                activeTab === 'studio'
                  ? 'border-indigo-500 text-slate-900 dark:text-white font-semibold'
                  : 'border-transparent text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Palette className="w-4 h-4 text-indigo-500" />
              <span>التصاميم</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('challenges')}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors flex items-center gap-1 ${
                activeTab === 'challenges'
                  ? 'border-amber-500 text-slate-900 dark:text-white font-semibold'
                  : 'border-transparent text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Trophy className="w-4 h-4 text-amber-500" />
              <span>التحديات</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('games')}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors flex items-center gap-1 ${
                activeTab === 'games'
                  ? 'border-emerald-600 text-slate-900 dark:text-white font-semibold'
                  : 'border-transparent text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Gamepad2 className="w-4 h-4 text-emerald-600" />
              <span>الألعاب</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('oman-news')}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors flex items-center gap-1 ${
                activeTab === 'oman-news'
                  ? 'border-rose-600 text-slate-900 dark:text-white font-semibold'
                  : 'border-transparent text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Newspaper className="w-4 h-4 text-rose-600" />
              <span>أخبار عُمان</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('grap-ai')}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors flex items-center gap-1 ${
                activeTab === 'grap-ai'
                  ? 'border-emerald-600 text-slate-900 dark:text-white font-semibold'
                  : 'border-transparent text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Bot className="w-4 h-4 text-emerald-600" />
              <span>Grap AI</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setProfileUserId(me.id);
                setActiveTab('profile');
              }}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                activeTab === 'profile'
                  ? 'border-emerald-600 text-slate-900 dark:text-white font-semibold'
                  : 'border-transparent text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              حسابي
            </button>
            {me.role === 'admin' && (
              <button
                type="button"
                onClick={() => setActiveTab('admin')}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors flex items-center gap-1 ${
                  activeTab === 'admin'
                    ? 'border-rose-600 text-rose-600 dark:text-rose-400 font-semibold'
                    : 'border-transparent text-rose-600/80 dark:text-rose-400/80 hover:text-rose-600'
                }`}
              >
                <Shield className="w-4 h-4" />
                <span>إدارة التطبيق</span>
              </button>
            )}
          </nav>

          {/* Zone 3: Primary Action + Compact Account Controls */}
          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton />
            {notifPermission !== 'unsupported' && (
              <button
                type="button"
                onClick={requestNotifications}
                className={`min-h-[38px] px-2.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition ${
                  notifPermission === 'granted'
                    ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                    : 'border-slate-200 dark:border-zinc-700 text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800'
                }`}
                title={
                  notifPermission === 'granted'
                    ? 'إشعارات الرسائل والمكالمات مفعّلة'
                    : 'تفعيل إشعارات الرسائل والمكالمات'
                }
                aria-label="تفعيل الإشعارات"
              >
                {notifPermission === 'granted' ? (
                  <BellRing className="w-4 h-4" />
                ) : (
                  <>
                    <Bell className="w-4 h-4" />
                    <span className="hidden sm:inline">الإشعارات</span>
                  </>
                )}
              </button>
            )}
            <button
              type="button"
              onClick={() => setCreateKind('post')}
              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition"
            >
              <PlusSquare className="w-4 h-4" />
              <span className="hidden sm:inline">إنشاء</span>
            </button>
            <button
              type="button"
              onClick={() => setDarkMode((d) => !d)}
              className="min-h-[38px] min-w-[38px] rounded-xl border border-slate-200 dark:border-zinc-700 flex items-center justify-center text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800"
              aria-label="تبديل المظهر"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="min-h-[38px] min-w-[38px] rounded-xl border border-slate-200 dark:border-zinc-700 flex items-center justify-center text-slate-600 dark:text-zinc-300 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
              title="تسجيل الخروج"
              aria-label="تسجيل الخروج"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main>
        {activeTab === 'feed' && (
          <FeedView
            me={me}
            users={users}
            posts={posts}
            stories={stories}
            conversations={conversations}
            onlineUserIds={onlineUserIds}
            onCreatePost={() => setCreateKind('post')}
            onCreateStory={() => setCreateKind('story')}
            onOpenStoryGroup={(uid) => setStoryAuthorId(uid)}
            onOpenProfile={(uid) => {
              setProfileUserId(uid);
              setActiveTab('profile');
            }}
            onStartDirectChat={handleStartDirectChat}
            onOpenConversation={(convId) => {
              setActiveConversationId(convId);
              setActiveTab('chats');
            }}
            onStartDirectCall={handleStartDirectCall}
            onSharePost={(post) => setSharePost(post)}
            onPostUpdated={(updated) =>
              setPosts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)))
            }
            onPostDeleted={(postId) =>
              setPosts((prev) => prev.filter((p) => p.id !== postId))
            }
            onSavedUpdated={(savedPosts) =>
              setMe((curr) => (curr ? { ...curr, savedPosts } : curr))
            }
            onToggleFollow={handleToggleFollow}
            onReportUser={setReportTarget}
            onNotify={showToast}
          />
        )}

        {activeTab === 'reels' && (
          <ReelsView
            me={me}
            users={users}
            posts={posts}
            onCreateReel={() => setCreateKind('reel')}
            onOpenProfile={(uid) => {
              setProfileUserId(uid);
              setActiveTab('profile');
            }}
            onStartDirectChat={handleStartDirectChat}
            onSharePost={(post) => setSharePost(post)}
            onPostUpdated={(updated) =>
              setPosts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)))
            }
            onPostDeleted={(postId) =>
              setPosts((prev) => prev.filter((p) => p.id !== postId))
            }
            onNotify={showToast}
          />
        )}

        {activeTab === 'chats' && (
          <ChatsWorkspace
            me={me}
            users={users}
            posts={posts}
            conversations={conversations}
            messages={messages}
            calls={calls}
            streaks={streaks}
            activeConversationId={activeConversationId}
            onlineUserIds={onlineUserIds}
            typingMap={typingMap}
            onSelectConversation={setActiveConversationId}
            onStartCall={handleStartCall}
            onSendTyping={handleSendTyping}
            onOpenProfile={(uid) => {
              setProfileUserId(uid);
              setActiveTab('profile');
            }}
            onOpenPostView={(post) => {
              setActiveTab(post.kind === 'reel' ? 'reels' : 'feed');
            }}
            onConversationCreated={(conv) =>
              setConversations((prev) =>
                prev.some((c) => c.id === conv.id) ? prev : [conv, ...prev]
              )
            }
            onConversationUpdated={(conv) =>
              setConversations((prev) => prev.map((c) => (c.id === conv.id ? conv : c)))
            }
            onConversationDeleted={(convId) =>
              setConversations((prev) => prev.filter((c) => c.id !== convId))
            }
            onMessageCreated={(msg) =>
              setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]))
            }
            onMessageDeleted={(msgId) =>
              setMessages((prev) => prev.filter((m) => m.id !== msgId))
            }
            onStreakUpdated={(updatedStreak) => {
              setStreaks((prev) => {
                const exists = prev.some((s) => s.id === updatedStreak.id);
                return exists
                  ? prev.map((s) => (s.id === updatedStreak.id ? updatedStreak : s))
                  : [...prev, updatedStreak];
              });
              showToast(`تم تسجيل سناب اليوم · ستريك: ${updatedStreak.count}`);
            }}
            onMeSnapUpdated={(snapCount) => {
              setMe((curr) => (curr ? { ...curr, snapCount } : curr));
              setUsers((prev) =>
                prev.map((u) => (u.id === me.id ? { ...u, snapCount } : u))
              );
            }}
            onReportUser={setReportTarget}
          />
        )}

        {activeTab === 'studio' && (
          <DesignStudioView
            onPublishedPost={(post, snapCount) => {
              setPosts((prev) => (prev.some((p) => p.id === post.id) ? prev : [post, ...prev]));
              if (typeof snapCount === 'number') {
                setMe((curr) => (curr ? { ...curr, snapCount } : curr));
                setUsers((prev) =>
                  prev.map((u) => (u.id === me.id ? { ...u, snapCount } : u))
                );
              }
              setActiveTab(post.kind === 'reel' ? 'reels' : 'feed');
              showToast(post.kind === 'reel' ? 'تم نشر تصميمك في الريلز' : 'تم نشر تصميمك في الرئيسية');
            }}
            onPublishedStory={(story, snapCount) => {
              setStories((prev) =>
                prev.some((s) => s.id === story.id) ? prev : [story, ...prev]
              );
              if (typeof snapCount === 'number') {
                setMe((curr) => (curr ? { ...curr, snapCount } : curr));
                setUsers((prev) =>
                  prev.map((u) => (u.id === me.id ? { ...u, snapCount } : u))
                );
              }
              setActiveTab('feed');
              showToast('تم نشر تصميمك كقصة لمدة 24 ساعة');
            }}
            onNotify={showToast}
          />
        )}

        {activeTab === 'challenges' && (
          <ChallengesView
            me={me}
            users={users}
            challenges={challenges}
            onChallengeCreated={(ch) =>
              setChallenges((prev) => (prev.some((c) => c.id === ch.id) ? prev : [ch, ...prev]))
            }
            onChallengeUpdated={(ch) =>
              setChallenges((prev) =>
                prev.some((c) => c.id === ch.id)
                  ? prev.map((c) => (c.id === ch.id ? ch : c))
                  : [ch, ...prev]
              )
            }
            onChallengeDeleted={(cid) =>
              setChallenges((prev) => prev.filter((c) => c.id !== cid))
            }
            onOpenProfile={(uid) => {
              setProfileUserId(uid);
              setActiveTab('profile');
            }}
            onMeSnapUpdated={(snapCount) => {
              setMe((curr) => (curr ? { ...curr, snapCount } : curr));
              setUsers((prev) =>
                prev.map((u) => (u.id === me.id ? { ...u, snapCount } : u))
              );
            }}
            onNotify={showToast}
          />
        )}

        {activeTab === 'games' && (
          <GamesView
            me={me}
            users={users}
            gameScores={gameScores}
            chessTournaments={chessTournaments}
            chessChallenges={chessChallenges}
            boardRoomsList={boardRoomsList}
            activeBoardRoom={activeBoardRoom}
            onSetActiveBoardRoom={setActiveBoardRoom}
            onSetBoardRoomsList={setBoardRoomsList}
            onSendBoardWs={(payload) => {
              if (wsRef.current?.readyState === WebSocket.OPEN) {
                wsRef.current.send(JSON.stringify(payload));
              }
            }}
            onRegisterVoiceSignalHandler={(fn) => {
              boardVoiceSignalHandlerRef.current = fn;
            }}
            onGameScoresUpdated={setGameScores}
            onMeSnapUpdated={(snapCount) => {
              setMe((curr) => (curr ? { ...curr, snapCount } : curr));
              setUsers((prev) =>
                prev.map((u) => (u.id === me.id ? { ...u, snapCount } : u))
              );
            }}
            onTournamentCreated={(t) =>
              setChessTournaments((prev) =>
                prev.some((x) => x.id === t.id) ? prev : [t, ...prev]
              )
            }
            onTournamentUpdated={(t) =>
              setChessTournaments((prev) =>
                prev.some((x) => x.id === t.id)
                  ? prev.map((x) => (x.id === t.id ? t : x))
                  : [t, ...prev]
              )
            }
            onTournamentDeleted={(id) =>
              setChessTournaments((prev) => prev.filter((x) => x.id !== id))
            }
            onChallengeCreated={(c) =>
              setChessChallenges((prev) =>
                prev.some((x) => x.id === c.id) ? prev : [c, ...prev]
              )
            }
            onChallengeUpdated={(c) =>
              setChessChallenges((prev) =>
                prev.some((x) => x.id === c.id)
                  ? prev.map((x) => (x.id === c.id ? c : x))
                  : [c, ...prev]
              )
            }
            onChallengeDeleted={(id) =>
              setChessChallenges((prev) => prev.filter((x) => x.id !== id))
            }
            onSharedVictoryPost={(post) => {
              setPosts((prev) => (prev.some((p) => p.id === post.id) ? prev : [post, ...prev]));
              setActiveTab('feed');
              showToast('تمت مشاركة انتصارك في الرئيسية');
            }}
            onOpenProfile={(uid) => {
              setProfileUserId(uid);
              setActiveTab('profile');
            }}
            onNotify={showToast}
          />
        )}

        {activeTab === 'oman-news' && (
          <OmanNewsView
            me={me}
            bulletins={omanNewsBulletins}
            onBulletinCreated={(b) =>
              setOmanNewsBulletins((prev) =>
                prev.some((x) => x.id === b.id) ? prev : [b, ...prev]
              )
            }
            onBulletinDeleted={(id) =>
              setOmanNewsBulletins((prev) => prev.filter((x) => x.id !== id))
            }
            onSharedNewsPost={(post) => {
              setPosts((prev) => (prev.some((p) => p.id === post.id) ? prev : [post, ...prev]));
              setActiveTab('feed');
              showToast('تمت مشاركة الخبر في الرئيسية');
            }}
            onNotify={showToast}
          />
        )}

        {activeTab === 'grap-ai' && (
          <GrapAiView
            onNavigateTab={(tab) => {
              if (tab === 'profile') setProfileUserId(me.id);
              setActiveTab(tab);
            }}
          />
        )}

        {activeTab === 'profile' && (
          <ProfileView
            me={me}
            profileUser={viewedProfileUser}
            posts={posts}
            streaks={streaks}
            onlineUserIds={onlineUserIds}
            gameScore={gameScores.find((g) => g.userId === viewedProfileUser.id)}
            onUpdatedMe={(updated) => {
              setMe(updated);
              setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
            }}
            onToggleFollow={handleToggleFollow}
            onStartDirectChat={handleStartDirectChat}
            onStartDirectCall={handleStartDirectCall}
            onDeletePost={handleDeletePost}
            onAdminUpdateUser={handleAdminUpdateUser}
            onAdminDeleteUser={handleAdminDeleteUser}
            onReportUser={setReportTarget}
          />
        )}

        {activeTab === 'admin' && me.role === 'admin' && (
          <AdminPanelView
            me={me}
            users={users}
            posts={posts}
            stories={stories}
            conversations={conversations}
            streaks={streaks}
            reports={reports}
            onAdminUpdateUser={handleAdminUpdateUser}
            onAdminDeleteUser={handleAdminDeleteUser}
            onDeletePost={handleDeletePost}
            onDeleteStory={handleDeleteStory}
            onDeleteConversation={handleDeleteConversation}
            onStreakUpdated={(updatedStreak) =>
              setStreaks((prev) => {
                const exists = prev.some((s) => s.id === updatedStreak.id);
                return exists
                  ? prev.map((s) => (s.id === updatedStreak.id ? updatedStreak : s))
                  : [...prev, updatedStreak];
              })
            }
            onUserUpdated={(updated) => {
              setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
              setMe((curr) => (curr && curr.id === updated.id ? { ...curr, ...updated } : curr));
            }}
            onReportUpdated={(rep) =>
              setReports((prev) =>
                prev.some((r) => r.id === rep.id)
                  ? prev.map((r) => (r.id === rep.id ? rep : r))
                  : [rep, ...prev]
              )
            }
            onOpenProfile={(uid) => {
              setProfileUserId(uid);
              setActiveTab('profile');
            }}
            onOpenConversation={(convId) => {
              setActiveConversationId(convId);
              setActiveTab('chats');
            }}
            onRestoredBackup={async () => {
              await loadBootstrap();
              showToast('تمت استعادة النسخة الاحتياطية بنجاح');
            }}
          />
        )}
      </main>

      {/* Mobile "More" Drawer Sheet */}
      {showMobileMore && (
        <div
          className="md:hidden fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-end"
          onClick={() => setShowMobileMore(false)}
        >
          <div
            className="w-full bg-white dark:bg-zinc-900 border-t border-slate-200 dark:border-zinc-800 rounded-t-3xl p-4 pb-8 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-1">
              <span className="text-sm font-bold text-slate-900 dark:text-white">
                المزيد من أقسام التطبيق
              </span>
              <button
                type="button"
                onClick={() => setShowMobileMore(false)}
                className="w-8 h-8 rounded-full border border-slate-200 dark:border-zinc-700 flex items-center justify-center text-slate-500"
                aria-label="إغلاق القائمة"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('grap-ai');
                  setShowMobileMore(false);
                }}
                className={`p-3 rounded-2xl border text-right flex items-center gap-2.5 transition ${
                  activeTab === 'grap-ai'
                    ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300'
                    : 'border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950/40'
                }`}
              >
                <Bot className="w-5 h-5 text-emerald-600 shrink-0" />
                <div>
                  <p className="text-xs font-bold">Grap AI</p>
                  <p className="text-[11px] text-slate-500 dark:text-zinc-400">مساعد ومقارنة</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab('challenges');
                  setShowMobileMore(false);
                }}
                className={`p-3 rounded-2xl border text-right flex items-center gap-2.5 transition ${
                  activeTab === 'challenges'
                    ? 'border-amber-500 bg-amber-50/70 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300'
                    : 'border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950/40'
                }`}
              >
                <Trophy className="w-5 h-5 text-amber-500 shrink-0" />
                <div>
                  <p className="text-xs font-bold">التحديات</p>
                  <p className="text-[11px] text-slate-500 dark:text-zinc-400">شارك واربح</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab('games');
                  setShowMobileMore(false);
                }}
                className={`p-3 rounded-2xl border text-right flex items-center gap-2.5 transition ${
                  activeTab === 'games'
                    ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300'
                    : 'border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950/40'
                }`}
              >
                <Gamepad2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <div>
                  <p className="text-xs font-bold">الألعاب</p>
                  <p className="text-[11px] text-slate-500 dark:text-zinc-400">شطرنج · مسابقات وتحديات</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab('oman-news');
                  setShowMobileMore(false);
                }}
                className={`p-3 rounded-2xl border text-right flex items-center gap-2.5 transition ${
                  activeTab === 'oman-news'
                    ? 'border-rose-500 bg-rose-50/70 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300'
                    : 'border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950/40'
                }`}
              >
                <Newspaper className="w-5 h-5 text-rose-600 shrink-0" />
                <div>
                  <p className="text-xs font-bold">أخبار عُمان</p>
                  <p className="text-[11px] text-slate-500 dark:text-zinc-400">إجازات واقتصاد</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setProfileUserId(me.id);
                  setActiveTab('profile');
                  setShowMobileMore(false);
                }}
                className={`p-3 rounded-2xl border text-right flex items-center gap-2.5 transition ${
                  activeTab === 'profile'
                    ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300'
                    : 'border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950/40'
                }`}
              >
                {me.avatarUrl ? (
                  <Avatar src={me.avatarUrl} name={me.fullName} size="xs" />
                ) : (
                  <UserIcon className="w-5 h-5 text-slate-600 dark:text-zinc-300 shrink-0" />
                )}
                <div>
                  <p className="text-xs font-bold">حسابي</p>
                  <p className="text-[11px] text-slate-500 dark:text-zinc-400">الملف والنسخة</p>
                </div>
              </button>

              {me.role === 'admin' && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('admin');
                    setShowMobileMore(false);
                  }}
                  className={`col-span-2 p-3 rounded-2xl border text-right flex items-center gap-2.5 transition ${
                    activeTab === 'admin'
                      ? 'border-rose-500 bg-rose-50/70 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300'
                      : 'border-rose-200/70 dark:border-rose-900/40 bg-rose-50/40 dark:bg-rose-950/15'
                  }`}
                >
                  <Shield className="w-5 h-5 text-rose-600 shrink-0" />
                  <div>
                    <p className="text-xs font-bold text-rose-700 dark:text-rose-300">إدارة التطبيق</p>
                    <p className="text-[11px] text-slate-500 dark:text-zinc-400">لوحة المدير والتحكم الكامل</p>
                  </div>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Mobile Bottom Tab Bar (Thumb Zone) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md border-t border-slate-200 dark:border-zinc-800 flex items-center justify-around px-1">
        <button
          type="button"
          onClick={() => {
            setShowMobileMore(false);
            setActiveTab('feed');
          }}
          className={`min-h-[44px] min-w-[48px] flex flex-col items-center justify-center gap-0.5 ${
            activeTab === 'feed' ? 'text-emerald-600' : 'text-slate-500 dark:text-zinc-400'
          }`}
        >
          <Home className="w-5 h-5" />
          <span className="text-[10px] font-medium">الرئيسية</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setShowMobileMore(false);
            setActiveTab('reels');
          }}
          className={`min-h-[44px] min-w-[48px] flex flex-col items-center justify-center gap-0.5 ${
            activeTab === 'reels' ? 'text-rose-600' : 'text-slate-500 dark:text-zinc-400'
          }`}
        >
          <Film className="w-5 h-5" />
          <span className="text-[10px] font-medium">الريلز</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setShowMobileMore(false);
            setActiveTab('chats');
          }}
          className={`relative min-h-[44px] min-w-[48px] flex flex-col items-center justify-center gap-0.5 ${
            activeTab === 'chats' ? 'text-emerald-600' : 'text-slate-500 dark:text-zinc-400'
          }`}
        >
          <MessageCircle className="w-5 h-5" />
          <span className="text-[10px] font-medium">الدردشة</span>
          {unreadTotal > 0 && (
            <span className="absolute top-1 left-0 min-w-[16px] h-4 px-1 rounded-full bg-emerald-600 text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
              {unreadTotal}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => {
            setShowMobileMore(false);
            setActiveTab('studio');
          }}
          className={`min-h-[44px] min-w-[48px] flex flex-col items-center justify-center gap-0.5 ${
            activeTab === 'studio' ? 'text-indigo-600' : 'text-slate-500 dark:text-zinc-400'
          }`}
        >
          <Palette className="w-5 h-5" />
          <span className="text-[10px] font-medium">التصاميم</span>
        </button>

        <button
          type="button"
          onClick={() => setShowMobileMore((v) => !v)}
          className={`min-h-[44px] min-w-[48px] flex flex-col items-center justify-center gap-0.5 ${
            showMobileMore ||
            ['oman-news', 'games', 'challenges', 'grap-ai', 'profile', 'admin'].includes(
              activeTab
            )
              ? 'text-emerald-600'
              : 'text-slate-500 dark:text-zinc-400'
          }`}
        >
          <Menu className="w-5 h-5" />
          <span className="text-[10px] font-medium">المزيد</span>
        </button>
      </nav>

      {/* Modals & Real-Time Overlays */}
      {createKind && (
        <CreateModal
          initialKind={createKind}
          onClose={() => setCreateKind(null)}
          onCreatedPost={(post, snapCount) => {
            setPosts((prev) => (prev.some((p) => p.id === post.id) ? prev : [post, ...prev]));
            if (typeof snapCount === 'number') {
              setMe((curr) => (curr ? { ...curr, snapCount } : curr));
              setUsers((prev) =>
                prev.map((u) => (u.id === me.id ? { ...u, snapCount } : u))
              );
            }
            setActiveTab(post.kind === 'reel' ? 'reels' : 'feed');
            showToast(post.kind === 'reel' ? 'تم نشر الريلز بنجاح' : 'تم نشر المنشور بنجاح');
          }}
          onCreatedStory={(story, snapCount) => {
            setStories((prev) =>
              prev.some((s) => s.id === story.id) ? prev : [story, ...prev]
            );
            if (typeof snapCount === 'number') {
              setMe((curr) => (curr ? { ...curr, snapCount } : curr));
              setUsers((prev) =>
                prev.map((u) => (u.id === me.id ? { ...u, snapCount } : u))
              );
            }
            showToast('تمت إضافة قصتك لمدة 24 ساعة');
          }}
        />
      )}

      <StoryViewerModal
        me={me}
        users={users}
        stories={stories}
        initialAuthorId={storyAuthorId}
        onClose={() => setStoryAuthorId(null)}
        onViewStory={(storyId) => {
          apiRequest(`/api/stories/${storyId}/view`, { method: 'POST' }).catch(() => {});
        }}
        onDeleteStory={handleDeleteStory}
        onReplyToAuthor={handleReplyToStoryAuthor}
      />

      <ShareToChatModal
        me={me}
        users={users}
        conversations={conversations}
        post={sharePost}
        onClose={() => setSharePost(null)}
        onSent={(convId) => {
          setSharePost(null);
          setActiveConversationId(convId);
          setActiveTab('chats');
          showToast('تمت المشاركة في الدردشة');
        }}
      />

      {reportTarget && (
        <ReportBlockModal
          key={`${reportTarget.user.id}_${reportTarget.contextType}_${reportTarget.contextId || ''}`}
          target={reportTarget}
          onClose={() => setReportTarget(null)}
          onSubmitted={(res) => {
            if (Array.isArray(res.blockedUsers)) {
              setMe((curr) => (curr ? { ...curr, blockedUsers: res.blockedUsers } : curr));
            }
            if (res.adminConversation) {
              const conv = res.adminConversation;
              setConversations((prev) =>
                prev.some((c) => c.id === conv.id)
                  ? prev.map((c) => (c.id === conv.id ? conv : c))
                  : [conv, ...prev]
              );
            }
            if (res.adminMessage) {
              const msg = res.adminMessage;
              setMessages((prev) =>
                prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]
              );
            }
            setReports((prev) =>
              prev.some((r) => r.id === res.report.id) ? prev : [res.report, ...prev]
            );
            showToast(
              res.report.kind === 'block'
                ? 'تم إرسال طلب الحظر والسبب للمدير'
                : 'تم إرسال البلاغ والسبب للمدير'
            );
          }}
        />
      )}

      <CallOverlay
        me={me}
        users={users}
        conversations={conversations}
        activeCall={activeCall}
        incomingCall={incomingCall}
        wsRef={wsRef}
        onAcceptIncoming={handleAcceptIncomingCall}
        onRejectIncoming={handleRejectIncomingCall}
        onHangupActive={handleHangupActiveCall}
      />

      {toast && (
        <div className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-xs font-semibold shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}
