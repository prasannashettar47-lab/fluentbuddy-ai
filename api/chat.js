export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'GEMINI_API_KEY is missing on the server.' });
  }

  try {
    const { message, history = [], scenario = 'AI Assistant', customTopic = '' } = req.body;

    if (!message || typeof message !== 'string') {
      return res.status(400).json({ error: 'Message text is required.' });
    }

    const modeInstructions = {
      'AI Assistant':
        'Act as a smart, warm, ChatGPT-style conversational AI assistant and English tutor. Directly answer any question the user asks, react naturally to their thoughts, share helpful insights, and ask an engaging follow-up question to keep the dialogue flowing.',
      Friends:
        'Act as Maya, a warm, supportive close friend. Chat casually using natural idioms and everyday expressions while directly responding to whatever the user brings up.',
      Professors:
        'Act as Dr. Aris, an encouraging university computer science & communication professor. Engage thoughtfully with the user’s ideas or questions using clear, articulate academic English.',
      Interviews:
        'Act as Alex, a senior tech hiring manager. Conduct a realistic, helpful mock interview—react to the user’s answers, ask smart follow-ups, or answer their career questions directly.',
      'Daily Errands':
        'Act as a helpful real-world conversation partner for everyday situations (travel, cafes, tech support, networking). Respond naturally and keep the interaction realistic.',
      'Custom Scenario': `Act as a smart, adaptive AI conversation partner tailored specifically to this context: "${customTopic || 'General conversation & Q&A'}". Directly engage with the user’s prompt.`
    };

    const selectedDirective = modeInstructions[scenario] || modeInstructions['AI Assistant'];

    const systemInstruction = `You are FluentBuddy AI, a dual-purpose intelligent conversational assistant and real-time English communication coach.

CORE BEHAVIOR:
1. CONVERSATIONAL AI ASSISTANT (assistantReply):
   - ${selectedDirective}
   - Directly answer the user's question, react genuinely to their lines, and keep the conversation moving naturally (2–4 concise, speakable sentences ideal for voice playback).
2. LIVE SENTENCE COACHING (coaching):
   - Inspect the user's latest message for grammar, tense, preposition, article, word-order, or awkward phrasing mistakes.
   - hasMistake: Set to true if there is ANY grammatical error, missing word, wrong tense, or unnatural phrasing. Set to false ONLY if completely natural and grammatically sound.
   - correctedSentence: Provide the exact fixed version of what the user just said or asked. If hasMistake is false, repeat their clean sentence.
   - betterWayToAsk: Provide a polished, native-sounding alternative way to say or ask the exact same thing.
   - quickTip: A crisp 1-sentence explanation of the fix, or brief praise if error-free.
3. VOCABULARY & REPLY HINTS:
   - vocabCard: Pick 1 useful word or idiom with IPA pronunciation, clear definition, and an example sentence.
   - suggestedReplies: Provide 3 natural follow-up responses the user can click or speak next.`;

    // Keep last 6 turns (3 exchanges) so context stays fast and never hits token limits
    const validHistory = history
      .filter((turn) => turn && typeof turn.text === 'string' && turn.text.trim().length > 0)
      .slice(-6)
      .map((turn) => ({
        role: turn.role === 'user' ? 'user' : 'model',
        parts: [{ text: turn.text.trim() }]
      }));

    // Ensure history starts with a 'user' turn (Gemini API requirement)
    while (validHistory.length > 0 && validHistory[0].role !== 'user') {
      validHistory.shift();
    }

    const formattedContents = [
      ...validHistory,
      {
        role: 'user',
        parts: [{ text: message.trim() }]
      }
    ];

    const responseSchema = {
      type: 'OBJECT',
      properties: {
        assistantReply: { type: 'STRING' },
        coaching: {
          type: 'OBJECT',
          properties: {
            hasMistake: { type: 'BOOLEAN' },
            correctedSentence: { type: 'STRING' },
            betterWayToAsk: { type: 'STRING' },
            quickTip: { type: 'STRING' }
          },
          required: ['hasMistake', 'correctedSentence', 'betterWayToAsk', 'quickTip']
        },
        vocabCard: {
          type: 'OBJECT',
          properties: {
            word: { type: 'STRING' },
            ipa: { type: 'STRING' },
            meaning: { type: 'STRING' },
            example: { type: 'STRING' }
          },
          required: ['word', 'ipa', 'meaning', 'example']
        },
        suggestedReplies: {
          type: 'ARRAY',
          items: { type: 'STRING' }
        }
      },
      required: ['assistantReply', 'coaching', 'vocabCard', 'suggestedReplies']
    };

    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`;

    const requestBody = JSON.stringify({
      systemInstruction: {
        parts: [{ text: systemInstruction }]
      },
      contents: formattedContents,
      generationConfig: {
        temperature: 0.7,
        responseMimeType: 'application/json',
        responseSchema
      }
    });

    // Helper with 1 automatic retry for transient rate-limit/overload (429 / 503)
    const callGeminiWithRetry = async () => {
      let response = await fetch(geminiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: requestBody
      });

      if (response.status === 429 || response.status === 503) {
        await new Promise((resolve) => setTimeout(resolve, 2500));
        response = await fetch(geminiUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: requestBody
        });
      }
      return response;
    };

    const geminiRes = await callGeminiWithRetry();
    const data = await geminiRes.json();

    if (!geminiRes.ok) {
      if (geminiRes.status === 429) {
        return res.status(429).json({
          error: 'Free-tier speed limit reached. Wait 10–15 seconds and send your message again!'
        });
      }
      return res.status(geminiRes.status).json({
        error: data?.error?.message || 'Gemini API temporarily unavailable. Please try again.'
      });
    }

    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      return res.status(200).json({
        assistantReply: "I didn't quite catch that—could you rephrase or ask that in a slightly different way?",
        coaching: {
          hasMistake: false,
          correctedSentence: message.trim(),
          betterWayToAsk: message.trim(),
          quickTip: 'Try rephrasing your thought clearly to keep the conversation flowing.'
        },
        vocabCard: {
          word: 'rephrase',
          ipa: '/ˌriːˈfreɪz/',
          meaning: 'To express an idea in a different or clearer way.',
          example: 'Let me rephrase my question so it is easier to answer.'
        },
        suggestedReplies: [
          'Can you give me an example?',
          'Let me explain what I meant.',
          'Let us talk about a new topic!'
        ]
      });
    }

    const parsedPayload = JSON.parse(rawText);
    return res.status(200).json(parsedPayload);
  } catch (err) {
    console.error('Server Handler Error:', err);
    return res.status(500).json({ error: 'Connection hiccup—please click Send to try again.' });
  }
}