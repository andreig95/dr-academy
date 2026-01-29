#!/usr/bin/env python3
"""
Extract transcripts from DR Academy Vimeo videos - Auto-detect login
"""
import asyncio
from pathlib import Path
from playwright.async_api import async_playwright

# Recording URLs
RECORDINGS = [
    ("https://academy.themas7er.com/phd-group-session-28-01-2026/", "2026-01-28", "phd"),
    ("https://academy.themas7er.com/phd-group-session-23-01-2026/", "2026-01-23", "phd"),
    ("https://academy.themas7er.com/phd-group-session-21-01-2026/", "2026-01-21", "phd"),
    ("https://academy.themas7er.com/dr-live-27-01-2026/", "2026-01-27", "dr-live"),
    ("https://academy.themas7er.com/dr-live-26-01-2026/", "2026-01-26", "dr-live"),
    ("https://academy.themas7er.com/dr-live-22-01-2026/", "2026-01-22", "dr-live"),
    ("https://academy.themas7er.com/dr-live-20-01-2026/", "2026-01-20", "dr-live"),
]

async def wait_for_login(page):
    """Navigate to site and wait for login detection"""
    print("\n" + "="*70)
    print("Navigating to DR Academy...")
    print("="*70 + "\n")
    
    await page.goto("https://academy.themas7er.com/", timeout=60000)
    
    # Check if already logged in by looking for user profile link
    try:
        # Wait up to 60 seconds for login indicators
        print("Checking login status (will wait up to 60 seconds)...")
        await page.wait_for_selector('a[href*="/members/"]', timeout=60000)
        print("✓ Login detected! Proceeding with extraction...")
        return True
    except:
        print("✗ Could not detect login. Please check the browser window.")
        print("   Waiting 30 seconds before giving up...")
        await asyncio.sleep(30)
        # Try one more time
        try:
            await page.wait_for_selector('a[href*="/members/"]', timeout=5000)
            print("✓ Login detected!")
            return True
        except:
            print("✗ Login not detected. Exiting.")
            return False

async def extract_transcript_from_page(page, url, date, session_type):
    """Extract transcript from a single recording page"""
    print(f"\n{'='*70}")
    print(f"Processing: {session_type.upper()} session - {date}")
    print(f"URL: {url}")
    print(f"{'='*70}")
    
    try:
        # Navigate
        print("Loading page...")
        await page.goto(url, wait_until="domcontentloaded", timeout=60000)
        
        # Wait for iframe
        print("Waiting for video iframe...")
        await page.wait_for_selector('iframe[src*="vimeo"]', timeout=30000)
        
        # Get iframe
        iframe_elem = await page.query_selector('iframe[src*="vimeo"]')
        iframe = await iframe_elem.content_frame()
        
        if not iframe:
            print("ERROR: Cannot access iframe")
            return None
        
        # Wait a bit for iframe content to load
        await asyncio.sleep(2)
        
        # Click transcript button
        print("Opening transcript...")
        try:
            # Try different button selectors
            button_selectors = [
                'button[aria-label*="Transcript"]',
                'button:has-text("Transcript")',
                '[data-transcript-button]',
            ]
            
            clicked = False
            for selector in button_selectors:
                try:
                    await iframe.click(selector, timeout=5000)
                    clicked = True
                    print(f"✓ Clicked transcript button using: {selector}")
                    break
                except:
                    continue
            
            if not clicked:
                print("ERROR: Could not find transcript button")
                return None
            
            await asyncio.sleep(3)  # Wait for panel to open
            
        except Exception as e:
            print(f"Error opening transcript: {e}")
            return None
        
        # Wait for transcript listbox
        print("Loading transcript entries...")
        await iframe.wait_for_selector('[role="listbox"]', timeout=10000)
        
        # Get all items
        items = await iframe.query_selector_all('[role="listbox"] [role="option"]')
        print(f"Found {len(items)} transcript entries")
        
        if not items:
            print("WARNING: No transcript items found!")
            return None
        
        # Extract text
        transcript_lines = []
        for i, item in enumerate(items):
            try:
                divs = await item.query_selector_all('div')
                if len(divs) >= 2:
                    text = await divs[0].inner_text()
                    timestamp = await divs[1].inner_text()
                    transcript_lines.append(f"[{timestamp}] {text}")
                    
                    if (i + 1) % 100 == 0:
                        print(f"  Extracted {i + 1}/{len(items)} entries...")
            except Exception as e:
                continue
        
        print(f"✓ Successfully extracted {len(transcript_lines)} entries")
        return "\n".join(transcript_lines)
        
    except Exception as e:
        print(f"✗ ERROR: {e}")
        import traceback
        traceback.print_exc()
        return None

async def main():
    # Setup directories
    base_dir = Path.home() / "clawd" / "dr-academy" / "recordings"
    phd_dir = base_dir / "phd"
    dr_live_dir = base_dir / "dr-live"
    phd_dir.mkdir(parents=True, exist_ok=True)
    dr_live_dir.mkdir(parents=True, exist_ok=True)
    
    async with async_playwright() as p:
        print("Launching browser...")
        browser = await p.chromium.launch(
            headless=False,
            args=['--start-maximized']
        )
        
        context = await browser.new_context(
            viewport={'width': 1920, 'height': 1080},
            user_agent='Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
        )
        
        page = await context.new_page()
        
        # Wait for login
        if not await wait_for_login(page):
            print("\nCannot proceed without login. Please log in manually and restart the script.")
            await browser.close()
            return
        
        # Process all recordings
        success_count = 0
        fail_count = 0
        
        for i, (url, date, session_type) in enumerate(RECORDINGS, 1):
            print(f"\n\n{'#'*70}")
            print(f"Recording {i}/{len(RECORDINGS)}")
            print(f"{'#'*70}")
            
            transcript = await extract_transcript_from_page(page, url, date, session_type)
            
            if transcript:
                # Save to file
                if session_type == "phd":
                    output_file = phd_dir / f"{date}-phd-session.md"
                else:
                    output_file = dr_live_dir / f"{date}-dr-live.md"
                
                print(f"Saving to: {output_file}")
                with open(output_file, "w", encoding="utf-8") as f:
                    f.write(f"# {session_type.upper()} Session - {date}\n\n")
                    f.write(f"Source: {url}\n\n")
                    f.write("## Transcript\n\n")
                    f.write(transcript)
                
                print(f"✓ Saved: {output_file.name}")
                success_count += 1
            else:
                print(f"✗ Failed: {url}")
                fail_count += 1
            
            # Delay between recordings
            if i < len(RECORDINGS):
                print("\nWaiting 2 seconds before next recording...")
                await asyncio.sleep(2)
        
        await browser.close()
        
        print("\n\n" + "="*70)
        print("EXTRACTION COMPLETE!")
        print(f"Successfully extracted: {success_count}/{len(RECORDINGS)}")
        print(f"Failed: {fail_count}/{len(RECORDINGS)}")
        print(f"Transcripts saved to: {base_dir}")
        print("="*70)

if __name__ == "__main__":
    asyncio.run(main())
