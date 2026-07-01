export interface VoiceInfo {
  Name: string;
  ShortName: string;
  Gender: string;
  Locale: string;
}

export const generateAudio = async (text: string, voiceName: string, rate: string = "+0%", pitch: string = "+0Hz"): Promise<Blob> => {
  const response = await fetch('http://localhost:8000/audio/generate', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      text,
      voice: voiceName,
      rate,
      pitch
    })
  });

  if (!response.ok) {
    throw new Error('Failed to generate audio from backend');
  }

  return await response.blob();
};

export const COMMON_VOICES = [
  { locale: 'pt-BR', name: 'pt-BR-FranciscaNeural', gender: 'Female' },
  { locale: 'pt-BR', name: 'pt-BR-AntonioNeural', gender: 'Male' },
  { locale: 'en-US', name: 'en-US-JennyNeural', gender: 'Female' },
  { locale: 'en-US', name: 'en-US-AriaNeural', gender: 'Female' },
  { locale: 'en-GB', name: 'en-GB-SoniaNeural', gender: 'Female' },
  { locale: 'en-GB', name: 'en-GB-RyanNeural', gender: 'Male' },
  { locale: 'es-ES', name: 'es-ES-ElviraNeural', gender: 'Female' },
  { locale: 'fr-FR', name: 'fr-FR-DeniseNeural', gender: 'Female' },
  { locale: 'de-DE', name: 'de-DE-KatjaNeural', gender: 'Female' },
  { locale: 'it-IT', name: 'it-IT-ElsaNeural', gender: 'Female' },
  { locale: 'ja-JP', name: 'ja-JP-NanamiNeural', gender: 'Female' },
  { locale: 'ko-KR', name: 'ko-KR-SunHiNeural', gender: 'Female' },
  { locale: 'zh-CN', name: 'zh-CN-XiaoxiaoNeural', gender: 'Female' }
];
