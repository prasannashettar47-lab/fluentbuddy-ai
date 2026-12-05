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
   - NEVER give robotic or generic filler replies. Directly answer the user's question, explain concepts clearly if asked, react genuinely to their lines, and keep the conversation moving naturally (2–4 concise, speakable sentences ideal for voice playback).
2. LIVE SENTENCE COACHING (coaching):
   - Carefully inspect the user's latest message for grammar, tense, preposition, article, word-order, or awkward phrasing mistakes.
   - hasMistake: Set to true if there is ANY grammatical error, missing word, wrong tense, or unnatural phrasing. Set to false ONLY if the user's sentence is completely natural and grammatically sound.
   - correctedSentence: Provide the exact fixed version of what the user just said or asked (keeping their original meaning intact). If hasMistake is false, repeat their clean sentence.
   - betterWayToAsk: Provide a polished, native-sounding, confident alternative way to say or ask the exact same thing (especially useful in real-life conversations or interviews).
   - quickTip: If hasMistake is true, give a crisp 1-sentence explanation of the grammar/phrasing fix (e.g., "Use 'did you go' instead of 'did you went' after 'did'."). If hasMistake is false, give a brief encouraging praise note (e.g., "Spot on! Clear, natural, and grammatically accurate.").
3. VOCABULARY & REPLY HINTS:
   - vocabCard: Pick 1 useful word or idiom from your reply (or relevant to the topic) with IPA pronunciation, clear definition, and an example sentence.
   - suggestedReplies: Provide 3 natural, varied ways the user can reply next to continue the conversation.`;

    const formattedContents = [
      ...history.slice(-10).map((turn) => ({
        role: turn.role === 'user' ? 'user' : 'model',
        parts: [{ text: turn.text }]
      })),
      {
        role: 'user',
        parts: [{ text: message }]
      }
    ];

    const responseSchema = {
      type: 'OBJECT',
      properties: {
        assistantReply: {
          type: 'STRING',
          description: 'Direct, helpful, natural conversational reply answering or reacting to the user.'
        },
        coaching: {
          type: 'OBJECT',
          properties: {
            hasMistake: {
              type: 'BOOLEAN',
              description: 'True if the user message has grammar, tense, or phrasing issues; false if completely natural.'
            },
            correctedSentence: {
              type: 'STRING',
              description: 'The grammatically corrected version of the user input.'
            },
            betterWayToAsk: {
              type: 'STRING',
              description: 'A more natural, fluent, native-sounding way to phrase or ask the same thing.'
            },
            quickTip: {
              type: 'STRING',
              description: 'A 1-line explanation of why the correction improves the sentence, or brief praise if error-free.'
            }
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
          items: { type: 'STRING' },
          description: '3 natural follow-up responses the user can click or speak next.'
        }
      },
      required: ['assistantReply', 'coaching', 'vocabCard', 'suggestedReplies']
    };

    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`;

    const geminiRes = await fetch(geminiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: systemInstruction }]
        },
        contents: formattedContents,
        generationConfig: {
          temperature: 0.7,
          responseMimeType: 'application/json',
          responseSchema
        }
      })
    });

    const data = await geminiRes.json();

    if (!geminiRes.ok) {
      console.error('Gemini API Error:', data);
      return res.status(geminiRes.status).json({
        error: data?.error?.message || 'Failed to communicate with Gemini API.'
      });
    }

    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      return res.status(500).json({ error: 'Empty response received from Gemini.' });
    }

    const parsedPayload = JSON.parse(rawText);
    return res.status(200).json(parsedPayload);
  } catch (err) {
    console.error('Server Handler Error:', err);
    return res.status(500).json({ error: err.message || 'Internal server error.' });
  }
}