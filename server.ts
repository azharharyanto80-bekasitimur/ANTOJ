import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);

function getConfiguredGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    const hasGemini = Boolean(getConfiguredGeminiClient());
    res.json({
      ok: true,
      aiConfigured: hasGemini,
      aiProvider: hasGemini ? 'gemini-4-hydrogen' : null,
    });
  });

  app.get('/api/ai/status', (_req, res) => {
    const hasGemini = Boolean(getConfiguredGeminiClient());
    res.json({
      configured: hasGemini,
      model: hasGemini ? 'gemini-4-hydrogen' : null,
      message: hasGemini
        ? 'Modul AI Gemini aktif dan siap digunakan.'
        : 'API AI belum dikonfigurasi di server. Sistem menggunakan mesin pemrosesan algoritmik lokal.',
    });
  });

  app.post('/api/ai/analyze-audiences', async (req, res) => {
    const ai = getConfiguredGeminiClient();
    if (!ai) {
      return res.json({
        configured: false,
        usedAi: false,
        message: 'API AI belum dikonfigurasi. Analisis dijalankan dengan pemrosesan algoritmik lokal.',
      });
    }

    try {
      const { campaign, audiences } = req.body as {
        campaign: {
          name: string;
          focus: string;
          objective: string;
          productService: string;
          targetPlatforms: string[];
        };
        audiences: Array<{
          age: number;
          gender: string;
          location: string;
          interests: string[];
          behavior: string;
          preferredPlatform: string;
        }>;
      };

      const sample = (audiences || []).slice(0, 60);
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Analisis data audiens untuk kampanye digital berikut dalam Bahasa Indonesia:
Kampanye: ${campaign?.name}
Fokus: ${campaign?.focus}
Tujuan: ${campaign?.objective}
Produk/Layanan: ${campaign?.productService}
Platform Target: ${(campaign?.targetPlatforms || []).join(', ')}

Ringkasan Data Audiens (${sample.length} sampel valid):
${JSON.stringify(sample)}

Berikan catatan kualitas data, pola dominan audiens, dan 3 rekomendasi segmentasi strategis.`,
        config: {
          systemInstruction:
            'Anda adalah analis pemasaran digital senior. Berikan analisis objektif, ringkas, berbasis data input saja, dalam Bahasa Indonesia profesional.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              dataQualitySummary: { type: Type.STRING },
              keyPatterns: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              segmentationRecommendations: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      return res.json({
        configured: true,
        usedAi: true,
        analysis: parsed,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Gagal memanggil API Gemini.';
      return res.status(502).json({
        configured: true,
        usedAi: false,
        error: message,
      });
    }
  });

  app.post('/api/ai/recommend-strategy', async (req, res) => {
    const ai = getConfiguredGeminiClient();
    if (!ai) {
      return res.json({
        configured: false,
        usedAi: false,
        message: 'API AI belum dikonfigurasi. Rekomendasi disusun oleh mesin strategi berbasis profil lokal.',
      });
    }

    try {
      const { campaign, segments, profiles } = req.body;
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Susun rekomendasi strategi pesan dan media kampanye digital dalam Bahasa Indonesia berdasarkan data berikut:
Kampanye: ${JSON.stringify(campaign)}
Segmen Audiens: ${JSON.stringify(segments)}
Profil Audiens: ${JSON.stringify(profiles)}`,
        config: {
          systemInstruction:
            'Anda adalah Digital Campaign Strategist. Buat rekomendasi strategi komunikasi yang spesifik, terukur, dan selaras dengan profil segmen audiens.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              keyMessage: { type: Type.STRING },
              communicationStyle: { type: Type.STRING },
              contentTypes: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              recommendedPlatforms: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              postingSchedule: { type: Type.STRING },
              cta: { type: Type.STRING },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      return res.json({
        configured: true,
        usedAi: true,
        recommendation: parsed,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Gagal menyusun strategi dengan AI.';
      return res.status(502).json({
        configured: true,
        usedAi: false,
        error: message,
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SegmaPlan server berjalan di http://0.0.0.0:${PORT}`);
  });
}

startServer();
