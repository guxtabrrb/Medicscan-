
import { GoogleGenAI, Type, Schema } from "@google/genai";
import { Medication, DrugInfo, PharmacyPrice } from "../types";

// Initialize Gemini Client
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Helper to clean and parse JSON from Markdown text responses
const parseJSON = (text: string) => {
  try {
    // Remove markdown code blocks if present
    let clean = text.replace(/```json/g, '').replace(/```/g, '').trim();

    // Heuristic: If it doesn't start with { or [, it's likely a conversational refusal (e.g. "Não consigo...")
    // We return null immediately to avoid "Unexpected token" errors in JSON.parse
    if (!clean.startsWith('{') && !clean.startsWith('[')) {
        console.warn("AI Response was not JSON:", clean.substring(0, 50) + "...");
        return null;
    }

    // Check for Array
    const firstBracket = clean.indexOf('[');
    const lastBracket = clean.lastIndexOf(']');
    
    // Check for Object
    const firstBrace = clean.indexOf('{');
    const lastBrace = clean.lastIndexOf('}');

    // Determine if it starts as an array or object
    // If array starts before object (or no object), and has valid close
    if (firstBracket !== -1 && lastBracket !== -1 && (firstBrace === -1 || firstBracket < firstBrace)) {
        const jsonStr = clean.substring(firstBracket, lastBracket + 1);
        return JSON.parse(jsonStr);
    }
    
    // If object starts before array (or no array), and has valid close
    if (firstBrace !== -1 && lastBrace !== -1) {
        const jsonStr = clean.substring(firstBrace, lastBrace + 1);
        return JSON.parse(jsonStr);
    }

    // Fallback: try parsing clean text directly
    return JSON.parse(clean);
  } catch (error) {
    console.error("JSON Parse Error:", error);
    return null;
  }
};

/**
 * Analyzes a prescription image/PDF to extract comprehensive details.
 * Uses Vision model with Schema.
 */
export const analyzePrescriptionImage = async (base64Data: string, mimeType: string = "image/jpeg"): Promise<{ medications: any[], warnings: string[] }> => {
  // Use gemini-3-pro-preview for maximum OCR accuracy and reasoning on handwriting
  const modelId = "gemini-3-pro-preview"; 

  const schema: Schema = {
    type: Type.OBJECT,
    properties: {
      medications: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING, description: "Name of the medication" },
            dosage: { type: Type.STRING, description: "Concentration (e.g., 500mg, 10ml)" },
            form: { type: Type.STRING, description: "Form (Tablet, Capsule, Syrup)" },
            posology: { type: Type.STRING, description: "Frequency and method of administration" },
            intervalHours: { type: Type.NUMBER, description: "The interval in hours between doses as a number (e.g. 8 for '8 in 8 hours'). If once a day, use 24." },
            quantity: { type: Type.STRING, description: "Total quantity prescribed" },
            duration: { type: Type.STRING, description: "Treatment duration if mentioned" },
            doctorName: { type: Type.STRING, description: "Doctor's name if visible" },
            doctorCRM: { type: Type.STRING, description: "CRM number if visible" },
            prescriptionDate: { type: Type.STRING, description: "Date of prescription" },
            suggestedTimes: { type: Type.STRING, description: "Suggested hours (e.g., 08:00, 20:00)" }
          },
          required: ["name", "dosage", "posology"]
        }
      },
      warnings: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: "Critical interactions, dosage risks, or illegible handwriting warnings."
      }
    },
    required: ["medications", "warnings"]
  };

  try {
    const response = await ai.models.generateContent({
      model: modelId,
      contents: {
        parts: [
          { inlineData: { mimeType: mimeType, data: base64Data } },
          { text: `
            Atue como um Farmacologista Especialista em Leitura de Receitas (OCR Médico).
            Sua tarefa é transcrever esta receita com 99% de precisão, focando em identificar corretamente os nomes dos medicamentos, mesmo que a caligrafia seja difícil.

            DIRETRIZES DE ALTA PRECISÃO:
            1. Identifique o nome comercial ou genérico exato. Corrija pequenos erros de ortografia baseando-se no banco de dados da ANVISA.
            2. Extraia a concentração (mg, g, ml) e a forma farmacêutica.
            3. Analise a posologia para calcular o 'intervalHours' (ex: "8 em 8 horas" = 8; "tomar no almoço e jantar" = 12; "1x ao dia" = 24).
            4. Se houver nomes de médicos ou CRMs legíveis, extraia-os.
            5. Se um medicamento for ilegível ou apresentar risco de interação grave, adicione um alerta em 'warnings'.
            
            Retorne APENAS o JSON estrito conforme o schema.
          ` }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: schema,
        temperature: 0.1 // Low temperature for precision
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");
    
    const data = parseJSON(text);
    if (!data) throw new Error("Falha ao processar resposta da IA.");
    return data;
  } catch (error) {
    console.error("Error analyzing prescription:", error);
    throw error;
  }
};

/**
 * Chats with the AI Assistant about medical topics.
 */
export const chatWithMedicAI = async (history: {role: string, parts: {text: string}[]}[], message: string) => {
  // Upgraded to gemini-3-pro-preview for better medical reasoning
  const modelId = "gemini-3-pro-preview";
  
  try {
    const chat = ai.chats.create({
      model: modelId,
      history: history,
      config: {
        systemInstruction: "Você é o MedicScan Pro, um farmacêutico virtual avançado e empático. Forneça orientações precisas sobre medicamentos, interações e saúde. Se o usuário perguntar sobre combinação de remédios, analise riscos detalhadamente. Explique diferenças entre Genérico/Referência. Responda de forma clara e profissional. SEMPRE inclua aviso legal: 'Não substitui consulta médica'."
      }
    });

    const result = await chat.sendMessage({ message });
    return result.text;
  } catch (error) {
    console.error("Chat error:", error);
    throw error;
  }
};

/**
 * Searches for detailed Drug Information (Bula).
 */
export const getDrugDetails = async (drugName: string): Promise<DrugInfo> => {
    // Upgrade to Gemini 3 Pro for deep reasoning and better synthesis of medical texts
    const modelId = "gemini-3-pro-preview";
    
    const prompt = `
    Atue como um Farmacologista Clínico Sênior. Pesquise detalhadamente na web a BULA OFICIAL (Anvisa/Bulário Eletrônico) e informações clínicas do medicamento: "${drugName}".
    
    Seu objetivo é extrair informações completas para orientar um paciente.
    Consulte fontes como: Anvisa, Drugs.com (adaptado para PT-BR), Bulário Eletrônico e sites de grandes redes farmacêuticas.
    
    Sintetize as informações e RETORNE APENAS UM JSON VÁLIDO (sem markdown) com a seguinte estrutura:
    {
      "name": "Nome oficial do medicamento (Comercial ou Genérico)",
      "description": "Breve descrição (Princípio Ativo e Classe Terapêutica)",
      "simpleExplanation": "Explicação em linguagem MUITO SIMPLES (nível 5ª série). Para que serve e como ajuda o corpo.",
      "technicalExplanation": "Explicação técnica: Mecanismo de ação, farmacocinética resumida.",
      "sideEffects": ["Liste os 5 a 10 efeitos colaterais mais comuns (ex: Náusea, Sonolência)"],
      "contraindications": ["Liste as principais contraindicações (ex: Alergia a componentes, Insuficiência Renal)"],
      "usage": "Resumo da posologia padrão para adultos (ex: 1 comprimido a cada 8h). Sempre adicione 'conforme orientação médica'.",
      "specialPopulations": {
        "elderly": "Cuidados específicos ou ajuste de dose para idosos.",
        "pregnancy": "Categoria de risco na gravidez e lactação (ex: Risco C).",
        "children": "Indicação pediátrica e restrições de idade."
      }
    }

    IMPORTANTE:
    - NÃO deixe campos vazios. Se a informação não estiver explicita na bula, use seu conhecimento clínico sobre o princípio ativo para preencher com as precauções padrão.
    - Se for um medicamento genérico, forneça os dados do medicamento de referência.
    - Se não encontrar o medicamento exato, busque pelo princípio ativo mais provável.
    - Caso realmente não encontre NADA (medicamento inexistente), retorne null.
    `;

    try {
        const response = await ai.models.generateContent({
            model: modelId,
            contents: prompt,
            config: {
                tools: [{ googleSearch: {} }],
                temperature: 0.2 // Low temp for factual accuracy
            }
        });
        
        const text = response.text;
        if (!text) throw new Error("No details found");
        
        const data = parseJSON(text);
        if (!data) throw new Error("Falha ao processar dados da bula ou medicamento não encontrado.");
        
        return data;

    } catch (error) {
        console.error("Error fetching drug details:", error);
        throw error;
    }
}

/**
 * Finds prices using Google Search Grounding across major pharmacies.
 */
export const findDrugPrices = async (drugName: string, lat?: number, lng?: number): Promise<PharmacyPrice[]> => {
    const modelId = "gemini-2.5-flash";
    
    let locationContext = "no Brasil (grandes redes)";
    let toolConfig = {};

    if (lat && lng) {
      locationContext = `perto da latitude ${lat}, longitude ${lng}`;
      toolConfig = {
        retrievalConfig: {
          latLng: { latitude: lat, longitude: lng }
        }
      };
    }

    const prompt = `
      Faça uma pesquisa de preços ATUAIS do medicamento "${drugName}" ${locationContext}.
      
      PESQUISE EM DOIS GRUPOS SIMULTANEAMENTE:
      1. Farmácias Físicas Próximas (se coordenadas foram fornecidas).
      2. Farmácias Online (E-commerce) das grandes redes: Drogasil, Droga Raia, Pague Menos, Ultrafarma, Panvel, Drogaria São Paulo e Pacheco.
      
      IMPORTANTE: Mesmo se houver localização, NÃO IGNORE os preços online. Traga ambos.
      
      RETORNE APENAS UM JSON VÁLIDO (sem markdown) contendo UMA LISTA no formato:
      [
        {
          "pharmacyName": "Nome da Farmácia",
          "price": "R$ XX,XX",
          "priceValue": 10.50,
          "distance": "Online" (para lojas virtuais) OU "1.2 km" (para lojas físicas),
          "distanceValue": 9999 (para Online) OU 1.2 (número em km para físicas),
          "hasDelivery": true,
          "type": "generic" (ou "reference"/"similar"),
          "inStock": true,
          "url": "link para o produto",
          "coordinates": { "lat": -23.123, "lng": -46.123 } (Opcional, apenas se for loja física identificada)
        }
      ]
      
      Tente encontrar pelo menos 3 opções ONLINE e 3 opções FÍSICAS (se disponíveis).
      Se não encontrar preço exato, estime com base na média. 
      Se não encontrar NENHUMA informação, retorne uma lista vazia "[]". 
      NÃO escreva frases como "Não foi possível encontrar". APENAS JSON.
    `;

    try {
        const response = await ai.models.generateContent({
            model: modelId,
            contents: prompt,
            config: {
                tools: [{ googleSearch: {} }, { googleMaps: {} }],
                toolConfig: lat && lng ? toolConfig : undefined,
            }
        });

        const text = response.text;
        if(!text) return [];
        
        const data = parseJSON(text);
        
        // Ensure we always return an array
        if (Array.isArray(data)) return data;
        if (data && typeof data === 'object') return [data]; // Handle single object returned by mistake
        return [];

    } catch (error) {
        console.error("Error finding prices:", error);
        return [];
    }
}
