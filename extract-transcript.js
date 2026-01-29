#!/usr/bin/env node
/**
 * DR Academy Transcript Extractor v3
 * 
 * Intercepts network requests to capture the transcript/text track file
 * from Vimeo embeds.
 * 
 * Usage: node extract-transcript.js <url> [output-dir]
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
    
    // Match timestamp lines
    const timeMatch = line.match(/^(\d{2}:\d{2}:\d{2})[.,]\d{3}\s*-->/);
    if (timeMatch) {
      // Save previous segment
      if (currentTime && currentText.length > 0) {
        segments.push(`[${currentTime}] ${currentText.join(' ')}`);
      }
      currentTime = timeMatch[1];
      currentText = [];
      continue;
    }
    
    // Skip VTT headers and empty lines
    if (line.startsWith('WEBVTT') || line.startsWith('Kind:') || 
        line.startsWith('Language:') || line.startsWith('NOTE') ||
        /^\d+$/.test(line) || !line) {
      continue;
    }
    
    // Actual text content - strip HTML tags
    const text = line.replace(/<[^>]+>/g, '').trim();
    if (text) {
      currentText.push(text);
    }
  }
  
  // Don't forget the last segment
  if (currentTime && currentText.length > 0) {
    segments.push(`[${currentTime}] ${currentText.join(' ')}`);
  }
  
  return segments.join('\n');
}

async function extractTranscript(pageUrl, outputDir = '.') {
  console.log(`\n📹 Processing: ${pageUrl}`);
  
  let textTrackUrl = null;
  let videoId = null;
  
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    userDataDir: USER_DATA_DIR,
    headless: false,
    args: [
      '--no-sandbox', 
      '--disable-setuid-sandbox',
      '--disable-blink-features=AutomationControlled',
      '--window-size=1280,900'
    ]
  });

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 900 });
    
    // Intercept all requests to find text track files
    await page.setRequestInterception(true);
    
    const textTrackUrls = [];
    
    page.on('request', request => {
      const url = request.url();
      
      // Look for text track / caption files
      if (url.includes('text_tracks') || url.includes('.vtt') || 
          url.includes('captions') || url.includes('subtitles')) {
        console.log(`  📝 Found text track: ${url.substring(0, 80)}...`);
        textTrackUrls.push(url);
      }
      
      request.continue();
    });
    
    page.on('response', async response => {
      const url = response.url();
      
      // Also capture the config response which contains text_tracks info
      if (url.includes('player.vimeo.com') && url.includes('/video/')) {
        try {
          const text = await response.text();
          
          // Extract text_tracks array from the config
          const match = text.match(/"text_tracks"\s*:\s*(\[[\s\S]*?\])/);
          if (match) {
            const tracks = JSON.parse(match[1]);
            for (const track of tracks) {
              if (track.url) {
                console.log(`  📝 Found text track in config: ${track.url.substring(0, 60)}...`);
                textTrackUrls.push(track.url);
              }
            }
          }
        } catch (e) {
          // Ignore parsing errors
        }
      }
    });
    
    // Navigate to page
    console.log('  Loading page...');
    await page.goto(pageUrl, { waitUntil: 'networkidle2', timeout: 60000 });
    
    // Check if we need to login
    if (page.url().includes('wp-login')) {
      console.log('  Logging in...');
      await page.waitForSelector('input[name="log"]', { timeout: 10000 });
      await page.type('input[name="log"]', LOGIN_EMAIL);
      await page.type('input[name="pwd"]', LOGIN_PASS);
      await page.click('input[type="submit"]');
      await page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 30000 });
      console.log('  Login complete');
    }
    
    // Wait for iframe
    console.log('  Waiting for video iframe...');
    await page.waitForSelector('iframe[src*="vimeo"]', { timeout: 30000 });
    
    // Get video ID
    const vimeoUrl = await page.$eval('iframe[src*="vimeo"]', el => el.src);
    videoId = vimeoUrl.match(/video\/(\d+)/)?.[1];
    console.log(`  Vimeo ID: ${videoId}`);
    
    // Wait a bit for the video to load and potentially request text tracks
    console.log('  Waiting for text tracks to load...');
    await sleep(5000);
    
    // Get page title
    const title = await page.title();
    const cleanTitle = title.replace(/[^a-zA-Z0-9\s\-\.]/g, '').replace(/\s+/g, '-').trim();
    
    // If we haven't captured any text track URLs yet, try to trigger the transcript
    if (textTrackUrls.length === 0) {
      console.log('  No text tracks captured automatically, trying to trigger...');
      
      // Try clicking on the video to ensure it's active
      try {
        const iframe = await page.$('iframe[src*="vimeo"]');
        const box = await iframe.boundingBox();
        if (box) {
          // Click in the center of the video
          await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
          await sleep(2000);
        }
      } catch (e) {}
      
      await sleep(3000);
    }
    
    // Try to fetch any captured text track URLs
    let transcript = '';
    
    for (const url of textTrackUrls) {
      try {
        console.log(`  Fetching: ${url.substring(0, 60)}...`);
        const content = await fetchUrl(url);
        if (content && content.includes('-->')) {
          transcript = parseVTT(content);
          if (transcript.length > 100) {
            console.log(`  ✓ Got ${transcript.split('\n').length} segments`);
            break;
          }
        }
      } catch (e) {
        console.log(`  Failed to fetch: ${e.message}`);
      }
    }
    
    // If still no transcript, try direct API approach
    if (!transcript && videoId) {
      console.log('  Trying Vimeo config API...');
      
      // The config URL pattern for Vimeo
      const configUrl = `https://player.vimeo.com/video/${videoId}/config`;
      
      try {
        // Create a new page to fetch the config with proper referer
        const configPage = await browser.newPage();
        await configPage.setExtraHTTPHeaders({
          'Referer': pageUrl
        });
        
        const response = await configPage.goto(configUrl, { waitUntil: 'networkidle2' });
        const configText = await response.text();
        
        // Parse the config
        const config = JSON.parse(configText);
        
        if (config?.request?.text_tracks) {
          for (const track of config.request.text_tracks) {
            if (track.url) {
              const trackUrl = track.url.startsWith('http') ? track.url : 
                              `https://player.vimeo.com${track.url}`;
              console.log(`  Found track: ${trackUrl.substring(0, 60)}...`);
              
              const trackContent = await fetchUrl(trackUrl);
              if (trackContent && trackContent.includes('-->')) {
                transcript = parseVTT(trackContent);
                if (transcript.length > 100) break;
              }
            }
          }
        }
        
        await configPage.close();
      } catch (e) {
        console.log(`  Config API failed: ${e.message}`);
      }
    }
    
    if (transcript && transcript.length > 100) {
      // Save transcript
      const filename = `${cleanTitle}.md`;
      const outputPath = path.join(outputDir, filename);
      
      const lineCount = transcript.split('\n').length;
      
      const markdown = `# ${title.replace(' – M7 DR ACADEMY', '')}\n\n` +
                       `**Source:** ${pageUrl}\n` +
                       `**Vimeo ID:** ${videoId}\n` +
                       `**Extracted:** ${new Date().toISOString()}\n` +
                       `**Segments:** ${lineCount}\n\n` +
                       `---\n\n` +
                       `## Transcript\n\n${transcript}`;
      
      fs.writeFileSync(outputPath, markdown);
      console.log(`\n  ✅ Saved: ${outputPath}`);
      console.log(`  📝 ${lineCount} transcript segments`);
      return { success: true, path: outputPath, lines: lineCount };
    } else {
      console.log('\n  ❌ No transcript found');
      return { success: false, error: 'No transcript found' };
    }
    
  } catch (error) {
    console.error(`\n  ❌ Error: ${error.message}`);
    return { success: false, error: error.message };
  } finally {
    await browser.close();
  }
}

// Main execution
async function main() {
  const url = process.argv[2];
  const outputDir = process.argv[3] || '.';
  
  if (!url) {
    console.log('DR Academy Transcript Extractor');
    console.log('================================');
    console.log('');
    console.log('Usage: node extract-transcript.js <url> [output-dir]');
    console.log('');
    console.log('Examples:');
    console.log('  node extract-transcript.js https://academy.themas7er.com/phd-group-session-28-01-2026/');
    console.log('  node extract-transcript.js https://academy.themas7er.com/dr-live-27-01-2026/ ./dr-live/');
    process.exit(1);
  }
  
  // Ensure output directory exists
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }
  
  const result = await extractTranscript(url, outputDir);
  process.exit(result.success ? 0 : 1);
}

main();
