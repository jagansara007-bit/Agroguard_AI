export type SupportedLang = 'en' | 'hi' | 'ta' | 'te';

export const LANG_LABELS: Record<SupportedLang, string> = {
  en: 'English',
  hi: 'हिन्दी (Hindi)',
  ta: 'தமிழ் (Tamil)',
  te: 'తెలుగు (Telugu)',
};

export const UI_TRANSLATIONS: Record<SupportedLang, Record<string, string>> = {
  en: {
    readAloud: 'Read Aloud',
    stopAudio: 'Stop Audio',
    exportPdf: 'Export PDF Report',
    plotTag: 'Field / Plot Tag',
    plotPlaceholder: 'e.g., North Plot - Tomato',
    severity: 'Severity',
    weatherAlert: 'Weather & Outbreak Risk',
    uncertainWarning: 'Low confidence — please ensure the photo clearly shows a plant leaf.',
  },
  hi: {
    readAloud: 'सुनें (Read Aloud)',
    stopAudio: 'रोकें (Stop)',
    exportPdf: 'PDF रिपोर्ट डाउनलोड करें',
    plotTag: 'खेत / प्लॉट का नाम',
    plotPlaceholder: 'जैसे: उत्तरी प्लॉट - टमाटर',
    severity: 'गंभीरता',
    weatherAlert: 'मौसम और रोग जोखिम',
    uncertainWarning: 'कम विश्वास — कृपया सुनिश्चित करें कि फोटो में पत्ती साफ दिख रही है।',
  },
  ta: {
    readAloud: 'கேட்கவும் (Read Aloud)',
    stopAudio: 'நிறுத்து (Stop)',
    exportPdf: 'PDF அறிக்கை',
    plotTag: 'வயல் / நிலம்',
    plotPlaceholder: 'எ.கா: வடக்கு நிலம் - தக்காளி',
    severity: 'தீவிரம்',
    weatherAlert: 'வானிலை மற்றும் நோய் அபாயம்',
    uncertainWarning: 'குறைந்த நம்பகத்தன்மை — இலை தெளிவாக உள்ளதா என சரிபார்க்கவும்.',
  },
  te: {
    readAloud: 'వినండి (Read Aloud)',
    stopAudio: 'ఆపండి (Stop)',
    exportPdf: 'PDF నివేదిక',
    plotTag: 'పొలం / ప్లాట్ పేరు',
    plotPlaceholder: 'ఉదా: ఉత్తర ప్లాట్ - టమాటా',
    severity: 'తీవ్రత',
    weatherAlert: 'వాతావరణం & వ్యాధి ప్రమాదం',
    uncertainWarning: 'తక్కువ నమ్మకం — దయచేసి ఆకు స్పష్టంగా కనిపించే ఫోటోను అప్‌లోడ్ చేయండి.',
  },
};

export function speakText(text: string, lang: SupportedLang, onEnd?: () => void) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  const langMap: Record<SupportedLang, string> = {
    en: 'en-US',
    hi: 'hi-IN',
    ta: 'ta-IN',
    te: 'te-IN',
  };
  utterance.lang = langMap[lang] || 'en-US';
  utterance.rate = 0.95;
  if (onEnd) utterance.onend = onEnd;
  window.speechSynthesis.speak(utterance);
}

export function stopSpeaking() {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

export interface WeatherRisk {
  tempC: number;
  humidity: number;
  riskLabel: 'High Fungal Risk' | 'Moderate Risk' | 'Low Risk';
  note: string;
}

export async function fetchLocalWeatherRisk(): Promise<WeatherRisk> {
  try {
    // Open-Meteo free no-key API using default farm coordinates if geolocation unavailable
    let lat = 17.385;
    let lon = 78.4867;
    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      await new Promise<void>((resolve) => {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            lat = pos.coords.latitude;
            lon = pos.coords.longitude;
            resolve();
          },
          () => resolve(),
          { timeout: 2500 }
        );
      });
    }
    const res = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m`
    );
    const data = await res.json();
    const tempC = Math.round(data?.current?.temperature_2m ?? 28);
    const humidity = Math.round(data?.current?.relative_humidity_2m ?? 65);
    const riskLabel =
      humidity >= 75 ? 'High Fungal Risk' : humidity >= 55 ? 'Moderate Risk' : 'Low Risk';
    const note =
      humidity >= 75
        ? 'High humidity favors blight & mildew spread. Avoid overhead watering.'
        : humidity >= 55
        ? 'Moderate humidity. Monitor lower leaves for early spots.'
        : 'Dry conditions — low fungal spread risk.';
    return { tempC, humidity, riskLabel, note };
  } catch {
    return {
      tempC: 28,
      humidity: 68,
      riskLabel: 'Moderate Risk',
      note: 'Offline estimate: monitor leaves for early fungal spots.',
    };
  }
}

export function exportDiagnosisPdf(params: {
  disease: string;
  confidence: number;
  severity: string;
  plotTag?: string;
  description: string;
  recommendations: string[];
  weather?: WeatherRisk | null;
}) {
  const win = window.open('', '_blank', 'width=800,height=900');
  if (!win) return;
  const recsHtml = params.recommendations.map((r) => `<li>${r}</li>`).join('');
  const weatherHtml = params.weather
    ? `<p><strong>Local Weather:</strong> ${params.weather.tempC}°C, ${params.weather.humidity}% Humidity (${params.weather.riskLabel})</p>`
    : '';
  win.document.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>AgroGuard AI — Diagnosis Report</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 32px; color: #112a1c; }
          h1 { color: #15803d; border-bottom: 2px solid #d1fae5; padding-bottom: 8px; }
          .box { background: #ecfdf3; border: 1px solid #a7d7ba; border-radius: 10px; padding: 16px; margin: 16px 0; }
          ul { line-height: 1.7; }
          .meta { color: #527260; font-size: 0.9rem; }
        </style>
      </head>
      <body>
        <h1>🌿 AgroGuard AI — Plant Diagnosis Report</h1>
        <p class="meta">Generated: ${new Date().toLocaleString()}${params.plotTag ? ` · Plot: ${params.plotTag}` : ''}</p>
        <div class="box">
          <h2 style="margin-top:0;">${params.disease}</h2>
          <p><strong>Confidence:</strong> ${Math.round(params.confidence * 100)}% &nbsp;|&nbsp; <strong>Severity:</strong> ${params.severity}</p>
          ${weatherHtml}
          <p>${params.description}</p>
        </div>
        <h3>Recommended Actions</h3>
        <ul>${recsHtml}</ul>
        <script>window.onload = () => { window.print(); };</script>
      </body>
    </html>
  `);
  win.document.close();
}

export interface TreatmentPlan {
  organic: string[];
  chemical: string[];
  phiDays: number; // Pre-Harvest Interval in days (0 if healthy)
}

export function getTreatmentPlan(disease: string): TreatmentPlan {
  const d = disease.toLowerCase();
  if (d.includes('healthy')) {
    return {
      organic: ['No spray needed. Continue compost tea or vermicompost top-dressing.'],
      chemical: ['No chemical treatment required.'],
      phiDays: 0,
    };
  }
  if (d.includes('blight')) {
    return {
      organic: [
        'Neem oil (3 ml/L) + liquid soap (1 ml/L) every 7 days.',
        'Baking soda (5 g/L) + vegetable oil spray on early spots.',
      ],
      chemical: [
        'Mancozeb 75% WP (2.5 g/L) or Copper Oxychloride 50% WP (3 g/L).',
        'Spray thoroughly on both upper and lower leaf surfaces.',
      ],
      phiDays: 10,
    };
  }
  if (d.includes('mildew')) {
    return {
      organic: [
        'Diluted buttermilk/sour milk spray (100 ml/L) in morning sun.',
        'Neem oil (3 ml/L) or Potassium bicarbonate (5 g/L).',
      ],
      chemical: [
        'Wettable Sulfur 80% WP (2 g/L) or Hexaconazole 5% EC (1 ml/L).',
      ],
      phiDays: 7,
    };
  }
  if (d.includes('rust')) {
    return {
      organic: [
        'Neem oil (3–5 ml/L) + garlic extract spray every 7 days.',
        'Remove and burn/bury heavily rusted leaves.',
      ],
      chemical: [
        'Propiconazole 25% EC (1 ml/L) or Wettable Sulfur (2.5 g/L).',
      ],
      phiDays: 14,
    };
  }
  if (d.includes('bacterial') || d.includes('spot') || d.includes('scab')) {
    return {
      organic: [
        'Neem oil (3 ml/L) + Trichoderma viride foliar spray.',
        'Avoid working in the field when leaves are wet.',
      ],
      chemical: [
        'Copper Oxychloride 50% WP (2.5 g/L) + Streptocycline (0.1 g/L).',
      ],
      phiDays: 10,
    };
  }
  return {
    organic: [
      'Neem oil (3 ml/L) + mild soap emulsifier every 7–10 days.',
      'Prune damaged leaves and keep root zone mulched.',
    ],
    chemical: [
      'Broad-spectrum Copper Oxychloride (2.5 g/L) or Mancozeb (2 g/L).',
    ],
    phiDays: 7,
  };
}

export function calculateSprayMix(acres: number, tankLiters: number, dosePerLiter: number) {
  const totalWaterLiters = Math.max(1, Math.round(acres * 200)); // ~200L/acre standard foliar spray
  const numTanks = Math.max(1, Math.ceil(totalWaterLiters / Math.max(1, tankLiters)));
  const perTankDose = +(tankLiters * dosePerLiter).toFixed(1);
  const totalDose = +(totalWaterLiters * dosePerLiter).toFixed(1);
  return { totalWaterLiters, numTanks, perTankDose, totalDose };
}
