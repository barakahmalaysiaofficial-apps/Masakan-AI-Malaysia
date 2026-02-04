
import { GoogleGenAI, Type, Modality, GenerateContentResponse } from "@google/genai";
import { Recipe } from "../types";

// Always use process.env.API_KEY directly for initialization as per guidelines
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const generateRecipeFromText = async (ingredients: string[], dietPreference: string): Promise<Recipe> => {
  const prompt = `Jana satu resipi masakan yang sedap menggunakan bahan-bahan ini: ${ingredients.join(', ')}. 
  Kriteria tambahan: ${dietPreference}. 
  Berikan jawapan dalam format JSON yang mengandungi title, description, ingredients (array), instructions (array), prepTime, cookTime, servings, difficulty, dan nutrients (calories, protein, carbs, fat). 
  Gunakan Bahasa Melayu sepenuhnya.`;

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          description: { type: Type.STRING },
          ingredients: { type: Type.ARRAY, items: { type: Type.STRING } },
          instructions: { type: Type.ARRAY, items: { type: Type.STRING } },
          prepTime: { type: Type.STRING },
          cookTime: { type: Type.STRING },
          servings: { type: Type.STRING },
          difficulty: { type: Type.STRING },
          nutrients: {
            type: Type.OBJECT,
            properties: {
              calories: { type: Type.STRING },
              protein: { type: Type.STRING },
              carbs: { type: Type.STRING },
              fat: { type: Type.STRING },
            }
          }
        },
        required: ['title', 'ingredients', 'instructions']
      }
    }
  });

  const parsed = JSON.parse(response.text || '{}');
  return { ...parsed, id: Math.random().toString(36).substr(2, 9) } as Recipe;
};

export const analyzeIngredientsFromImage = async (base64Image: string): Promise<string[]> => {
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: {
      parts: [
        { inlineData: { data: base64Image, mimeType: 'image/jpeg' } },
        { text: "Kenal pasti semua bahan masakan dalam gambar ini. Berikan senarai nama bahan sahaja dalam format array JSON dalam Bahasa Melayu." }
      ]
    },
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        items: { type: Type.STRING }
      }
    }
  });

  return JSON.parse(response.text || '[]') as string[];
};

export const searchOnlineRecipes = async (query: string) => {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Cari resipi terbaik dan terkini untuk: ${query} di Malaysia. Berikan jawapan ringkas.`,
    config: {
      tools: [{ googleSearch: {} }],
    },
  });

  const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
  return chunks.map((chunk: any) => ({
    title: chunk.web?.title || 'Sumber Resipi',
    uri: chunk.web?.uri || '#'
  })).filter((item: any) => item.uri !== '#');
};

export const chatWithAssistant = async (history: {role: string, parts: {text: string}[]}[], message: string) => {
  const chat = ai.chats.create({
    model: 'gemini-3-flash-preview',
    config: {
      systemInstruction: 'Anda adalah Pembantu Dapur AI yang pakar dalam masakan Malaysia. Jawab soalan pengguna dengan mesra, ringkas, dan berikan tips berguna.',
    }
  });

  const result = await chat.sendMessage({ message });
  return result.text;
};

export const speakText = async (text: string, voice: string = 'Kore'): Promise<Uint8Array> => {
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-preview-tts",
    contents: [{ parts: [{ text }] }],
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: voice },
        },
      },
    },
  });

  const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  if (!base64Audio) throw new Error("Tiada data audio");
  
  // Follow manual decoding logic as per guidelines for PCM data
  const binaryString = atob(base64Audio);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
};

export async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}
