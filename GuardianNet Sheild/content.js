// GuardianNet Shield - Content Script with Real-time Detection
console.log('GuardianNet Shield: Content script loaded on', window.location.href);

// Enhanced important sites list - more comprehensive
const IMPORTANT_SITES = [
    'google.com',
    'youtube.com',
    'facebook.com',
    'twitter.com',
    'instagram.com',
    'linkedin.com',
    'github.com',
    'stackoverflow.com',
    'wikipedia.org',
    'reddit.com',
    'amazon.com',
    'microsoft.com',
    'apple.com',
    'netflix.com',
    'paypal.com',
    'gmail.com',
    'outlook.com',
    'dropbox.com',
    'drive.google.com',
    'docs.google.com',
    'sheets.google.com',
    'slides.google.com'
];

// Legitimate AI services whitelist
const LEGITIMATE_AI_SERVICES = [
    'chatgpt.com',
    'chat.openai.com',
    'claude.ai',
    'anthropic.com',
    'bard.google.com',
    'gemini.google.com',
    'copilot.microsoft.com',
    'huggingface.co',
    'perplexity.ai',
    'midjourney.com',
    'stability.ai',
    'openai.com'
];

// Legitimate news and content sites
const LEGITIMATE_CONTENT_SITES = [
    'freemalaysiatoday.com',
    'bbc.com',
    'cnn.com',
    'reuters.com',
    'apnews.com',
    'channelnewsasia.com',
    'nytimes.com',
    'washingtonpost.com',
    'theguardian.com',
    'wsj.com',
    'forbes.com',
    'bloomberg.com',
    'cnbc.com',
    'fortune.com',
    'businessinsider.com',
    'techcrunch.com',
    'wired.com',
    'engadget.com',
    'verge.com',
    'arstechnica.com'
];

// Track processed threats to prevent duplicates
let processedThreats = new Set();

// Check if current URL should be excluded from blocking (internal pages)
function shouldExcludeFromBlocking(url) {
    const excludedUrls = [
        'chrome-extension://',
        'moz-extension://',
        'edge://',
        'chrome://extensions/',
        'about:blank',
        'about:newtab',
        'about:',
        'file://',
        'chrome://',
        'edge://',
        'moz-extension://'
    ];
    
    return excludedUrls.some(excluded => url.startsWith(excluded));
}

// Check if current site is important and should be accessible
function isImportantSite(url) {
    return IMPORTANT_SITES.some(site => url.includes(site));
}

// Check if current site is a legitimate service that should not be flagged
function isLegitimateService(url) {
    const hostname = window.location.hostname;
    
    // Check search engines
    const isSearchEngine = hostname.includes('google.com') || 
                          hostname.includes('bing.com') ||
                          hostname.includes('yahoo.com') ||
                          hostname.includes('duckduckgo.com');
    
    // Check AI services
    const isAIService = LEGITIMATE_AI_SERVICES.some(service => hostname.includes(service));
    
    // Check legitimate news/content sites
    const isContentSite = LEGITIMATE_CONTENT_SITES.some(site => hostname.includes(site));
    
    // Check educational and development platforms
    const isEducationalPlatform = hostname.includes('stackoverflow.com') ||
                                 hostname.includes('github.com') ||
                                 hostname.includes('wikipedia.org') ||
                                 hostname.includes('developer.mozilla.org');
    
    return isSearchEngine || isAIService || isContentSite || isEducationalPlatform;
}

// Enhanced function to determine if a URL should be excluded from threat detection
function shouldExcludeFromThreatDetection(url, category) {
    // Extract hostname from the URL parameter, not current page
    let targetHostname = '';
    try {
        if (url.startsWith('http')) {
            targetHostname = new URL(url).hostname;
        } else {
            // For relative URLs or other cases, use current page hostname
            targetHostname = window.location.hostname;
        }
    } catch (error) {
        console.warn('GuardianNet Shield: Error parsing URL for exclusion check:', error);
        targetHostname = window.location.hostname;
    }
    
    console.log('GuardianNet Shield: Checking exclusion for URL:', url, 'hostname:', targetHostname, 'category:', category);
    
    // Always exclude search engines from all threat detection
    if (targetHostname.includes('google.com') || 
        targetHostname.includes('bing.com') ||
        targetHostname.includes('yahoo.com') ||
        targetHostname.includes('duckduckgo.com')) {
        console.log('GuardianNet Shield: Excluding search engine from', category, 'detection');
        return true;
    }
    
    // Exclude AI services from malware and tracker detection
    if ((category === 'malware' || category === 'trackers') && 
        LEGITIMATE_AI_SERVICES.some(service => targetHostname.includes(service))) {
        console.log('GuardianNet Shield: Excluding AI service from', category, 'detection');
        return true;
    }
    
    // Exclude news/content sites from tracker detection
    if (category === 'trackers' && 
        LEGITIMATE_CONTENT_SITES.some(site => targetHostname.includes(site))) {
        console.log('GuardianNet Shield: Excluding content site from', category, 'detection');
        return true;
    }
    
    // Exclude educational platforms from tracker detection
    if (category === 'trackers' && (
        targetHostname.includes('stackoverflow.com') ||
        targetHostname.includes('github.com') ||
        targetHostname.includes('wikipedia.org') ||
        targetHostname.includes('developer.mozilla.org'))) {
        console.log('GuardianNet Shield: Excluding educational platform from', category, 'detection');
        return true;
    }
    
    return false;
}

// Check if current site is secure (HTTPS)
function isSecureSite(url) {
    return url.startsWith('https://');
}

// Check if current URL is an external website (not internal browser page)
function isExternalWebsite(url) {
    if (!url.startsWith('http://') && !url.startsWith('https://')) return false;
    if (shouldExcludeFromBlocking(url)) return false;
    return true;
}

// Generate unique key for each threat
function getThreatKey(category, url) {
    return `${category}:${url}`;
}

// DEBUG: Test if content script is working
console.log('GuardianNet Shield: Content script initialized, current URL:', window.location.href);

// Test immediate detection
setTimeout(() => {
    console.log('GuardianNet Shield: Running test detection after 2 seconds...');
    runAllDetections();
}, 2000);

// Real-time insecure site detection with permission handling
function detectInsecureSite() {
    const currentUrl = window.location.href;
    
    console.log('GuardianNet Shield: Checking insecure site for URL:', currentUrl);
    console.log('GuardianNet Shield: isExternalWebsite:', isExternalWebsite(currentUrl));
    console.log('GuardianNet Shield: shouldExcludeFromBlocking:', shouldExcludeFromBlocking(currentUrl));
    console.log('GuardianNet Shield: startsWith https:', currentUrl.startsWith('https://'));
    console.log('GuardianNet Shield: startsWith http:', currentUrl.startsWith('http://'));

    // Exit immediately if page is internal (extension page, browser settings, file, etc.)
    if (!isExternalWebsite(currentUrl)) {
        console.log('GuardianNet Shield: Ignoring internal page:', currentUrl);
        return;
    }
    
    // Only detect as insecure if it's HTTP and not excluded
    if (!currentUrl.startsWith('https://') && !shouldExcludeFromBlocking(currentUrl)) {
        console.log('GuardianNet Shield: Insecure site detected:', currentUrl);
        
        // Check if it's an important site that should be accessible
        if (isImportantSite(currentUrl)) {
            console.log('GuardianNet Shield: Important site detected, allowing access:', currentUrl);
            // Important sites are always allowed, no permission needed
            return;
        }
        
        // Only send message if this threat hasn't been processed yet
        const threatKey = getThreatKey('insecure', currentUrl);
        if (!processedThreats.has(threatKey)) {
            processedThreats.add(threatKey);
            
            // Send real-time threat detection message for statistics
            try {
                chrome.runtime.sendMessage({
                    type: 'THREAT_DETECTED',
                    category: 'insecure',
                    url: currentUrl,
                    count: 1
                });
                console.log('GuardianNet Shield: Sent insecure site threat detection message');
            } catch (err) {
                console.warn('GuardianNet Shield: Cannot send message from this context:', err);
            }
            
            // Also send permission request for user interaction
            try {
                chrome.runtime.sendMessage({
                    type: 'INSECURE_SITE_DETECTED',
                    url: currentUrl,
                    requiresPermission: true
                });
                console.log('GuardianNet Shield: Sent insecure site permission request');
            } catch (err) {
                console.warn('GuardianNet Shield: Cannot send permission request from this context:', err);
            }
            
            // Show permission request popup
            showInsecureSitePermissionPopup(currentUrl);
        }
    } else {
        console.log('GuardianNet Shield: Site is secure or excluded, not detecting as insecure');
    }
}

// Show permission request popup for insecure sites
function showInsecureSitePermissionPopup(insecureUrl) {
    // Remove any existing permission popup
    const existingPopup = document.getElementById('insecure-site-permission-popup');
    if (existingPopup) {
        existingPopup.remove();
    }
    
    // Create permission popup
    const popup = document.createElement('div');
    popup.id = 'insecure-site-permission-popup';
    popup.style.css = `
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        background: rgba(0, 0, 0, 0.9);
        border: 2px solid #f44336;
        border-radius: 8px;
        padding: 20px;
        z-index: 10000;
        box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        color: white;
        max-width: 400px;
        text-align: center;
    `;
    
    popup.innerHTML = `
        <div style="margin-bottom: 16px;">
            <h3 style="color: #f44336; margin: 0 0 12px 0;">⚠️ Insecure Site Detected</h3>
            <p style="margin: 8px 0; color: #ccc;">The site <strong>${insecureUrl}</strong> is not secure (HTTP protocol).</p>
            <p style="margin: 8px 0; color: #ccc;">Do you want to visit this site anyway?</p>
        </div>
        <div style="display: flex; gap: 12px; justify-content: center;">
            <button id="allow-insecure-site" style="
                background: #4CAF50;
                color: white;
                border: none;
                padding: 12px 24px;
                border-radius: 6px;
                cursor: pointer;
                font-weight: 600;
                font-size: 14px;
            ">Allow Access</button>
            <button id="block-insecure-site" style="
                background: #f44336;
                color: white;
                border: none;
                padding: 12px 24px;
                border-radius: 6px;
                cursor: pointer;
                font-weight: 600;
                font-size: 14px;
            ">Block Site</button>
        </div>
    `;
    
    document.body.appendChild(popup);
    
    // Add event listeners
    document.getElementById('allow-insecure-site').addEventListener('click', function() {
        try {
            chrome.runtime.sendMessage({
                type: 'INSECURE_SITE_PERMISSION',
                url: insecureUrl,
                allowed: true
            });
        } catch (err) {
            console.warn('GuardianNet Shield: Cannot send message from this context:', err);
        }
        removeInsecureSitePermissionPopup();
    });
    
    document.getElementById('block-insecure-site').addEventListener('click', function() {
        try {
            chrome.runtime.sendMessage({
                type: 'INSECURE_SITE_PERMISSION',
                url: insecureUrl,
                allowed: false
            });
        } catch (err) {
            console.warn('GuardianNet Shield: Cannot send message from this context:', err);
        }
        removeInsecureSitePermissionPopup();
    });
}

// Remove permission popup
function removeInsecureSitePermissionPopup() {
    const popup = document.getElementById('insecure-site-permission-popup');
    if (popup) {
        popup.remove();
    }
}

// Block popups (only for external URLs)
let originalOpen = window.open;
window.open = function(url, name, features) {
    chrome.storage.local.get(['shieldActive'], function(result) {
        if (result.shieldActive !== false && !shouldExcludeFromBlocking(url) && isExternalWebsite(url)) {
            console.log('GuardianNet Shield: Blocked popup:', url);
            try {
                chrome.runtime.sendMessage({
                    type: 'THREAT_DETECTED',
                    category: 'popups',
                    url: url || 'unknown',
                    count: 1
                });
            } catch (err) {
                console.warn('GuardianNet Shield: Cannot send message from this context:', err);
            }
            return null;
        }
    });
    return originalOpen.call(this, url, name, features);
}

// Real-time ad detection - Simplified and enhanced
function detectAndBlockAds() {
    const currentUrl = window.location.href;

    // Exit immediately if page is internal (extension page, browser settings, file, etc.)
    if (!isExternalWebsite(currentUrl)) {
        return;
    }
    
    chrome.storage.local.get(['shieldActive'], function(result) {
        if (result.shieldActive === false) return;
        
        // Use comprehensive exclusion check for ALL ad detection
        if (shouldExcludeFromThreatDetection(currentUrl, 'ads')) {
            console.log('GuardianNet Shield: Skipping ad detection on legitimate service:', currentUrl);
            return;
        }
        
        // Only skip on truly important sites (but still scan HTTPS)
        if (isImportantSite(currentUrl)) {
            console.log('GuardianNet Shield: Skipping ad detection on important site:', currentUrl);
            return;
        }
        
        let adsBlocked = 0;
        let elementsScanned = 0;
        
        console.log('GuardianNet Shield: Starting ad detection on:', currentUrl);
        
        // 1. Check scripts for ad networks
        const scripts = document.querySelectorAll('script');
        console.log('GuardianNet Shield: Scanning', scripts.length, 'scripts for ads');
        
        scripts.forEach(element => {
            elementsScanned++;
            const src = element.src || '';
            
            if (src) {
                console.log('GuardianNet Shield: Checking script src for ads:', src);
                
                // Known ad networks
                if (src.includes('doubleclick') || 
                    src.includes('googleads') || 
                    src.includes('googlesyndication') ||
                    src.includes('amazon-ads') ||
                    src.includes('facebook.com/tr') ||
                    src.includes('google-analytics') ||
                    src.includes('adsystem') ||
                    src.includes('adnxs') ||
                    src.includes('adsafeprotected') ||
                    src.includes('doubleverify') ||
                    src.includes('moatads') ||
                    src.includes('adskeeper') ||
                    src.includes('propellerads') ||
                    src.includes('popads') ||
                    src.includes('advertising')) {
                    
                    console.log('GuardianNet Shield: AD FOUND in script:', src);
                    element.style.display = 'none';
                    adsBlocked++;
                    
                    const threatKey = getThreatKey('ads', src || currentUrl);
                    if (!processedThreats.has(threatKey)) {
                        processedThreats.add(threatKey);
                        chrome.runtime.sendMessage({
                            type: 'THREAT_DETECTED',
                            category: 'ads',
                            url: src || currentUrl,
                            count: 1
                        });
                    }
                }
            }
        });
        
        // 2. Check iframes for ads
        const iframes = document.querySelectorAll('iframe');
        console.log('GuardianNet Shield: Scanning', iframes.length, 'iframes for ads');
        
        iframes.forEach(element => {
            elementsScanned++;
            const src = element.src || '';
            
            if (src) {
                console.log('GuardianNet Shield: Checking iframe src for ads:', src);
                
                if (src.includes('ads') ||
                    src.includes('doubleclick') ||
                    src.includes('googlesyndication') ||
                    src.includes('amazon-ads') ||
                    src.includes('adnxs') ||
                    src.includes('adsystem')) {
                    
                    console.log('GuardianNet Shield: AD FOUND in iframe:', src);
                    element.style.display = 'none';
                    adsBlocked++;
                    
                    const threatKey = getThreatKey('ads', src || currentUrl);
                    if (!processedThreats.has(threatKey)) {
                        processedThreats.add(threatKey);
                        chrome.runtime.sendMessage({
                            type: 'THREAT_DETECTED',
                            category: 'ads',
                            url: src || currentUrl,
                            count: 1
                        });
                    }
                }
            }
        });
        
        // 3. Check elements by class names and IDs for ads
        const allElements = document.querySelectorAll('*');
        console.log('GuardianNet Shield: Scanning', allElements.length, 'elements for ad class/ID patterns');
        
        allElements.forEach(element => {
            elementsScanned++;
            const className = (element.className || '').toLowerCase();
            const id = (element.id || '').toLowerCase();
            
            // Check for ad-related class names (avoid false positives)
            if (className.includes('ad') && (
                className.includes('advertisement') ||
                className.includes('google-ad') ||
                className.includes('adsbygoogle') ||
                className.includes('ad-container') ||
                className.includes('ad-wrapper') ||
                className.includes('banner-ad') ||
                className.includes('sidebar-ad') ||
                className.includes('top-ad') ||
                className.includes('bottom-ad')
            ) && !className.includes('add') && !className.includes('admin') && !className.includes('dad') && !className.includes('dashboard') && !className.includes('settings') && !className.includes('menu') && !className.includes('nav') && !className.includes('header') && !className.includes('footer')) {
                
                console.log('GuardianNet Shield: AD FOUND by class name:', className);
                element.style.display = 'none';
                adsBlocked++;
                
                const threatKey = getThreatKey('ads', 'ad-class:' + currentUrl);
                if (!processedThreats.has(threatKey)) {
                    processedThreats.add(threatKey);
                    chrome.runtime.sendMessage({
                        type: 'THREAT_DETECTED',
                        category: 'ads',
                        url: 'ad-class:' + currentUrl,
                        count: 1
                    });
                }
            }
            
            // Check for ad-related IDs (avoid false positives)
            if (id.includes('ad') && (
                id.includes('google-ad') ||
                id.includes('ad-container') ||
                id.includes('ad-wrapper') ||
                id.includes('banner-ad') ||
                id.includes('top-ad') ||
                id.includes('bottom-ad')
            ) && !id.includes('add') && !id.includes('admin') && !id.includes('dad') && !id.includes('dashboard') && !id.includes('settings') && !id.includes('menu') && !id.includes('header') && !id.includes('footer')) {
                
                console.log('GuardianNet Shield: AD FOUND by ID:', id);
                element.style.display = 'none';
                adsBlocked++;
                
                const threatKey = getThreatKey('ads', 'ad-id:' + currentUrl);
                if (!processedThreats.has(threatKey)) {
                    processedThreats.add(threatKey);
                    chrome.runtime.sendMessage({
                        type: 'THREAT_DETECTED',
                        category: 'ads',
                        url: 'ad-id:' + currentUrl,
                        count: 1
                    });
                }
            }
        });
        
        console.log('GuardianNet Shield: Ad detection complete - Scanned:', elementsScanned, 'elements, Blocked:', adsBlocked, 'ads');
        
        if (adsBlocked > 0) {
            console.log('GuardianNet Shield: BLOCKED', adsBlocked, 'ads from page');
        } else {
            console.log('GuardianNet Shield: No ads found on page');
        }
    });
}

// Real-time tracker detection - Sophisticated approach to avoid false positives
function detectAndBlockTrackers() {
    const currentUrl = window.location.href;

    // Exit immediately if page is internal
    if (!isExternalWebsite(currentUrl)) {
        return;
    }
    
    chrome.storage.local.get(['shieldActive'], function(result) {
        if (result.shieldActive === false) return;
        
        // Use comprehensive exclusion check
        if (shouldExcludeFromThreatDetection(currentUrl, 'trackers')) {
            console.log('GuardianNet Shield: Skipping tracker detection on legitimate site:', currentUrl);
            return;
        }
        
        // Only skip on truly important sites (but still scan HTTPS)
        if (isImportantSite(currentUrl)) {
            console.log('GuardianNet Shield: Skipping tracker detection on important site:', currentUrl);
            return;
        }
        
        let trackersBlocked = 0;
        let elementsScanned = 0;
        
        console.log('GuardianNet Shield: Starting tracker detection on:', currentUrl);
        
        // First, let's test with a simple approach - look for common tracker patterns
        const scripts = document.querySelectorAll('script');
        const iframes = document.querySelectorAll('iframe');
        const images = document.querySelectorAll('img');
        
        console.log('GuardianNet Shield: Found', scripts.length, 'scripts,', iframes.length, 'iframes,', images.length, 'images');
        
        // Check scripts for trackers
        scripts.forEach(element => {
            elementsScanned++;
            const src = element.src || '';
            
            if (src) {
                console.log('GuardianNet Shield: Checking script src:', src);
                
                // Simple tracker detection - less restrictive for testing
                if (src.includes('google-analytics') || 
                    src.includes('googletagmanager') ||
                    src.includes('facebook.com/tr') ||
                    src.includes('doubleclick.net') ||
                    src.includes('googlesyndication') ||
                    src.includes('mixpanel.com') ||
                    src.includes('segment.com') ||
                    src.includes('hotjar.com')) {
                    
                    console.log('GuardianNet Shield: TRACKER FOUND in script:', src);
                    element.style.display = 'none';
                    trackersBlocked++;
                    
                    const threatKey = getThreatKey('trackers', src || currentUrl);
                    if (!processedThreats.has(threatKey)) {
                        processedThreats.add(threatKey);
                        chrome.runtime.sendMessage({
                            type: 'THREAT_DETECTED',
                            category: 'trackers',
                            url: src || currentUrl,
                            count: 1
                        });
                    }
                }
            }
        });
        
        // Check iframes for trackers
        iframes.forEach(element => {
            elementsScanned++;
            const src = element.src || '';
            
            if (src) {
                console.log('GuardianNet Shield: Checking iframe src:', src);
                
                if (src.includes('doubleclick.net') ||
                    src.includes('googlesyndication') ||
                    src.includes('facebook.com')) {
                    
                    console.log('GuardianNet Shield: TRACKER FOUND in iframe:', src);
                    element.style.display = 'none';
                    trackersBlocked++;
                    
                    const threatKey = getThreatKey('trackers', src || currentUrl);
                    if (!processedThreats.has(threatKey)) {
                        processedThreats.add(threatKey);
                        chrome.runtime.sendMessage({
                            type: 'THREAT_DETECTED',
                            category: 'trackers',
                            url: src || currentUrl,
                            count: 1
                        });
                    }
                }
            }
        });
        
        // Check images for tracking pixels
        images.forEach(element => {
            elementsScanned++;
            const src = element.src || '';
            
            if (src) {
                if (src.includes('facebook.com/tr') ||
                    src.includes('google-analytics') ||
                    src.includes('pixel') ||
                    src.includes('tracking')) {
                    
                    console.log('GuardianNet Shield: TRACKER FOUND in image:', src);
                    element.style.display = 'none';
                    trackersBlocked++;
                    
                    const threatKey = getThreatKey('trackers', src || currentUrl);
                    if (!processedThreats.has(threatKey)) {
                        processedThreats.add(threatKey);
                        chrome.runtime.sendMessage({
                            type: 'THREAT_DETECTED',
                            category: 'trackers',
                            url: src || currentUrl,
                            count: 1
                        });
                    }
                }
            }
        });
        
        console.log('GuardianNet Shield: Tracker detection complete - Scanned:', elementsScanned, 'elements, Blocked:', trackersBlocked, 'trackers');
        
        if (trackersBlocked > 0) {
            console.log('GuardianNet Shield: BLOCKED', trackersBlocked, 'privacy trackers from page');
        } else {
            console.log('GuardianNet Shield: No trackers found on page');
        }
    });
}

// Real-time malware detection - Simplified and enhanced
function detectAndBlockMalware() {
    const currentUrl = window.location.href;

    // Exit immediately if page is internal (extension page, browser settings, file, etc.)
    if (!isExternalWebsite(currentUrl)) {
        console.log('GuardianNet Shield: Ignoring internal page:', currentUrl);
        return;
    }
    
    chrome.storage.local.get(['shieldActive'], function(result) {
        if (result.shieldActive === false) return;
        
        // Use comprehensive exclusion check for ALL malware detection
        if (shouldExcludeFromThreatDetection(currentUrl, 'malware')) {
            console.log('GuardianNet Shield: Skipping malware detection on legitimate service:', currentUrl);
            return;
        }
        
        // Only skip malware detection on truly important sites (but still scan HTTPS)
        if (isImportantSite(currentUrl)) {
            console.log('GuardianNet Shield: Skipping malware detection on important site:', currentUrl);
            return;
        }
        
        let malwareRemoved = 0;
        let elementsScanned = 0;
        
        console.log('GuardianNet Shield: Starting malware detection on:', currentUrl);
        
        // 1. Check scripts for suspicious patterns
        const scripts = document.querySelectorAll('script');
        console.log('GuardianNet Shield: Scanning', scripts.length, 'scripts for malware');
        
        scripts.forEach(element => {
            elementsScanned++;
            const src = element.src || '';
            const content = element.textContent || '';
            
            if (src) {
                console.log('GuardianNet Shield: Checking script src:', src);
                
                // Suspicious script sources
                if (src.includes('malware') ||
                    src.includes('virus') ||
                    src.includes('trojan') ||
                    src.includes('phishing') ||
                    src.includes('scam') ||
                    src.includes('exploit') ||
                    src.includes('keylogger') ||
                    src.includes('ransomware') ||
                    src.includes('botnet') ||
                    src.includes('cryptominer') ||
                    src.includes('skimmer') ||
                    src.includes('stealer')) {
                    
                    console.log('GuardianNet Shield: MALWARE FOUND in script src:', src);
                    element.style.display = 'none';
                    element.remove();
                    malwareRemoved++;
                    
                    const threatKey = getThreatKey('malware', src || currentUrl);
                    if (!processedThreats.has(threatKey)) {
                        processedThreats.add(threatKey);
                        chrome.runtime.sendMessage({
                            type: 'THREAT_DETECTED',
                            category: 'malware',
                            url: src || currentUrl,
                            count: 1
                        });
                    }
                }
            }
            
            // Check script content for suspicious patterns
            if (content) {
                if (content.includes('eval(') ||
                    content.includes('document.write(') ||
                    content.includes('setTimeout(') && content.includes('eval') ||
                    content.includes('atob(') || // Base64 decode
                    content.includes('fromCharCode(') ||
                    content.includes('document.cookie') && content.includes('http') ||
                    content.includes('window.location') && content.includes('http')) {
                    
                    console.log('GuardianNet Shield: SUSPICIOUS SCRIPT CONTENT found');
                    element.style.display = 'none';
                    element.remove();
                    malwareRemoved++;
                    
                    const threatKey = getThreatKey('malware', 'suspicious-script:' + currentUrl);
                    if (!processedThreats.has(threatKey)) {
                        processedThreats.add(threatKey);
                        chrome.runtime.sendMessage({
                            type: 'THREAT_DETECTED',
                            category: 'malware',
                            url: 'suspicious-script:' + currentUrl,
                            count: 1
                        });
                    }
                }
            }
        });
        
        // 2. Check iframes for suspicious sources
        const iframes = document.querySelectorAll('iframe');
        console.log('GuardianNet Shield: Scanning', iframes.length, 'iframes for malware');
        
        iframes.forEach(element => {
            elementsScanned++;
            const src = element.src || '';
            
            if (src) {
                console.log('GuardianNet Shield: Checking iframe src:', src);
                
                if (src.includes('malware') ||
                    src.includes('virus') ||
                    src.includes('phishing') ||
                    src.includes('scam') ||
                    src.includes('exploit')) {
                    
                    console.log('GuardianNet Shield: MALWARE FOUND in iframe:', src);
                    element.style.display = 'none';
                    element.remove();
                    malwareRemoved++;
                    
                    const threatKey = getThreatKey('malware', src || currentUrl);
                    if (!processedThreats.has(threatKey)) {
                        processedThreats.add(threatKey);
                        chrome.runtime.sendMessage({
                            type: 'THREAT_DETECTED',
                            category: 'malware',
                            url: src || currentUrl,
                            count: 1
                        });
                    }
                }
            }
        });
        
        // 3. Check links for suspicious patterns
        const links = document.querySelectorAll('a[href]');
        console.log('GuardianNet Shield: Scanning', links.length, 'links for malware');
        
        links.forEach(element => {
            elementsScanned++;
            const href = element.href || '';
            
            if (href) {
                // Check if this specific link should be excluded
                if (shouldExcludeFromThreatDetection(href, 'malware')) {
                    console.log('GuardianNet Shield: Excluding legitimate link from malware detection:', href);
                    return;
                }
                
                // Suspicious download links
                if (href.includes('download') && (
                    href.includes('.exe') ||
                    href.includes('.zip') ||
                    href.includes('.rar') ||
                    href.includes('.bat') ||
                    href.includes('.scr') ||
                    href.includes('crack') ||
                    href.includes('keygen') ||
                    href.includes('trojan') ||
                    href.includes('virus')
                )) {
                    
                    console.log('GuardianNet Shield: MALWARE FOUND in link:', href);
                    element.style.display = 'none';
                    element.remove();
                    malwareRemoved++;
                    
                    const threatKey = getThreatKey('malware', href || currentUrl);
                    if (!processedThreats.has(threatKey)) {
                        processedThreats.add(threatKey);
                        chrome.runtime.sendMessage({
                            type: 'THREAT_DETECTED',
                            category: 'malware',
                            url: href || currentUrl,
                            count: 1
                        });
                    }
                }
                
                // Phishing and scam links
                if (href.includes('phishing') ||
                    href.includes('scam') ||
                    href.includes('fraud') ||
                    href.includes('hoax') ||
                    href.includes('click-here-to-download') ||
                    href.includes('claim-prize') ||
                    href.includes('you-won') ||
                    href.includes('urgent-security-alert')) {
                    
                    console.log('GuardianNet Shield: MALWARE FOUND in phishing link:', href);
                    element.style.display = 'none';
                    element.remove();
                    malwareRemoved++;
                    
                    const threatKey = getThreatKey('malware', href || currentUrl);
                    if (!processedThreats.has(threatKey)) {
                        processedThreats.add(threatKey);
                        chrome.runtime.sendMessage({
                            type: 'THREAT_DETECTED',
                            category: 'malware',
                            url: href || currentUrl,
                            count: 1
                        });
                    }
                }
            }
        });
        
        console.log('GuardianNet Shield: Malware detection complete - Scanned:', elementsScanned, 'elements, Blocked:', malwareRemoved, 'malware threats');
        
        if (malwareRemoved > 0) {
            console.log('GuardianNet Shield: BLOCKED', malwareRemoved, 'malware threats from page');
        } else {
            console.log('GuardianNet Shield: No malware found on page');
        }
    });
}

// Real-time popup detection - More aggressive for real-world detection
function detectAndBlockPopups() {
    const currentUrl = window.location.href;

    // Exit immediately if the page is internal (extension page, browser settings, file, etc.)
    if (!isExternalWebsite(currentUrl)) {
        console.log('GuardianNet Shield: Ignoring internal page:', currentUrl);
        return;
    }
    
    chrome.storage.local.get(['shieldActive'], function(result) {
        if (result.shieldActive === false) return;
        
        // Only skip popup detection on truly important sites (but still scan HTTPS)
        if (isImportantSite(currentUrl)) {
            console.log('GuardianNet Shield: Skipping popup detection on important site:', currentUrl);
            return;
        }
        
        const popupSelectors = [
            '[onclick*="popup"]',
            '[onclick*="popunder"]',
            '[href*="popup"]',
            '[href*="popunder"]',
            '.popup-overlay',
            '.popup-window',
            '.modal-popup',
            '.popup-ad',
            '.popup-under',
            '[onclick*="window.open"]',
            '[onclick*="open("]',
            '[target="_blank"]',
            '.modal-overlay',
            '.lightbox-popup',
            '.popup-dialog',
            '.ad-popup',
            '.exit-popup',
            '.popup-banner'
        ];
        
        let popupsRemoved = 0;
        popupSelectors.forEach(selector => {
            const elements = document.querySelectorAll(selector);
            console.log(`GuardianNet Shield: Checking popups with selector "${selector}", found ${elements.length} elements`);
            elements.forEach(element => {
                if (element.offsetParent !== null) {
                    element.style.display = 'none';
                    popupsRemoved++;
                    
                    // Track each popup element individually
                    const popupUrl = element.href || element.onclick?.toString() || currentUrl;
                    const threatKey = getThreatKey('popups', popupUrl);
                    if (!processedThreats.has(threatKey)) {
                        processedThreats.add(threatKey);
                        
                        try {
                            chrome.runtime.sendMessage({
                                type: 'THREAT_DETECTED',
                                category: 'popups',
                                url: popupUrl,
                                count: 1
                            });
                        } catch (err) {
                            console.warn('GuardianNet Shield: Cannot send message from this context:', err);
                        }
                    }
                }
            });
        });
        
        if (popupsRemoved > 0) {
            console.log('GuardianNet Shield: Removed', popupsRemoved, 'popups from page');
        }
    });
}

// Consolidated detection function
function runAllDetections() {
    console.log('GuardianNet Shield: Running all detections on:', window.location.href);
    
    // Simple immediate detection without delays
    detectAndBlockAds();
    detectAndBlockTrackers();
    detectAndBlockMalware();
    detectAndBlockPopups();
    detectInsecureSite();
}

// Run once after DOM is fully loaded
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', runAllDetections);
} else {
    // DOM already loaded, run immediately
    runAllDetections();
}

// Run every 500ms for continuous real-time detection
console.log('GuardianNet Shield: Starting detection interval');
setInterval(runAllDetections, 500);

// Also run when DOM changes
const observer = new MutationObserver(function(mutations) {
    console.log('GuardianNet Shield: DOM changed, running detections');
    runAllDetections();
});

observer.observe(document.body, {
    childList: true,
    subtree: true
});
