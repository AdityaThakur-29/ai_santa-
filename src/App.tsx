import React, { useState, useRef, useEffect } from 'react';
import {
  Feather,
  Gift,
  Volume2,
  VolumeX,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  X,
  Send,
  MessageSquare,
  Sparkles,
  PlusCircle,
} from 'lucide-react';
import {
  Santa3DWorld,
  type CameraPreset,
  type ChoreographyPhase,
} from './components/Santa3DWorld.tsx';
import { OutputPreview } from './components/OutputPreview.tsx';
import {
  sendWishRequest,
  clearSessionRequest,
  type ChatThreadItem,
  type OutputArtifact,
} from './services/api.ts';
import { soundEngine } from './services/sound.ts';

const QUICK_WISH_EXAMPLES = [
  {
    label: 'Generate a Festive Image',
    prompt:
      'Generate an image of Santa riding a glowing futuristic sleigh over a snowy mountain village under the northern lights.',
  },
  {
    label: '7-Day Study Plan & Quiz',
    prompt: 'I have an exam in seven days. Make a timetable and quiz me.',
  },
  {
    label: 'Birthday Invitation Card',
    prompt: 'Make a birthday invitation for my college friend on 25 December.',
  },
  {
    label: 'Holiday Social Captions',
    prompt:
      'Write 3 festive Instagram captions for launching our student project on Christmas Eve.',
  },
  {
    label: 'Fix a JavaScript Bug',
    prompt:
      'Debug this JavaScript function that returns NaN:\nfunction sumCart(items) { let total; for (let i=0; i<=items.length; i++) { total += items[i].price; } return total; }',
  },
];

export default function App() {
  const [sessionId, setSessionId] = useState<string>(
    () => `santa_${Math.random().toString(36).slice(2, 10)}`
  );
  const [wishInput, setWishInput] = useState<string>('');
  const [phase, setPhase] = useState<ChoreographyPhase>('writing');
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('auto');

  const [isTableLetterOpen, setIsTableLetterOpen] = useState<boolean>(true);
  const [isGiftModalOpen, setIsGiftModalOpen] = useState<boolean>(false);
  const [isRightChatOpenMobile, setIsRightChatOpenMobile] = useState<boolean>(false);
  const [showQuickExamples, setShowQuickExamples] = useState<boolean>(false);

  const [thread, setThread] = useState<ChatThreadItem[]>([]);
  // Current chat's active artifacts
  const [currentChatArtifacts, setCurrentChatArtifacts] = useState<OutputArtifact[]>([]);
  // Past completed gifts that have flown to sit in a small size around the Christmas Tree!
  const [archivedTreeGifts, setArchivedTreeGifts] = useState<OutputArtifact[]>([]);
  const [activeArtifactId, setActiveArtifactId] = useState<string | undefined>(undefined);
  const [isMuted, setIsMuted] = useState<boolean>(() => soundEngine.isMuted());
  const [statusText, setStatusText] = useState<string>(
    'Write your wish on the table or in the chat → folds into the Santa Sock'
  );

  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const chatInputRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [thread, phase]);

  const handleToggleMute = () => {
    const next = !isMuted;
    setIsMuted(next);
    soundEngine.setMuted(next);
  };

  const handleWishInputChange = (val: string) => {
    setWishInput(val);
    soundEngine.playQuillTick();
  };

  const isBusy =
    phase === 'folding_to_sock' ||
    phase === 'santa_window_peek' ||
    phase === 'gift_flying_to_table' ||
    phase === 'gift_archiving_to_tree';

  /**
   * Clicking "New Chat":
   * If the current chat produced a gift box, the old gift box shrinks and flies over
   * to the base of the Christmas Tree where it stays in a small size (`archivedTreeGifts`),
   * and a fresh chat starts!
   */
  const handleStartNewChat = () => {
    if (isBusy) return;
    soundEngine.stopSleighBells();
    setIsGiftModalOpen(false);
    setShowQuickExamples(false);

    if (sessionId) {
      clearSessionRequest(sessionId).catch(() => {});
    }
    setSessionId(`santa_${Math.random().toString(36).slice(2, 10)}`);
    setThread([]);
    setWishInput('');

    if (currentChatArtifacts.length > 0) {
      // Add the completed gift(s) from this chat to the Christmas tree collection
      const giftToArchive = currentChatArtifacts[currentChatArtifacts.length - 1];
      setArchivedTreeGifts((prev) => {
        if (prev.some((g) => g.id === giftToArchive.id)) return prev;
        return [...prev, giftToArchive];
      });
      setCurrentChatArtifacts([]);

      // Animate the old gift box shrinking and flying from the table to around the Christmas Tree!
      setCameraPreset('auto');
      setPhase('gift_archiving_to_tree');
      soundEngine.playLetterFoldAndFly();
      setStatusText(
        'Moving your previous gift box to the Christmas Tree where it stays in a small size...'
      );

      setTimeout(() => {
        soundEngine.playGiftLandOnTable();
        setPhase('writing');
        setIsTableLetterOpen(true);
        setStatusText(
          'Previous gift placed under the Christmas Tree! Write your new wish on the table or in chat.'
        );
      }, 1050);
    } else {
      setCurrentChatArtifacts([]);
      setPhase('writing');
      setCameraPreset('auto');
      setIsTableLetterOpen(true);
      setStatusText('New chat started — write your wish on the table or in the chat!');
    }
  };

  const isCasualGreetingText = (text: string): boolean => {
    const cleaned = text
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    return (
      cleaned.length < 18 &&
      /^(hi|hey|hay|hello|yo|hola|sup|howdy|good morning|good evening|merry christmas|help)(\s+santa(\s+ai)?)?$/.test(
        cleaned
      )
    );
  };

  const handleSendLetterToSantaSock = async (overridePrompt?: string) => {
    const messageToSend = (overridePrompt ?? wishInput).trim();
    if (!messageToSend || isBusy) {
      return;
    }

    setShowQuickExamples(false);
    setIsGiftModalOpen(false);

    const userMsg: ChatThreadItem = {
      id: `user_${Date.now()}`,
      role: 'user',
      content: messageToSend,
      timestamp: new Date().toISOString(),
    };
    setThread((prev) => [...prev, userMsg]);
    setWishInput('');

    // Fast reply in chat for simple greetings ("hi", "hey santa", "hay santa")
    if (isCasualGreetingText(messageToSend)) {
      try {
        const response = await sendWishRequest({
          sessionId,
          message: messageToSend,
        });
        if (response.sessionId) setSessionId(response.sessionId);
        setThread((prev) => [
          ...prev,
          {
            id: `asst_${Date.now()}`,
            role: 'assistant',
            content: response.message,
            timestamp: new Date().toISOString(),
          },
        ]);
      } catch {
        setThread((prev) => [
          ...prev,
          {
            id: `asst_${Date.now()}`,
            role: 'assistant',
            content:
              'Ho ho ho! Hello there! Tell me what you would like me to make — such as a festive image, a study schedule, a practice quiz, an invitation card, captions, or fixing a code bug.',
            timestamp: new Date().toISOString(),
          },
        ]);
      }
      return;
    }

    // If there was already an opened gift on the table from an earlier turn in the same chat,
    // tuck it under the tree automatically so the table is ready for the new gift!
    if (currentChatArtifacts.length > 0) {
      const lastGift = currentChatArtifacts[currentChatArtifacts.length - 1];
      setArchivedTreeGifts((prev) =>
        prev.some((g) => g.id === lastGift.id) ? prev : [...prev, lastGift]
      );
    }

    setIsTableLetterOpen(false);
    setCameraPreset('auto');

    const apiPromise = sendWishRequest({
      sessionId,
      message: messageToSend,
    });

    // Step 1: Letter folds on the table and flies into the fireplace Santa Sock
    setPhase('folding_to_sock');
    soundEngine.playLetterFoldAndFly();
    setStatusText('Folding your letter into the Santa Sock...');
    await new Promise<void>((resolve) => setTimeout(resolve, 1500));

    // Step 2: Santa Cart arrives at the window, Santa takes the letter, then turns to check his gift bag!
    setPhase('santa_window_peek');
    soundEngine.playSantaHoHoHoAndMusic();
    setStatusText(
      '♪ "Ho! Ho! Ho!" — Santa took your letter and is checking his gift bag...'
    );

    const minWindowPeekPromise = new Promise<void>((resolve) => setTimeout(resolve, 3000));

    try {
      const [response] = await Promise.all([apiPromise, minWindowPeekPromise]);

      if (response.sessionId) {
        setSessionId(response.sessionId);
      }

      const newOutputs = Array.isArray(response.outputs) ? response.outputs : [];
      const assistantMsg: ChatThreadItem = {
        id: `asst_${Date.now()}`,
        role: 'assistant',
        content: response.message,
        timestamp: new Date().toISOString(),
        category: response.category,
        assumptions: response.assumptions,
        outputs: newOutputs,
        execution: response.execution,
        isError: response.execution.status === 'failed',
        originalWish: messageToSend,
      };
      setThread((prev) => [...prev, assistantMsg]);

      if (
        newOutputs.length > 0 &&
        (response.execution.status === 'completed' || response.execution.status === 'partial')
      ) {
        setCurrentChatArtifacts(newOutputs);
        setActiveArtifactId(newOutputs[0].id);

        // Step 3: Gift Box pops up near the Santa Tree
        soundEngine.playGiftLandOnTable();
        setPhase('gift_near_tree');
        setStatusText(
          'Gift box popped up by the Santa Tree! Tap the gift to bring it to your table.'
        );
      } else {
        soundEngine.stopSleighBells();
        setPhase('writing');
        setIsTableLetterOpen(true);
        setStatusText('Santa replied in the chat — add a few more details to craft your gift.');
      }
    } catch (err: any) {
      soundEngine.stopSleighBells();
      setPhase('writing');
      setIsTableLetterOpen(true);

      const errorMsg: ChatThreadItem = {
        id: `err_${Date.now()}`,
        role: 'assistant',
        content:
          err?.message || 'Something went wrong while crafting your wish. Please try again.',
        timestamp: new Date().toISOString(),
        isError: true,
        originalWish: messageToSend,
      };
      setThread((prev) => [...prev, errorMsg]);
      setStatusText('Could not complete that wish — tap Try Again in chat.');
    }
  };

  // Combine archived tree gifts + current chat artifacts so any gift can be viewed in the modal
  const allViewableArtifacts = [
    ...archivedTreeGifts,
    ...currentChatArtifacts.filter((c) => !archivedTreeGifts.some((a) => a.id === c.id)),
  ];

  const handleTapGiftBox = () => {
    if (currentChatArtifacts.length === 0 && allViewableArtifacts.length === 0) return;

    if (phase === 'gift_near_tree') {
      setPhase('gift_flying_to_table');
      soundEngine.playLetterFoldAndFly();
      setStatusText('Bringing your gift from the tree to your table...');

      setTimeout(() => {
        soundEngine.playGiftUnwrapChime();
      }, 550);

      setTimeout(() => {
        setPhase('gift_opened');
        if (currentChatArtifacts[0]) {
          setActiveArtifactId(currentChatArtifacts[0].id);
        }
        setIsGiftModalOpen(true);
        setStatusText('Gift opened on your table!');
      }, 1150);
    } else if (phase === 'gift_opened') {
      soundEngine.playGiftUnwrapChime();
      setIsGiftModalOpen(true);
    }
  };

  const handleArchivedGiftTapped = (artifact: OutputArtifact) => {
    soundEngine.playGiftUnwrapChime();
    setActiveArtifactId(artifact.id);
    setIsGiftModalOpen(true);
    setStatusText(`Viewing past gift under the Christmas Tree: ${artifact.title}`);
  };

  return (
    <div className="w-screen h-screen overflow-hidden bg-[#071026] text-slate-100 flex select-none">
      {/* =====================================================================
          LEFT / MAIN VIEWPORT: 3D CHRISTMAS HOUSE
         ===================================================================== */}
      <div className="relative flex-1 h-full overflow-hidden">
        <Santa3DWorld
          phase={phase}
          wishText={wishInput}
          cameraPreset={cameraPreset}
          archivedGifts={archivedTreeGifts}
          onGiftTapped={handleTapGiftBox}
          onArchivedGiftTapped={handleArchivedGiftTapped}
          onLetterClickedOnDesk={() => {
            setIsGiftModalOpen(false);
            setIsTableLetterOpen(true);
          }}
        />

        {/* Sleek Single-Line Top Bar over the 3D House */}
        <div className="pointer-events-none absolute top-3 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2">
          <div className="pointer-events-auto inline-flex items-center gap-2.5 rounded-xl bg-[#0B1530]/95 border border-white/15 px-3.5 py-2 shadow-lg">
            <span className="w-2 h-2 rounded-full bg-[#F5C451] shrink-0" />
            <span className="text-xs font-medium text-slate-100">{statusText}</span>
          </div>

          <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
            {phase === 'santa_window_peek' && (
              <div className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#DC2626] text-white font-display font-bold text-xs border border-[#F5C451] shadow-xl animate-bounce">
                <span>♪ Ho! Ho! Ho! ♪</span>
              </div>
            )}

            {phase === 'gift_near_tree' && (
              <button
                type="button"
                onClick={handleTapGiftBox}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white font-display font-bold text-xs border border-[#F5C451] shadow-xl cursor-pointer transition-transform hover:scale-105"
              >
                <Gift className="w-4 h-4 text-[#F5C451]" />
                <span>Tap Gift by Tree to Open</span>
              </button>
            )}

            {phase === 'gift_opened' && !isGiftModalOpen && currentChatArtifacts.length > 0 && (
              <button
                type="button"
                onClick={() => setIsGiftModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F5C451] hover:bg-[#eab338] text-[#0B1530] font-semibold text-xs shadow cursor-pointer"
              >
                <Gift className="w-3.5 h-3.5" />
                <span>View Table Gift</span>
              </button>
            )}

            {archivedTreeGifts.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setCameraPreset('tree');
                  setActiveArtifactId(archivedTreeGifts[archivedTreeGifts.length - 1].id);
                  setIsGiftModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#0B1530]/95 hover:bg-[#172854] text-[#F5C451] border border-[#F5C451]/40 text-xs font-medium cursor-pointer"
                title="Click any small gift box around the Christmas Tree to view it"
              >
                <Gift className="w-3.5 h-3.5" />
                <span>
                  {archivedTreeGifts.length} Tree Gift{archivedTreeGifts.length > 1 ? 's' : ''}
                </span>
              </button>
            )}

            <div className="hidden sm:flex items-center gap-0.5 bg-[#0B1530]/95 p-1 rounded-xl border border-white/15">
              {(
                [
                  { id: 'auto', label: 'Auto' },
                  { id: 'desk', label: 'Table' },
                  { id: 'window', label: 'Window' },
                  { id: 'tree', label: 'Tree' },
                  { id: 'room', label: 'Room' },
                ] as { id: CameraPreset; label: string }[]
              ).map((cam) => (
                <button
                  key={cam.id}
                  type="button"
                  onClick={() => setCameraPreset(cam.id)}
                  className={`px-2 py-1 rounded-lg text-[11px] font-medium cursor-pointer transition-colors ${
                    cameraPreset === cam.id
                      ? 'bg-[#172854] text-[#F5C451]'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {cam.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleToggleMute}
              className="p-2 rounded-xl bg-[#0B1530]/95 hover:bg-[#172854] text-slate-200 border border-white/15 cursor-pointer"
              title={isMuted ? 'Unmute Sound' : 'Mute Sound'}
            >
              {isMuted ? (
                <VolumeX className="w-4 h-4 text-slate-400" />
              ) : (
                <Volume2 className="w-4 h-4 text-[#F5C451]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setIsRightChatOpenMobile((prev) => !prev)}
              className="lg:hidden inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#111F42] border border-[#F5C451]/40 text-xs font-semibold text-[#F5C451] cursor-pointer"
            >
              <MessageSquare className="w-4 h-4" />
              <span>Chat</span>
            </button>
          </div>
        </div>

        {/* Compact Letter Pad on the 3D Table (collapsible) */}
        {phase === 'writing' && !isGiftModalOpen && (
          <div className="pointer-events-none absolute inset-x-0 bottom-4 z-20 flex justify-center px-3">
            {isTableLetterOpen ? (
              <div
                className="pointer-events-auto w-full max-w-md rounded-2xl border-2 border-[#B45309] shadow-2xl overflow-hidden"
                style={{
                  background: 'linear-gradient(160deg, #FDF6E2 0%, #F5E3B8 100%)',
                  color: '#1E293B',
                }}
              >
                <div className="px-3.5 py-2 bg-[#7F1D1D] text-[#FEF3C7] flex items-center justify-between gap-2 border-b border-[#F5C451]">
                  <div className="flex items-center gap-1.5">
                    <Feather className="w-3.5 h-3.5 text-[#F5C451]" />
                    <span className="font-display text-xs font-bold">
                      Table Letter to Santa
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsTableLetterOpen(false)}
                    className="text-[11px] text-[#FDE68A] hover:text-white inline-flex items-center gap-0.5 cursor-pointer"
                  >
                    <span>Minimize</span>
                    <ChevronDown className="w-3.5 h-3.5" />
                  </button>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSendLetterToSantaSock();
                  }}
                  className="p-3 space-y-2"
                >
                  <textarea
                    rows={2}
                    value={wishInput}
                    onChange={(e) => handleWishInputChange(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleSendLetterToSantaSock();
                      }
                    }}
                    placeholder="Write your wish on the letter (e.g., generate an image, 7-day study plan, quiz)..."
                    maxLength={2000}
                    className="w-full rounded-xl bg-[#FFFDF7] border border-[#D97706]/50 focus:border-[#991B1B] focus:outline-none p-2.5 text-xs sm:text-sm font-serif text-[#0F172A] placeholder:text-[#78716C] resize-none"
                  />

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-serif italic text-[#78350F]">
                      Prints live onto the 3D table
                    </span>
                    <button
                      type="submit"
                      disabled={!wishInput.trim() || isBusy}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] disabled:opacity-40 text-white font-display font-bold text-xs border border-[#F5C451] shadow cursor-pointer"
                    >
                      <Send className="w-3 h-3 text-[#F5C451]" />
                      <span>Fold &amp; Send to Sock</span>
                    </button>
                  </div>
                </form>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setIsTableLetterOpen(true)}
                className="pointer-events-auto inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0B1530]/95 hover:bg-[#172854] text-[#F5C451] border border-[#F5C451]/40 text-xs font-semibold shadow-lg cursor-pointer"
              >
                <Feather className="w-3.5 h-3.5" />
                <span>Open Table Letter Pad</span>
                <ChevronUp className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}

        {/* CLEAN GIFT OUTPUT MODAL */}
        {isGiftModalOpen && allViewableArtifacts.length > 0 && (
          <div className="absolute inset-0 z-40 flex items-center justify-center p-3 sm:p-6 bg-[#071026]/80">
            <div className="w-full max-w-2xl max-h-[85vh] flex flex-col rounded-2xl bg-[#0B1530] border border-[#F5C451]/60 shadow-2xl overflow-hidden">
              <div className="px-4 py-3 bg-[#111F42] border-b border-white/10 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Gift className="w-4 h-4 text-[#F5C451]" />
                  <h2 className="font-display text-sm font-bold text-white">
                    Your Gift from Santa
                  </h2>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleStartNewChat}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#DC2626] hover:bg-[#B91C1C] text-white border border-[#F5C451]/60 cursor-pointer"
                    title="Move this gift under the Christmas Tree and start a new chat"
                  >
                    <PlusCircle className="w-3.5 h-3.5 text-[#F5C451]" />
                    <span>New Chat (Send Gift to Tree)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsGiftModalOpen(false)}
                    className="p-1.5 rounded-lg bg-[#0B1530] hover:bg-slate-800 text-slate-300 hover:text-white border border-white/10 cursor-pointer"
                    title="Close"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-4">
                <OutputPreview
                  artifacts={
                    currentChatArtifacts.length > 0 ? currentChatArtifacts : allViewableArtifacts
                  }
                  activeArtifactId={activeArtifactId}
                  onSelectArtifact={(id) => setActiveArtifactId(id)}
                  onTriggerFollowUp={(prompt) => {
                    setIsGiftModalOpen(false);
                    handleSendLetterToSantaSock(prompt);
                  }}
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* =====================================================================
          RIGHT SIDE: NORMALIZED, CLEAN, EASY-TO-USE CHAT INTERFACE
         ===================================================================== */}
      <aside
        className={`${
          isRightChatOpenMobile ? 'fixed inset-y-0 right-0 z-50 flex' : 'hidden lg:flex'
        } w-80 sm:w-[350px] h-full bg-[#0B1530] border-l border-white/10 flex-col shrink-0 shadow-2xl`}
      >
        {/* Clean Chat Header with Prominent "New Chat" Button */}
        <div className="px-4 py-3 bg-[#101C3D] border-b border-white/10 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full bg-[#DC2626] border border-[#F5C451] flex items-center justify-center text-sm font-bold text-white shrink-0">
              S
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h2 className="font-display text-sm font-bold text-white truncate">Santa AI</h2>
                <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
              </div>
              <p className="text-[11px] text-slate-400 truncate">
                {archivedTreeGifts.length > 0
                  ? `${archivedTreeGifts.length} small gift(s) under tree`
                  : 'Wish-to-Action Agent'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              disabled={isBusy}
              onClick={handleStartNewChat}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[#172854] hover:bg-[#1E346B] text-[#F5C451] border border-[#F5C451]/40 transition-colors cursor-pointer disabled:opacity-40"
              title="Start a new chat and move the current gift box to the Christmas Tree"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>New Chat</span>
            </button>
            <button
              type="button"
              onClick={() => setIsRightChatOpenMobile(false)}
              className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Message List */}
        <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
          {thread.length === 0 ? (
            <div className="h-full flex flex-col justify-center py-4 space-y-4">
              <div className="rounded-2xl bg-[#111F42] border border-white/10 p-3.5 space-y-1.5">
                <p className="text-xs font-semibold text-[#F5C451]">Ho ho ho! How it works:</p>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Type your wish below. Your letter folds into the{' '}
                  <span className="text-white font-medium">Santa Sock</span>, Santa peeks through
                  the <span className="text-white font-medium">Window</span> with{' '}
                  <span className="text-white font-medium">&ldquo;Ho Ho Ho!&rdquo;</span> music,
                  and a <span className="text-white font-medium">Gift Box</span> pops up under the
                  tree! When you click <span className="text-[#F5C451] font-medium">New Chat</span>
                  , your old gift shrinks and sits around the Christmas Tree.
                </p>
              </div>

              <div className="space-y-1.5">
                <span className="text-[11px] font-semibold text-slate-400 px-1">
                  Try an example wish:
                </span>
                <div className="grid grid-cols-1 gap-1.5">
                  {QUICK_WISH_EXAMPLES.map((item, idx) => (
                    <button
                      key={idx}
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleSendLetterToSantaSock(item.prompt)}
                      className="text-left px-3 py-2 rounded-xl bg-[#111F42] hover:bg-[#172854] border border-white/10 text-xs text-slate-200 flex items-center justify-between gap-2 transition-colors cursor-pointer"
                    >
                      <span>{item.label}</span>
                      <Send className="w-3 h-3 text-[#F5C451] shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            thread.map((item) => {
              const isUser = item.role === 'user';
              return (
                <div
                  key={item.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-[13px] leading-relaxed space-y-2 ${
                      isUser
                        ? 'bg-[#DC2626] text-white rounded-tr-sm'
                        : item.isError
                          ? 'bg-[#DC2626]/20 border border-[#DC2626]/40 text-slate-100 rounded-tl-sm'
                          : 'bg-[#132247] border border-white/10 text-slate-100 rounded-tl-sm'
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{item.content}</p>

                    {item.outputs && item.outputs.length > 0 && (
                      <div className="pt-1 space-y-1.5">
                        {item.outputs.map((out) => (
                          <button
                            key={out.id}
                            type="button"
                            onClick={() => {
                              setActiveArtifactId(out.id);
                              if (phase === 'gift_near_tree') {
                                handleTapGiftBox();
                              } else {
                                setIsGiftModalOpen(true);
                              }
                            }}
                            className="w-full inline-flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-semibold bg-[#F5C451] hover:bg-[#eab338] text-[#0B1530] transition-colors cursor-pointer shadow-sm"
                          >
                            <span className="flex items-center gap-1.5 truncate">
                              <Gift className="w-3.5 h-3.5 shrink-0" />
                              <span className="truncate">
                                {phase === 'gift_near_tree'
                                  ? `Tap Gift: ${out.title}`
                                  : `Open: ${out.title}`}
                              </span>
                            </span>
                            <span className="text-[11px] underline shrink-0">View</span>
                          </button>
                        ))}
                      </div>
                    )}

                    {item.isError && item.originalWish && (
                      <button
                        type="button"
                        onClick={() => handleSendLetterToSantaSock(item.originalWish)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#DC2626] text-white text-[11px] font-semibold cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Try Again</span>
                      </button>
                    )}
                  </div>

                  <span className="text-[10px] text-slate-500 mt-1 px-1">
                    {isUser ? 'You' : 'Santa'} ·{' '}
                    {new Date(item.timestamp).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              );
            })
          )}

          {isBusy && (
            <div className="flex items-start">
              <div className="rounded-2xl rounded-tl-sm bg-[#132247] border border-white/10 px-3.5 py-2.5 text-xs text-slate-300 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#F5C451] animate-ping" />
                <span>
                  {phase === 'folding_to_sock'
                    ? 'Letter flying into the Santa Sock...'
                    : phase === 'gift_archiving_to_tree'
                      ? 'Placing your previous gift under the Christmas Tree...'
                      : '♪ Ho! Ho! Ho! Santa is taking your letter at the window...'}
                </span>
              </div>
            </div>
          )}

          <div ref={chatEndRef} />
        </div>

        {/* Collapsible Quick Examples Drawer */}
        {showQuickExamples && thread.length > 0 && (
          <div className="px-3 py-2 bg-[#0E1A3A] border-t border-white/10 space-y-1">
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span>Example Wishes</span>
              <button
                type="button"
                onClick={() => setShowQuickExamples(false)}
                className="hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="flex flex-wrap gap-1">
              {QUICK_WISH_EXAMPLES.map((ex, i) => (
                <button
                  key={i}
                  type="button"
                  disabled={isBusy}
                  onClick={() => handleSendLetterToSantaSock(ex.prompt)}
                  className="px-2.5 py-1 rounded-lg text-[11px] bg-[#172854] hover:bg-[#1E346B] text-slate-200 cursor-pointer"
                >
                  {ex.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Clean Bottom Chat Input Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendLetterToSantaSock();
          }}
          className="p-3 bg-[#101C3D] border-t border-white/10 space-y-2"
        >
          {thread.length > 0 && (
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setShowQuickExamples((prev) => !prev)}
                className="inline-flex items-center gap-1 text-[11px] text-[#F5C451] hover:underline cursor-pointer"
              >
                <Sparkles className="w-3 h-3" />
                <span>{showQuickExamples ? 'Hide examples' : 'Example wishes'}</span>
              </button>
            </div>
          )}

          <div className="flex items-end gap-2">
            <textarea
              ref={chatInputRef}
              rows={1}
              value={wishInput}
              onChange={(e) => handleWishInputChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSendLetterToSantaSock();
                }
              }}
              disabled={isBusy}
              placeholder="Message Santa..."
              maxLength={2000}
              className="flex-1 rounded-xl bg-[#0B1530] border border-white/15 focus:border-[#F5C451] focus:outline-none px-3 py-2.5 text-xs sm:text-sm text-white placeholder:text-slate-400 resize-none"
            />
            <button
              type="submit"
              disabled={!wishInput.trim() || isBusy}
              className="p-2.5 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] disabled:opacity-40 text-white border border-[#F5C451]/70 shadow cursor-pointer shrink-0"
              title="Send"
            >
              <Send className="w-4 h-4 text-[#F5C451]" />
            </button>
          </div>
        </form>
      </aside>
    </div>
  );
}
