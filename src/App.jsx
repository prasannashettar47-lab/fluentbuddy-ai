import React, { useState, useEffect, useRef } from 'react';
import {
  getOrCreateUserId,
  saveMistake,
  getTopMistakesThisWeek
} from './mistakeStorage';

const SCENARIOS = [
  { id: 'AI Assistant', label: 'AI Assistant', persona: 'FluentBuddy AI (Smart Assistant & Coach)' },
  { id: 'Interviews', label: 'Interviews', persona: 'Alex (Senior Hiring Manager)' },
  { id: 'Professors', label: 'Professors', persona: 'Dr. Aris (CS & Communication Prof)' },
  { id: 'Friends', label: 'Friends', persona: 'Maya (Close Friend)' },
  { id: 'Daily Errands', label: 'Daily Errands', persona: 'Real-World Partner' },
  { id: 'Custom Scenario', label: 'Custom Scenario', persona: 'Custom AI Partner' }
];

const INTERVIEW_QUESTIONS = [
  'Tell me about yourself.',
  'Explain your project.',
  'Why should we hire you?',
  'What is your biggest strength and weakness?',
  'Where do you see yourself in 5 years?'
];

const FILLER_WORDS = ['um', 'uh', 'like', 'basically', 'actually', 'literally', 'you know', 'sort of', 'kind of'];

const SESSION_CHATS_KEY = 'fluentbuddy_session_chats_v1';
const SESSION_INTERVIEW_KEY = 'fluentbuddy_session_interview_v1';

const createModeWelcomeMessage = (modeId) => {
  const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  if (modeId === 'Interviews') {
    return {
      id: `int-q0-${Date.now()}`,
      sender: 'ai',
      text: `Question 1 of 5: ${INTERVIEW_QUESTIONS[0]}`,
      timestamp
    };
  }

  const modeGreetings = {
    'AI Assistant': {
      text: "Hi! I'm FluentBuddy, your AI conversation assistant and English coach. Ask me anything, tell me about your day, or practice an interview answer—I'll reply naturally and show you any grammar fixes or a smoother way to say it!",
      replies: [
        'Can you explain how REST APIs work in simple terms?',
        'Yesterday I have went to a tech meetup and meet new developers.',
        'How should I introduce myself in a software engineering interview?'
      ]
    },
    Professors: {
      text: "Hello! I'm Dr. Aris. Let's discuss your coursework, projects, or technical concepts in clear, confident English. What would you like to talk about today?",
      replies: [
        'Can you review how I explain my database project?',
        'Yesterday I finish my operating systems lab assignment.',
        'How can I sound more formal when emailing a professor?'
      ]
    },
    Friends: {
      text: "Hey! I'm Maya. How's your day going? Tell me what you've been up to lately—no pressure, just casual chat!",
      replies: [
        'Not much, I was coding all morning and now I am tired.',
        'Yesterday I go to a new cafe with my college friends.',
        'What kind of movies or shows do you like watching?'
      ]
    },
    'Daily Errands': {
      text: "Hi there! Let's practice everyday real-world conversations—ordering coffee, asking for directions, tech support, or networking. Where should we start?",
      replies: [
        'Hi, can I order an iced latte with less sugar please?',
        'Excuse me, how do I get to the nearest metro station?',
        'My laptop Wi-Fi keeps disconnecting—can you help me fix it?'
      ]
    },
    'Custom Scenario': {
      text: "Welcome to Custom Scenario mode! Type your topic in the box above (like 'Hackathon pitch' or 'Visa interview') and send your first message to begin.",
      replies: [
        'Let us practice pitching my software project in 60 seconds.',
        'Can we roleplay a phone call with a recruiter?',
        'Help me explain a technical bug to a non-technical teammate.'
      ]
    }
  };

  const selected = modeGreetings[modeId] || modeGreetings['AI Assistant'];

  return {
    id: `welcome-${modeId}-${Date.now()}`,
    sender: 'ai',
    text: selected.text,
    timestamp,
    vocabCard: {
      word: 'articulate',
      ipa: '/ɑːrˈtɪkjələt/',
      meaning: 'Able to express thoughts and ideas clearly and effectively.',
      example: 'Practicing out loud helps you articulate complex ideas with confidence.'
    },
    suggestedReplies: selected.replies
  };
};

const buildDefaultChatsByMode = () => {
  const initial = {};
  for (const s of SCENARIOS) {
    initial[s.id] = [createModeWelcomeMessage(s.id)];
  }
  return initial;
};

const buildDefaultInterviewState = () => ({
  questionIndex: 0,
  awaitingNext: false,
  qaHistory: [],
  finalReport: null
});

const DEMO_CONVERSATION = [
  createModeWelcomeMessage('AI Assistant'),
  {
    id: 'demo-user-1',
    sender: 'user',
    text: 'Yesterday I have went to a tech meetup and meet many new peoples.',
    timestamp: '10:12 AM',
    coaching: {
      hasMistake: true,
      correctedSentence: 'Yesterday, I went to a tech meetup and met many new people.',
      betterWayToAsk: 'I attended a tech meetup yesterday and connected with a lot of new developers.',
      quickTip: "Use simple past ('went' and 'met') with 'yesterday', and remember 'people' is already plural."
    }
  },
  {
    id: 'demo-ai-1',
    sender: 'ai',
    text: 'That sounds like a great experience! Tech meetups are one of the best ways to learn what teams are building locally. Did any particular talk or project catch your attention?',
    timestamp: '10:12 AM',
    vocabCard: {
      word: 'catch your attention',
      ipa: '/kætʃ jɔːr əˈtɛnʃən/',
      meaning: 'To make you notice something because it is interesting or impressive.',
      example: 'A live demo on edge AI really caught my attention during the event.'
    },
    suggestedReplies: [
      'Yes, someone demonstrated a voice AI app built with React!',
      'I mostly went there to practice networking and ask career advice.',
      'What are good questions to ask speakers after a tech talk?'
    ]
  }
];

export default function App() {
  const [scenario, setScenario] = useState('AI Assistant');
  const [customTopic, setCustomTopic] = useState('');

  const [chatsByMode, setChatsByMode] = useState(() => {
    try {
      const saved = sessionStorage.getItem(SESSION_CHATS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        const defaults = buildDefaultChatsByMode();
        const merged = { ...defaults };
        for (const s of SCENARIOS) {
          if (Array.isArray(parsed[s.id]) && parsed[s.id].length > 0) {
            merged[s.id] = parsed[s.id];
          }
        }
        return merged;
      }
    } catch {}
    return buildDefaultChatsByMode();
  });

  const [interviewState, setInterviewState] = useState(() => {
    try {
      const saved = sessionStorage.getItem(SESSION_INTERVIEW_KEY);
      if (saved) {
        return { ...buildDefaultInterviewState(), ...JSON.parse(saved) };
      }
    } catch {}
    return buildDefaultInterviewState();
  });

  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [autoVoice, setAutoVoice] = useState(true);
  const [speechRate, setSpeechRate] = useState(1.0);
  const [showHints, setShowHints] = useState(true);
  const [showReport, setShowReport] = useState(false);
  const [showWordBank, setShowWordBank] = useState(false);
  const [wordBank, setWordBank] = useState(() => [createModeWelcomeMessage('AI Assistant').vocabCard]);
  const [errorBanner, setErrorBanner] = useState('');

  const [topMistakes, setTopMistakes] = useState([]);
  const [drillState, setDrillState] = useState({
    active: false,
    questionNumber: 0,
    currentQuestion: '',
    results: [],
    summary: null
  });

  const [interviewTurnState, setInterviewTurnState] = useState('Your Turn');

  const chatEndRef = useRef(null);
  const recognitionRef = useRef(null);
  const silenceTimerRef = useRef(null);
  const latestTranscriptRef = useRef('');
  const scenarioRef = useRef(scenario);
  const handleSendRef = useRef(null);

  const messages = chatsByMode[scenario] || [];

  const updateModeMessages = (targetMode, updater) => {
    setChatsByMode((prev) => {
      const currentList = prev[targetMode] || [];
      const nextList = typeof updater === 'function' ? updater(currentList) : updater;
      return {
        ...prev,
        [targetMode]: nextList
      };
    });
  };

  useEffect(() => {
    scenarioRef.current = scenario;
  }, [scenario]);

  useEffect(() => {
    try {
      sessionStorage.setItem(SESSION_CHATS_KEY, JSON.stringify(chatsByMode));
    } catch {}
  }, [chatsByMode]);

  useEffect(() => {
    try {
      sessionStorage.setItem(SESSION_INTERVIEW_KEY, JSON.stringify(interviewState));
    } catch {}
  }, [interviewState]);

  useEffect(() => {
    getOrCreateUserId();
    setTopMistakes(getTopMistakesThisWeek(3));
  }, []);

  const refreshTopMistakes = () => {
    setTopMistakes(getTopMistakesThisWeek(3));
  };

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [scenario, messages, isLoading, drillState.summary, interviewState.finalReport]);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.interimResults = true;
    recognition.continuous = true;

    const clearSilenceTimer = () => {
      if (silenceTimerRef.current) {
        clearTimeout(silenceTimerRef.current);
        silenceTimerRef.current = null;
      }
    };

    recognition.onstart = () => {
      setIsListening(true);
      setErrorBanner('');
      latestTranscriptRef.current = '';
      if (scenarioRef.current === 'Interviews') {
        setInterviewTurnState('Listening');
      }
    };

    recognition.onresult = (event) => {
      let transcript = '';
      for (let i = 0; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }
      latestTranscriptRef.current = transcript;
      setInputText(transcript);

      if (scenarioRef.current === 'Interviews' && transcript.trim().length > 0) {
        clearSilenceTimer();
        silenceTimerRef.current = setTimeout(() => {
          try {
            recognition.stop();
          } catch {}
          if (latestTranscriptRef.current.trim() && handleSendRef.current) {
            handleSendRef.current(latestTranscriptRef.current.trim());
          }
        }, 1500);
      }
    };

    recognition.onerror = (event) => {
      clearSilenceTimer();
      setIsListening(false);
      if (scenarioRef.current === 'Interviews') {
        setInterviewTurnState('Your Turn');
      }
      if (event.error === 'not-allowed') {
        setErrorBanner('Microphone access was blocked. Allow mic permissions in your browser settings or type below.');
      } else if (event.error !== 'aborted') {
        setErrorBanner(`Voice input issue (${event.error}). You can keep typing anytime.`);
      }
    };

    recognition.onend = () => {
      clearSilenceTimer();
      setIsListening(false);
      if (scenarioRef.current === 'Interviews') {
        setInterviewTurnState((prev) => (prev === 'Listening' ? 'Your Turn' : prev));
      }
    };

    recognitionRef.current = recognition;

    return () => {
      clearSilenceTimer();
      try {
        recognition.abort();
      } catch {}
    };
  }, []);

  const speakText = (text, isInterviewVoice = false) => {
    if (!('speechSynthesis' in window) || !text) {
      if (isInterviewVoice) setInterviewTurnState('Your Turn');
      return;
    }

    if (isListening && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {}
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    utterance.rate = speechRate;

    if (isInterviewVoice) {
      utterance.onstart = () => setInterviewTurnState('Interviewer Speaking');
      utterance.onend = () => setInterviewTurnState('Your Turn');
      utterance.onerror = () => setInterviewTurnState('Your Turn');
    }

    window.speechSynthesis.speak(utterance);
  };

  const interruptInterviewer = () => {
    window.speechSynthesis?.cancel();
    setInterviewTurnState('Your Turn');
  };

  const toggleMic = () => {
    if (!recognitionRef.current) {
      setErrorBanner('Speech recognition is not supported in this browser. Try Chrome, Edge, or Safari.');
      return;
    }
    if (scenario === 'Interviews' && interviewTurnState === 'Interviewer Speaking') {
      interruptInterviewer();
    }
    if (isListening) {
      if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
      recognitionRef.current.stop();
    } else {
      window.speechSynthesis?.cancel();
      setInputText('');
      latestTranscriptRef.current = '';
      recognitionRef.current.start();
    }
  };

  const startProfessorDrill = async () => {
    window.speechSynthesis?.cancel();
    setScenario('Professors');
    setErrorBanner('');
    const currentTop = getTopMistakesThisWeek(3);
    setTopMistakes(currentTop);

    setDrillState({
      active: true,
      questionNumber: 1,
      currentQuestion: '',
      results: [],
      summary: null
    });

    updateModeMessages('Professors', [
      {
        id: `drill-init-${Date.now()}`,
        sender: 'ai',
        text: 'Starting Professor Drill Mode! Preparing Question 1 of 3 from your top mistakes...',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
    ]);
    setIsLoading(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: 'Start my 3-question mistake drill.',
          scenario: 'Professors',
          drillContext: {
            active: true,
            isStart: true,
            questionNumber: 1,
            topMistakes: currentTop
          }
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not start drill.');

      const firstQuestion = data.assistantReply;
      setDrillState((prev) => ({
        ...prev,
        questionNumber: 1,
        currentQuestion: firstQuestion
      }));

      updateModeMessages('Professors', [
        {
          id: `drill-q1-${Date.now()}`,
          sender: 'ai',
          text: firstQuestion,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);

      if (autoVoice) speakText(firstQuestion);
    } catch (err) {
      setErrorBanner(err.message || 'Failed to start Drill Mode.');
    } finally {
      setIsLoading(false);
    }
  };

  const resetInterviewMode = () => {
    window.speechSynthesis?.cancel();
    const freshInterview = buildDefaultInterviewState();
    setInterviewState(freshInterview);
    setInterviewTurnState('Your Turn');
    const firstMsg = createModeWelcomeMessage('Interviews');
    updateModeMessages('Interviews', [firstMsg]);
    if (autoVoice) {
      speakText(INTERVIEW_QUESTIONS[0], true);
    }
  };

  const exitProfessorDrill = () => {
    setDrillState({
      active: false,
      questionNumber: 0,
      currentQuestion: '',
      results: [],
      summary: null
    });
    updateModeMessages('Professors', [createModeWelcomeMessage('Professors')]);
  };

  const handleScenarioChange = (newScenario) => {
    if (newScenario === scenario) return;

    window.speechSynthesis?.cancel();
    if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
    if (isListening && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {}
    }

    setInputText('');
    latestTranscriptRef.current = '';
    setErrorBanner('');

    if (scenario === 'Professors' && drillState.active) {
      setDrillState({
        active: false,
        questionNumber: 0,
        currentQuestion: '',
        results: [],
        summary: null
      });
    }

    setChatsByMode((prev) => {
      if (Array.isArray(prev[newScenario]) && prev[newScenario].length > 0) {
        return prev;
      }
      return {
        ...prev,
        [newScenario]: [createModeWelcomeMessage(newScenario)]
      };
    });

    if (newScenario === 'Interviews') {
      setInterviewTurnState('Your Turn');
    }

    setScenario(newScenario);
  };

  const handleNextInterviewQuestion = async () => {
    const nextIdx = interviewState.questionIndex + 1;

    if (nextIdx >= INTERVIEW_QUESTIONS.length) {
      setIsLoading(true);
      setInterviewTurnState('Thinking');
      try {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: 'Generate final report',
            scenario: 'Interviews',
            interviewContext: {
              active: true,
              generateFinalReport: true,
              qaList: interviewState.qaHistory
            }
          })
        });
        const reportData = await res.json();
        if (!res.ok) throw new Error(reportData.error || 'Failed to generate final report.');

        if (Array.isArray(reportData.topMistakes)) {
          for (const m of reportData.topMistakes) {
            await saveMistake(m);
          }
          refreshTopMistakes();
        }

        setInterviewState((prev) => ({
          ...prev,
          awaitingNext: false,
          finalReport: reportData
        }));
        setInterviewTurnState('Your Turn');
      } catch (err) {
        setErrorBanner(err.message || 'Could not generate Final Report.');
        setInterviewTurnState('Your Turn');
      } finally {
        setIsLoading(false);
      }
      return;
    }

    const nextQ = INTERVIEW_QUESTIONS[nextIdx];
    setInterviewState((prev) => ({
      ...prev,
      questionIndex: nextIdx,
      awaitingNext: false
    }));

    updateModeMessages('Interviews', (prev) => [
      ...prev,
      {
        id: `int-q${nextIdx}-${Date.now()}`,
        sender: 'ai',
        text: `Question ${nextIdx + 1} of 5: ${nextQ}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
    ]);

    if (autoVoice) {
      speakText(nextQ, true);
    } else {
      setInterviewTurnState('Your Turn');
    }
  };

  const handleSendMessage = async (overrideText) => {
    const textToSend = (typeof overrideText === 'string' ? overrideText : inputText).trim();
    if (!textToSend || isLoading) return;

    const targetScenario = scenario;

    if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
    if (isListening && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {}
    }

    setErrorBanner('');
    setInputText('');
    latestTranscriptRef.current = '';

    const userMsgId = `user-${Date.now()}`;
    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const newUserMessage = {
      id: userMsgId,
      sender: 'user',
      text: textToSend,
      timestamp,
      coaching: null
    };

    const currentModeMessages = chatsByMode[targetScenario] || [];
    const updatedMessages = [...currentModeMessages, newUserMessage];
    updateModeMessages(targetScenario, updatedMessages);
    setIsLoading(true);

    if (targetScenario === 'Professors' && drillState.active) {
      try {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: textToSend,
            scenario: 'Professors',
            drillContext: {
              active: true,
              isStart: false,
              questionNumber: drillState.questionNumber,
              currentQuestion: drillState.currentQuestion,
              topMistakes
            }
          })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Drill evaluation failed.');

        const evalData = data.drillEvaluation;
        const newResult = {
          questionNumber: drillState.questionNumber,
          question: drillState.currentQuestion,
          userAnswer: textToSend,
          isCorrect: evalData.isCorrect,
          correctedSentence: evalData.correctedSentence,
          explanation: evalData.explanation
        };

        const updatedResults = [...drillState.results, newResult];
        const nextQNum = drillState.questionNumber + 1;

        updateModeMessages('Professors', (prev) => [
          ...prev.map((m) => (m.id === userMsgId ? { ...m, drillFeedback: evalData } : m)),
          {
            id: `drill-ai-${Date.now()}`,
            sender: 'ai',
            text: data.assistantReply,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          }
        ]);

        if (drillState.questionNumber >= 3) {
          const correctTotal = updatedResults.filter((r) => r.isCorrect).length;
          setDrillState({
            active: false,
            questionNumber: 3,
            currentQuestion: '',
            results: updatedResults,
            summary: {
              correctTotal,
              total: 3,
              results: updatedResults
            }
          });
        } else {
          setDrillState((prev) => ({
            ...prev,
            questionNumber: nextQNum,
            currentQuestion: data.assistantReply,
            results: updatedResults
          }));
        }

        if (autoVoice && scenarioRef.current === 'Professors') speakText(data.assistantReply);
      } catch (err) {
        setErrorBanner(err.message || 'Connection error during drill.');
      } finally {
        setIsLoading(false);
      }
      return;
    }

    if (targetScenario === 'Interviews') {
      setInterviewTurnState('Thinking');
      const currentQ = INTERVIEW_QUESTIONS[interviewState.questionIndex];

      try {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: textToSend,
            scenario: 'Interviews',
            interviewContext: {
              active: true,
              question: currentQ
            }
          })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Could not evaluate interview answer.');

        if (data.singleFix?.hasMistake) {
          await saveMistake(data.singleFix);
          refreshTopMistakes();
        }

        const evalRecord = {
          questionIndex: interviewState.questionIndex,
          question: currentQ,
          userAnswer: textToSend,
          expectedAnswer: data.expectedAnswer,
          scores: data.scores,
          singleFix: data.singleFix
        };

        updateModeMessages('Interviews', (prev) =>
          prev.map((m) => (m.id === userMsgId ? { ...m, interviewEval: evalRecord } : m))
        );

        setInterviewState((prev) => ({
          ...prev,
          awaitingNext: true,
          qaHistory: [...prev.qaHistory, evalRecord]
        }));
        setInterviewTurnState('Your Turn');
      } catch (err) {
        setErrorBanner(err.message || 'Connection error. Please try again.');
        setInterviewTurnState('Your Turn');
      } finally {
        setIsLoading(false);
      }
      return;
    }

    try {
      const historyPayload = updatedMessages.slice(-10).map((m) => ({
        role: m.sender === 'user' ? 'user' : 'model',
        text: m.text
      }));

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: textToSend,
          history: historyPayload.slice(0, -1),
          scenario: targetScenario,
          customTopic
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to get AI response.');
      }

      if (
        (targetScenario === 'Friends' || targetScenario === 'Professors') &&
        data.extractedMistake?.hasMistake
      ) {
        await saveMistake(data.extractedMistake);
        refreshTopMistakes();
      }

      const aiReplyText = data.assistantReply || "I'm here! Could you tell me a bit more about that?";

      updateModeMessages(targetScenario, (prev) => {
        const withCoaching = prev.map((msg) =>
          msg.id === userMsgId ? { ...msg, coaching: data.coaching } : msg
        );

        return [
          ...withCoaching,
          {
            id: `ai-${Date.now()}`,
            sender: 'ai',
            text: aiReplyText,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            vocabCard: data.vocabCard,
            suggestedReplies: data.suggestedReplies || []
          }
        ];
      });

      if (data.vocabCard?.word) {
        setWordBank((prev) => {
          const exists = prev.some((w) => w.word.toLowerCase() === data.vocabCard.word.toLowerCase());
          return exists ? prev : [data.vocabCard, ...prev];
        });
      }

      if (autoVoice && scenarioRef.current === targetScenario) {
        speakText(aiReplyText);
      }
    } catch (err) {
      setErrorBanner(err.message || 'Connection error. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    handleSendRef.current = handleSendMessage;
  });

  const userMessages = messages.filter((m) => m.sender === 'user');
  const totalWords = userMessages.reduce(
    (sum, m) => sum + m.text.split(/\s+/).filter(Boolean).length,
    0
  );
  const fillerCount = userMessages.reduce((count, m) => {
    const lower = m.text.toLowerCase();
    return (
      count +
      FILLER_WORDS.reduce((acc, filler) => {
        const regex = new RegExp(`\\b${filler}\\b`, 'gi');
        const matches = lower.match(regex);
        return acc + (matches ? matches.length : 0);
      }, 0)
    );
  }, 0);

  const evaluatedCount = userMessages.filter((m) => m.coaching !== null).length;
  const cleanCount = userMessages.filter((m) => m.coaching && !m.coaching.hasMistake).length;
  const fluencyScore =
    evaluatedCount === 0
      ? 88
      : Math.max(55, Math.min(100, Math.round(70 + (cleanCount / evaluatedCount) * 30 - fillerCount * 2)));

  const latestAiMessage = [...messages].reverse().find((m) => m.sender === 'ai');
  const activePersona = SCENARIOS.find((s) => s.id === scenario)?.persona || 'FluentBuddy AI';

  const loadDemo = () => {
    window.speechSynthesis?.cancel();
    setDrillState({ active: false, questionNumber: 0, currentQuestion: '', results: [], summary: null });
    setScenario('AI Assistant');
    updateModeMessages('AI Assistant', DEMO_CONVERSATION);
    setWordBank((prev) => {
      const demoWord = DEMO_CONVERSATION[2].vocabCard;
      const exists = prev.some((w) => w.word.toLowerCase() === demoWord.word.toLowerCase());
      return exists ? prev : [demoWord, ...prev];
    });
  };

  const resetCurrentMode = () => {
    window.speechSynthesis?.cancel();
    setErrorBanner('');

    if (scenario === 'Professors') {
      setDrillState({ active: false, questionNumber: 0, currentQuestion: '', results: [], summary: null });
      updateModeMessages('Professors', [createModeWelcomeMessage('Professors')]);
    } else if (scenario === 'Interviews') {
      resetInterviewMode();
    } else {
      updateModeMessages(scenario, [createModeWelcomeMessage(scenario)]);
    }
  };

  const turnBadgeStyle = {
    'Your Turn': 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
    Listening: 'bg-rose-500/20 text-rose-300 border-rose-500/50 animate-pulse',
    Thinking: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
    'Interviewer Speaking': 'bg-sky-500/15 text-sky-300 border-sky-500/40'
  };

  return (
    <div className="min-h-screen bg-[#0b141a] text-slate-100 flex flex-col font-sans">
      <header className="bg-[#111b21] border-b border-slate-800 px-4 py-3 sticky top-0 z-20">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 font-bold text-lg">
              FB
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-semibold text-base sm:text-lg text-white">FluentBuddy AI</h1>
                <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                  {drillState.active && scenario === 'Professors' ? 'Professor Drill Mode' : 'Assistant + Coach'}
                </span>
              </div>
              <p className="text-xs text-emerald-400">{activePersona} • online</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={loadDemo}
              className="text-xs px-3 py-1.5 rounded-lg bg-amber-500/15 text-amber-300 border border-amber-500/30 hover:bg-amber-500/25 transition"
            >
              Load Demo
            </button>
            <button
              onClick={() => setShowReport(true)}
              className="text-xs px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium transition"
            >
              Session Report
            </button>
            <button
              onClick={() => setShowWordBank(true)}
              className="text-xs px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
            >
              Word Bank ({wordBank.length})
            </button>
            <button
              onClick={resetCurrentMode}
              title={`Clear ${scenario} conversation`}
              className="text-xs px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-rose-950/60 text-slate-400 hover:text-rose-300 border border-slate-700 transition"
            >
              Clear
            </button>
          </div>
        </div>

        <div className="max-w-5xl mx-auto mt-3 pt-2.5 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {SCENARIOS.map((item) => (
              <button
                key={item.id}
                onClick={() => handleScenarioChange(item.id)}
                className={`text-xs px-3 py-1 rounded-full whitespace-nowrap transition ${
                  scenario === item.id
                    ? 'bg-emerald-500 text-slate-950 font-semibold'
                    : 'bg-[#202c33] text-slate-300 hover:bg-slate-700'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3 text-xs text-slate-400">
            <span>
              Fluency: <strong className="text-emerald-400">{fluencyScore}/100</strong>
            </span>
            <span>Words: <strong className="text-slate-200">{totalWords}</strong></span>
            <span>Fillers: <strong className="text-slate-200">{fillerCount}</strong></span>
            <button
              onClick={() => setAutoVoice((v) => !v)}
              className={`px-2 py-0.5 rounded border text-[11px] transition ${
                autoVoice
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                  : 'bg-slate-800 border-slate-700 text-slate-400'
              }`}
            >
              Auto-Voice {autoVoice ? 'ON' : 'OFF'}
            </button>
            <button
              onClick={() => setSpeechRate((r) => (r === 1.0 ? 0.85 : r === 0.85 ? 1.15 : 1.0))}
              className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-300 text-[11px]"
              title="Toggle voice playback speed"
            >
              {speechRate}x
            </button>
          </div>
        </div>

        {scenario === 'Interviews' && (
          <div className="max-w-5xl mx-auto mt-2.5 pt-2 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-400">
                Question <strong className="text-white">{interviewState.questionIndex + 1}/5</strong>
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${
                  turnBadgeStyle[interviewTurnState] || turnBadgeStyle['Your Turn']
                }`}
              >
                ● {interviewTurnState}
              </span>
            </div>

            {interviewTurnState === 'Interviewer Speaking' && (
              <button
                onClick={interruptInterviewer}
                className="text-xs px-3 py-1 rounded-full bg-rose-600 hover:bg-rose-500 text-white font-semibold transition"
              >
                Tap to Interrupt
              </button>
            )}
          </div>
        )}

        {scenario === 'Custom Scenario' && (
          <div className="max-w-5xl mx-auto mt-2">
            <input
              type="text"
              value={customTopic}
              onChange={(e) => setCustomTopic(e.target.value)}
              placeholder="Describe your custom topic or roleplay (e.g., 'Explain React hooks to me' or 'Visa interview practice')..."
              className="w-full text-xs bg-[#202c33] border border-slate-700 rounded-lg px-3 py-2 text-slate-100 placeholder-slate-400 focus:outline-none focus:border-emerald-500"
            />
          </div>
        )}
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-3 sm:px-4 py-5 space-y-5 overflow-y-auto">
        {!drillState.active && scenario !== 'Interviews' && (
          <div className="bg-[#182229] border border-slate-800 rounded-2xl p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-amber-400 block">
                Your Top 3 Mistakes This Week
              </span>
              {topMistakes.length === 0 ? (
                <p className="text-xs text-slate-400">
                  Chat in <strong className="text-slate-200">Friends</strong> or{' '}
                  <strong className="text-slate-200">Professors</strong> mode—your repeated grammar patterns will appear here automatically.
                </p>
              ) : (
                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  {topMistakes.map((m, i) => (
                    <span
                      key={i}
                      className="text-xs px-2.5 py-1 rounded-lg bg-[#202c33] border border-slate-700 text-slate-200"
                    >
                      {m.mistake_type}{' '}
                      <strong className="text-amber-300 ml-1">({m.count})</strong>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <button
              onClick={startProfessorDrill}
              disabled={topMistakes.length === 0 || isLoading}
              className="text-xs px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-500 text-white font-semibold whitespace-nowrap transition shrink-0"
            >
              Practice My Mistakes
            </button>
          </div>
        )}

        {errorBanner && (
          <div className="bg-rose-950/70 border border-rose-500/40 text-rose-200 text-xs px-4 py-2.5 rounded-xl flex items-center justify-between">
            <span>{errorBanner}</span>
            <button onClick={() => setErrorBanner('')} className="ml-3 text-rose-300 font-bold">
              ✕
            </button>
          </div>
        )}

        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div
              className={`max-w-[88%] sm:max-w-[78%] rounded-2xl px-4 py-3 shadow-md ${
                msg.sender === 'user'
                  ? 'bg-[#005c4b] text-white rounded-br-sm'
                  : 'bg-[#202c33] text-slate-100 rounded-bl-sm border border-slate-800'
              }`}
            >
              <p className="text-sm sm:text-[15px] leading-relaxed whitespace-pre-wrap">{msg.text}</p>

              <div className="mt-2 flex items-center justify-between gap-4 text-[11px] opacity-75">
                {msg.sender === 'ai' ? (
                  <button
                    onClick={() => speakText(msg.text, scenario === 'Interviews')}
                    className="text-emerald-300 hover:text-emerald-200 flex items-center gap-1 font-medium"
                  >
                    🔊 Listen
                  </button>
                ) : (
                  <span>You</span>
                )}
                <span>{msg.timestamp}</span>
              </div>

              {msg.sender === 'ai' && msg.vocabCard && (
                <div className="mt-3 pt-2.5 border-t border-slate-700/80 bg-[#182229] rounded-xl p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-400">
                      Vocabulary / Phrase Boost
                    </span>
                    <button
                      onClick={() => speakText(msg.vocabCard.word)}
                      className="text-[11px] text-emerald-300 hover:underline"
                    >
                      ▶ Pronounce
                    </button>
                  </div>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="font-bold text-white text-sm">{msg.vocabCard.word}</span>
                    <span className="text-xs text-slate-400">{msg.vocabCard.ipa}</span>
                  </div>
                  <p className="text-xs text-slate-300 mt-1">{msg.vocabCard.meaning}</p>
                  <p className="text-xs text-slate-400 italic mt-1">"{msg.vocabCard.example}"</p>
                </div>
              )}
            </div>

            {msg.sender === 'user' && msg.drillFeedback && (
              <div
                className={`mt-2 max-w-[88%] sm:max-w-[78%] w-full rounded-xl p-3.5 border text-xs shadow-sm ${
                  msg.drillFeedback.isCorrect
                    ? 'bg-[#142622] border-emerald-500/40'
                    : 'bg-[#1b242c] border-amber-500/40'
                }`}
              >
                <span
                  className={`font-semibold uppercase tracking-wider text-[10px] px-2 py-0.5 rounded-full ${
                    msg.drillFeedback.isCorrect
                      ? 'bg-emerald-500/15 text-emerald-300'
                      : 'bg-amber-500/15 text-amber-300'
                  }`}
                >
                  {msg.drillFeedback.isCorrect ? '✓ Correct' : '✕ Incorrect'}
                </span>
                <div className="mt-2">
                  <span className="text-slate-400 block text-[11px]">Corrected Sentence:</span>
                  <p className="text-emerald-300 font-medium text-sm mt-0.5">
                    "{msg.drillFeedback.correctedSentence}"
                  </p>
                </div>
                {msg.drillFeedback.explanation && (
                  <p className="text-slate-300 mt-1.5">{msg.drillFeedback.explanation}</p>
                )}
              </div>
            )}

            {msg.sender === 'user' && msg.interviewEval && (
              <div className="mt-2 max-w-[92%] sm:max-w-[82%] w-full rounded-xl p-4 border border-slate-700 bg-[#182229] text-xs space-y-3 shadow-md">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
                  <span className="font-semibold uppercase tracking-wider text-[11px] text-emerald-400">
                    Answer Evaluation — Q{msg.interviewEval.questionIndex + 1}/5
                  </span>
                  <div className="flex items-center gap-2 text-[11px]">
                    <span className="px-2 py-0.5 rounded bg-[#202c33] text-emerald-300">
                      Fluency: <strong>{msg.interviewEval.scores?.fluency}/10</strong>
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[#202c33] text-sky-300">
                      Grammar: <strong>{msg.interviewEval.scores?.grammar}/10</strong>
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[#202c33] text-amber-300">
                      Content: <strong>{msg.interviewEval.scores?.content}/10</strong>
                    </span>
                  </div>
                </div>

                <div>
                  <span className="text-slate-400 font-semibold block text-[11px]">a) Your Answer:</span>
                  <p className="text-slate-200 mt-0.5">"{msg.interviewEval.userAnswer}"</p>
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 font-semibold block text-[11px]">
                      b) Expected Answer (Interview-Ready):
                    </span>
                    <button
                      onClick={() => speakText(msg.interviewEval.expectedAnswer)}
                      className="text-[11px] text-emerald-300 hover:underline"
                    >
                      🔊 Hear sample
                    </button>
                  </div>
                  <p className="text-sky-200 bg-[#202c33] rounded-lg p-2.5 mt-1 leading-relaxed whitespace-pre-line border border-slate-800">
                    {msg.interviewEval.expectedAnswer}
                  </p>
                </div>

                <div>
                  <span className="text-slate-400 font-semibold block text-[11px]">d) 1 Fix Only:</span>
                  {msg.interviewEval.singleFix?.hasMistake ? (
                    <div className="mt-1 bg-[#202c33] rounded-lg p-2.5 border border-amber-500/30 space-y-1">
                      <p className="text-rose-300 line-through">
                        "{msg.interviewEval.singleFix.original}"
                      </p>
                      <p className="text-emerald-300 font-medium">
                        ✓ "{msg.interviewEval.singleFix.corrected}"
                      </p>
                      <p className="text-slate-400">{msg.interviewEval.singleFix.explanation}</p>
                    </div>
                  ) : (
                    <p className="text-emerald-300 mt-0.5">✓ No major grammar mistakes found!</p>
                  )}
                </div>

                {interviewState.awaitingNext &&
                  interviewState.questionIndex === msg.interviewEval.questionIndex &&
                  !interviewState.finalReport && (
                    <div className="pt-1 flex justify-end">
                      <button
                        onClick={handleNextInterviewQuestion}
                        disabled={isLoading}
                        className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs transition"
                      >
                        {interviewState.questionIndex < INTERVIEW_QUESTIONS.length - 1
                          ? 'Next Question →'
                          : 'View Final Report →'}
                      </button>
                    </div>
                  )}
              </div>
            )}

            {msg.sender === 'user' && msg.coaching && scenario !== 'Interviews' && (
              <div
                className={`mt-2 max-w-[88%] sm:max-w-[78%] w-full rounded-xl p-3.5 border text-xs shadow-sm ${
                  msg.coaching.hasMistake
                    ? 'bg-[#1b242c] border-amber-500/40'
                    : 'bg-[#142622] border-emerald-500/40'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span
                    className={`font-semibold uppercase tracking-wider text-[10px] px-2 py-0.5 rounded-full ${
                      msg.coaching.hasMistake
                        ? 'bg-amber-500/15 text-amber-300'
                        : 'bg-emerald-500/15 text-emerald-300'
                    }`}
                  >
                    {msg.coaching.hasMistake ? '✎ Grammar & Phrasing Fix' : '✓ Spot On! Natural Phrasing'}
                  </span>
                  <button
                    onClick={() => speakText(msg.coaching.betterWayToAsk)}
                    className="text-slate-300 hover:text-white text-[11px] flex items-center gap-1"
                  >
                    🔊 Hear natural version
                  </button>
                </div>

                {msg.coaching.hasMistake && (
                  <div className="mb-2">
                    <span className="text-slate-400 font-medium block text-[11px]">Corrected Sentence:</span>
                    <p className="text-emerald-300 font-medium text-sm mt-0.5">
                      "{msg.coaching.correctedSentence}"
                    </p>
                  </div>
                )}

                <div className="mb-2">
                  <span className="text-slate-400 font-medium block text-[11px]">
                    Better / More Natural Way to Say or Ask:
                  </span>
                  <p className="text-sky-300 font-medium text-sm mt-0.5">
                    "{msg.coaching.betterWayToAsk}"
                  </p>
                </div>

                <p className="text-slate-300 bg-slate-900/60 rounded-lg px-2.5 py-1.5 border border-slate-800">
                  💡 <strong>Tip:</strong> {msg.coaching.quickTip}
                </p>
              </div>
            )}
          </div>
        ))}

        {scenario === 'Professors' && drillState.summary && (
          <div className="bg-[#182229] border border-emerald-500/40 rounded-2xl p-4 text-xs space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">Drill Complete — Summary</h3>
              <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 font-bold">
                Score: {drillState.summary.correctTotal} / {drillState.summary.total}
              </span>
            </div>
            <div className="space-y-2">
              {drillState.summary.results.map((r, i) => (
                <div key={i} className="bg-[#202c33] p-2.5 rounded-xl border border-slate-800">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-300">Q{r.questionNumber}</span>
                    <span className={r.isCorrect ? 'text-emerald-400' : 'text-amber-300'}>
                      {r.isCorrect ? '✓ Correct' : '✕ Needs Practice'}
                    </span>
                  </div>
                  <p className="text-emerald-300 mt-1">"{r.correctedSentence}"</p>
                </div>
              ))}
            </div>
            <button
              onClick={exitProfessorDrill}
              className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium"
            >
              Back to Regular Chat
            </button>
          </div>
        )}

        {scenario === 'Interviews' && interviewState.finalReport && (
          <div className="bg-[#182229] border border-emerald-500/50 rounded-2xl p-5 text-xs space-y-4 shadow-lg">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-bold text-white">Final Interview Report</h3>
                <p className="text-slate-400">5-Question Mock Interview Summary</p>
              </div>
              <div className="text-right">
                <div className="text-2xl font-bold text-emerald-400">
                  {interviewState.finalReport.totalScoreOutOf50} / 50
                </div>
                <span className="text-[11px] text-slate-400">Total Score</span>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div className="bg-[#202c33] p-3 rounded-xl border border-slate-800">
                <h4 className="font-semibold text-emerald-300 mb-1.5">2 Good Points</h4>
                <ul className="list-disc list-inside space-y-1 text-slate-200">
                  {(interviewState.finalReport.goodPoints || []).map((pt, idx) => (
                    <li key={idx}>{pt}</li>
                  ))}
                </ul>
              </div>

              <div className="bg-[#202c33] p-3 rounded-xl border border-slate-800">
                <h4 className="font-semibold text-amber-300 mb-1.5">2 Things to Improve</h4>
                <ul className="list-disc list-inside space-y-1 text-slate-200">
                  {(interviewState.finalReport.toImprove || []).map((tip, idx) => (
                    <li key={idx}>{tip}</li>
                  ))}
                </ul>
              </div>
            </div>

            {interviewState.finalReport.topMistakes?.length > 0 && (
              <div className="bg-[#202c33] p-3 rounded-xl border border-slate-800 space-y-2">
                <h4 className="font-semibold text-rose-300">Top 3 Mistakes (Saved to Mistake Memory)</h4>
                {interviewState.finalReport.topMistakes.map((m, idx) => (
                  <div key={idx} className="border-t border-slate-700/60 pt-1.5 first:border-0 first:pt-0">
                    <span className="text-[10px] uppercase text-amber-300">{m.mistake_type}</span>
                    <p className="text-rose-300 line-through">"{m.original}"</p>
                    <p className="text-emerald-300">✓ "{m.corrected}"</p>
                  </div>
                ))}
              </div>
            )}

            <button
              onClick={resetInterviewMode}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold"
            >
              Restart Mock Interview
            </button>
          </div>
        )}

        {isLoading && (
          <div className="flex items-start">
            <div className="bg-[#202c33] border border-slate-800 rounded-2xl px-4 py-3 text-xs text-slate-300 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-bounce" />
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-bounce [animation-delay:150ms]" />
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-bounce [animation-delay:300ms]" />
              <span className="ml-1">
                {scenario === 'Interviews' ? 'Evaluating your interview answer...' : 'Analyzing your sentence & replying...'}
              </span>
            </div>
          </div>
        )}

        <div ref={chatEndRef} />
      </main>

      {showHints &&
        !drillState.active &&
        scenario !== 'Interviews' &&
        latestAiMessage?.suggestedReplies?.length > 0 && (
          <div className="max-w-4xl w-full mx-auto px-4 pb-2">
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              <span className="text-[11px] text-amber-400 whitespace-nowrap font-medium">Try saying:</span>
              {latestAiMessage.suggestedReplies.map((hint, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSendMessage(hint)}
                  disabled={isLoading}
                  className="text-xs bg-[#182229] hover:bg-[#24323c] text-slate-200 border border-slate-700/80 px-3 py-1.5 rounded-full whitespace-nowrap transition disabled:opacity-50"
                >
                  {hint}
                </button>
              ))}
            </div>
          </div>
        )}

      <footer className="bg-[#111b21] border-t border-slate-800 px-3 sm:px-4 py-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage();
          }}
          className="max-w-4xl mx-auto flex items-center gap-2"
        >
          <button
            type="button"
            onClick={() => setShowHints((h) => !h)}
            title="Toggle suggested reply hints"
            className={`w-10 h-10 rounded-full flex items-center justify-center border transition shrink-0 ${
              showHints
                ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                : 'bg-[#202c33] border-slate-700 text-slate-400'
            }`}
          >
            💡
          </button>

          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            disabled={scenario === 'Interviews' && (interviewState.awaitingNext || Boolean(interviewState.finalReport))}
            placeholder={
              scenario === 'Interviews' && interviewState.finalReport
                ? 'Interview complete! Click Restart Mock Interview above to try again.'
                : scenario === 'Interviews' && interviewState.awaitingNext
                ? 'Click Next Question above to continue...'
                : isListening
                ? 'Listening... speak clearly in English...'
                : 'Ask anything or tap the mic to talk with your AI assistant...'
            }
            className="flex-1 bg-[#202c33] text-slate-100 placeholder-slate-400 text-sm rounded-full px-4 py-2.5 border border-slate-700 focus:outline-none focus:border-emerald-500 disabled:opacity-50"
          />

          <button
            type="button"
            onClick={toggleMic}
            disabled={scenario === 'Interviews' && (interviewState.awaitingNext || Boolean(interviewState.finalReport))}
            title={isListening ? 'Stop recording' : 'Speak with microphone'}
            className={`w-10 h-10 rounded-full flex items-center justify-center transition shrink-0 disabled:opacity-50 ${
              isListening
                ? 'bg-rose-600 text-white animate-pulse'
                : 'bg-[#202c33] hover:bg-slate-700 text-emerald-400 border border-slate-700'
            }`}
          >
            🎤
          </button>

          <button
            type="submit"
            disabled={
              !inputText.trim() ||
              isLoading ||
              (scenario === 'Interviews' && (interviewState.awaitingNext || Boolean(interviewState.finalReport)))
            }
            className="px-4 h-10 rounded-full bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-sm font-medium transition shrink-0"
          >
            Send
          </button>
        </form>
      </footer>

      {showReport && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
          <div className="bg-[#111b21] border border-slate-700 rounded-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">Executive Session Report ({scenario})</h2>
              <button onClick={() => setShowReport(false)} className="text-slate-400 hover:text-white">
                ✕
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="bg-[#202c33] p-3 rounded-xl">
                <div className="text-2xl font-bold text-emerald-400">{fluencyScore}/100</div>
                <div className="text-xs text-slate-400 mt-1">Fluency Score</div>
              </div>
              <div className="bg-[#202c33] p-3 rounded-xl">
                <div className="text-2xl font-bold text-sky-400">{totalWords}</div>
                <div className="text-xs text-slate-400 mt-1">Words Practiced</div>
              </div>
              <div className="bg-[#202c33] p-3 rounded-xl">
                <div className="text-2xl font-bold text-amber-400">{fillerCount}</div>
                <div className="text-xs text-slate-400 mt-1">Filler Words</div>
              </div>
              <div className="bg-[#202c33] p-3 rounded-xl">
                <div className="text-2xl font-bold text-purple-400">{wordBank.length}</div>
                <div className="text-xs text-slate-400 mt-1">Saved Vocabulary</div>
              </div>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Each mode maintains its own independent conversation history during your browser session.
            </p>
            <button
              onClick={() => setShowReport(false)}
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium"
            >
              Continue Practicing
            </button>
          </div>
        </div>
      )}

      {showWordBank && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
          <div className="bg-[#111b21] border border-slate-700 rounded-2xl max-w-md w-full p-6 space-y-4 max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">Saved Word Bank ({wordBank.length})</h2>
              <button onClick={() => setShowWordBank(false)} className="text-slate-400 hover:text-white">
                ✕
              </button>
            </div>
            <div className="space-y-3">
              {wordBank.map((item, idx) => (
                <div key={idx} className="bg-[#202c33] p-3 rounded-xl border border-slate-800">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-emerald-300 text-sm">{item.word}</span>
                    <button
                      onClick={() => speakText(item.word)}
                      className="text-xs text-slate-300 hover:text-white"
                    >
                      🔊 Pronounce
                    </button>
                  </div>
                  <div className="text-xs text-slate-400">{item.ipa}</div>
                  <p className="text-xs text-slate-200 mt-1">{item.meaning}</p>
                  <p className="text-xs text-slate-400 italic mt-1">"{item.example}"</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}