import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const generateLevel = async (): Promise<string[]> => {
  const modelId = "gemini-2.5-flash";
  const prompt = `
    Generate a 2D platformer level map represented as an array of strings.
    The map should be roughly 40-60 tiles wide and 12-14 tiles high.
    
    Use the following characters:
    '.' : Empty space (air)
    '=' : Ground (solid floor at the bottom)
    '#' : Floating Block/Platform
    'P' : Player Start Position (must have exactly one, on the left side)
    'E' : Enemy (Goomba)
    'C' : Coin
    'G' : Goal/Flag (must have exactly one, on the far right)

    Rules:
    1. Ensure the level is playable (distances between platforms are jumpable).
    2. Place the Ground '=' across the entire bottom row.
    3. Make it interesting with some height variation.
    4. Ensure the player cannot get stuck.
  `;

  try {
    const response = await ai.models.generateContent({
      model: modelId,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            levelLayout: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "The rows of the level map."
            }
          },
          required: ["levelLayout"]
        }
      }
    });

    const jsonText = response.text;
    if (!jsonText) throw new Error("No response from AI");
    
    const data = JSON.parse(jsonText);
    return data.levelLayout;
  } catch (error) {
    console.error("Failed to generate level:", error);
    // Fallback simple level if AI fails
    return [
      "........................................",
      "........................................",
      "...................CCC..................",
      "......###.........#####.................",
      "P............................E.......G..",
      "========================================"
    ];
  }
};