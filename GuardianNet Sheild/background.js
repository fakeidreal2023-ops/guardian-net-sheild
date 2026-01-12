// GuardianNet Shield - Background Script with Service Worker
console.log('GuardianNet Shield: Background script loaded');

// Initialize extension
chrome.runtime.onInstalled.addListener(function(details) {
    console.log('GuardianNet Shield: Extension installed/updated', details);
    
    // Initialize default settings
    chrome.storage.local.get(['settings'], function(result) {
        if (!result.settings) {
            const defaultSettings = {
                notifications: true,
                sounds: true,
                animations: true,
                protectionLevel: 'medium'
            };
            chrome.storage.local.set({ settings: defaultSettings });
        }
    });
    
    // Initialize default statistics
    chrome.storage.local.get(['shieldStats'], function(result) {
        if (!result.shieldStats) {
            const defaultStats = {
                ads: 0,
                trackers: 0,
                malware: 0,
                popups: 0,
                insecure: 0
            };
            chrome.storage.local.set({ shieldStats: defaultStats });
        }
    });
    
    // Initialize blocked URLs
    chrome.storage.local.get(['blockedUrls'], function(result) {
        if (!result.blockedUrls) {
            const defaultBlockedUrls = {
                ads: [],
                trackers: [],
                malware: [],
                popups: [],
                insecure: []
            };
            chrome.storage.local.set({ blockedUrls: defaultBlockedUrls });
        }
    });
    
    // Initialize insecure site permissions
    chrome.storage.local.get(['insecureSitePermissions'], function(result) {
        if (!result.insecureSitePermissions) {
            const defaultPermissions = {};
            chrome.storage.local.set({ insecureSitePermissions: defaultPermissions });
        }
    });
    
    // Initialize badge
    updateBadge();
});

// Check if URL is internal (should not be processed)
function isInternalUrl(url) {
    const internalPrefixes = [
        'chrome-extension://',
        'moz-extension://',
        'edge://',
        'chrome://',
        'about:',
        'file://'
    ];
    
    return internalPrefixes.some(prefix => url.startsWith(prefix));
}

// Check if URL is external website
function isExternalWebsite(url) {
    return url.startsWith('http://') || url.startsWith('https://');
}

// ENHANCED: Real-time content script communication with instant processing
chrome.runtime.onMessage.addListener(function(request, sender, sendResponse) {
    console.log('GuardianNet Shield: REAL-TIME message received', request);
    
    try {
        if (request.type === 'THREAT_DETECTED') {
        const category = request.category;
        const url = request.url;
        const count = request.count || 1;
        const timestamp = new Date().toISOString();
        
        // Only process external websites, ignore internal pages
        if (!isExternalWebsite(url) || isInternalUrl(url)) {
            console.log('GuardianNet Shield: Ignoring threat from internal page:', url);
            sendResponse({ success: true });
            return true;
        }
        
        console.log('GuardianNet Shield: REAL-TIME threat detected:', { category, url, count, timestamp });
        
        // INSTANT PROCESSING: Update statistics immediately
        chrome.storage.local.get(['shieldStats', 'foundThreats'], function(result) {
            const stats = result.shieldStats || { ads: 0, trackers: 0, malware: 0, popups: 0, insecure: 0 };
            const foundThreats = result.foundThreats || { ads: 0, trackers: 0, malware: 0, popups: 0, insecure: 0 };
            
            // Update blocked stats
            stats[category] = (stats[category] || 0) + count;
            
            // Update found threats (all threats detected)
            foundThreats[category] = (foundThreats[category] || 0) + count;
            
            // Save both to storage
            chrome.storage.local.set({ 
                shieldStats: stats,
                foundThreats: foundThreats
            }, function() {
                // Update badge immediately after stats update
                updateBadge();
            });
        });
        
        // INSTANT PROCESSING: Update blocked URLs immediately
        chrome.storage.local.get(['blockedUrls'], function(result) {
            const blockedUrls = result.blockedUrls || { ads: [], trackers: [], malware: [], popups: [], insecure: [] };
            
            // Only update if this URL is not already blocked for this category
            if (!blockedUrls[category] || !blockedUrls[category].includes(url)) {
                if (!blockedUrls[category]) {
                    blockedUrls[category] = [];
                }
                
                if (url && !blockedUrls[category].includes(url)) {
                    blockedUrls[category].push(url);
                    chrome.storage.local.set({ blockedUrls: blockedUrls });
                }
            }
        });
        
        // INSTANT NOTIFICATION: Send real-time update to popup immediately
        chrome.runtime.sendMessage({
            type: 'REAL_TIME_UPDATE',
            threat: {
                category: category,
                url: url,
                timestamp: timestamp,
                count: count,
                realTime: true
            }
        }).catch(err => {
            // Popup might not be open, that's fine
            console.log('GuardianNet Shield: Popup not available for real-time update');
        });
        
        // INSTANT BADGE UPDATE: Update badge immediately
        updateBadge();
        
        sendResponse({ success: true });
    } else if (request.type === 'INSECURE_SITE_DETECTED') {
        const url = request.url;
        
        // Only process external websites, ignore internal pages
        if (!isExternalWebsite(url) || isInternalUrl(url)) {
            console.log('GuardianNet Shield: Ignoring insecure site from internal page:', url);
            sendResponse({ success: true });
            return true;
        }
        
        console.log('GuardianNet Shield: Insecure site detected:', url);
        
        // Handle insecure site permission request
        chrome.storage.local.get(['insecureSitePermissions'], function(result) {
            const permissions = result.insecureSitePermissions || {};
            
            if (request.requiresPermission) {
                // User wants to allow access to this insecure site
                permissions[url] = {
                    allowed: true,
                    timestamp: new Date().toISOString()
                };
                
                // Remove any existing permission popup
                chrome.tabs.query({ active: true, currentWindow: true }, function(tabs) {
                    if (tabs[0]) {
                        chrome.tabs.sendMessage(tabs[0].id, {
                            type: 'REMOVE_INSECURE_SITE_POPUP'
                        });
                    }
                });
            } else {
                // User wants to block this insecure site
                permissions[url] = {
                    allowed: false,
                    timestamp: new Date().toISOString()
                };
                
                // FIXED: Show warning instead of blocking to about:blank
                chrome.tabs.query({ active: true, currentWindow: true }, function(tabs) {
                    if (tabs[0]) {
                        chrome.tabs.sendMessage(tabs[0].id, {
                            type: 'SHOW_INSECURE_WARNING',
                            url: url
                        });
                    }
                });
            }
            
            chrome.storage.local.set({ insecureSitePermissions: permissions });
        });
        
        sendResponse({ success: true });
    } else if (request.type === 'INSECURE_SITE_PERMISSION') {
        const url = request.url;
        const allowed = request.allowed;
        const remember = request.remember || false;
        
        // Only process external websites, ignore internal pages
        if (!isExternalWebsite(url) || isInternalUrl(url)) {
            console.log('GuardianNet Shield: Ignoring insecure site permission for internal page:', url);
            sendResponse({ success: true });
            return true;
        }
        
        console.log('GuardianNet Shield: User permission for insecure site:', url, allowed ? 'allowed' : 'blocked', remember ? '(remembered)' : '');
        
        // Update permissions storage
        chrome.storage.local.get(['insecureSitePermissions'], function(result) {
            const permissions = result.insecureSitePermissions || {};
            
            if (remember) {
                // Store permanent permission
                permissions[url] = {
                    allowed: allowed,
                    denied: !allowed,
                    timestamp: new Date().toISOString(),
                    permanent: true
                };
            } else {
                // Store temporary permission for this session
                permissions[url] = {
                    allowed: allowed,
                    denied: !allowed,
                    timestamp: new Date().toISOString(),
                    permanent: false
                };
            }
            
            chrome.storage.local.set({ insecureSitePermissions: permissions });
        });
        
        if (allowed) {
            // User allowed access - remove all blocks and let them navigate
            chrome.tabs.query({ active: true, currentWindow: true }, function(tabs) {
                if (tabs[0]) {
                    chrome.tabs.sendMessage(tabs[0].id, {
                        type: 'REMOVE_INSECURE_SITE_POPUP'
                    });
                }
            });
            
            // Send notification
            if (chrome.notifications) {
                chrome.notifications.create({
                    type: 'basic',
                    iconUrl: 'icons/icon128.png',
                    title: 'GuardianNet Shield',
                    message: `Access granted to ${url}. Proceed with caution.`,
                    priority: 1
                });
            }
        } else {
            // User blocked access - permanently block the site
            chrome.tabs.query({ active: true, currentWindow: true }, function(tabs) {
                if (tabs[0]) {
                    chrome.tabs.sendMessage(tabs[0].id, {
                        type: 'BLOCK_INSECURE_SITE',
                        url: url
                    });
                }
            });
            
            // Send notification
            if (chrome.notifications) {
                chrome.notifications.create({
                    type: 'basic',
                    iconUrl: 'icons/icon128.png',
                    title: 'GuardianNet Shield',
                    message: `Access denied to ${url}. Site blocked for your protection.`,
                    priority: 2
                });
            }
        }
        
        sendResponse({ success: true });
    } else if (request.type === 'UPDATE_PROTECTION_LEVEL') {
        console.log('GuardianNet Shield: Protection level updated to', request.level);
        sendResponse({ success: true });
    } else if (request.type === 'UPDATE_BADGE') {
        updateBadge(request.count);
        sendResponse({ success: true });
    }
    
    return true;
    } catch (error) {
        console.error('GuardianNet Shield: Error handling message:', error);
        sendResponse({ success: false, error: error.message });
        return true;
    }
});

// Helper functions
function shouldBlock(url) {
    // Only block external websites, ignore internal pages
    if (!isExternalWebsite(url) || isInternalUrl(url)) {
        return false;
    }
    
    const blockedPatterns = [
        /doubleclick\.net/,
        /googleadservices\.com/,
        /googlesyndication\.com/,
        /facebook\.com\/tr/,
        /google-analytics\.com/,
        /googletagmanager\.com/
    ];
    
    return blockedPatterns.some(pattern => pattern.test(url));
}

function categorizeUrl(url) {
    // Only categorize external websites, ignore internal pages
    if (!isExternalWebsite(url) || isInternalUrl(url)) {
        return 'unknown';
    }
    
    if (/doubleclick\.net|googleadservices\.com|googlesyndication\.com/.test(url)) {
        return 'ads';
    } else if (/google-analytics\.com|googletagmanager\.com|facebook\.com\/tr/.test(url)) {
        return 'trackers';
    } else if (/malware|virus|trojan/.test(url)) {
        return 'malware';
    } else if (/popup|popunder/.test(url)) {
        return 'popups';
    } else if (!url.startsWith('https://')) {
        return 'insecure';
    }
    
    return 'ads'; // Default
}

function updateStatistics(category) {
    chrome.storage.local.get(['shieldStats'], function(result) {
        const stats = result.shieldStats || { ads: 0, trackers: 0, malware: 0, popups: 0, insecure: 0 };
        stats[category] = (stats[category] || 0) + 1;
        chrome.storage.local.set({ shieldStats: stats });
        updateBadge();
    });
}

function addToBlockedUrls(category, url) {
    // Only add external websites to blocked URLs, ignore internal pages
    if (!isExternalWebsite(url) || isInternalUrl(url)) {
        return;
    }
    
    chrome.storage.local.get(['blockedUrls'], function(result) {
        const blockedUrls = result.blockedUrls || { ads: [], trackers: [], malware: [], popups: [], insecure: [] };
        if (!blockedUrls[category]) {
            blockedUrls[category] = [];
        }
        if (url && !blockedUrls[category].includes(url)) {
            blockedUrls[category].push(url);
            chrome.storage.local.set({ blockedUrls: blockedUrls });
        }
    });
}

// Update badge
function updateBadge(count) {
    if (count !== undefined) {
        // Use provided count
        chrome.action.setBadgeText({ text: count > 0 ? count.toString() : '' });
        chrome.action.setBadgeBackgroundColor({ color: '#4CAF50' });
    } else {
        // Get from storage
        chrome.storage.local.get(['shieldStats'], function(result) {
            const stats = result.shieldStats || { ads: 0, trackers: 0, malware: 0, popups: 0, insecure: 0 };
            const totalThreats = stats.ads + stats.trackers + stats.malware + stats.popups + stats.insecure;
            
            chrome.action.setBadgeText({ text: totalThreats > 0 ? totalThreats.toString() : '' });
            chrome.action.setBadgeBackgroundColor({ color: '#4CAF50' });
        });
    }
}

// Periodic badge update
setInterval(updateBadge, 5000);
