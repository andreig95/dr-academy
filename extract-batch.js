#!/usr/bin/env node
/**
 * DR Academy - Batch Transcript Extraction
 * 
 * Processes all recordings from recordings-list.json
 * Skips onboarding and performance coaching as requested
 * 
 * Usage: node extract-batch.js [--category phd|dr-live|all] [--limit N] [--skip N]
 */

const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');

const CHROME_PATH = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const USER_DATA_DIR = '/Users/bob/.clawdbot/browser/clawd/user-data';
const LOGIN_EMAIL = 'gaborandrey@gmail.com';
const LOGIN_PASS = 'Justmeandrew1.';
const OUTPUT_DIR = './recordings';

async function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function fetchUrl(url) {
  return new Promise((resolve, reject) => {
    const protocol = url.startsWith('https') ? https : http;
    protocol.get(url, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve(data));
    }).on('error', reject);
  });
}

function parseVTT(content) {
  const lines = content.split('\n');
  const segments = [];
  let currentTime = '';
  let currentText = [];
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    const timeMatch = line.match(/^(\d{2}:\d{2}:\d{2})[.,]\d{3}\s*-->/);
    if (timeMatch) {
      if (currentTime && currentText.length > 0) {
        segments.push(`[${currentTime}] ${currentText.join(' ')}`);
      }
      currentTime = timeMatch[1];
      currentText = [];
      continue;
    }
    if (line.startsWith('WEBVTT') || line.startsWith('Kind:') || 
        line.startsWith('Language:') || line.startsWith('NOTE') ||
        /^\d+$/.test(line) || !line) {
      continue;
    }
    const text = line.replace(/<[^>]+>/g, '').trim();
    if (text) currentText.push(text);
  }
  if (currentTime && currentText.length > 0) {
    segments.push(`[${currentTime}] ${currentText.join(' ')}`);
  }
  return segments.join('\n');
}

async function extractTranscript(browser, pageUrl, outputDir) {
  console.log(`\n📹 ${pageUrl}`);
  
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 900 });
  
  const textTrackUrls = [];
  
  await page.setRequestInterception(true);
  page.on('request', request => {
    const url = request.url();
    if (url.includes('text_tracks') || url.includes('.vtt')) {
      textTrackUrls.push(url);
    }
    request.continue();
  });
  
  page.on('response', async response => {
    const url = response.url();
    if (url.includes('player.vimeo.com') && url.includes('/video/')) {
      try {
        const text = await response.text();
        const match = text.match(/"text_tracks"\s*:\s*(\[[\s\S]*?\])/);
        if (match) {
          const tracks = JSON.parse(match[1]);
          for (const track of tracks) {
            if (track.url) textTrackUrls.push(track.url);
          }
        }
      } catch (e) {}
    }
  });

  try {
    await page.goto(pageUrl, { waitUntil: 'networkidle2', timeout: 60000 });
    
    if (page.url().includes('wp-login')) {
      await page.waitForSelector('input[name="log"]', { timeout: 10000 });
      await page.type('input[name="log"]', LOGIN_EMAIL);
      await page.type('input[name="pwd"]', LOGIN_PASS);
      await page.click('input[type="submit"]');
      await page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 30000 });
    }
    
    await page.waitForSelector('iframe[src*="vimeo"]', { timeout: 30000 });
    
    const vimeoUrl = await page.$eval('iframe[src*="vimeo"]', el => el.src);
    const videoId = vimeoUrl.match(/video\/(\d+)/)?.[1];
    
    const title = await page.title();
    const cleanTitle = title.replace(/[^a-zA-Z0-9\s\-\.]/g, '').replace(/\s+/g, '-').trim();
    
    await sleep(3000);
    
    let transcript = '';
    
    for (const url of textTrackUrls) {
      try {
        const content = await fetchUrl(url);
        if (content && content.includes('-->')) {
          transcript = parseVTT(content);
          if (transcript.length > 100) break;
        }
      } catch (e) {}
    }
    
    if (transcript && transcript.length > 100) {
      if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir, { recursive: true });
      
      const filename = `${cleanTitle}.md`;
      const outputPath = path.join(outputDir, filename);
      
      const lineCount = transcript.split('\n').length;
      
      const markdown = `# ${title.replace(' – M7 DR ACADEMY', '')}\n\n` +
                       `**Source:** ${pageUrl}\n` +
                       `**Vimeo ID:** ${videoId}\n` +
                       `**Extracted:** ${new Date().toISOString()}\n` +
                       `**Segments:** ${lineCount}\n\n` +
                       `---\n\n## Transcript\n\n${transcript}`;
      
      fs.writeFileSync(outputPath, markdown);
      console.log(`   ✅ ${lineCount} segments -> ${filename}`);
      await page.close();
      return { success: true, lines: lineCount };
    } else {
      console.log(`   ❌ No transcript found`);
      await page.close();
      return { success: false };
    }
    
  } catch (error) {
    console.log(`   ❌ ${error.message}`);
    await page.close();
    return { success: false, error: error.message };
  }
}

async function main() {
  // Parse args
  const args = process.argv.slice(2);
  let category = 'all';
  let limit = Infinity;
  let skip = 0;
  
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--category' && args[i+1]) category = args[++i];
    if (args[i] === '--limit' && args[i+1]) limit = parseInt(args[++i]);
    if (args[i] === '--skip' && args[i+1]) skip = parseInt(args[++i]);
  }
  
  // Load recordings list
  const listPath = path.join(__dirname, 'recordings-list.json');
  if (!fs.existsSync(listPath)) {
    console.error('❌ recordings-list.json not found. Run scrape-all-recordings.js first.');
    process.exit(1);
  }
  
  const data = JSON.parse(fs.readFileSync(listPath, 'utf8'));
  
  // Filter recordings - include PhD, DR LIVE; exclude onboarding/performance coaching
  let recordings = [];
  
  if (category === 'all') {
    // Get PhD and DR LIVE only
    recordings = [
      ...(data.categorized['phd'] || []),
      ...(data.categorized['dr-live'] || [])
    ];
  } else if (data.categorized[category]) {
    recordings = data.categorized[category];
  } else {
    console.error(`❌ Unknown category: ${category}`);
    process.exit(1);
  }
  
  // Apply skip and limit
  recordings = recordings.slice(skip, skip + limit);
  
  console.log(`\n🎓 DR Academy Batch Transcript Extraction`);
  console.log(`=========================================`);
  console.log(`Category: ${category}`);
  console.log(`Recordings to process: ${recordings.length}`);
  console.log(`Skip: ${skip}, Limit: ${limit}`);
  console.log('');
  
  // Launch browser
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    userDataDir: USER_DATA_DIR,
    headless: false,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--window-size=1280,900']
  });
  
  let success = 0;
  let failed = 0;
  
  try {
    for (let i = 0; i < recordings.length; i++) {
      const rec = recordings[i];
      const cat = rec.category || 'other';
      const outputDir = path.join(OUTPUT_DIR, cat);
      
      console.log(`[${i + 1}/${recordings.length}]`);
      
      const result = await extractTranscript(browser, rec.url, outputDir);
      
      if (result.success) success++;
      else failed++;
      
      // Save progress
      const progress = {
        lastProcessed: i + 1,
        total: recordings.length,
        success,
        failed,
        lastUrl: rec.url,
        timestamp: new Date().toISOString()
      };
      fs.writeFileSync('extraction-progress.json', JSON.stringify(progress, null, 2));
      
      // Small delay between requests
      await sleep(1000);
    }
  } finally {
    await browser.close();
  }
  
  console.log(`\n=========================================`);
  console.log(`✅ Complete!`);
  console.log(`   Success: ${success}`);
  console.log(`   Failed: ${failed}`);
}

main().catch(console.error);
