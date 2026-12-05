export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'GEMINI_API_KEY is missing on the server.' });
  }

  try {
    const {
      message,
      history = [],
      scenario = 'AI Assistant',
      customTopic = '',
      drillContext = null,
      interviewContext = null
    } = req.body;

    if (!message || typeof message !== 'string') {
      return res.status(400).json({ error: 'Message text is required.' });
    }

    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`;

    const callGemini = async (systemText, contents, responseSchema) => {
      const requestBody = JSON.stringify({
        systemInstruction: { parts: [{ text: systemText }] },
        contents,
        generationConfig: {
          temperature: 0.65,
          responseMimeType: 'application/json',
          responseSchema
        }
      });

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

    // BRANCH A: PROFESSOR DRILL MODE (3 Targeted Practice Questions)
    if (scenario === 'Professors' && drillContext?.active) {
      const topMistakes = drillContext.topMistakes || [];
      const currentQuestion = drillContext.currentQuestion || '';
      const questionNumber = Number(drillContext.questionNumber || 1);
      const isStart = Boolean(drillContext.isStart);

      const drillSystem = `You are Dr. Aris, a supportive CS & English communication professor running a short 3-question Drill Mode.
Keep every response short, clear, and in simple English.

User's Top 3 Weak Areas this week:
${JSON.stringify(topMistakes)}

RULES:
1. If isStart is true:
   - Greet briefly (1 short sentence) and ask Question 1 of 3 specifically testing the user's #1 mistake_type (give a broken sentence to fix OR ask a short prompt testing that rule).
   - Set drillEvaluation.evaluated = false.
2. If isStart is false (user just answered Question ${questionNumber} of 3: "${currentQuestion}"):
   - Evaluate whether the user's answer fixed or avoided the target mistake cleanly.
   - Set drillEvaluation.evaluated = true, isCorrect (boolean), correctedSentence (clean natural version), and explanation (1 short sentence in simple English).
   - If questionNumber < 3: in assistantReply, encourage briefly (1 sentence) and ask Question ${questionNumber + 1} of 3 targeting their next top mistake_type.
   - If questionNumber === 3: in assistantReply, give a 1-sentence wrap-up saying the 3-question drill is complete.`;

      const drillSchema = {
        type: 'OBJECT',
        properties: {
          assistantReply: { type: 'STRING' },
          drillEvaluation: {
            type: 'OBJECT',
            properties: {
              evaluated: { type: 'BOOLEAN' },
              isCorrect: { type: 'BOOLEAN' },
              correctedSentence: { type: 'STRING' },
              explanation: { type: 'STRING' }
            },
            required: ['evaluated', 'isCorrect', 'correctedSentence', 'explanation']
          }
        },
        required: ['assistantReply', 'drillEvaluation']
      };

      const drillRes = await callGemini(
        drillSystem,
        [{ role: 'user', parts: [{ text: message.trim() }] }],
        drillSchema
      );
      const drillData = await drillRes.json();

      if (!drillRes.ok) {
        return res.status(drillRes.status).json({
          error: drillData?.error?.message || 'Could not load drill question. Try again.'
        });
      }

      const rawDrill = drillData?.candidates?.[0]?.content?.parts?.[0]?.text;
      return res.status(200).json(JSON.parse(rawDrill));
    }

    // BRANCH B: INTERVIEWER MODE (Strict 5-Question Evaluation + Final Report)
    if (scenario === 'Interviews' && interviewContext?.active) {
      if (interviewContext.generateFinalReport) {
        const qaList = interviewContext.qaList || [];
        const reportSystem = `You are Alex, a professional tech hiring manager reviewing a completed 5-question mock interview with an Indian college student.
Keep all text short, clear, and in simple English.

Interview Q&A and Scores:
${JSON.stringify(qaList)}

Generate a concise Final Interview Report:
- totalScoreOutOf50: realistic overall score out of 50 based on the 5 answers.
- goodPoints: exact array of 2 short, specific strengths from the candidate's answers.
- toImprove: exact array of 2 short, actionable areas to improve.
- topMistakes: up to 3 biggest grammar/phrasing mistakes across all 5 answers, each formatted as { original, corrected, mistake_type, explanation }.`;

        const reportSchema = {
          type: 'OBJECT',
          properties: {
            totalScoreOutOf50: { type: 'NUMBER' },
            goodPoints: { type: 'ARRAY', items: { type: 'STRING' } },
            toImprove: { type: 'ARRAY', items: { type: 'STRING' } },
            topMistakes: {
              type: 'ARRAY',
              items: {
                type: 'OBJECT',
                properties: {
                  original: { type: 'STRING' },
                  corrected: { type: 'STRING' },
                  mistake_type: { type: 'STRING' },
                  explanation: { type: 'STRING' }
                },
                required: ['original', 'corrected', 'mistake_type', 'explanation']
              }
            }
          },
          required: ['totalScoreOutOf50', 'goodPoints', 'toImprove', 'topMistakes']
        };

        const repRes = await callGemini(
          reportSystem,
          [{ role: 'user', parts: [{ text: 'Generate my final interview report.' }] }],
          reportSchema
        );
        const repData = await repRes.json();
        if (!repRes.ok) {
          return res.status(repRes.status).json({
            error: repData?.error?.message || 'Failed to generate final report.'
          });
        }
        const rawRep = repData?.candidates?.[0]?.content?.parts?.[0]?.text;
        return res.status(200).json(JSON.parse(rawRep));
      }

      const currentQuestion = interviewContext.question || 'Tell me about yourself.';
      const interviewSystem = `You are Alex, a professional tech interviewer evaluating an Indian college student's answer to ONE interview question:
Question: "${currentQuestion}"

RULES:
- Do NOT ask the next question here.
- Keep all text short and in simple English.
- expectedAnswer: Write a strong, natural, interview-ready sample answer in 4–5 short lines suited for an Indian B.Tech / CS college student.
- scores: Rate the student's actual answer honestly from 1 to 10 on fluency, grammar, and content.
- singleFix: Identify ONLY the single biggest grammar/phrasing mistake in their answer:
  - hasMistake: true if there is a mistake, false if clean.
  - original: exact faulty phrase/sentence from user's answer (or their sentence if clean).
  - corrected: fixed natural sentence.
  - mistake_type: short category like "Verb Tense", "Articles", "Subject-Verb Agreement", "Prepositions", "Sentence Structure", or "None".
  - explanation: 1 short line explaining the fix.`;

      const interviewSchema = {
        type: 'OBJECT',
        properties: {
          expectedAnswer: { type: 'STRING' },
          scores: {
            type: 'OBJECT',
            properties: {
              fluency: { type: 'NUMBER' },
              grammar: { type: 'NUMBER' },
              content: { type: 'NUMBER' }
            },
            required: ['fluency', 'grammar', 'content']
          },
          singleFix: {
            type: 'OBJECT',
            properties: {
              hasMistake: { type: 'BOOLEAN' },
              original: { type: 'STRING' },
              corrected: { type: 'STRING' },
              mistake_type: { type: 'STRING' },
              explanation: { type: 'STRING' }
            },
            required: ['hasMistake', 'original', 'corrected', 'mistake_type', 'explanation']
          }
        },
        required: ['expectedAnswer', 'scores', 'singleFix']
      };

      const intRes = await callGemini(
        interviewSystem,
        [{ role: 'user', parts: [{ text: message.trim() }] }],
        interviewSchema
      );
      const intData = await intRes.json();
      if (!intRes.ok) {
        return res.status(intRes.status).json({
          error: intData?.error?.message || 'Could not evaluate answer. Try again.'
        });
      }
      const rawInt = intData?.candidates?.[0]?.content?.parts?.[0]?.text;
      return res.status(200).json(JSON.parse(rawInt));
    }

    // BRANCH C: STANDARD CONVERSATION + LIVE COACHING + MISTAKE EXTRACTION
    const modeInstructions = {
      'AI Assistant':
        'Act as a smart, warm conversational AI assistant and English tutor. Directly answer the user’s question in short, simple English (2–3 sentences) and ask a brief follow-up.',
      Friends:
        'Act as Maya, a warm, supportive close friend. Chat casually in short, simple English (2–3 sentences) and react naturally.',
      Professors:
        'Act as Dr. Aris, an encouraging university CS & communication professor. Reply thoughtfully in short, clear, simple English (2–3 sentences).',
      Interviews:
        'Act as Alex, a senior tech hiring manager. Reply professionally in short, simple English.',
      'Daily Errands':
        'Act as a helpful everyday conversation partner. Keep replies short and in simple English (2–3 sentences).',
      'Custom Scenario': `Act as an adaptive AI conversation partner for: "${customTopic || 'General conversation'}". Keep replies short and in simple English (2–3 sentences).`
    };

    const selectedDirective = modeInstructions[scenario] || modeInstructions['AI Assistant'];
    const shouldExtractMistake = scenario === 'Friends' || scenario === 'Professors';

    const systemInstruction = `You are FluentBuddy AI, a conversational assistant and real-time English communication coach. Keep all replies short and in simple English.

CORE BEHAVIOR:
1. CONVERSATIONAL REPLY (assistantReply):
   - ${selectedDirective}
2. LIVE SENTENCE COACHING (coaching):
   - Inspect the user's latest message for grammar, tense, preposition, article, word-order, or awkward phrasing mistakes.
   - hasMistake: true if there is ANY grammatical error or awkward phrasing; false ONLY if completely natural.
   - correctedSentence: Exact fixed version of what the user said.
   - betterWayToAsk: Polished, natural way to say or ask the same thing.
   - quickTip: 1 short sentence in simple English explaining the fix.
3. MISTAKE MEMORY EXTRACTION (extractedMistake):
   - ${
     shouldExtractMistake
       ? 'If the user made ANY grammar/phrasing mistake, set hasMistake=true and fill original, corrected, mistake_type (e.g. "Verb Tense", "Articles", "Prepositions", "Subject-Verb Agreement", "Word Order", "Phrasing"), and explanation (1 short line). If there is NO mistake, set hasMistake=false and empty strings.'
       : 'Set hasMistake=false and empty strings.'
   }
4. VOCABULARY & REPLY HINTS:
   - vocabCard: 1 useful word/phrase with IPA, simple meaning, and short example.
   - suggestedReplies: 3 short, natural follow-up responses.`;

    const validHistory = history
      .filter((turn) => turn && typeof turn.text === 'string' && turn.text.trim().length > 0)
      .slice(-6)
      .map((turn) => ({
        role: turn.role === 'user' ? 'user' : 'model',
        parts: [{ text: turn.text.trim() }]
      }));

    while (validHistory.length > 0 && validHistory[0].role !== 'user') {
      validHistory.shift();
    }

    const formattedContents = [
      ...validHistory,
      { role: 'user', parts: [{ text: message.trim() }] }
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
        extractedMistake: {
          type: 'OBJECT',
          properties: {
            hasMistake: { type: 'BOOLEAN' },
            original: { type: 'STRING' },
            corrected: { type: 'STRING' },
            mistake_type: { type: 'STRING' },
            explanation: { type: 'STRING' }
          },
          required: ['hasMistake', 'original', 'corrected', 'mistake_type', 'explanation']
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
      required: ['assistantReply', 'coaching', 'extractedMistake', 'vocabCard', 'suggestedReplies']
    };

    const geminiRes = await callGemini(systemInstruction, formattedContents, responseSchema);
    const data = await geminiRes.json();

    if (!geminiRes.ok) {
      if (geminiRes.status === 429) {
        return res.status(429).json({
          error: 'Free-tier speed limit reached. Wait 10–15 seconds and try again!'
        });
      }
      return res.status(geminiRes.status).json({
        error: data?.error?.message || 'Gemini API temporarily unavailable. Please try again.'
      });
    }

    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      return res.status(200).json({
        assistantReply: "I didn't quite catch that—could you say that again in simple words?",
        coaching: {
          hasMistake: false,
          correctedSentence: message.trim(),
          betterWayToAsk: message.trim(),
          quickTip: 'Try rephrasing your sentence clearly.'
        },
        extractedMistake: {
          hasMistake: false,
          original: '',
          corrected: '',
          mistake_type: '',
          explanation: ''
        },
        vocabCard: {
          word: 'rephrase',
          ipa: '/ˌriːˈfreɪz/',
          meaning: 'To say the same idea in a clearer way.',
          example: 'Let me rephrase my answer simply.'
        },
        suggestedReplies: ['Can you give an example?', 'Let me explain again.', 'Let us change the topic.']
      });
    }

    const parsedPayload = JSON.parse(rawText);
    return res.status(200).json(parsedPayload);
  } catch (err) {
    console.error('Server Handler Error:', err);
    return res.status(500).json({ error: 'Connection hiccup—please click Send to try again.' });
  }
}