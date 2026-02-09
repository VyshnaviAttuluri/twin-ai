
import { GoogleGenAI } from "@google/genai";

/**
 * Script Enhancement
 */
export const generateScriptEnhancement = async (rawScript: string): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Rewrite this script for Instagram (under 60 words, punchy, engaging, with relevant emojis): "${rawScript}"`,
    });
    return response.text || rawScript;
  } catch (error) {
    console.error("Script Generation Error:", error);
    return rawScript;
  }
};

/**
 * Background Removal Service
 */
export const isolateSubject = async (base64Image: string, mimeType: string): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const prompt = "Remove the background from this image. Keep the person and all their details (eyes, face, hair, clothes) exactly as they are, but place them against a clean, solid, pure white background. Ensure the hair edges are crisp and no shadows remain on the background.";
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          { inlineData: { data: base64Image, mimeType: mimeType } },
          { text: prompt }
        ]
      }
    });
    if (response.candidates?.[0]?.content?.parts) {
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
          return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
        }
      }
    }
    throw new Error("No isolated image returned");
  } catch (error) {
    console.error("Background Isolation Failed:", error);
    throw error;
  }
};

/**
 * 8K CGI Identity Anchor
 */
export const generateMasterFace = async (
  base64Image: string, 
  mimeType: string
): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const prompt = `Act as a professional 8K CGI rendering engine. Using the uploaded image as a mandatory identity template, generate a hyper-realistic digital anchor. Strictly preserve the user's exact facial geometry, bone structure, eye shape, hairstyle, hairline, and skin tone. Render the subject in a professional medium-close shot with a Sony A7R V aesthetic. Lighting must be cinematic studio-quality (3-point setup) with high-contrast depth. Background must be a clean, neutral studio grey. Crucially: output must feature RAW skin texture with visible pores and zero post-processing smoothing. This is a technical identity lock; do not alter the subject's distinctive features.`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          { inlineData: { data: base64Image, mimeType: mimeType } },
          { text: prompt }
        ]
      },
      config: {
        imageConfig: { aspectRatio: "1:1" }
      }
    });

    if (response.candidates?.[0]?.content?.parts) {
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
          return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
        }
      }
    }
    throw new Error("Identity anchor synthesis failed");
  } catch (error) {
    console.error("Identity Generation Failed:", error);
    throw error;
  }
};

/**
 * Production Scene Synthesis (The "CGI Studio" Render)
 * Uses the exact creator prompt provided by the user.
 */
export const generateScene = async (
  base64Reference: string, 
  environmentVibe: string
): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  // Base 64 string handling
  const cleanBase64 = base64Reference.includes('base64,') ? base64Reference.split('base64,')[1] : base64Reference;

  const prompt = `
  IDENTITY PROTOCOL: Strictly preserve the exact facial structure, identity, proportions, skin tone, beard, and hairline of the person in the provided reference image.
  
  SCENE SPECIFICATION:
  Photorealistic medium shot of the same person from the reference image. Subject sitting at a desk, facing the camera directly, calm neutral expression, confident and focused look, both forearms resting on the table, hands visible in foreground, holding a pen naturally. Wearing a brown polo t-shirt with subtle fabric texture, small lavalier microphone clipped at the center of the collar. Professional talking-head YouTube creator setup. 
  
  LIGHTING & COLOR:
  Soft cinematic studio lighting: key light from front-left at 45 degrees gentle fill from front-right, subtle shadow falloff on the right side of the face, natural shadow under chin and jawline. 
  
  ENVIRONMENT:
  ${environmentVibe}
  
  CAMERA LOOK & FINISH:
  Sony A7R V, 50mm lens, f/1.8, shallow depth of field, sharp focus on eyes, foreground hands slightly blurred. Ultra-photorealistic skin texture, visible pores, natural imperfections, no beauty smoothing, no plastic skin, realistic shadows and color grading. Cinematic contrast, warm neutral tones, professional studio quality, high micro-detail, natural realism.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          { inlineData: { data: cleanBase64, mimeType: 'image/png' } },
          { text: prompt }
        ]
      },
      config: { 
        imageConfig: { aspectRatio: "9:16" } 
      }
    });

    if (response.candidates?.[0]?.content?.parts) {
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
          return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
        }
      }
    }
    throw new Error("Final production render failed");
  } catch (error) {
    console.error("Scene Synthesis Failed:", error);
    throw error;
  }
};

/**
 * Video Generation Mock
 */
export const generateVideo = async (script: string, imageUrl: string, environmentPrompt?: string): Promise<string> => {
  return "https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4";
};
