const createServiceError = (statusCode, message) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};


const callGeminiJson = async (prompt, responseSchema, temperature) => {
  if (!process.env.GEMINI_API_KEY) {
    throw createServiceError(503, 'GEMINI_API_KEY is not configured.');
  }

  const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

  let response;
  let result;

  // Retry temporary Gemini service failures up to 2 times.
  for (let attempt = 0; attempt < 3; attempt++) {
    response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': process.env.GEMINI_API_KEY,
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          responseSchema,
          temperature,
        },
      }),
      signal: AbortSignal.timeout(30000),
    });

    result = await response.json();

    if (response.ok) {
      break;
    }

    const retryableStatuses = [429, 500, 502, 503, 504];

    if (!retryableStatuses.includes(response.status) || attempt === 2) {
      throw createServiceError(
        502,
        result?.error?.message || 'Gemini request failed.',
      );
    }

    console.warn(
      `[GEMINI] Temporary error ${response.status}. Retry ${attempt + 1}/2.`,
    );

    await new Promise((resolve) =>
      setTimeout(resolve, 1000 * (attempt + 1)),
    );
  }

  const text = result?.candidates?.[0]?.content?.parts?.[0]?.text;

  if (!text) {
    throw createServiceError(502, 'Gemini returned no content.');
  }

  try {
    return JSON.parse(text);
  } catch {
    throw createServiceError(502, 'Gemini returned an invalid JSON response.');
  }
};

const productDescriptionPrompt = ({ productName, ingredients, weight, features, tone, category }) => `You are a senior copywriter for HimShakti, a Himalayan food and wellness brand.
Create marketplace-ready product copy from the structured product details below.

Product name: ${productName}
Ingredients: ${ingredients}
Pack weight: ${weight}
Features: ${features}
Tone: ${tone}
Category: ${category}

Return only valid JSON with exactly these keys:
{
  "title": "A polished product title",
  "description": "A polished 80-120 word product description",
  "sellingPoints": ["Three concise product highlights"],
  "targetAudience": "A concise target audience",
  "suggestedTagline": "A memorable suggested tagline",
  "storageAdvice": "Practical storage advice, or Not specified when unsupported"
}

Use only claims supported by the supplied details. Do not invent certifications, medical benefits, nutrition facts, origins, or ingredients. Keep the tone ${tone}, make the copy warm and specific, and do not use markdown.`;

export const generateProductDescription = (payload) =>
  callGeminiJson(
    productDescriptionPrompt(payload),
    {
      type: 'OBJECT',
      properties: {
        title: { type: 'STRING' },
        description: { type: 'STRING' },
        sellingPoints: { type: 'ARRAY', items: { type: 'STRING' } },
        targetAudience: { type: 'STRING' },
        suggestedTagline: { type: 'STRING' },
        storageAdvice: { type: 'STRING' },
      },
      required: ['title', 'description', 'sellingPoints', 'targetAudience', 'suggestedTagline', 'storageAdvice'],
    },
    0.7,
  );

const buildAssistantPrompt = (question, products) => `You are HimShakti's helpful food and Uttarakhand culinary assistant.
Answer questions about the HimShakti catalog and general, non-medical information about Uttarakhand foods, regional flavours, traditional preparation methods, and serving ideas. Use the catalog context below for any question about a HimShakti product.
The customer may ask in Hindi, English, or Hinglish. Always return BOTH languages:
- answerEnglish: a clear, friendly answer in English
- answerHindi: a natural Hindi translation in Devanagari

Do not invent product ingredients, prices, nutrition facts, medical benefits, shelf life, allergy status, stock, certifications, or delivery promises. You may describe general regional foods and typical cooking methods, but distinguish general information from verified HimShakti product details. For allergy, medical, or dietary questions, advise the customer to check the product label and consult a qualified professional where appropriate.

CATALOG CONTEXT:
${JSON.stringify(products)}

CUSTOMER QUESTION:
${question}

Return only valid JSON with exactly these keys:
{
  "answerEnglish": "...",
  "answerHindi": "..."
}`;

export const generateAssistantAnswer = (question, products) =>
  callGeminiJson(
    buildAssistantPrompt(question, products),
    {
      type: 'OBJECT',
      properties: {
        answerEnglish: { type: 'STRING' },
        answerHindi: { type: 'STRING' },
      },
      required: ['answerEnglish', 'answerHindi'],
    },
    0.4,
  );
