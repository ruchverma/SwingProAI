import { GoogleGenAI, GenerateContentResponse, Modality, Type } from "@google/genai";

const MODEL_NAME = "gemini-3.1-pro-preview";
const IMAGE_MODEL = "gemini-3.1-flash-image-preview";
const VIDEO_MODEL = "veo-3.1-fast-generate-preview";

export interface AnalysisResult {
  prosComparison: {
    proName: string;
    similarities: string[];
    differences: string[];
  };
  gaps: string[];
  suggestions: string[];
  visualMarkers: {
    frameIndex: number;
    label: string;
    description: string;
    coordinates: { x: number; y: number };
  }[];
}

export class SwingService {
  private ai: GoogleGenAI;

  constructor() {
    this.ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
  }

  async analyzeSwing(videoBase64: string, goal: string): Promise<AnalysisResult> {
    const response = await this.ai.models.generateContent({
      model: MODEL_NAME,
      contents: [
        {
          parts: [
            {
              inlineData: {
                mimeType: "video/mp4",
                data: videoBase64,
              },
            },
            {
              text: `Analyze this golf swing. The user's goal is: "${goal}". 
              Compare it to professional golfers like Tiger Woods and Ernie Els.
              Identify specific gaps in posture, swing path, and impact.
              Provide suggestions for improvement.
              Return the analysis in a structured JSON format.`,
            },
          ],
        },
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            prosComparison: {
              type: Type.OBJECT,
              properties: {
                proName: { type: Type.STRING },
                similarities: { type: Type.ARRAY, items: { type: Type.STRING } },
                differences: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              required: ["proName", "similarities", "differences"],
            },
            gaps: { type: Type.ARRAY, items: { type: Type.STRING } },
            suggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
            visualMarkers: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  frameIndex: { type: Type.NUMBER },
                  label: { type: Type.STRING },
                  description: { type: Type.STRING },
                  coordinates: {
                    type: Type.OBJECT,
                    properties: {
                      x: { type: Type.NUMBER },
                      y: { type: Type.NUMBER },
                    },
                  },
                },
              },
            },
          },
          required: ["prosComparison", "gaps", "suggestions", "visualMarkers"],
        },
        tools: [{ googleSearch: {} }],
      },
    });

    return JSON.parse(response.text || "{}");
  }

  async generatePerfectSwingImage(description: string, size: "1K" | "2K" | "4K" = "1K"): Promise<string> {
    const response = await this.ai.models.generateContent({
      model: IMAGE_MODEL,
      contents: [{ parts: [{ text: `A high-quality, professional golf swing visualization: ${description}` }] }],
      config: {
        imageConfig: {
          aspectRatio: "16:9",
          imageSize: size,
        },
      },
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    throw new Error("No image generated");
  }

  async generateSwingVideo(prompt: string, imageBase64?: string): Promise<string> {
    const config: any = {
      model: VIDEO_MODEL,
      prompt: prompt,
      config: {
        numberOfVideos: 1,
        resolution: "720p",
        aspectRatio: "16:9",
      },
    };

    if (imageBase64) {
      config.image = {
        imageBytes: imageBase64.split(",")[1],
        mimeType: "image/png",
      };
    }

    let operation = await this.ai.models.generateVideos(config);

    while (!operation.done) {
      await new Promise((resolve) => setTimeout(resolve, 5000));
      operation = await this.ai.operations.getVideosOperation({ operation: operation });
    }

    const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
    if (!downloadLink) throw new Error("Video generation failed");

    const response = await fetch(downloadLink, {
      method: "GET",
      headers: {
        "x-goog-api-key": process.env.GEMINI_API_KEY!,
      },
    });

    const blob = await response.blob();
    return URL.createObjectURL(blob);
  }
}
