/**
 * SAMAY MINDFUL LIVING - VocalBridge KoalaCalmKit Integration
 * Following Official VocalBridge Documentation
 *
 * SETUP INSTRUCTIONS:
 * 1. Go to https://stackblitz.com/
 * 2. Create new "React TypeScript" project
 * 3. Replace App.tsx with this entire file
 * 4. Add to package.json dependencies: "livekit-client": "^2.3.0"
 * 5. Done!
 *
 * @license Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback } from "react";
import { Room, RoomEvent, Track, RemoteTrack } from "livekit-client";

// ============================================================================
// TYPES
// ============================================================================

interface Todo {
  id: string;
  text: string;
  completed: boolean;
  createdAt: number;
}

interface JournalNote {
  id: string;
  content: string;
  timestamp: number;
}

type ViewState = { type: "home" } | { type: "dashboard" } | { type: "journal" };

// ============================================================================
// CONSTANTS
// ============================================================================

const BRAND_NAME = "SAMAY";

// ============================================================================
// VOCALBRIDGE INTEGRATION (Following Official Docs)
// ============================================================================

interface UseVoiceAgentReturn {
  isConnected: boolean;
  isConnecting: boolean;
  isMicEnabled: boolean;
  isAgentSpeaking: boolean;
  errorMessage: string | null;
  roomInfo: { roomName: string; agentMode: string };
  connect: () => Promise<void>;
  disconnect: () => Promise<void>;
  toggleMic: () => Promise<void>;
  sendData: (data: any) => void;
}

function useVoiceAgent(
  onAction?: (action: string, payload: any) => void
): UseVoiceAgentReturn {
  const [room] = useState(() => new Room());
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isMicEnabled, setIsMicEnabled] = useState(false);
  const [isAgentSpeaking, setIsAgentSpeaking] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [roomInfo, setRoomInfo] = useState({ roomName: "", agentMode: "" });

  const audioContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    // Create audio container
    if (!audioContainerRef.current) {
      audioContainerRef.current = document.createElement("div");
      audioContainerRef.current.style.display = "none";
      document.body.appendChild(audioContainerRef.current);
    }

    // Handle agent audio - per VocalBridge docs
    room.on(RoomEvent.TrackSubscribed, (track: RemoteTrack) => {
      if (track.kind === Track.Kind.Audio) {
        console.log("[VocalBridge] Agent audio track subscribed");
        const audioElement = track.attach();
        audioContainerRef.current?.appendChild(audioElement);
        setIsAgentSpeaking(true);
      }
    });

    room.on(RoomEvent.TrackUnsubscribed, (track: RemoteTrack) => {
      console.log("[VocalBridge] Agent audio track unsubscribed");
      track.detach();
      setIsAgentSpeaking(false);
    });

    // Handle actions FROM the agent (Agent to App) - per VocalBridge docs
    room.on(
      RoomEvent.DataReceived,
      (payload: Uint8Array, participant: any, kind: any, topic?: string) => {
        if (topic === "client_actions") {
          try {
            const data = JSON.parse(new TextDecoder().decode(payload));
            console.log("[VocalBridge] Received data from agent:", data);

            if (data.type === "client_action") {
              onAction?.(data.action, data.payload);
            }
          } catch (e) {
            console.error("[VocalBridge] Failed to parse data:", e);
          }
        }
      }
    );

    room.on(RoomEvent.Connected, () => {
      console.log("[VocalBridge] Connected to room");
      setIsConnected(true);
    });

    room.on(RoomEvent.Disconnected, (reason) => {
      console.log("[VocalBridge] Disconnected from room:", reason);
      setIsConnected(false);
      setIsAgentSpeaking(false);
      setIsMicEnabled(false);
    });

    return () => {
      room.disconnect();
      audioContainerRef.current?.remove();
    };
  }, [room, onAction]);

  const connect = useCallback(async () => {
    setIsConnecting(true);
    setErrorMessage(null);

    try {
      console.log("[VocalBridge] Fetching token from backend...");

      // Call YOUR Vercel backend endpoint (no API key exposed!)
      const response = await fetch("/api/voice-token", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ participant_name: "User" }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error("[VocalBridge] API Error:", errorText);
        throw new Error(`Failed to get token: ${response.status}`);
      }

      const data = await response.json();
      console.log("[VocalBridge] Token received:", {
        room: data.room_name,
        mode: data.agent_mode,
        expires_in: data.expires_in,
      });

      const { livekit_url, token, room_name, agent_mode } = data;

      setRoomInfo({
        roomName: room_name || "",
        agentMode: agent_mode || "",
      });

      // Connect to LiveKit room
      console.log("[VocalBridge] Connecting to LiveKit room...");
      await room.connect(livekit_url, token);

      // Enable microphone
      console.log("[VocalBridge] Enabling microphone...");
      await room.localParticipant.setMicrophoneEnabled(true);
      setIsMicEnabled(true);

      console.log("[VocalBridge] Voice assistant ready!");
    } catch (error: any) {
      console.error("[VocalBridge] Connection error:", error);
      setErrorMessage(error.message || "Failed to connect");
    } finally {
      setIsConnecting(false);
    }
  }, [room]);

  const disconnect = useCallback(async () => {
    console.log("[VocalBridge] Disconnecting...");
    await room.disconnect();
  }, [room]);

  const toggleMic = useCallback(async () => {
    const enabled = !isMicEnabled;
    await room.localParticipant.setMicrophoneEnabled(enabled);
    setIsMicEnabled(enabled);
    console.log("[VocalBridge] Microphone", enabled ? "enabled" : "disabled");
  }, [room, isMicEnabled]);

  const sendData = useCallback(
    (data: any) => {
      if (!isConnected) {
        console.warn("[VocalBridge] Cannot send data: not connected");
        return;
      }
      console.log("[VocalBridge] Sending data to agent:", data);
      const encoder = new TextEncoder();
      room.localParticipant.publishData(encoder.encode(JSON.stringify(data)), {
        reliable: true,
        topic: "client_actions",
      });
    },
    [room, isConnected]
  );

  return {
    isConnected,
    isConnecting,
    isMicEnabled,
    isAgentSpeaking,
    errorMessage,
    roomInfo,
    connect,
    disconnect,
    toggleMic,
    sendData,
  };
}

// ============================================================================
// NAVBAR COMPONENT
// ============================================================================

interface NavbarProps {
  onNavClick: (
    e: React.MouseEvent<HTMLAnchorElement> | null,
    targetId: string
  ) => void;
  currentView: string;
}

const Navbar: React.FC<NavbarProps> = ({ onNavClick, currentView }) => {
  return (
    <header className="fixed top-0 left-0 right-0 bg-[#F5F2EB]/95 backdrop-blur-sm border-b border-[#D6D1C7] z-50">
      <nav className="container mx-auto px-8 py-6 flex justify-between items-center">
        <a
          href="#"
          onClick={(e) => onNavClick(e, "")}
          className="font-serif text-2xl tracking-wider text-[#2C2A26] hover:text-[#5D5A53] transition-colors"
        >
          {BRAND_NAME}
        </a>
        <div className="flex gap-8 items-center">
          <a
            href="#dashboard"
            onClick={(e) => onNavClick(e, "dashboard")}
            className={`text-sm uppercase tracking-wider transition-colors ${
              currentView === "dashboard"
                ? "text-[#2C2A26] font-medium"
                : "text-[#5D5A53] hover:text-[#2C2A26]"
            }`}
          >
            Dashboard
          </a>
          <a
            href="#journal"
            onClick={(e) => onNavClick(e, "journal")}
            className={`text-sm uppercase tracking-wider transition-colors ${
              currentView === "journal"
                ? "text-[#2C2A26] font-medium"
                : "text-[#5D5A53] hover:text-[#2C2A26]"
            }`}
          >
            Journal
          </a>
          <a
            href="#about"
            onClick={(e) => onNavClick(e, "about")}
            className="text-sm uppercase tracking-wider text-[#5D5A53] hover:text-[#2C2A26] transition-colors"
          >
            About
          </a>
        </div>
      </nav>
    </header>
  );
};

// ============================================================================
// HERO COMPONENT
// ============================================================================

const Hero: React.FC = () => {
  return (
    <section className="min-h-screen flex items-center justify-center bg-gradient-to-b from-[#F5F2EB] to-[#EBE7DE] pt-20">
      <div className="text-center px-8">
        <h1 className="font-serif text-7xl md:text-8xl text-[#2C2A26] mb-6 italic">
          Mindful Living
        </h1>
        <p className="text-lg text-[#5D5A53] max-w-2xl mx-auto leading-relaxed">
          A sanctuary for intentional productivity and peaceful reflection
        </p>
      </div>
    </section>
  );
};

// ============================================================================
// ABOUT COMPONENT
// ============================================================================

const About: React.FC = () => {
  return (
    <section
      id="about"
      className="min-h-screen flex items-center justify-center bg-[#F5F2EB] py-20"
    >
      <div className="max-w-3xl px-8">
        <h2 className="font-serif text-5xl text-[#2C2A26] mb-8 italic">
          Our Philosophy
        </h2>
        <div className="space-y-6 text-[#5D5A53] text-lg leading-relaxed">
          <p>
            In a world of constant noise and distraction, {BRAND_NAME} offers a
            different path— one of intentional focus, mindful reflection, and
            calm productivity.
          </p>
          <p>
            We believe that true productivity comes not from doing more, but
            from doing what matters with full presence and awareness.
          </p>
          <p>
            Our voice assistant, Koala, is here to support your journey—helping
            you manage tasks while providing a warm, non-judgmental space for
            conversation and stress relief.
          </p>
        </div>
      </div>
    </section>
  );
};

// ============================================================================
// VOICE ASSISTANT COMPONENT (KoalaCalmKit)
// ============================================================================

interface AssistantProps {
  todos: Todo[];
  onAddTodo: (text: string) => void;
  onRemoveTodo: (id: string) => void;
  onAddJournalNote?: (text: string) => void;
  embedded?: boolean;
}

const Assistant: React.FC<AssistantProps> = ({
  todos,
  onAddTodo,
  onRemoveTodo,
  onAddJournalNote,
  embedded = false,
}) => {
  const [lastActionText, setLastActionText] = useState<string | null>(null);
  const todosRef = useRef(todos);
  const sendDataRef = useRef<((data: any) => void) | null>(null);

  useEffect(() => {
    todosRef.current = todos;
  }, [todos]);

  // Handle actions FROM the agent - per VocalBridge docs
  const handleAgentAction = useCallback(
    (action: string, payload: any) => {
      console.log("[Koala] Action received:", action, payload);
      setLastActionText(`Koala: ${action.replace(/_/g, " ")}...`);
      setTimeout(() => setLastActionText(null), 3000);

      switch (action) {
        case "add_intention":
          // add a todo item in the dashboard based on what the user says
          if (payload?.text) {
            console.log("[Koala] Adding intention:", payload.text);
            onAddTodo(payload.text);
          }
          break;

        case "remove_intention":
          // remove a todo item or intention
          if (payload?.id) {
            console.log("[Koala] Removing intention by ID:", payload.id);
            onRemoveTodo(payload.id);
          } else if (payload?.text) {
            console.log("[Koala] Removing intention by text:", payload.text);
            const found = todosRef.current.find((t) =>
              t.text.toLowerCase().includes(payload.text.toLowerCase())
            );
            if (found) {
              onRemoveTodo(found.id);
            }
          }
          break;

        case "add_journal_note":
          // add journal entry
          if (payload?.text && onAddJournalNote) {
            console.log("[Koala] Adding journal note:", payload.text);
            onAddJournalNote(payload.text);
          }
          break;

        case "get_top_intentions":
          // get top to do items or intentions - respond with data
          const topIntentions = todosRef.current
            .filter((t) => !t.completed)
            .slice(0, 5);
          console.log("[Koala] Sending top intentions:", topIntentions);

          // Use ref to avoid circular dependency
          if (sendDataRef.current) {
            sendDataRef.current({
              type: "client_data",
              action: "top_intentions_list",
              payload: {
                intentions: topIntentions.map((t) => ({
                  id: t.id,
                  text: t.text,
                })),
              },
            });
          }
          break;

        default:
          console.log("[Koala] Unknown action:", action, payload);
      }
    },
    [onAddTodo, onRemoveTodo, onAddJournalNote]
  );

  const voiceAgent = useVoiceAgent(handleAgentAction);

  // Update the sendData ref whenever voiceAgent changes
  useEffect(() => {
    sendDataRef.current = voiceAgent.sendData;
  }, [voiceAgent.sendData]);

  return (
    <div
      className={`${
        embedded ? "h-full" : "fixed bottom-10 right-10 w-[400px]"
      } flex flex-col bg-white border border-[#D6D1C7] shadow-2xl`}
    >
      <div className="bg-[#EBE7DE] p-5 border-b border-[#D6D1C7]">
        <div className="flex items-center gap-2">
          <div
            className={`w-2 h-2 rounded-full ${
              voiceAgent.isConnected
                ? "bg-green-500 animate-pulse"
                : "bg-gray-300"
            }`}
          />
          <h3 className="font-serif italic text-lg text-[#2C2A26]">
            KoalaCalmKit
          </h3>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-8 space-y-6">
        <div className="flex flex-col items-center justify-center space-y-6">
          <button
            onClick={() =>
              voiceAgent.isConnected
                ? voiceAgent.disconnect()
                : voiceAgent.connect()
            }
            className="relative group focus:outline-none"
            disabled={voiceAgent.isConnecting}
          >
            <div
              className={`w-28 h-28 rounded-full flex items-center justify-center transition-all shadow-xl ${
                voiceAgent.isConnected
                  ? voiceAgent.isAgentSpeaking
                    ? "bg-stone-800 scale-105"
                    : "bg-stone-900"
                  : voiceAgent.isConnecting
                  ? "bg-blue-100"
                  : "bg-white border border-[#D6D1C7]"
              }`}
            >
              {voiceAgent.isConnecting ? (
                <div className="w-8 h-8 border-2 border-[#A8A29E] border-t-[#2C2A26] rounded-full animate-spin" />
              ) : voiceAgent.isConnected ? (
                <div className="flex gap-2 items-center">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <div
                      key={i}
                      className={`w-1 bg-white rounded-full transition-all ${
                        voiceAgent.isAgentSpeaking
                          ? "h-8 animate-pulse"
                          : "h-1.5 opacity-30"
                      }`}
                      style={{ animationDelay: `${i * 0.1}s` }}
                    />
                  ))}
                </div>
              ) : (
                <svg
                  className="w-12 h-12 text-stone-300"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1}
                    d="M12 18.75a6 6 0 006-6v-1.5m-6 7.5a6 6 0 01-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 01-3-3V4.5a3 3 0 116 0v8.25a3 3 0 01-3 3z"
                  />
                </svg>
              )}
            </div>
          </button>

          <div className="text-center">
            <p className="text-[10px] uppercase tracking-[0.4em] text-[#A8A29E] font-medium mb-1.5">
              {voiceAgent.isConnected
                ? voiceAgent.isAgentSpeaking
                  ? "Koala is speaking"
                  : "Listening..."
                : voiceAgent.isConnecting
                ? "Connecting..."
                : "Voice Concierge"}
            </p>
            <h4 className="font-serif text-[#2C2A26] text-2xl italic">
              {voiceAgent.isConnected
                ? "Koala is present"
                : voiceAgent.isConnecting
                ? "Setting up..."
                : "Tap to connect"}
            </h4>
            {lastActionText && (
              <p className="mt-4 text-[9px] uppercase tracking-widest text-[#2C2A26] font-bold bg-[#EBE7DE] px-3 py-1 rounded-full">
                {lastActionText}
              </p>
            )}
          </div>
        </div>

        {voiceAgent.isConnected && voiceAgent.isMicEnabled && (
          <button
            onClick={voiceAgent.toggleMic}
            className="w-full py-2 text-xs uppercase tracking-wider text-[#5D5A53] hover:text-[#2C2A26] border border-[#D6D1C7] hover:border-[#2C2A26] transition-colors"
          >
            {voiceAgent.isMicEnabled ? "🎤 Mute" : "🔇 Unmute"}
          </button>
        )}

        {voiceAgent.errorMessage && (
          <div className="p-3 bg-red-50 border border-red-100 rounded text-xs text-red-600">
            <p className="font-bold mb-1">Connection Error:</p>
            <p>{voiceAgent.errorMessage}</p>
            <p className="mt-2 text-[10px]">
              Check browser console (F12) for details.
            </p>
          </div>
        )}

        <div className="bg-[#EBE7DE]/40 border border-[#D6D1C7] p-4 rounded text-xs text-[#5D5A53]">
          <p className="font-bold mb-2">Try saying:</p>
          <ul className="space-y-1">
            <li>• "Add buy groceries"</li>
            <li>• "What are my top tasks?"</li>
            <li>• "Remove the first task"</li>
            <li>• "I'm feeling stressed"</li>
          </ul>
        </div>

        {voiceAgent.isConnected && voiceAgent.roomInfo.roomName && (
          <div className="bg-white/50 border border-[#D6D1C7] p-3 rounded text-[9px] font-mono text-[#5D5A53]">
            <p>
              <span className="font-bold">Room:</span>{" "}
              {voiceAgent.roomInfo.roomName}
            </p>
            <p>
              <span className="font-bold">Mode:</span>{" "}
              {voiceAgent.roomInfo.agentMode}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// DASHBOARD COMPONENT
// ============================================================================

interface DashboardProps {
  todos: Todo[];
  onAdd: (text: string) => void;
  onToggle: (id: string) => void;
  onRemove: (id: string) => void;
  onAddJournalNote?: (text: string) => void;
}

const Dashboard: React.FC<DashboardProps> = ({
  todos,
  onAdd,
  onToggle,
  onRemove,
  onAddJournalNote,
}) => {
  const [isTop3Filter, setIsTop3Filter] = useState(false);
  const [timeLeft, setTimeLeft] = useState(1500);
  const [isActive, setIsActive] = useState(false);

  useEffect(() => {
    let interval: any = null;
    if (isActive && timeLeft > 0) {
      interval = setInterval(() => setTimeLeft((time) => time - 1), 1000);
    } else if (timeLeft === 0) {
      setIsActive(false);
    }
    return () => clearInterval(interval);
  }, [isActive, timeLeft]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const activeTasks = todos.filter((t) => !t.completed);
  const displayTasks = isTop3Filter ? activeTasks.slice(0, 3) : activeTasks;
  const currentTask = activeTasks[0];

  return (
    <div className="flex flex-col h-screen bg-[#F5F2EB] pt-20 overflow-hidden">
      <div className="flex justify-between items-center px-8 py-4 border-b border-[#D6D1C7] bg-[#EBE7DE]/50">
        <h1 className="text-xl font-serif font-medium text-[#2C2A26]">
          {BRAND_NAME} Planner
        </h1>
        <button
          onClick={() => setIsActive(!isActive)}
          className="text-xs font-medium uppercase tracking-[0.2em] text-[#A8A29E] hover:text-[#2C2A26]"
        >
          [{isActive ? "Pause" : "Start"} Focus]
        </button>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Left Sidebar - Tasks */}
        <aside className="w-80 border-r border-[#D6D1C7] flex flex-col bg-[#F5F2EB]">
          <div className="p-6 border-b border-[#D6D1C7]">
            <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-[#2C2A26] mb-6">
              Intentions
            </h2>
            <div className="flex items-center justify-between">
              <span className="text-sm text-[#5D5A53]">Top 3 Priority</span>
              <button
                onClick={() => setIsTop3Filter(!isTop3Filter)}
                className={`text-[10px] px-2 py-0.5 border rounded-full transition-colors ${
                  isTop3Filter ? "bg-[#2C2A26] text-white" : "border-[#D6D1C7]"
                }`}
              >
                {isTop3Filter ? "ON" : "OFF"}
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-6">
            <div className="space-y-6">
              {displayTasks.length === 0 ? (
                <p className="text-sm italic text-[#A8A29E]">
                  All intentions clear.
                </p>
              ) : (
                displayTasks.map((todo, idx) => (
                  <div key={todo.id} className="group flex items-start gap-3">
                    <button
                      onClick={() => onToggle(todo.id)}
                      className="mt-1 w-4 h-4 border border-[#A8A29E] hover:border-[#2C2A26]"
                    />
                    <p className="text-sm text-[#2C2A26]">
                      {todo.text}{" "}
                      {idx === 0 && (
                        <span className="ml-2 text-[#A8A29E] italic">
                          ← Now
                        </span>
                      )}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="p-6 border-t border-[#D6D1C7]">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const input = (e.target as any).task;
                if (input.value) {
                  onAdd(input.value);
                  input.value = "";
                }
              }}
            >
              <input
                name="task"
                type="text"
                placeholder="+ New intention..."
                className="w-full bg-transparent text-sm font-serif outline-none placeholder-[#A8A29E]"
              />
            </form>
          </div>
        </aside>

        {/* Center - Focus Area */}
        <main className="flex-1 bg-white flex flex-col items-center justify-center text-center p-12">
          <span className="text-xs font-bold uppercase tracking-[0.3em] text-[#A8A29E] mb-12">
            Focus Domain
          </span>

          <div className="max-w-xl">
            <h2 className="text-5xl md:text-6xl font-serif text-[#2C2A26] mb-8">
              {currentTask ? currentTask.text : "Seeking Stillness"}
            </h2>

            <div className="text-2xl font-light text-[#5D5A53]">
              {formatTime(timeLeft)}
            </div>
          </div>
        </main>

        {/* Right Sidebar - Voice Assistant */}
        <aside className="w-96 border-l border-[#D6D1C7] bg-[#EBE7DE]/30 flex flex-col">
          <div className="p-6 border-b border-[#D6D1C7] bg-[#EBE7DE]/50">
            <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-[#2C2A26]">
              Calm Kit
            </h2>
          </div>
          <div className="flex-1">
            <Assistant
              todos={todos}
              onAddTodo={onAdd}
              onRemoveTodo={onRemove}
              onAddJournalNote={onAddJournalNote}
              embedded={true}
            />
          </div>
        </aside>
      </div>
    </div>
  );
};

// ============================================================================
// JOURNAL COMPONENT
// ============================================================================

interface JournalProps {
  journalEntries: JournalNote[];
  onAddJournalNote: (text: string) => void;
}

const Journal: React.FC<JournalProps> = ({
  journalEntries,
  onAddJournalNote,
}) => {
  const [newEntry, setNewEntry] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newEntry.trim()) {
      onAddJournalNote(newEntry);
      setNewEntry("");
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F2EB] pt-32 pb-20">
      <div className="max-w-3xl mx-auto px-8">
        <h1 className="font-serif text-5xl text-[#2C2A26] mb-12 italic">
          Journal
        </h1>

        <form onSubmit={handleSubmit} className="mb-12">
          <textarea
            value={newEntry}
            onChange={(e) => setNewEntry(e.target.value)}
            placeholder="What's on your mind today?"
            className="w-full bg-white border border-[#D6D1C7] p-6 rounded font-serif text-[#2C2A26] min-h-[200px] outline-none focus:border-[#2C2A26]"
          />
          <button
            type="submit"
            className="mt-4 px-8 py-3 bg-[#2C2A26] text-white text-sm uppercase tracking-wider hover:bg-stone-800"
          >
            Add Entry
          </button>
        </form>

        <div className="space-y-8">
          {journalEntries.map((entry) => (
            <div
              key={entry.id}
              className="bg-white border border-[#D6D1C7] p-6 rounded"
            >
              <p className="text-xs text-[#A8A29E] mb-3">
                {new Date(entry.timestamp).toLocaleDateString("en-US", {
                  weekday: "long",
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </p>
              <p className="text-[#2C2A26] leading-relaxed">{entry.content}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// MAIN APP
// ============================================================================

export default function App() {
  const [view, setView] = useState<ViewState>({ type: "home" });
  const [todos, setTodos] = useState<Todo[]>([
    {
      id: "1",
      text: "Finish proposal",
      completed: false,
      createdAt: Date.now() - 100000,
    },
    {
      id: "2",
      text: "Email client",
      completed: false,
      createdAt: Date.now() - 50000,
    },
    { id: "3", text: "Review notes", completed: false, createdAt: Date.now() },
  ]);
  const [journalEntries, setJournalEntries] = useState<JournalNote[]>([
    {
      id: "1",
      content: "Starting the morning with a deep sense of calm...",
      timestamp: Date.now(),
    },
  ]);

  const handleNavClick = (
    e: React.MouseEvent<HTMLAnchorElement> | null,
    targetId: string
  ) => {
    if (e) e.preventDefault();

    if (targetId === "dashboard") {
      setView({ type: "dashboard" });
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    if (targetId === "journal") {
      setView({ type: "journal" });
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    setView({ type: "home" });
    setTimeout(() => {
      const element = document.getElementById(targetId);
      if (element) {
        const offset =
          element.getBoundingClientRect().top + window.scrollY - 85;
        window.scrollTo({ top: offset, behavior: "smooth" });
      }
    }, 0);
  };

  const addTodo = (text: string) => {
    setTodos((prev) => [
      ...prev,
      {
        id: Math.random().toString(36).substr(2, 9),
        text,
        completed: false,
        createdAt: Date.now(),
      },
    ]);
  };

  const toggleTodo = (id: string) => {
    setTodos((prev) =>
      prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t))
    );
  };

  const removeTodo = (id: string) => {
    setTodos((prev) => prev.filter((t) => t.id !== id));
  };

  const addJournalNote = (text: string) => {
    setJournalEntries((prev) => [
      ...prev,
      {
        id: Math.random().toString(36).substr(2, 9),
        content: text,
        timestamp: Date.now(),
      },
    ]);
  };

  return (
    <div className="min-h-screen bg-[#F5F2EB] font-sans text-[#2C2A26]">
      <Navbar onNavClick={handleNavClick} currentView={view.type} />

      <main>
        {view.type === "home" && (
          <>
            <Hero />
            <About />
          </>
        )}

        {view.type === "dashboard" && (
          <Dashboard
            todos={todos}
            onAdd={addTodo}
            onToggle={toggleTodo}
            onRemove={removeTodo}
            onAddJournalNote={addJournalNote}
          />
        )}

        {view.type === "journal" && (
          <Journal
            journalEntries={journalEntries}
            onAddJournalNote={addJournalNote}
          />
        )}
      </main>

      {view.type === "home" && (
        <Assistant
          todos={todos}
          onAddTodo={addTodo}
          onRemoveTodo={removeTodo}
          onAddJournalNote={addJournalNote}
        />
      )}
    </div>
  );
}
