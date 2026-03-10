import { GoogleGenAI } from "@google/genai";
import { GEMINI_MODEL_FLASH } from "../constants";

export const generateSmartName = async (file: File): Promise<string> => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API Key no configurada.");
  }

  const ai = new GoogleGenAI({ apiKey });

  // Convert File to Base64
  const base64Data = await fileToGenerativePart(file);

  const prompt = `
    Analiza la primera página de este documento PDF.
    Tu tarea es sugerir un nombre de archivo corto, descriptivo y profesional para un documento que sería el resultado de unir varios archivos similares a este.
    
    Reglas:
    1. Usa español.
    2. Máximo 5-6 palabras.
    3. Usa Snake_Case o Kebab-case si es apropiado, o espacios normales.
    4. NO incluyas la extensión .pdf.
    5. NO incluyas fechas específicas a menos que sea muy relevante (ej: 'Informe_Anual_2023').
    6. Devuelve SOLO el nombre sugerido, nada más.
  `;

  try {
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL_FLASH,
      contents: {
        parts: [
          {
            inlineData: {
              data: base64Data,
              mimeType: "application/pdf",
            },
          },
          { text: prompt },
        ],
      },
    });
    
    return response.text?.trim() || "Documento_Fusionado";
  } catch (error) {
    console.error("Error generating smart name:", error);
    throw error;
  }
};

async function fileToGenerativePart(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = reader.result as string;
      // Remove data url part if present (e.g. "data:application/pdf;base64,")
      const base64Content = base64String.split(',')[1];
      resolve(base64Content);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}