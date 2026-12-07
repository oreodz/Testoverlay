let ttsClient = null;
try {
  const textToSpeech = require('@google-cloud/text-to-speech');
  if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    ttsClient = new textToSpeech.TextToSpeechClient();
  }
} catch (err) {
  console.warn('[TTS] Google Cloud TTS client not initialized:', err.message);
}

async function synthesizeSpeech(text, lang = 'ar-XA') {
  if (!ttsClient) {
    return { fallback: true, text, lang };
  }
  const request = {
    input: { text },
    voice: { languageCode: lang, ssmlGender: 'NEUTRAL' },
    audioConfig: { audioEncoding: 'MP3' },
  };
  const [response] = await ttsClient.synthesizeSpeech(request);
  return {
    fallback: false,
    audioBase64: response.audioContent.toString('base64'),
    text,
    lang,
  };
}

module.exports = { synthesizeSpeech };
