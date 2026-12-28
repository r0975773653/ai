// 在裝置上把錄音轉成文字（Whisper）。模型第一次使用時下載，之後用瀏覽器快取；聲音不會離開這台裝置
import { pipeline, env } from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2';
import { Converter } from './lib/cn2t.js';
env.allowLocalModels = false;
const trad = Converter({ from: 'cn', to: 'tw' }), MODEL = 'onnx-community/whisper-base'; let ready = null;
function boot() {
  return ready = ready || (async () => {
    const size = {}, progress_callback = p => { if (p.status !== 'progress' || !p.total) return; size[p.file] = [p.loaded, p.total]; const v = Object.values(size), all = v.reduce((a, x) => a + x[1], 0); if (all > 2e7) postMessage({ load: Math.round(v.reduce((a, x) => a + x[0], 0) / all * 100) }); };
    const ios = /iPhone|iPad|iPod|Mac.*Mobile/.test(navigator.userAgent); let gpu = false; if (!ios) try { gpu = !!(self.navigator.gpu && await navigator.gpu.requestAdapter()); } catch (e) {}
    const make = async (device, dtype) => { const p = await pipeline('automatic-speech-recognition', MODEL, { device, dtype, progress_callback }); await p(new Float32Array(16000), { language: 'chinese', task: 'transcribe', max_new_tokens: 4 }); return p; }; // 先空跑一次，確定真的能用
    if (gpu) try { return await make('webgpu', { encoder_model: 'fp32', decoder_model_merged: 'q4' }); } catch (e) {}
    return make('wasm', 'q8');
  })().catch(e => { ready = null; throw e; });
}
onmessage = async ({ data }) => {
  try {
    const p = await boot(); if (!data.pcm) return postMessage({ ready: 1 });
    const r = await p(data.pcm, { language: 'chinese', task: 'transcribe', max_new_tokens: 60, no_repeat_ngram_size: 6 });
    postMessage({ n: data.n, text: trad(r.text || '') });
  } catch (e) { postMessage({ n: data.n, err: String(e && e.message || e) }); }
};
