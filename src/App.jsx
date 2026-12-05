import React, { useState, useEffect, useRef } from 'react';
import {
  Mic, MicOff, Send, Volume2, BookOpen, Sparkles, Award,
  Sun, Moon, Lightbulb, Check, CheckCheck, X, Play,
  RotateCcw, ChevronDown, ChevronUp, MessageSquare,
  GraduationCap, Briefcase, ShoppingBag, Users, HelpCircle,
  Trophy, ArrowRight, Sliders, FileText, Database,
  AlertCircle, ShieldCheck, Zap, Copy, Layers, PlusCircle
} from 'lucide-react';

// --- PRESET ROLEPLAY SCENARIOS ---
const PRESET_SCENARIOS = [
  {
    id: 'friends',
    label: 'Friends',
    icon: Users,
    persona: 'Maya (Close Friend)',
    difficulty: 'Casual & Idiomatic',
    description: 'Casual chat with natural idioms, contractions, and relaxed everyday tone.',
    greeting: "Hey! What's up? I haven't caught up with you all week. How have things been going on your end?",
    systemDirective:
      'Act as Maya, a warm, upbeat close friend. Use natural everyday English, common contractions, and casual idioms. Gently help the user sound relaxed and natural rather than overly textbook.'
  },
  {
    id: 'professors',
    label: 'Professors',
    icon: GraduationCap,
    persona: 'Prof. Sharma (Faculty Advisor)',
    difficulty: 'Polite & Academic',
    description: 'Respectful, structured communication for office hours, doubts, and project reviews.',
    greeting: "Good morning! Come on in. You mentioned wanting to discuss your progress and upcoming project milestones—what's on your mind?",
    systemDirective:
      'Act as Professor Sharma, an encouraging university faculty advisor. Model polite, articulate academic communication. Help the user frame questions, deadlines, and technical explanations clearly and respectfully.'
  },
  {
    id: 'interviews',
    label: 'Interviews',
    icon: Briefcase,
    persona: 'Sarah (Senior Tech Recruiter)',
    difficulty: 'Executive & Structured',
    description: 'Confident, concise answers for behavioral and technical project interviews.',
    greeting: "Hi there, thanks for joining today! To kick things off, could you walk me through a project or challenge you're particularly proud of?",
    systemDirective:
      'Act as Sarah, a sharp yet supportive tech hiring manager. Ask realistic behavioral and project deep-dive questions. Coach the user toward concise, high-impact phrasing (like STAR framing) without filler words.'
  },
  {
    id: 'errands',
    label: 'Daily Errands',
    icon: ShoppingBag,
    persona: 'Alex (Barista & Local Host)',
    difficulty: 'Practical & Quick',
    description: 'Everyday small talk, ordering food, asking directions, and polite requests.',
    greeting: "Hi there, welcome in! Can I get something started for you today, or are you still deciding?",
    systemDirective:
      'Act as Alex, a friendly local barista/store associate. Practice brisk, polite real-world interactions, ordering, clarifying preferences, and natural small talk.'
  }
];

const FILLER_WORDS = [
  'um', 'uh', 'uhh', 'umm', 'like', 'basically', 'actually',
  'literally', 'sort of', 'kind of', 'you know', 'i mean'
];

// --- SPEECH & LINGUISTIC ANALYZER ---
function analyzeUserUtterance(text) {
  const clean = text.trim();
  const words = clean.split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const lower = clean.toLowerCase();

  const detectedFillers = [];
  FILLER_WORDS.forEach((fw) => {
    const regex = new RegExp(`\\b${fw}\\b`, 'gi');
    const matches = lower.match(regex);
    if (matches) {
      detectedFillers.push(...matches.map((m) => m.toLowerCase()));
    }
  });

  const uniqueWords = new Set(words.map((w) => w.toLowerCase().replace(/[^a-z']/g, '')));
  const lexicalDiversity = wordCount > 0 ? uniqueWords.size / wordCount : 1;
  const hasAdvancedWord = words.some((w) => w.replace(/[^a-zA-Z]/g, '').length >= 8);

  let badge = 'Clear & Natural';
  let badgeType = 'positive';

  if (detectedFillers.length > 0) {
    badge = `${detectedFillers.length} Filler Word${detectedFillers.length > 1 ? 's' : ''}`;
    badgeType = 'warning';
  } else if (wordCount <= 2) {
    badge = 'Short Reply — Try Expanding';
    badgeType = 'neutral';
  } else if (hasAdvancedWord && lexicalDiversity >= 0.75) {
    badge = 'Strong Vocabulary';
    badgeType = 'positive';
  }

  return {
    wordCount,
    fillerCount: detectedFillers.length,
    detectedFillers,
    lexicalDiversity: Math.round(lexicalDiversity * 100),
    badge,
    badgeType
  };
}

// --- LINKEDIN SHOWCASE DEMO DATA ---
const DEMO_SEED = {
  scenarioId: 'custom',
  customScenario: {
    id: 'custom',
    label: 'Custom Scenario',
    persona: 'Hiring Panel (AI Engineering Role)',
    difficulty: 'Executive & Structured',
    description: 'Defending an end-to-end LLM architecture in a technical interview.',
    greeting: "Welcome! We reviewed your GitHub portfolio. Walk us through how you architected your AI communication coach and handled latency.",
    systemDirective: 'Act as an AI Engineering interviewer evaluating architecture decisions, latency trade-offs, and clear technical communication.'
  },
  messages: [
    {
      id: 'd-1',
      sender: 'ai',
      text: "Welcome! We reviewed your GitHub portfolio. Walk us through how you architected your AI communication coach and handled latency.",
      timestamp: '10:14 AM',
      vocab: {
        word: 'trade-off',
        phonetic: '/ˈtreɪd.ɔːf/',
        meaning: 'A strategic balance achieved between two desirable but competing system features (such as speed vs. accuracy).',
        example: 'Streaming responses was a worthwhile trade-off to cut perceived latency in half.'
      }
    },
    {
      id: 'd-2',
      sender: 'user',
      text: "Um so basically I used Gemini API with structured JSON output so that the frontend gets grammar tips and reply together in one single call.",
      timestamp: '10:15 AM',
      status: 'read',
      analytics: {
        wordCount: 25,
        fillerCount: 2,
        detectedFillers: ['um', 'basically'],
        lexicalDiversity: 92,
        badge: '2 Filler Words',
        badgeType: 'warning'
      },
      upgrade: {
        improved: "I leveraged the Gemini API with structured JSON outputs so the frontend receives conversational replies, grammar critiques, and vocabulary in a single round-trip.",
        reason: "Cutting filler words ('um', 'basically') and using 'single round-trip' sounds far more executive in a technical interview."
      }
    },
    {
      id: 'd-3',
      sender: 'ai',
      text: "Consolidating that into a single structured schema call is a smart architectural choice—it eliminates waterfall requests. How do you ensure the app remains resilient if the network fluctuates?",
      timestamp: '10:15 AM',
      vocab: {
        word: 'resilient',
        phonetic: '/rɪˈzɪl.jənt/',
        meaning: 'Able to recover quickly from unexpected faults, network drops, or edge cases.',
        example: 'We built a resilient fallback layer so users never hit a dead screen.'
      }
    },
    {
      id: 'd-4',
      sender: 'user',
      text: "I implemented exponential backoff retries and a deterministic linguistic analyzer on the client side so feedback stays instantaneous.",
      timestamp: '10:16 AM',
      status: 'read',
      analytics: {
        wordCount: 19,
        fillerCount: 0,
        detectedFillers: [],
        lexicalDiversity: 95,
        badge: 'Strong Vocabulary',
        badgeType: 'positive'
      },
      upgrade: null
    }
  ],
  wordBank: [
    {
      word: 'trade-off',
      phonetic: '/ˈtreɪd.ɔːf/',
      meaning: 'A strategic balance achieved between two desirable but competing features.',
      example: 'Choosing a lightweight model was a smart trade-off for real-time voice speed.',
      category: 'Vocabulary'
    },
    {
      word: 'resilient',
      phonetic: '/rɪˈzɪl.jənt/',
      meaning: 'Able to recover quickly from unexpected faults or edge cases.',
      example: 'Our retry queue keeps the voice pipeline resilient on unstable Wi-Fi.',
      category: 'Vocabulary'
    },
    {
      word: 'articulate',
      phonetic: '/ɑːrˈtɪk.jə.lət/',
      meaning: 'Able to express complex ideas clearly, fluently, and persuasively.',
      example: 'She gave an articulate breakdown of her system design during the demo.',
      category: 'Vocabulary'
    }
  ],
  hints: [
    "To handle edge cases, I added exponential backoff retries alongside a local heuristic fallback.",
    "We also persist session telemetry in localStorage so learners never lose their progress.",
    "Next, I plan to integrate WebSockets for sub-second bidirectional audio streaming."
  ]
};

// --- BACKEND PROXY CALL (/api/chat) ---
async function callGeminiStructured(history, userText, scenario, customGoal) {
  const systemPrompt = `You are FluentBuddy, an expert AI English speaking and communication coach.
Active Roleplay Persona: ${scenario.persona} (${scenario.difficulty}).
Context & Directive: ${scenario.systemDirective}
${customGoal ? `User's Specific Practice Goal: ${customGoal}` : ''}

Analyze the user's latest message and respond strictly in valid JSON matching the schema:
1. "reply": An authentic, engaging conversational response (2-3 sentences max) in character, ending with a natural follow-up question to keep the user speaking.
2. "needsUpgrade": Boolean — true if the user's message has grammar mistakes, awkward phrasing, filler words ("um", "like", "basically"), or could sound noticeably more natural/confident for this scenario.
3. "upgradedSentence": A smoother, natural, native-level way to express the user's exact thought (provide even if needsUpgrade is false, as a polished alternative).
4. "critiqueReason": A concise 1-sentence coaching tip explaining why the upgraded phrasing works better (e.g., tone, word choice, or removing fillers).
5. "dailyVocab": One practical, high-value daily English word or idiom relevant to this conversation, with "word", "phonetic" (IPA), "meaning", and "example".
6. "followUpHints": Exactly 3 natural, varied sample replies the user could say next (ranging from simple to expressive).
7. "fluencyDelta": Integer from 65 to 98 rating the clarity, grammar, and naturalness of the user's message.`;

  const responseSchema = {
    type: 'OBJECT',
    properties: {
      reply: { type: 'STRING' },
      needsUpgrade: { type: 'BOOLEAN' },
      upgradedSentence: { type: 'STRING' },
      critiqueReason: { type: 'STRING' },
      dailyVocab: {
        type: 'OBJECT',
        properties: {
          word: { type: 'STRING' },
          phonetic: { type: 'STRING' },
          meaning: { type: 'STRING' },
          example: { type: 'STRING' }
        },
        required: ['word', 'phonetic', 'meaning', 'example']
      },
      followUpHints: {
        type: 'ARRAY',
        items: { type: 'STRING' }
      },
      fluencyDelta: { type: 'INTEGER' }
    },
    required: [
      'reply',
      'needsUpgrade',
      'upgradedSentence',
      'critiqueReason',
      'dailyVocab',
      'followUpHints',
      'fluencyDelta'
    ]
  };

  const recentTurns = history.slice(-6).map((m) => ({
    role: m.sender === 'user' ? 'user' : 'model',
    parts: [{ text: m.text }]
  }));

  const contents = [
    ...recentTurns,
    { role: 'user', parts: [{ text: userText }] }
  ];

  const maxRetries = 2;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents,
          systemInstruction: systemPrompt,
          responseSchema
        })
      });

      if (!response.ok) throw new Error(`Server error: ${response.status}`);
      const data = await response.json();
      if (!data?.text) throw new Error('Empty model payload');
      return JSON.parse(data.text);
    } catch (err) {
      if (attempt === maxRetries) throw err;
      await new Promise((r) => setTimeout(r, 600 * Math.pow(2, attempt)));
    }
  }
}

// --- RESILIENT LOCAL FALLBACK ENGINE ---
function buildFallbackResponse(userText, scenario) {
  const cleaned = userText
    .replace(/\b(um|uh|like|basically|actually)\b,?\s*/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
  const capitalized = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
  const hadFillers = cleaned.length < userText.trim().length;

  const fallbackVocabByMode = {
    friends: {
      word: 'catch up on',
      phonetic: '/kætʃ ʌp ɒn/',
      meaning: 'To talk with someone you have not seen in a while and share recent news.',
      example: "Let's grab coffee this weekend and catch up on everything!"
    },
    professors: {
      word: 'clarify',
      phonetic: '/ˈklær.ɪ.faɪ/',
      meaning: 'To make a point or question clearer and easier to understand.',
      example: 'Could you clarify the evaluation criteria for the final lab demo?'
    },
    interviews: {
      word: 'streamline',
      phonetic: '/ˈstriːm.laɪn/',
      meaning: 'To make a process or system simpler, faster, and more efficient.',
      example: 'We streamlined API response handling by batching schema outputs.'
    },
    errands: {
      word: 'grab',
      phonetic: '/ɡræb/',
      meaning: 'Casual, natural way to say get, buy, or pick up quickly.',
      example: "I'd love to grab an iced latte to go, please."
    },
    custom: {
      word: 'elaborate on',
      phonetic: '/ɪˈlæb.ə.reɪt ɒn/',
      meaning: 'To explain an idea in greater detail.',
      example: 'Could you elaborate on how you tested that module?'
    }
  };

  return {
    reply: `That makes a lot of sense! Looking at it from a ${scenario.label.toLowerCase()} perspective, how would you walk someone through the most important part of that?`,
    needsUpgrade: hadFillers || userText.trim().split(' ').length < 5,
    upgradedSentence: hadFillers
      ? `${capitalized}${/[.!?]$/.test(capitalized) ? '' : '.'}`
      : `From my perspective, ${userText.charAt(0).toLowerCase() + userText.slice(1)}${/[.!?]$/.test(userText) ? '' : '.'}`,
    critiqueReason: hadFillers
      ? 'Removing conversational filler words makes your delivery sound noticeably sharper and more confident.'
      : 'Adding a brief framing phrase helps connect your point smoothly.',
    dailyVocab: fallbackVocabByMode[scenario.id] || fallbackVocabByMode.custom,
    followUpHints: [
      'The most important part is keeping the explanation clear and structured.',
      'Let me give you a quick real-world example of how that works.',
      'Honestly, I found that practicing out loud made a huge difference.'
    ],
    fluencyDelta: hadFillers ? 78 : 88
  };
}

export default function App() {
  // --- PERSISTENT STATE ---
  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem('fb_dark_mode');
    return saved !== null ? JSON.parse(saved) : true;
  });

  const [activeScenarioId, setActiveScenarioId] = useState('friends');
  const [customScenario, setCustomScenario] = useState(DEMO_SEED.customScenario);
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [customInputTitle, setCustomInputTitle] = useState('');
  const [customInputGoal, setCustomInputGoal] = useState('');
  const [customDifficulty, setCustomDifficulty] = useState('Executive & Structured');

  const [messages, setMessages] = useState(() => {
    const saved = localStorage.getItem('fb_messages');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch {}
    }
    return [
      {
        id: 'init-1',
        sender: 'ai',
        text: PRESET_SCENARIOS[0].greeting,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        vocab: {
          word: 'catch up',
          phonetic: '/kætʃ ʌp/',
          meaning: 'To reconnect with someone and share what has happened recently.',
          example: "Let's grab lunch soon so we can catch up!"
        }
      }
    ];
  });

  const [wordBank, setWordBank] = useState(() => {
    const saved = localStorage.getItem('fb_wordbank');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {}
    }
    return [
      {
        word: 'catch up',
        phonetic: '/kætʃ ʌp/',
        meaning: 'To reconnect with someone and share what has happened recently.',
        example: "Let's grab lunch soon so we can catch up!",
        category: 'Vocabulary'
      }
    ];
  });

  const [streak, setStreak] = useState(() => Number(localStorage.getItem('fb_streak')) || 4);
  const [fluencyScores, setFluencyScores] = useState([84]);
  const [hints, setHints] = useState([
    "Things have been pretty busy with classes and coding projects, how about you?",
    "Not too bad! I've actually been working on a new AI app this week.",
    "Honestly, I'm just glad the weekend is almost here!"
  ]);

  // --- UI & VOICE CONTROLS ---
  const [inputText, setInputText] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [speechRate, setSpeechRate] = useState(1.0);
  const [speakingMsgId, setSpeakingMsgId] = useState(null);
  const [expandedUpgrades, setExpandedUpgrades] = useState({});
  const [showHints, setShowHints] = useState(false);
  const [showWordBank, setShowWordBank] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [copiedReport, setCopiedReport] = useState(false);
  const [demoToast, setDemoToast] = useState(false);

  // Quiz state inside Word Bank
  const [quizMode, setQuizMode] = useState(false);
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizScore, setQuizScore] = useState(0);
  const [quizSelected, setQuizSelected] = useState(null);

  const chatEndRef = useRef(null);
  const recognitionRef = useRef(null);

  const activeScenario =
    activeScenarioId === 'custom'
      ? customScenario
      : PRESET_SCENARIOS.find((s) => s.id === activeScenarioId) || PRESET_SCENARIOS[0];

  // --- SYNC TO LOCALSTORAGE ---
  useEffect(() => {
    localStorage.setItem('fb_dark_mode', JSON.stringify(darkMode));
  }, [darkMode]);

  useEffect(() => {
    localStorage.setItem('fb_messages', JSON.stringify(messages));
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  useEffect(() => {
    localStorage.setItem('fb_wordbank', JSON.stringify(wordBank));
  }, [wordBank]);

  useEffect(() => {
    localStorage.setItem('fb_streak', String(streak));
  }, [streak]);

  // --- SETUP WEB SPEECH RECOGNITION ---
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.interimResults = true;
    recognition.continuous = false;

    recognition.onresult = (event) => {
      let transcript = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }
      setInputText(transcript);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognition.onerror = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
  }, []);

  const toggleListening = () => {
    if (!recognitionRef.current) {
      alert('Speech recognition is supported in Chrome, Edge, and Safari. You can also type your message directly!');
      return;
    }
    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      window.speechSynthesis?.cancel();
      setInputText('');
      recognitionRef.current.start();
      setIsListening(true);
    }
  };

  const speakText = (text, id = null) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    utterance.rate = speechRate;
    utterance.onstart = () => setSpeakingMsgId(id);
    utterance.onend = () => setSpeakingMsgId(null);
    utterance.onerror = () => setSpeakingMsgId(null);
    window.speechSynthesis.speak(utterance);
  };

  const handleSelectScenario = (scenario) => {
    setActiveScenarioId(scenario.id);
    setShowHints(false);
    const introMsg = {
      id: `sys-${Date.now()}`,
      sender: 'ai',
      text: scenario.greeting,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    setMessages([introMsg]);
    if (autoSpeak) speakText(scenario.greeting, introMsg.id);
  };

  const handleLaunchCustomScenario = (e) => {
    e.preventDefault();
    if (!customInputTitle.trim()) return;
    const newCustom = {
      id: 'custom',
      label: 'Custom Scenario',
      persona: customInputTitle.trim(),
      difficulty: customDifficulty,
      description: customInputGoal.trim() || 'Tailored AI roleplay coaching session.',
      greeting: `Hi! I'm ready to practice "${customInputTitle.trim()}" with you. Whenever you're ready, go ahead and start speaking!`,
      systemDirective: `Act as ${customInputTitle.trim()}. ${customInputGoal.trim() ? `Focus coaching on: ${customInputGoal.trim()}.` : ''} Maintain a ${customDifficulty} standard.`
    };
    setCustomScenario(newCustom);
    setShowCustomModal(false);
    handleSelectScenario(newCustom);
  };

  const handleLoadDemoData = () => {
    setActiveScenarioId('custom');
    setCustomScenario(DEMO_SEED.customScenario);
    setMessages(DEMO_SEED.messages);
    setWordBank(DEMO_SEED.wordBank);
    setHints(DEMO_SEED.hints);
    setFluencyScores([82, 91]);
    setExpandedUpgrades({ 'd-2': true });
    setDemoToast(true);
    setTimeout(() => setDemoToast(false), 3200);
  };

  const handleSendMessage = async (overrideText = null) => {
    const textToSend = (overrideText !== null ? overrideText : inputText).trim();
    if (!textToSend || isTyping) return;

    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
    }

    const userMsgId = `u-${Date.now()}`;
    const analytics = analyzeUserUtterance(textToSend);
    const userMsg = {
      id: userMsgId,
      sender: 'user',
      text: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      status: 'sent',
      analytics,
      upgrade: null
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputText('');
    setShowHints(false);
    setIsTyping(true);

    let aiStructured;
    try {
      aiStructured = await callGeminiStructured(
        messages,
        textToSend,
        activeScenario,
        customInputGoal
      );
    } catch {
      aiStructured = buildFallbackResponse(textToSend, activeScenario);
    }

    setIsTyping(false);

    // Attach upgrade card to user bubble if helpful
    setMessages((prev) =>
      prev.map((m) =>
        m.id === userMsgId
          ? {
              ...m,
              status: 'read',
              upgrade: aiStructured.needsUpgrade
                ? {
                    improved: aiStructured.upgradedSentence,
                    reason: aiStructured.critiqueReason
                  }
                : null
            }
          : m
      )
    );

    if (aiStructured.needsUpgrade) {
      setExpandedUpgrades((prev) => ({ ...prev, [userMsgId]: true }));
    }

    const aiMsgId = `ai-${Date.now()}`;
    const aiMsg = {
      id: aiMsgId,
      sender: 'ai',
      text: aiStructured.reply,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      vocab: aiStructured.dailyVocab
    };

    setMessages((prev) => [...prev, aiMsg]);

    if (Array.isArray(aiStructured.followUpHints) && aiStructured.followUpHints.length > 0) {
      setHints(aiStructured.followUpHints);
    }

    if (typeof aiStructured.fluencyDelta === 'number') {
      setFluencyScores((prev) => [...prev, aiStructured.fluencyDelta]);
    }

    // Save new vocabulary & upgraded sentence into Word Bank
    setWordBank((prev) => {
      const next = [...prev];
      if (
        aiStructured.dailyVocab?.word &&
        !next.some((item) => item.word.toLowerCase() === aiStructured.dailyVocab.word.toLowerCase())
      ) {
        next.unshift({
          ...aiStructured.dailyVocab,
          category: 'Vocabulary'
        });
      }
      if (
        aiStructured.needsUpgrade &&
        aiStructured.upgradedSentence &&
        !next.some((item) => item.word === aiStructured.upgradedSentence)
      ) {
        next.unshift({
          word: aiStructured.upgradedSentence,
          phonetic: 'Upgraded Phrasing',
          meaning: aiStructured.critiqueReason,
          example: `Original: "${textToSend}"`,
          category: 'Sentence Upgrade'
        });
      }
      return next;
    });

    if (autoSpeak) {
      speakText(aiStructured.reply, aiMsgId);
    }
  };

  // --- COMPUTED TELEMETRY FOR HEADER & SESSION REPORT ---
  const userMessages = messages.filter((m) => m.sender === 'user');
  const totalWordsSpoken = userMessages.reduce(
    (sum, m) => sum + (m.analytics?.wordCount || m.text.split(/\s+/).length),
    0
  );
  const totalFillers = userMessages.reduce(
    (sum, m) => sum + (m.analytics?.fillerCount || 0),
    0
  );
  const upgradedMessages = userMessages.filter((m) => m.upgrade);
  const cleanMessagesCount = userMessages.length - upgradedMessages.length;
  const grammarAccuracy =
    userMessages.length > 0
      ? Math.round((cleanMessagesCount / userMessages.length) * 100)
      : 92;
  const avgFluency =
    fluencyScores.length > 0
      ? Math.round(fluencyScores.reduce((a, b) => a + b, 0) / fluencyScores.length)
      : 85;

  const handleCopyReport = () => {
    const summary = `FluentBuddy AI Coaching Report (${activeScenario.persona})
• Overall Fluency Score: ${avgFluency}/100
• Grammar & Tone Accuracy: ${grammarAccuracy}%
• Words Spoken: ${totalWordsSpoken} | Filler Words: ${totalFillers}
• New Vocabulary Mastered: ${wordBank.slice(0, 3).map((w) => w.word).join(', ')}`;
    navigator.clipboard?.writeText(summary);
    setCopiedReport(true);
    setTimeout(() => setCopiedReport(false), 2500);
  };

  // --- THEME CLASSES ---
  const bgMain = darkMode ? 'bg-[#0b141a] text-[#e9edef]' : 'bg-[#efeae2] text-[#111b21]';
  const bgHeader = darkMode ? 'bg-[#202c33] border-[#2a3942]' : 'bg-[#008069] text-white border-[#006d59]';
  const bgSubBar = darkMode ? 'bg-[#111b21] border-[#2a3942]' : 'bg-[#f0f2f5] border-[#d1d7db]';
  const bubbleAi = darkMode ? 'bg-[#202c33] text-[#e9edef]' : 'bg-white text-[#111b21] shadow-sm';
  const bubbleUser = darkMode ? 'bg-[#005c4b] text-[#e9edef]' : 'bg-[#d9fdd3] text-[#111b21] shadow-sm';
  const cardSurface = darkMode ? 'bg-[#182229] border-[#2a3942]' : 'bg-white border-[#d1d7db]';

  return (
    <div className={`min-h-screen flex flex-col font-sans transition-colors duration-200 ${bgMain}`}>
      {/* TOP WHATSAPP-INSPIRED HEADER */}
      <header className={`sticky top-0 z-30 border-b px-3 sm:px-5 py-2.5 flex items-center justify-between gap-2 ${bgHeader}`}>
        <div className="flex items-center gap-3 min-w-0">
          <div className="relative flex-shrink-0">
            <div className="w-10 h-10 rounded-full bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center font-bold text-emerald-300">
              <Sparkles className="w-5 h-5" />
            </div>
            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-[#202c33]" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="font-semibold text-base sm:text-lg truncate">FluentBuddy AI</h1>
              <span className="hidden md:inline-flex items-center gap-1 text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-200 border border-emerald-400/30 font-medium">
                <ShieldCheck className="w-3 h-3" /> Gemini Structured Engine
              </span>
            </div>
            <p className={`text-xs truncate ${darkMode ? 'text-[#8696a0]' : 'text-emerald-100'}`}>
              {isTyping ? 'analyzing speech & drafting feedback...' : `${activeScenario.persona} • online`}
            </p>
          </div>
        </div>

        {/* HEADER ACTION PILLS */}
        <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
          <button
            onClick={handleLoadDemoData}
            title="Populate a sample technical interview session for recruiters & visitors"
            className={`px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition cursor-pointer ${
              darkMode
                ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30 hover:bg-amber-500/25'
                : 'bg-white/15 text-white border border-white/25 hover:bg-white/25'
            }`}
          >
            <Database className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Load Demo Data</span>
          </button>

          <button
            onClick={() => setShowReportModal(true)}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
              darkMode
                ? 'bg-emerald-500 text-[#0b141a] hover:bg-emerald-400'
                : 'bg-white text-[#008069] hover:bg-emerald-50'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Session Report</span>
          </button>

          <button
            onClick={() => {
              setQuizMode(false);
              setShowWordBank(true);
            }}
            className={`relative px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition cursor-pointer ${
              darkMode
                ? 'bg-[#2a3942] text-[#e9edef] hover:bg-[#374852]'
                : 'bg-white/15 text-white hover:bg-white/25'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Word Bank</span>
            <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-emerald-500 text-[#0b141a]">
              {wordBank.length}
            </span>
          </button>

          <button
            onClick={() => setDarkMode((d) => !d)}
            aria-label="Toggle theme"
            className={`p-2 rounded-lg transition cursor-pointer ${
              darkMode ? 'hover:bg-[#2a3942] text-[#aebac1]' : 'hover:bg-white/15 text-white'
            }`}
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* TELEMETRY & ROLEPLAY SELECTOR BAR */}
      <div className={`border-b px-3 sm:px-5 py-2 flex flex-wrap items-center justify-between gap-2 ${bgSubBar}`}>
        {/* Scenario Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
          {PRESET_SCENARIOS.map((sc) => {
            const Icon = sc.icon;
            const active = activeScenarioId === sc.id;
            return (
              <button
                key={sc.id}
                onClick={() => handleSelectScenario(sc)}
                className={`px-2.5 py-1 rounded-full text-xs font-medium flex items-center gap-1.5 whitespace-nowrap transition cursor-pointer ${
                  active
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : darkMode
                    ? 'bg-[#202c33] text-[#aebac1] hover:bg-[#2a3942]'
                    : 'bg-white text-[#54656f] border border-[#d1d7db] hover:bg-gray-50'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {sc.label}
              </button>
            );
          })}

          <button
            onClick={() => setShowCustomModal(true)}
            className={`px-2.5 py-1 rounded-full text-xs font-medium flex items-center gap-1.5 whitespace-nowrap transition cursor-pointer ${
              activeScenarioId === 'custom'
                ? 'bg-purple-600 text-white shadow-sm'
                : darkMode
                ? 'bg-purple-500/15 text-purple-300 border border-purple-500/30 hover:bg-purple-500/25'
                : 'bg-purple-50 text-purple-700 border border-purple-200 hover:bg-purple-100'
            }`}
          >
            <PlusCircle className="w-3.5 h-3.5" />
            {activeScenarioId === 'custom' ? `Custom: ${customScenario.persona.slice(0, 20)}...` : 'Custom Scenario'}
          </button>
        </div>

        {/* Live Telemetry & Voice Speed */}
        <div className="flex items-center gap-3 text-xs">
          <div className="hidden lg:flex items-center gap-3">
            <span className="flex items-center gap-1 font-medium text-emerald-500">
              <Zap className="w-3.5 h-3.5" /> Fluency: {avgFluency}/100
            </span>
            <span className={darkMode ? 'text-[#8696a0]' : 'text-[#54656f]'}>
              Words: <strong>{totalWordsSpoken}</strong>
            </span>
            <span className={darkMode ? 'text-[#8696a0]' : 'text-[#54656f]'}>
              Fillers: <strong className={totalFillers > 0 ? 'text-amber-400' : 'text-emerald-400'}>{totalFillers}</strong>
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setAutoSpeak((a) => !a)}
              className={`px-2 py-1 rounded text-[11px] font-medium border transition cursor-pointer ${
                autoSpeak
                  ? darkMode
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                    : 'bg-emerald-50 border-emerald-300 text-emerald-700'
                  : darkMode
                  ? 'bg-[#202c33] border-[#2a3942] text-[#8696a0]'
                  : 'bg-white border-[#d1d7db] text-[#54656f]'
              }`}
            >
              {autoSpeak ? 'Auto-Voice ON' : 'Muted'}
            </button>

            <button
              onClick={() => setSpeechRate((r) => (r === 1.0 ? 0.8 : r === 0.8 ? 1.2 : 1.0))}
              title="Toggle AI speaking speed"
              className={`px-2 py-1 rounded text-[11px] font-mono border transition cursor-pointer ${
                darkMode
                  ? 'bg-[#202c33] border-[#2a3942] text-[#aebac1] hover:bg-[#2a3942]'
                  : 'bg-white border-[#d1d7db] text-[#54656f] hover:bg-gray-50'
              }`}
            >
              {speechRate.toFixed(1)}x
            </button>
          </div>
        </div>
      </div>

      {/* DEMO LOADED NOTIFICATION BANNER */}
      {demoToast && (
        <div className="bg-amber-500/20 border-b border-amber-500/40 px-4 py-2 text-xs text-center text-amber-200 flex items-center justify-center gap-2">
          <Sparkles className="w-4 h-4 text-amber-400" />
          <span>
            Loaded sample <strong>AI Engineering Interview</strong> session! Click <strong>Session Report</strong> in the header to view the executive breakdown.
          </span>
        </div>
      )}

      {/* CHAT CONVERSATION STREAM */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-3 sm:px-6 py-4 overflow-y-auto space-y-4">
        {/* Scenario Context Banner */}
        <div className="flex justify-center">
          <div
            className={`max-w-lg text-center px-4 py-2 rounded-xl text-xs border ${
              darkMode
                ? 'bg-[#182229]/90 border-[#2a3942] text-[#8696a0]'
                : 'bg-[#fff3c4]/80 border-[#f5e193] text-[#54656f]'
            }`}
          >
            <span className="font-semibold text-emerald-500">{activeScenario.difficulty}:</span>{' '}
            {activeScenario.description}
          </div>
        </div>

        {messages.map((msg) => {
          const isUser = msg.sender === 'user';
          const upgradeOpen = !!expandedUpgrades[msg.id];

          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
            >
              {/* Speech Analytics Micro-Badge on User Messages */}
              {isUser && msg.analytics && (
                <div className="mb-1 flex items-center gap-1.5">
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium ${
                      msg.analytics.badgeType === 'positive'
                        ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                        : msg.analytics.badgeType === 'warning'
                        ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                        : 'bg-slate-500/15 text-slate-400 border border-slate-500/30'
                    }`}
                  >
                    {msg.analytics.badgeType === 'positive' ? (
                      <Check className="w-2.5 h-2.5" />
                    ) : (
                      <AlertCircle className="w-2.5 h-2.5" />
                    )}
                    {msg.analytics.badge}
                  </span>
                </div>
              )}

              {/* Chat Bubble */}
              <div
                className={`max-w-[88%] sm:max-w-[76%] rounded-2xl px-4 py-2.5 relative ${
                  isUser ? `${bubbleUser} rounded-tr-sm` : `${bubbleAi} rounded-tl-sm`
                }`}
              >
                <p className="text-sm sm:text-[15px] leading-relaxed whitespace-pre-wrap">
                  {msg.text}
                </p>

                {/* Bubble Footer: Listen Button + Timestamp + Read Receipt */}
                <div className="mt-1.5 flex items-center justify-between gap-4 text-[11px] opacity-75">
                  <button
                    onClick={() => speakText(msg.text, msg.id)}
                    className="inline-flex items-center gap-1 hover:opacity-100 font-medium cursor-pointer"
                  >
                    <Volume2
                      className={`w-3.5 h-3.5 ${
                        speakingMsgId === msg.id ? 'text-emerald-400 animate-pulse' : ''
                      }`}
                    />
                    <span>{speakingMsgId === msg.id ? 'Playing...' : 'Listen'}</span>
                  </button>

                  <div className="flex items-center gap-1">
                    <span>{msg.timestamp}</span>
                    {isUser && <CheckCheck className="w-3.5 h-3.5 text-sky-400" />}
                  </div>
                </div>

                {/* Daily Vocabulary Card Inside AI Bubble */}
                {!isUser && msg.vocab && (
                  <div
                    className={`mt-3 pt-2.5 border-t text-xs ${
                      darkMode ? 'border-[#2a3942]' : 'border-gray-200'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-400 uppercase tracking-wider text-[10px]">
                        <Sparkles className="w-3 h-3" /> Daily Word / Idiom
                      </span>
                      <button
                        onClick={() => speakText(`${msg.vocab.word}. ${msg.vocab.example}`)}
                        className="text-[11px] text-emerald-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Play className="w-3 h-3" /> Pronounce
                      </button>
                    </div>
                    <div className="mt-1 flex items-baseline gap-2 flex-wrap">
                      <span className="font-bold text-sm">{msg.vocab.word}</span>
                      <span className="font-mono text-[11px] opacity-70">{msg.vocab.phonetic}</span>
                    </div>
                    <p className="mt-0.5 opacity-90">{msg.vocab.meaning}</p>
                    <p className="mt-1 italic opacity-75">"{msg.vocab.example}"</p>
                  </div>
                )}
              </div>

              {/* Collapsible "Better Way to Say It" Grammar & Fluency Card */}
              {isUser && msg.upgrade && (
                <div className="max-w-[88%] sm:max-w-[76%] mt-1.5">
                  <button
                    onClick={() =>
                      setExpandedUpgrades((prev) => ({ ...prev, [msg.id]: !prev[msg.id] }))
                    }
                    className={`w-full px-3 py-1.5 rounded-xl text-xs font-medium flex items-center justify-between gap-2 border transition cursor-pointer ${
                      darkMode
                        ? 'bg-[#182229] border-emerald-500/30 text-emerald-300 hover:bg-[#202c33]'
                        : 'bg-white border-emerald-300 text-emerald-800 hover:bg-emerald-50'
                    }`}
                  >
                    <span className="flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                      Better way to say it
                    </span>
                    {upgradeOpen ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </button>

                  {upgradeOpen && (
                    <div
                      className={`mt-1 p-3 rounded-xl border text-xs space-y-1.5 ${cardSurface}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-medium text-emerald-400 leading-relaxed">
                          "{msg.upgrade.improved}"
                        </p>
                        <button
                          onClick={() => speakText(msg.upgrade.improved)}
                          title="Listen to natural phrasing"
                          className="p-1 rounded hover:bg-emerald-500/20 text-emerald-400 flex-shrink-0 cursor-pointer"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <p className="opacity-75 leading-relaxed">{msg.upgrade.reason}</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {isTyping && (
          <div className="flex items-start">
            <div className={`px-4 py-3 rounded-2xl rounded-tl-sm text-xs flex items-center gap-2 ${bubbleAi}`}>
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-bounce" />
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-bounce [animation-delay:150ms]" />
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-bounce [animation-delay:300ms]" />
            </div>
          </div>
        )}

        <div ref={chatEndRef} />
      </main>

      {/* "STUCK? HINT ME" DRAWER */}
      {showHints && (
        <div className={`border-t px-3 sm:px-6 py-3 ${bgSubBar}`}>
          <div className="max-w-4xl mx-auto">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-amber-400 flex items-center gap-1.5">
                <Lightbulb className="w-4 h-4" /> Natural Reply Starters (Tap to speak or send)
              </span>
              <button
                onClick={() => setShowHints(false)}
                className="text-xs opacity-70 hover:opacity-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
              {hints.map((hint, idx) => (
                <div
                  key={idx}
                  className={`p-2.5 rounded-xl border text-xs flex flex-col justify-between gap-2 ${cardSurface}`}
                >
                  <p className="leading-relaxed">"{hint}"</p>
                  <div className="flex items-center justify-between pt-1 border-t border-gray-500/20">
                    <button
                      onClick={() => speakText(hint)}
                      className="inline-flex items-center gap-1 text-emerald-400 hover:underline cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5" /> Hear it
                    </button>
                    <button
                      onClick={() => handleSendMessage(hint)}
                      className="inline-flex items-center gap-1 font-semibold text-sky-400 hover:underline cursor-pointer"
                    >
                      Use reply <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* BOTTOM VOICE & TEXT COMPOSER */}
      <footer className={`sticky bottom-0 border-t px-3 sm:px-6 py-2.5 ${bgSubBar}`}>
        <div className="max-w-4xl mx-auto flex items-center gap-2">
          <button
            onClick={() => setShowHints((h) => !h)}
            title="Stuck? Get 3 smart reply hints"
            className={`p-2.5 rounded-full transition flex-shrink-0 cursor-pointer ${
              showHints
                ? 'bg-amber-500 text-[#0b141a]'
                : darkMode
                ? 'bg-[#202c33] text-amber-400 hover:bg-[#2a3942]'
                : 'bg-white text-amber-600 border border-[#d1d7db] hover:bg-amber-50'
            }`}
          >
            <Lightbulb className="w-5 h-5" />
          </button>

          <div
            className={`flex-1 flex items-center rounded-full px-4 py-2 border ${
              darkMode
                ? 'bg-[#2a3942] border-[#374852] text-[#e9edef]'
                : 'bg-white border-[#d1d7db] text-[#111b21]'
            }`}
          >
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSendMessage();
              }}
              placeholder={
                isListening
                  ? 'Listening... speak in English now'
                  : 'Tap mic to speak or type your reply...'
              }
              className="w-full bg-transparent text-sm focus:outline-none"
            />
          </div>

          {inputText.trim() ? (
            <button
              onClick={() => handleSendMessage()}
              disabled={isTyping}
              aria-label="Send message"
              className="p-3 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white shadow-md transition flex-shrink-0 cursor-pointer disabled:opacity-50"
            >
              <Send className="w-5 h-5" />
            </button>
          ) : (
            <button
              onClick={toggleListening}
              aria-label="Toggle microphone"
              className={`p-3 rounded-full shadow-md transition flex-shrink-0 cursor-pointer ${
                isListening
                  ? 'bg-rose-600 text-white animate-pulse ring-4 ring-rose-500/30'
                  : 'bg-emerald-600 hover:bg-emerald-500 text-white'
              }`}
            >
              {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            </button>
          )}
        </div>
      </footer>

      {/* --- CUSTOM SCENARIO BUILDER MODAL --- */}
      {showCustomModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className={`w-full max-w-md rounded-2xl border p-5 space-y-4 shadow-2xl ${cardSurface}`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Layers className="w-5 h-5 text-purple-400" />
                <h2 className="font-bold text-base">Custom AI Roleplay Scenario</h2>
              </div>
              <button onClick={() => setShowCustomModal(false)} className="opacity-70 hover:opacity-100 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleLaunchCustomScenario} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">Who are you talking to?</label>
                <input
                  type="text"
                  required
                  value={customInputTitle}
                  onChange={(e) => setCustomInputTitle(e.target.value)}
                  placeholder="e.g., Technical Interviewer at Google, Thesis Panel, Client Demo"
                  className={`w-full px-3 py-2 rounded-xl border focus:outline-none ${
                    darkMode ? 'bg-[#202c33] border-[#374852]' : 'bg-gray-50 border-gray-300'
                  }`}
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">Specific Topic or Goal (Optional)</label>
                <textarea
                  rows={2}
                  value={customInputGoal}
                  onChange={(e) => setCustomInputGoal(e.target.value)}
                  placeholder="e.g., Defending my full-stack AI project architecture without filler words"
                  className={`w-full px-3 py-2 rounded-xl border focus:outline-none ${
                    darkMode ? 'bg-[#202c33] border-[#374852]' : 'bg-gray-50 border-gray-300'
                  }`}
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">Coaching Rigor</label>
                <select
                  value={customDifficulty}
                  onChange={(e) => setCustomDifficulty(e.target.value)}
                  className={`w-full px-3 py-2 rounded-xl border focus:outline-none ${
                    darkMode ? 'bg-[#202c33] border-[#374852]' : 'bg-gray-50 border-gray-300'
                  }`}
                >
                  <option>Casual & Idiomatic</option>
                  <option>Polite & Academic</option>
                  <option>Executive & Structured</option>
                </select>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCustomModal(false)}
                  className="px-3.5 py-2 rounded-xl border border-gray-500/30 hover:bg-gray-500/10 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-semibold cursor-pointer"
                >
                  Start Custom Roleplay
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- EXECUTIVE SESSION REPORT MODAL --- */}
      {showReportModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className={`w-full max-w-2xl rounded-2xl border p-5 sm:p-6 space-y-5 shadow-2xl my-8 ${cardSurface}`}>
            <div className="flex items-start justify-between gap-3 border-b border-gray-500/20 pb-4">
              <div>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
                  <Award className="w-3.5 h-3.5" /> Executive Communication Telemetry
                </span>
                <h2 className="text-lg sm:text-xl font-bold mt-0.5">Session Performance Report</h2>
                <p className="text-xs opacity-75">Scenario: {activeScenario.persona}</p>
              </div>
              <button
                onClick={() => setShowReportModal(false)}
                className="p-1.5 rounded-lg hover:bg-gray-500/20 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* 4 KPI GAUGES */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className={`p-3 rounded-xl border ${darkMode ? 'bg-[#202c33] border-[#2a3942]' : 'bg-gray-50 border-gray-200'}`}>
                <p className="text-[11px] opacity-70">Fluency Score</p>
                <p className="text-2xl font-bold text-emerald-400 mt-0.5">{avgFluency}<span className="text-xs opacity-60">/100</span></p>
              </div>
              <div className={`p-3 rounded-xl border ${darkMode ? 'bg-[#202c33] border-[#2a3942]' : 'bg-gray-50 border-gray-200'}`}>
                <p className="text-[11px] opacity-70">Grammar & Tone</p>
                <p className="text-2xl font-bold text-sky-400 mt-0.5">{grammarAccuracy}%</p>
              </div>
              <div className={`p-3 rounded-xl border ${darkMode ? 'bg-[#202c33] border-[#2a3942]' : 'bg-gray-50 border-gray-200'}`}>
                <p className="text-[11px] opacity-70">Words Spoken</p>
                <p className="text-2xl font-bold mt-0.5">{totalWordsSpoken}</p>
              </div>
              <div className={`p-3 rounded-xl border ${darkMode ? 'bg-[#202c33] border-[#2a3942]' : 'bg-gray-50 border-gray-200'}`}>
                <p className="text-[11px] opacity-70">Filler Words</p>
                <p className={`text-2xl font-bold mt-0.5 ${totalFillers > 0 ? 'text-amber-400' : 'text-emerald-400'}`}>
                  {totalFillers}
                </p>
              </div>
            </div>

            {/* TOP SENTENCE UPGRADES */}
            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider opacity-80">
                Key Sentence Upgrades ({upgradedMessages.length})
              </h3>
              {upgradedMessages.length > 0 ? (
                <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                  {upgradedMessages.map((m) => (
                    <div
                      key={m.id}
                      className={`p-3 rounded-xl border text-xs space-y-1 ${
                        darkMode ? 'bg-[#202c33]/70 border-[#2a3942]' : 'bg-gray-50 border-gray-200'
                      }`}
                    >
                      <p className="line-through opacity-60">"{m.text}"</p>
                      <p className="font-semibold text-emerald-400">"{m.upgrade.improved}"</p>
                      <p className="opacity-75">{m.upgrade.reason}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs opacity-75 italic">
                  Your sentences were clear and natural! Try speaking longer multi-clause responses to challenge your vocabulary.
                </p>
              )}
            </div>

            {/* VOCABULARY MASTERED */}
            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider opacity-80">
                Vocabulary & Phrases Saved ({wordBank.length})
              </h3>
              <div className="flex flex-wrap gap-2">
                {wordBank.slice(0, 6).map((item, i) => (
                  <span
                    key={i}
                    className="px-2.5 py-1 rounded-lg text-xs font-medium bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                  >
                    {item.word}
                  </span>
                ))}
              </div>
            </div>

            {/* FOOTER ACTIONS */}
            <div className="pt-3 border-t border-gray-500/20 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs opacity-70">Daily Streak: 🔥 {streak} days</span>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleCopyReport}
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  {copiedReport ? 'Copied Summary!' : 'Copy Progress Summary'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- SAVED WORD BANK & MINI-QUIZ DRAWER --- */}
      {showWordBank && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex justify-end">
          <div className={`w-full max-w-md h-full border-l p-5 flex flex-col justify-between overflow-y-auto ${cardSurface}`}>
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-gray-500/20 pb-3">
                <div className="flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-emerald-400" />
                  <h2 className="font-bold text-base">My Word Bank ({wordBank.length})</h2>
                </div>
                <div className="flex items-center gap-2">
                  {wordBank.length >= 2 && (
                    <button
                      onClick={() => {
                        setQuizMode((q) => !q);
                        setQuizIndex(0);
                        setQuizScore(0);
                        setQuizSelected(null);
                      }}
                      className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-500 cursor-pointer"
                    >
                      {quizMode ? 'View List' : 'Mini-Quiz'}
                    </button>
                  )}
                  <button onClick={() => setShowWordBank(false)} className="p-1 opacity-70 hover:opacity-100 cursor-pointer">
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {quizMode ? (
                <div className="space-y-4 py-2">
                  {quizIndex < Math.min(3, wordBank.length) ? (
                    (() => {
                      const currentItem = wordBank[quizIndex];
                      const distractors = wordBank
                        .filter((_, idx) => idx !== quizIndex)
                        .slice(0, 2)
                        .map((d) => d.word);
                      while (distractors.length < 2) {
                        distractors.push(distractors.length === 0 ? 'articulate' : 'streamline');
                      }
                      const options = [currentItem.word, ...distractors].sort();

                      return (
                        <div className="space-y-3 text-xs">
                          <span className="text-emerald-400 font-semibold">
                            Question {quizIndex + 1} of {Math.min(3, wordBank.length)}
                          </span>
                          <p className="text-sm font-medium leading-relaxed">
                            Which word or phrase matches this meaning?
                          </p>
                          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 italic">
                            "{currentItem.meaning}"
                          </div>
                          <div className="space-y-2">
                            {options.map((opt) => {
                              const isCorrect = opt === currentItem.word;
                              const isChosen = quizSelected === opt;
                              return (
                                <button
                                  key={opt}
                                  disabled={quizSelected !== null}
                                  onClick={() => {
                                    setQuizSelected(opt);
                                    if (isCorrect) setQuizScore((s) => s + 1);
                                  }}
                                  className={`w-full text-left p-3 rounded-xl border font-medium transition cursor-pointer ${
                                    quizSelected === null
                                      ? 'border-gray-500/30 hover:border-emerald-400'
                                      : isCorrect
                                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                                      : isChosen
                                      ? 'bg-rose-500/20 border-rose-400 text-rose-300'
                                      : 'opacity-50 border-gray-500/20'
                                  }`}
                                >
                                  {opt}
                                </button>
                              );
                            })}
                          </div>
                          {quizSelected !== null && (
                            <button
                              onClick={() => {
                                setQuizSelected(null);
                                setQuizIndex((i) => i + 1);
                              }}
                              className="w-full py-2.5 rounded-xl bg-emerald-600 text-white font-semibold cursor-pointer"
                            >
                              Next Question
                            </button>
                          )}
                        </div>
                      );
                    })()
                  ) : (
                    <div className="text-center py-8 space-y-3">
                      <Trophy className="w-10 h-10 text-amber-400 mx-auto" />
                      <h3 className="font-bold text-base">
                        Quiz Complete! Score: {quizScore} / {Math.min(3, wordBank.length)}
                      </h3>
                      <button
                        onClick={() => setQuizMode(false)}
                        className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
                      >
                        Back to Word Bank
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  {wordBank.map((item, idx) => (
                    <div
                      key={idx}
                      className={`p-3 rounded-xl border text-xs space-y-1.5 ${
                        darkMode ? 'bg-[#202c33] border-[#2a3942]' : 'bg-gray-50 border-gray-200'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="text-[10px] uppercase tracking-wider font-semibold text-emerald-400">
                            {item.category}
                          </span>
                          <h3 className="font-bold text-sm mt-0.5">{item.word}</h3>
                          <span className="font-mono text-[11px] opacity-65">{item.phonetic}</span>
                        </div>
                        <button
                          onClick={() => speakText(item.word)}
                          className="p-1.5 rounded-lg bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25 cursor-pointer"
                        >
                          <Volume2 className="w-4 h-4" />
                        </button>
                      </div>
                      <p className="opacity-90">{item.meaning}</p>
                      <p className="italic opacity-70">{item.example}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <button
              onClick={() => setShowWordBank(false)}
              className="mt-4 w-full py-2.5 rounded-xl border border-gray-500/30 text-xs font-semibold hover:bg-gray-500/10 cursor-pointer"
            >
              Close Word Bank
            </button>
          </div>
        </div>
      )}
    </div>
  );
}