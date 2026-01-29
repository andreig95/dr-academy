#!/usr/bin/env node
/**
 * DR Academy - Scrape All Recordings
 * 
 * Crawls through all pages of recordings and saves URLs to a JSON file
 */

const puppeteer = require('puppeteer-core');
const fs = require('fs');

const CHROME_PATH = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const USER_DATA_DIR = '/Users/bob/.clawdbot/browser/clawd/user-data';
const LOGIN_EMAIL = 'gaborandrey@gmail.com';
const LOGIN_PASS = 'Justmeandrew1.';

async function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function scrapeAllRecordings() {
  console.log('🔍 Scraping all DR Academy recordings...\n');
  
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    userDataDir: USER_DATA_DIR,
    headless: false,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--window-size=1280,900']
  });

  const allRecordings = [];
  const seen = new Set();

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 900 });
    
    // Go to first page
    console.log('Loading recordings page...');
    await page.goto('https://academy.themas7er.com/previous-live-sessions/', { 
      waitUntil: 'networkidle2', 
      timeout: 60000 
    });
    
    // Check for login
    if (page.url().includes('wp-login')) {
      console.log('Logging in...');
      await page.waitForSelector('input[name="log"]', { timeout: 10000 });
      await page.type('input[name="log"]', LOGIN_EMAIL);
      await page.type('input[name="pwd"]', LOGIN_PASS);
      await page.click('input[type="submit"]');
      await page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 30000 });
      console.log('Login complete\n');
    }
    
    // Scrape pages
    let pageNum = 1;
    let hasMore = true;
    
    while (hasMore) {
      const url = pageNum === 1 
        ? 'https://academy.themas7er.com/previous-live-sessions/'
        : `https://academy.themas7er.com/previous-live-sessions/page/${pageNum}/`;
      
      console.log(`📄 Page ${pageNum}: ${url}`);
      
      if (pageNum > 1) {
        await page.goto(url, { waitUntil: 'networkidle2', timeout: 60000 });
      }
      
      await sleep(1000);
      
      // Extract recordings from this page
      const pageRecordings = await page.evaluate(() => {
        const articles = document.querySelectorAll('article');
        const recordings = [];
        
        for (const art of articles) {
          const titleEl = art.querySelector('h2, h3');
          const title = titleEl?.textContent?.trim() || '';
          const link = titleEl?.querySelector('a')?.href || art.querySelector('a')?.href || '';
          
          // Try to get category
          const categoryEl = art.querySelector('[class*="category"]');
          let category = categoryEl?.textContent?.trim() || '';
          
          // Parse category from title
          if (!category || category.includes('January') || category.includes('202')) {
            if (title.includes('PhD')) category = 'phd';
            else if (title.includes('DR LIVE')) category = 'dr-live';
            else if (title.includes('Onboarding')) category = 'onboarding';
            else if (title.includes('Performance Coaching')) category = 'performance-coaching';
            else if (title.includes('MSc Session')) category = 'msc-session';
            else if (title.includes('Special')) category = 'special';
            else category = 'other';
          }
          
          if (link && title) {
            recordings.push({ url: link, title, category });
          }
        }
        
        return recordings;
      });
      
      // Add new recordings
      let newCount = 0;
      for (const rec of pageRecordings) {
        if (!seen.has(rec.url)) {
          seen.add(rec.url);
          allRecordings.push(rec);
          newCount++;
        }
      }
      
      console.log(`   Found ${pageRecordings.length} recordings (${newCount} new)`);
      
      // Check if there are more pages
      if (pageRecordings.length === 0) {
        hasMore = false;
      } else {
        pageNum++;
        
        // Safety limit
        if (pageNum > 100) {
          console.log('⚠️  Reached page limit');
          hasMore = false;
        }
      }
    }
    
    // Categorize recordings
    const categorized = {
      'phd': [],
      'dr-live': [],
      'onboarding': [],
      'performance-coaching': [],
      'msc-session': [],
      'special': [],
      'other': []
    };
    
    for (const rec of allRecordings) {
      const cat = rec.category.toLowerCase().replace(/\s+/g, '-');
      if (categorized[cat]) {
        categorized[cat].push(rec);
      } else {
        categorized['other'].push(rec);
      }
    }
    
    // Summary
    console.log('\n📊 Summary:');
    console.log('===========');
    for (const [cat, recs] of Object.entries(categorized)) {
      if (recs.length > 0) {
        console.log(`  ${cat}: ${recs.length} recordings`);
      }
    }
    console.log(`  TOTAL: ${allRecordings.length} recordings`);
    
    // Save to file
    const output = {
      scraped_at: new Date().toISOString(),
      total: allRecordings.length,
      categorized,
      all: allRecordings
    };
    
    fs.writeFileSync('recordings-list.json', JSON.stringify(output, null, 2));
    console.log('\n✅ Saved to recordings-list.json');
    
    return output;
    
  } catch (error) {
    console.error(`\n❌ Error: ${error.message}`);
    throw error;
  } finally {
    await browser.close();
  }
}

scrapeAllRecordings();
