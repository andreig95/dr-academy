#!/usr/bin/env node
/**
 * DR Academy Whisper Transcriber v4
 * 
 * Simplified approach:
 * 1. Get Vimeo ID from page via Puppeteer
 * 2. Fetch config via curl (works with just Referer header)
 * 3. Download audio with ffmpeg
 * 4. Transcribe with Whisper API
 */

const puppeteer = require('puppeteer-core');
const { execSync, spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const CHROME_PATH = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const USER_DATA_DIR = '/tmp/dr-academy-chrome-profile';
const LOGIN_EMAIL = 'gaborandrey@gmail.com';
const LOGIN_PASS = 'Justmeandrew1.';
const ACADEMY_DOMAIN = 'https://academy.themas7er.com';

async function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function getVimeoIdFromPage(pageUrl) {
  console.log(`\n🔍 Getting Vimeo ID from: ${pageUrl}`);
  
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    userDataDir: USER_DATA_DIR,
    headless: true,
    args: ['--no-sandbox']
  });

  try {
    const page = await browser.newPage();
    await page.goto(pageUrl, { waitUntil: 'networkidle2', timeout: 60000 });
    
    if (page.url().includes('wp-login')) {
      console.log('  Logging in...');
      await page.type('input[name="log"]', LOGIN_EMAIL);
      await page.type('input[name="pwd"]', LOGIN_PASS);
      await page.click('input[type="submit"]');
      await page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 30000 });
    }
    
    const title = await page.title();
    
    await page.waitForSelector('iframe[src*="vimeo"]', { timeout: 15000 });
    const vimeoSrc = await page.$eval('iframe[src*="vimeo"]', el => el.src);
    const videoId = vimeoSrc.match(/video\/(\d+)/)?.[1];
    
    console.log(`  ✓ Title: ${title}`);
    console.log(`  ✓ Vimeo ID: ${videoId}`);
    
    return { videoId, title };
  } finally {
    await browser.close();
  }
}

function getVimeoConfig(videoId) {
  console.log(`\n📡 Fetching Vimeo config for: ${videoId}`);
  
  const configUrl = `https://player.vimeo.com/video/${videoId}/config`;
  
  const result = spawnSync('curl', [
    '-s',
    configUrl,
    '-H', `Referer: ${ACADEMY_DOMAIN}/`,
    '-H', `Origin: ${ACADEMY_DOMAIN}`,
    '-H', 'User-Agent: Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36'
  ], { timeout: 30000, maxBuffer: 10 * 1024 * 1024 });
  
  if (result.error) {
    console.error('  ❌ curl error:', result.error.message);
    return null;
  }
  
  try {
    const config = JSON.parse(result.stdout.toString());
    console.log('  ✓ Got config');
    return config;
  } catch (e) {
    console.error('  ❌ Parse error:', e.message);
    return null;
  }
}

function getStreamUrl(config) {
  const files = config.request?.files;
  if (!files) return null;
  
  // Try HLS first (ffmpeg handles it well)
  if (files.hls?.cdns) {
    const cdn = Object.values(files.hls.cdns)[0];
    if (cdn?.url) {
      console.log('  Using HLS stream');
      return { url: cdn.url, type: 'hls' };
    }
  }
  
  // Fall back to DASH
  if (files.dash?.cdns) {
    const cdn = Object.values(files.dash.cdns)[0];
    if (cdn?.avc_url) {
      console.log('  Using DASH stream');
      return { url: cdn.avc_url, type: 'dash' };
    }
  }
  
  return null;
}

function downloadAudio(streamUrl, outputPath) {
  console.log(`\n📥 Downloading audio...`);
  console.log(`  Stream: ${streamUrl.substring(0, 80)}...`);
  
  try {
    // Use ffmpeg to download and extract audio
    execSync(`ffmpeg -i "${streamUrl}" -vn -acodec libmp3lame -ab 128k -y "${outputPath}" 2>&1`, {
      timeout: 1800000,  // 30 min timeout for long videos
      maxBuffer: 50 * 1024 * 1024
    });
    
    const stats = fs.statSync(outputPath);
    console.log(`  ✓ Downloaded: ${(stats.size / 1024 / 1024).toFixed(2)} MB`);
    return true;
  } catch (e) {
    console.error('  ❌ ffmpeg error');
    // Show last few lines of error
    if (e.stderr) {
      console.error(e.stderr.toString().split('\n').slice(-5).join('\n'));
    }
    return false;
  }
}

async function transcribeWithWhisper(audioPath) {
  console.log(`\n🎙️ Transcribing with Whisper API...`);
  
  const stats = fs.statSync(audioPath);
  const sizeMB = stats.size / (1024 * 1024);
  console.log(`  File size: ${sizeMB.toFixed(2)} MB`);
  
  // Whisper API limit is 25MB
  if (sizeMB > 24) {
    console.log('  ⚠️ File too large, splitting...');
    return await transcribeLargeFile(audioPath);
  }
  
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    console.error('  ❌ OPENAI_API_KEY not set');
    return null;
  }
  
  const result = spawnSync('curl', [
    '-s',
    'https://api.openai.com/v1/audio/transcriptions',
    '-H', `Authorization: Bearer ${apiKey}`,
    '-F', `file=@${audioPath}`,
    '-F', 'model=whisper-1',
    '-F', 'response_format=text'
  ], { timeout: 600000, maxBuffer: 50 * 1024 * 1024 });
  
  if (result.error) {
    console.error('  ❌ API error:', result.error.message);
    return null;
  }
  
  const output = result.stdout.toString().trim();
  
  if (output.startsWith('{') && output.includes('error')) {
    console.error('  ❌ Whisper error:', output);
    return null;
  }
  
  console.log(`  ✓ Transcribed: ${output.length} characters`);
  return output;
}

async function transcribeLargeFile(audioPath) {
  const chunkDir = path.join(path.dirname(audioPath), `chunks_${Date.now()}`);
  fs.mkdirSync(chunkDir);
  
  const baseName = path.basename(audioPath, '.mp3');
  
  // Split into 12-minute chunks (~20MB at 128kbps)
  console.log('  Splitting into 12-minute chunks...');
  execSync(`ffmpeg -i "${audioPath}" -f segment -segment_time 720 -c copy "${chunkDir}/${baseName}_%03d.mp3" 2>/dev/null`);
  
  const chunks = fs.readdirSync(chunkDir).filter(f => f.endsWith('.mp3')).sort();
  console.log(`  Created ${chunks.length} chunks`);
  
  let transcript = '';
  for (let i = 0; i < chunks.length; i++) {
    console.log(`\n  [Chunk ${i + 1}/${chunks.length}]`);
    const chunkPath = path.join(chunkDir, chunks[i]);
    const text = await transcribeWithWhisper(chunkPath);
    if (text) transcript += text + '\n\n';
    fs.unlinkSync(chunkPath);
    if (i < chunks.length - 1) await sleep(1000);
  }
  
  fs.rmdirSync(chunkDir);
  return transcript.trim();
}

function saveMarkdown(title, pageUrl, videoId, transcript, outputDir) {
  const cleanTitle = title.replace(' – M7 DR ACADEMY', '').trim();
  const slug = pageUrl.split('/').filter(Boolean).pop();
  const mdPath = path.join(outputDir, `${slug}.md`);
  
  const content = `# ${cleanTitle}

**Source:** ${pageUrl}
**Vimeo ID:** ${videoId}
**Transcribed:** ${new Date().toISOString().split('T')[0]}
**Method:** OpenAI Whisper API

---

## Transcript

${transcript}
`;

  fs.writeFileSync(mdPath, content);
  console.log(`\n✅ Saved: ${mdPath}`);
  return mdPath;
}

async function processVideo(pageUrl, outputDir) {
  console.log(`\n${'='.repeat(60)}`);
  console.log(`Processing: ${pageUrl}`);
  console.log('='.repeat(60));
  
  try {
    // 1. Get Vimeo ID from page
    const { videoId, title } = await getVimeoIdFromPage(pageUrl);
    if (!videoId) {
      return { success: false, error: 'No Vimeo ID', url: pageUrl };
    }
    
    // 2. Get Vimeo config via curl
    const config = getVimeoConfig(videoId);
    if (!config) {
      return { success: false, error: 'No config', url: pageUrl };
    }
    
    // 3. Extract stream URL
    const stream = getStreamUrl(config);
    if (!stream) {
      return { success: false, error: 'No stream URL', url: pageUrl };
    }
    
    // 4. Download audio
    const audioPath = path.join(outputDir, `${videoId}.mp3`);
    const downloaded = downloadAudio(stream.url, audioPath);
    if (!downloaded) {
      return { success: false, error: 'Download failed', url: pageUrl };
    }
    
    // 5. Transcribe
    const transcript = await transcribeWithWhisper(audioPath);
    if (!transcript) {
      console.log('  ⚠️ Keeping audio for manual retry');
      return { success: false, error: 'Transcription failed', url: pageUrl };
    }
    
    // 6. Save & cleanup
    const mdPath = saveMarkdown(title, pageUrl, videoId, transcript, outputDir);
    fs.unlinkSync(audioPath);
    
    return { success: true, path: mdPath };
    
  } catch (e) {
    console.error(`❌ Error: ${e.message}`);
    return { success: false, error: e.message, url: pageUrl };
  }
}

// PHD sessions without Vimeo transcripts
const MISSING_TRANSCRIPTS = [
  'https://academy.themas7er.com/phd-group-session-26-11-2025/',
  'https://academy.themas7er.com/phd-group-session-30-04-2025/',
  'https://academy.themas7er.com/phd-group-session-25-04-2025/',
  'https://academy.themas7er.com/phd-group-session-23-04-2025/',
  'https://academy.themas7er.com/phd-group-session-18-04-2025/',
  'https://academy.themas7er.com/phd-group-session-16-04-2025/',
  'https://academy.themas7er.com/phd-group-session-11-04-2025/',
  'https://academy.themas7er.com/phd-group-session-09-04-2025/',
  'https://academy.themas7er.com/phd-group-session-02-04-2025/',
  'https://academy.themas7er.com/phd-group-session-28-03-2025/',
  'https://academy.themas7er.com/phd-group-session-26-03-2025/'
];

async function main() {
  const args = process.argv.slice(2);
  const outputDir = args.find(a => !a.startsWith('-') && !a.startsWith('http')) || './recordings/phd-whisper';
  const testMode = args.includes('--test');
  const singleUrl = args.find(a => a.startsWith('http'));
  
  fs.mkdirSync(outputDir, { recursive: true });
  
  let videos;
  if (singleUrl) videos = [singleUrl];
  else if (testMode) videos = [MISSING_TRANSCRIPTS[0]];
  else videos = MISSING_TRANSCRIPTS;
  
  console.log(`\n🎬 DR Academy Whisper Transcriber`);
  console.log(`📁 Output: ${outputDir}`);
  console.log(`🎯 Videos: ${videos.length}`);
  
  const results = { success: 0, failed: 0, errors: [] };
  
  for (let i = 0; i < videos.length; i++) {
    console.log(`\n[${i + 1}/${videos.length}]`);
    const result = await processVideo(videos[i], outputDir);
    
    if (result.success) results.success++;
    else {
      results.failed++;
      results.errors.push(result);
    }
    
    if (i < videos.length - 1) await sleep(3000);
  }
  
  console.log(`\n${'='.repeat(60)}`);
  console.log('SUMMARY');
  console.log('='.repeat(60));
  console.log(`✅ Success: ${results.success}`);
  console.log(`❌ Failed: ${results.failed}`);
  
  if (results.errors.length) {
    console.log('\nFailed videos:');
    results.errors.forEach(e => console.log(`  - ${e.url}: ${e.error}`));
  }
}

main().catch(console.error);
