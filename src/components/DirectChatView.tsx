import React, { useState } from 'react';
import { AthleteProfile, ChatConversation } from '../types/robur';
import { BjjBeltVisual } from './BjjBeltVisual';
import { AthleteAvatar } from './AthleteAvatar';
import { ArrowLeft, MessageSquare, Search, Send, UserPlus } from 'lucide-react';

interface DirectChatViewProps {
  conversations: ChatConversation[];
  activeConversationId: string;
  currentAthlete: AthleteProfile;
  onSelectConversation: (conversationId: string) => void;
  onSendMessage: (conversationId: string, text: string) => Promise<void>;
  onAddOrSwitchAccount?: () => void;
}

const QUICK_CHAT_PHRASES = [
  'Oss! 🥋',
  'Glória e Brio!',
  'Confirmado no treino das 19h!',
  'Valeu pelo rola de hoje, irmão!',
];

export const DirectChatView: React.FC<DirectChatViewProps> = ({
  conversations,
  activeConversationId,
  currentAthlete,
  onSelectConversation,
  onSendMessage,
  onAddOrSwitchAccount,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [messageInput, setMessageInput] = useState('');
  const [sending,setSending]=useState(false);
  const [sendError,setSendError]=useState('');
  const [mobileShowThread, setMobileShowThread] = useState(true);

  const filteredConversations = conversations.filter(
    (c) =>
      c.participant.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.participant.handle.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.participant.unit.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const activeConversation =
    conversations.find((c) => c.id === activeConversationId) || conversations[0];

  const send=async(id:string,text:string)=>{if(sending)return;setSending(true);setSendError('');try{await onSendMessage(id,text);setMessageInput('')}catch{setSendError('Mensagem não enviada. Tente novamente.')}finally{setSending(false)}};
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageInput.trim() || !activeConversation) return;
    void send(activeConversation.id,messageInput.trim());
  };

  if (conversations.length === 0) {
    return (
      <div className="rounded-lg bg-[#141414] border border-white/20 p-8 text-center space-y-4 shadow-xl">
        <div className="mx-auto h-14 w-14 rounded-full bg-[#238852]/20 border border-[#238852] flex items-center justify-center">
          <MessageSquare className="h-7 w-7 text-[#238852]" />
        </div>
        <div className="space-y-1.5 max-w-md mx-auto">
          <h2 className="text-base font-bold text-white">
            Direct exclusivo para contas reais cadastradas
          </h2>
          <p className="text-xs text-neutral-300 leading-relaxed">
            Não existem contas aleatórias ou bots no Direct da Robur Jiu Jitsu.
            Quando outros atletas reais se cadastrarem neste dispositivo, as
            conversas privadas aparecerão automaticamente aqui!
          </p>
        </div>
        {onAddOrSwitchAccount && (
          <button
            type="button"
            onClick={onAddOrSwitchAccount}
            className="robur-btn-glow inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#238852] hover:bg-[#165B36] text-xs font-bold text-white transition-all cursor-pointer"
          >
            <UserPlus className="h-4 w-4" />
            <span>+ Cadastrar Outro Atleta Real para Conversar no Direct</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-lg bg-[#141414] border border-white/20 overflow-hidden shadow-xl grid grid-cols-1 lg:grid-cols-12 min-h-[600px]">
      {/* Left Column: Conversations List */}
      <div
        className={`lg:col-span-5 border-b lg:border-b-0 lg:border-r border-white/15 flex flex-col bg-[#141414] ${
          mobileShowThread ? 'hidden lg:flex' : 'flex'
        }`}
      >
        <div className="p-4 border-b border-white/10 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-white">
                Direct · Contas Reais Robur
              </h2>
              <p className="text-xs text-neutral-400">
                Mensagens privadas entre atletas cadastrados
              </p>
            </div>
            <span className="text-xs font-semibold text-[#238852] tabular-nums whitespace-nowrap shrink-0">
              {conversations.length}{' '}
              {conversations.length === 1 ? 'atleta' : 'atletas'}
            </span>
          </div>

          <div className="relative">
            <Search className="h-4 w-4 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Procurar atleta cadastrado..."
              aria-label="Procurar conversa no Direct"
              className="w-full rounded-md bg-[#0B0B0B] border border-white/15 pl-9 pr-3 py-2 text-xs text-white placeholder:text-neutral-500 focus:border-[#238852] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-white/10">
          {filteredConversations.map((conv) => {
            const isSelected = conv.id === activeConversation?.id;
            const lastMsg = conv.messages[conv.messages.length - 1];

            return (
              <button
                key={conv.id}
                type="button"
                onClick={() => {
                  onSelectConversation(conv.id);
                  setMobileShowThread(true);
                }}
                className={`w-full p-3.5 flex items-start gap-3 text-left transition-colors cursor-pointer ${
                  isSelected ? 'bg-[#238852]/15' : 'hover:bg-white/5'
                }`}
              >
                {/* Avatar with Online Indicator Dot */}
                <div className="relative shrink-0">
                  <div
                    className={`rounded-full p-[1px] ${
                      conv.participant.isOnline
                        ? 'robur-avatar-online-glow border-2 border-[#238852]'
                        : 'border border-white/20'
                    }`}
                  >
                    <AthleteAvatar
                      src={conv.participant.avatar}
                      name={conv.participant.name}
                      handle={conv.participant.handle}
                      sizeClass="h-11 w-11"
                    />
                  </div>
                  {conv.participant.isOnline && (
                    <span
                      title="Online agora"
                      className="robur-dot-online-glow absolute bottom-0 right-0 h-3 w-3 rounded-full ring-2 ring-[#141414]"
                    />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-white truncate">
                      @{conv.participant.handle}
                    </p>
                    <span className="text-[11px] text-neutral-400 shrink-0">
                      {conv.lastActivity}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 mt-0.5">
                    <BjjBeltVisual
                      belt={conv.participant.belt}
                      stripes={conv.participant.stripes}
                      size="xs"
                      showTextLabel={false}
                    />
                    <span className="text-[11px] text-neutral-400 truncate">
                      {conv.participant.unit}
                    </span>
                  </div>

                  {lastMsg ? (
                    <p
                      className={`text-xs mt-1 truncate ${
                        conv.unreadCount > 0
                          ? 'font-semibold text-white'
                          : 'text-neutral-400'
                      }`}
                    >
                      {lastMsg.senderId === currentAthlete.id ? 'Tu: ' : ''}
                      {lastMsg.text}
                    </p>
                  ) : (
                    <p className="text-[11px] text-[#238852] mt-1">
                      Enviar primeira mensagem · Oss!
                    </p>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right Column: Active Chat Thread */}
      {activeConversation ? (
        <div
          className={`lg:col-span-7 flex flex-col bg-[#0B0B0B] ${
            mobileShowThread ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {/* Thread Header */}
          <div className="px-4 py-3.5 bg-[#141414] border-b border-white/15 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileShowThread(false)}
                aria-label="Voltar à lista de conversas"
                className="lg:hidden min-h-[38px] min-w-[38px] flex items-center justify-center rounded-md border border-white/15 text-neutral-300 hover:text-white cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>

              <div className="relative shrink-0">
                <div
                  className={`rounded-full p-[1px] ${
                    activeConversation.participant.isOnline
                      ? 'robur-avatar-online-glow border-2 border-[#238852]'
                      : 'border border-white/25'
                  }`}
                >
                  <AthleteAvatar
                    src={activeConversation.participant.avatar}
                    name={activeConversation.participant.name}
                    handle={activeConversation.participant.handle}
                    sizeClass="h-10 w-10"
                  />
                </div>
                {activeConversation.participant.isOnline && (
                  <span className="robur-dot-online-glow absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full ring-2 ring-[#141414]" />
                )}
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold text-white truncate">
                    {activeConversation.participant.name} (@
                    {activeConversation.participant.handle})
                  </h3>
                  <BjjBeltVisual
                    belt={activeConversation.participant.belt}
                    stripes={activeConversation.participant.stripes}
                    size="xs"
                    showTextLabel={true}
                  />
                </div>
                <p className="text-xs text-neutral-400 truncate">
                  Conta Real Cadastrada · {activeConversation.participant.unit}
                </p>
              </div>
            </div>
          </div>

          {/* Messages Stream */}
          <div className="flex-1 p-4 space-y-3 overflow-y-auto max-h-[420px]">
            {activeConversation.messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-2">
                <p className="text-xs font-semibold text-white">
                  Inicia a conversa com @{activeConversation.participant.handle}
                </p>
                <p className="text-[11px] text-neutral-400">
                  As mensagens ficam guardadas para quando mudares para a conta de @
                  {activeConversation.participant.handle}.
                </p>
              </div>
            ) : (
              activeConversation.messages.map((msg) => {
                const isMine = msg.senderId === currentAthlete.id;

                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${
                      isMine ? 'items-end' : 'items-start'
                    }`}
                  >
                    <div
                      className={`max-w-[82%] rounded-lg px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed ${
                        isMine
                          ? 'bg-[#238852] text-white shadow-[0_0_14px_rgba(35,136,82,0.35)]'
                          : 'bg-[#141414] text-neutral-100 border border-white/15'
                      }`}
                    >
                      <p>{msg.text}</p>
                    </div>
                    <span className="text-[10px] text-neutral-500 mt-1 px-1 tabular-nums">
                      {msg.timestamp}
                    </span>
                  </div>
                );
              })
            )}
          </div>

          {/* Quick BJJ Phrases Bar */}
          <div className="px-4 py-2 bg-[#141414]/60 border-t border-white/10 flex items-center gap-2 overflow-x-auto no-scrollbar">
            {QUICK_CHAT_PHRASES.map((phrase) => (
              <button
                key={phrase}
                type="button"
                disabled={sending} onClick={() => void send(activeConversation.id, phrase)}
                className="px-2.5 py-1 rounded bg-[#141414] hover:bg-[#238852]/25 border border-white/15 text-xs font-medium text-neutral-200 hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {phrase}
              </button>
            ))}
          </div>

          {/* Message Input Form */}
          {sendError&&<p role="alert" className="px-4 py-2 text-xs text-rose-300">{sendError}</p>}
          <form
            onSubmit={handleSubmit}
            className="p-3.5 bg-[#141414] border-t border-white/15 flex items-center gap-2"
          >
            <input
              type="text"
              value={messageInput}
              maxLength={2000}
              disabled={sending}
              onChange={(e) => setMessageInput(e.target.value)}
              placeholder={`Enviar mensagem para @${activeConversation.participant.handle}...`}
              aria-label="Escrever mensagem no Direct"
              className="flex-1 rounded-md bg-[#0B0B0B] border border-white/15 px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder:text-neutral-500 focus:border-[#238852] focus:outline-none"
            />
            <button
              type="submit"
              className="robur-btn-glow min-h-[40px] inline-flex items-center gap-1.5 rounded-md bg-[#238852] hover:bg-[#165B36] px-4 py-2.5 text-xs font-semibold text-white transition-all cursor-pointer whitespace-nowrap shrink-0"
            >
              <Send className="h-3.5 w-3.5" />
              <span>{sending?'Enviando…':'Enviar'}</span>
            </button>
          </form>
        </div>
      ) : (
        <div className="lg:col-span-7 flex flex-col items-center justify-center p-8 text-center text-neutral-400">
          <MessageSquare className="h-10 w-10 text-[#238852] mb-2" />
          <p className="text-sm font-medium text-white">
            Selecione um atleta real cadastrado para enviar o seu Oss!
          </p>
        </div>
      )}
    </div>
  );
};
