// GuardianNet Shield - Popup Script (Fixed Version)
console.log('GuardianNet Shield: Starting popup...');

// Real-time Network Performance Monitoring
class NetworkMonitor {
    constructor() {
        this.networkStats = {
            type: 'unknown',
            speed: 0,
            latency: 0,
            health: 'Unknown',
            lastUpdate: Date.now()
        };
        this.isMonitoring = false;
        this.updateInterval = null;
        this.speedTestUrl = 'https://httpbin.org/json'; // Lightweight test endpoint
        this.latencyTestUrl = 'https://www.google.com/favicon.ico'; // Reliable for ping
    }

    // Start real-time monitoring
    startMonitoring() {
        if (this.isMonitoring) return;
        
        console.log('GuardianNet Shield: Starting real-time network monitoring...');
        this.isMonitoring = true;
        
        // Initial detection
        this.detectNetworkType();
        this.measurePerformance();
        
        // Update every 5 seconds for real-time monitoring
        this.updateInterval = setInterval(() => {
            this.detectNetworkType();
            this.measurePerformance();
        }, 5000);
    }

    // Stop monitoring
    stopMonitoring() {
        if (!this.isMonitoring) return;
        
        console.log('GuardianNet Shield: Stopping network monitoring...');
        this.isMonitoring = false;
        
        if (this.updateInterval) {
            clearInterval(this.updateInterval);
            this.updateInterval = null;
        }
    }

    // Detect actual network type using multiple methods
    async detectNetworkType() {
        try {
            // Method 1: Network Information API (Chrome/Edge)
            if ('connection' in navigator) {
                const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
                
                if (connection) {
                    let networkType = 'unknown';
                    
                    // Get effective type with 5G WiFi detection
                    if (connection.effectiveType) {
                        // Check for high-speed 4G that might actually be 5G WiFi
                        if (connection.effectiveType === '4g' && connection.downlink && connection.downlink > 20) {
                            networkType = '5G'; // High-speed 4G is likely 5G WiFi
                        } else if (connection.effectiveType === '4g' && connection.downlink && connection.downlink > 10) {
                            // Check if it's fast 4G or 5G WiFi based on latency
                            if (connection.rtt && connection.rtt < 30) {
                                networkType = '5G'; // Low latency 4G with high speed = 5G WiFi
                            } else {
                                networkType = '4G';
                            }
                        } else {
                            switch(connection.effectiveType) {
                                case 'slow-2g': networkType = '2G'; break;
                                case '2g': networkType = '2G'; break;
                                case '3g': networkType = '3G'; break;
                                case '4g': networkType = '4G'; break;
                                default: networkType = connection.effectiveType;
                            }
                        }
                    }
                    
                    // Get downlink speed estimate
                    if (connection.downlink) {
                        this.networkStats.speed = Math.round(connection.downlink * 10) / 10; // Mbps
                    }
                    
                    // Get RTT (Round Trip Time)
                    if (connection.rtt) {
                        this.networkStats.latency = connection.rtt;
                    }
                    
                    // Additional check: if we have high speed and low latency, it's likely 5G WiFi
                    if (this.networkStats.speed > 50 && this.networkStats.latency < 30) {
                        networkType = '5G';
                    } else if (this.networkStats.speed > 20 && this.networkStats.latency < 20) {
                        networkType = '5G';
                    }
                    
                    this.networkStats.type = networkType;
                    console.log('GuardianNet Shield: Network API detected:', this.networkStats);
                    return;
                }
            }
            
            // Method 2: Fallback detection using performance and user agent
            await this.fallbackNetworkDetection();
            
        } catch (error) {
            console.error('GuardianNet Shield: Network detection error:', error);
            await this.fallbackNetworkDetection();
        }
    }

    // Fallback network detection
    async fallbackNetworkDetection() {
        try {
            // Check if we're on mobile
            const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
            
            // Get connection info if available
            let connectionType = 'Unknown';
            let estimatedSpeed = 0;
            let estimatedLatency = 0;
            
            // Try to get more accurate connection info
            if ('connection' in navigator) {
                const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
                if (connection) {
                    // Check for 5G specifically
                    if (connection.effectiveType === '4g' && connection.downlink && connection.downlink > 20) {
                        // High-speed 4G is likely 5G WiFi
                        connectionType = '5G';
                        estimatedSpeed = Math.round(connection.downlink * 10) / 10;
                    } else if (connection.effectiveType) {
                        switch(connection.effectiveType) {
                            case 'slow-2g': connectionType = '2G'; break;
                            case '2g': connectionType = '2G'; break;
                            case '3g': connectionType = '3G'; break;
                            case '4g': connectionType = '4G'; break;
                            default: connectionType = connection.effectiveType;
                        }
                        estimatedSpeed = connection.downlink ? Math.round(connection.downlink * 10) / 10 : 0;
                    }
                    
                    if (connection.rtt) {
                        estimatedLatency = connection.rtt;
                    }
                }
            }
            
            // If still unknown, do performance-based detection
            if (connectionType === 'Unknown' || connectionType === 'unknown') {
                const start = performance.now();
                await fetch(this.latencyTestUrl, { method: 'HEAD', cache: 'no-cache' });
                const latency = performance.now() - start;
                estimatedLatency = Math.round(latency);
                
                if (isMobile) {
                    // Mobile network detection
                    if (latency < 30) {
                        connectionType = '5G';
                    } else if (latency < 80) {
                        connectionType = '4G';
                    } else if (latency < 200) {
                        connectionType = '3G';
                    } else {
                        connectionType = '2G';
                    }
                } else {
                    // Desktop/WiFi detection - check for high-speed WiFi
                    if (latency < 20) {
                        connectionType = '5G'; // Could be 5G WiFi or very fast WiFi
                    } else if (latency < 50) {
                        connectionType = 'WiFi';
                    } else {
                        connectionType = 'WiFi'; // Default to WiFi for desktop
                    }
                    
                    // Try to detect if it's actually 5G WiFi based on speed test
                    const speedTest = await this.measureSpeed();
                    if (speedTest > 50) {
                        connectionType = '5G'; // High speed indicates 5G WiFi
                        estimatedSpeed = speedTest;
                    }
                }
            }
            
            this.networkStats.type = connectionType;
            this.networkStats.latency = estimatedLatency;
            if (estimatedSpeed > 0) {
                this.networkStats.speed = estimatedSpeed;
            }
            
            console.log('GuardianNet Shield: Fallback detected:', this.networkStats);
            
        } catch (error) {
            console.error('GuardianNet Shield: Fallback detection failed:', error);
            this.networkStats.type = 'Unknown';
        }
    }

    // Measure actual network performance
    async measurePerformance() {
        try {
            // Measure latency (ping)
            const latency = await this.measureLatency();
            this.networkStats.latency = latency;
            
            // Measure download speed
            const speed = await this.measureSpeed();
            this.networkStats.speed = speed;
            
            // Calculate health
            this.networkStats.health = this.calculateHealth();
            this.networkStats.lastUpdate = Date.now();
            
            console.log('GuardianNet Shield: Performance measured:', this.networkStats);
            
        } catch (error) {
            console.error('GuardianNet Shield: Performance measurement failed:', error);
        }
    }

    // Measure latency with multiple pings
    async measureLatency() {
        const pings = [];
        const pingCount = 3;
        
        for (let i = 0; i < pingCount; i++) {
            try {
                const start = performance.now();
                await fetch(this.latencyTestUrl, { 
                    method: 'HEAD', 
                    cache: 'no-cache',
                    signal: AbortSignal.timeout(2000) // 2 second timeout
                });
                const latency = performance.now() - start;
                pings.push(latency);
                
                // Small delay between pings
                await new Promise(resolve => setTimeout(resolve, 100));
                
            } catch (error) {
                console.warn('GuardianNet Shield: Ping failed:', error);
            }
        }
        
        if (pings.length > 0) {
            // Return average latency
            return Math.round(pings.reduce((a, b) => a + b, 0) / pings.length);
        }
        
        return 0;
    }

    // Measure actual download speed
    async measureSpeed() {
        try {
            const dataSize = 100000; // 100KB test
            const testData = new Array(dataSize).fill(0).join('');
            
            const start = performance.now();
            
            const response = await fetch(this.speedTestUrl, {
                method: 'POST',
                body: testData,
                cache: 'no-cache',
                signal: AbortSignal.timeout(5000) // 5 second timeout
            });
            
            await response.text();
            const duration = (performance.now() - start) / 1000; // Convert to seconds
            
            // Calculate speed in Mbps
            const speedMbps = (dataSize * 8) / (duration * 1000000);
            
            return Math.round(speedMbps * 10) / 10; // Round to 1 decimal place
            
        } catch (error) {
            console.warn('GuardianNet Shield: Speed test failed:', error);
            
            // Fallback: use network API if available
            if ('connection' in navigator && navigator.connection?.downlink) {
                return Math.round(navigator.connection.downlink * 10) / 10;
            }
            
            return 0;
        }
    }

    // Calculate network health based on metrics
    calculateHealth() {
        const type = this.networkStats.type;
        const speed = this.networkStats.speed;
        const latency = this.networkStats.latency;
        
        // Health thresholds based on network type
        const thresholds = {
            '5G': { minSpeed: 50, maxLatency: 20 },
            '4G': { minSpeed: 10, maxLatency: 50 },
            '3G': { minSpeed: 2, maxLatency: 200 },
            '2G': { minSpeed: 0.1, maxLatency: 500 },
            'WiFi': { minSpeed: 5, maxLatency: 30 },
            'Ethernet': { minSpeed: 10, maxLatency: 10 },
            'unknown': { minSpeed: 1, maxLatency: 100 }
        };
        
        const threshold = thresholds[type] || thresholds.unknown;
        
        if (speed >= threshold.minSpeed && latency <= threshold.maxLatency) {
            return 'Excellent';
        } else if (speed >= threshold.minSpeed * 0.5 && latency <= threshold.maxLatency * 1.5) {
            return 'Good';
        } else if (speed >= threshold.minSpeed * 0.2 && latency <= threshold.maxLatency * 2) {
            return 'Fair';
        } else {
            return 'Poor';
        }
    }

    // Get current network stats
    getStats() {
        return { ...this.networkStats };
    }
}

// Global variables
let shieldActive = true;
let stats = { ads: 0, trackers: 0, malware: 0, popups: 0, insecure: 0 };
let foundThreats = { ads: 0, trackers: 0, malware: 0, popups: 0, insecure: 0 }; // NEW: Track found threats
let blockedUrls = { ads: [], trackers: [], malware: [], popups: [], insecure: [] };
let processedUrls = new Set(); // NEW: Global URL tracking to prevent duplicates
let activityHistory = [];
let networkStats = {
    type: 'unknown',
    speed: 0,
    latency: 0,
    health: 'Unknown',
    lastUpdate: Date.now()
};
let sessionStartTime = Date.now();

// Initialize network monitor
const networkMonitor = new NetworkMonitor();

// FIXED: Check if current site is insecure with proper error handling
function checkInsecureSite() {
    try {
        // Get the current tab's URL instead of popup URL
        chrome.tabs.query({ active: true, currentWindow: true }, function(tabs) {
            if (chrome.runtime.lastError) {
                console.warn('GuardianNet Shield: Error querying tabs:', chrome.runtime.lastError);
                return;
            }
            
            const currentTabUrl = tabs[0] ? tabs[0].url : '';
            
            // Only check for insecure sites if it's an external HTTP site and not a legitimate site
            if (currentTabUrl && 
                currentTabUrl.startsWith('http://') && 
                !currentTabUrl.includes('localhost') &&
                !currentTabUrl.includes('127.0.0.1') &&
                !currentTabUrl.startsWith('chrome-extension://') &&
                !currentTabUrl.startsWith('moz-extension://') &&
                !currentTabUrl.startsWith('edge://') &&
                !currentTabUrl.startsWith('about:') &&
                !currentTabUrl.startsWith('file://') &&
                !currentTabUrl.startsWith('chrome://')) {
                
                // Don't send THREAT_DETECTED from popup - let content script handle it
                console.log('GuardianNet Shield: Insecure site detected in popup:', currentTabUrl);
            }
        });
    } catch (error) {
        console.warn('GuardianNet Shield: Error checking insecure site:', error);
    }
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', function() {
    console.log('GuardianNet Shield: DOM loaded');
    
    // Check for insecure site on load
    checkInsecureSite();
    
    // Load data including blockedUrls and foundThreats
    chrome.storage.local.get(['shieldActive', 'shieldStats', 'foundThreats', 'blockedUrls', 'recentActivity', 'sessionStarted'], function(result) {
        if (chrome.runtime.lastError) {
            console.error('GuardianNet Shield: Error loading data:', chrome.runtime.lastError);
            return;
        }
        
        shieldActive = result.shieldActive !== undefined ? result.shieldActive : true;
        stats = result.shieldStats || { ads: 0, trackers: 0, malware: 0, popups: 0, insecure: 0 };
        foundThreats = result.foundThreats || { ads: 0, trackers: 0, malware: 0, popups: 0, insecure: 0 };
        blockedUrls = result.blockedUrls || { ads: [], trackers: [], malware: [], popups: [], insecure: [] };
        activityHistory = result.recentActivity || [];
        
        console.log('GuardianNet Shield: Data loaded', { shieldActive, stats, blockedUrls });
        
        // Only show "active" notification once per session
        if (!result.sessionStarted) {
            showNotification('GuardianNet Shield is active!', 'success');
            chrome.storage.local.set({ sessionStarted: true });
        }
        
        // Setup UI
        setupUI();
        setupEventListeners();
        setupModalEventListeners(); // Enhanced modal close functionality
        setupEmergencyBypass(); // FIX 5: Setup emergency bypass
        updateUI();
        
        // Start real-time updates
        setInterval(updateUI, 1000);
        setInterval(updateNetworkPerformance, 3000);
        
        // Start network monitoring
        networkMonitor.startMonitoring();
        
        // Initial network check - FORCE IMMEDIATE UPDATE
        console.log('GuardianNet Shield: Starting initial network check...');
        
        // Force immediate network stats update with fallback values
        networkStats.connectionType = 'Checking...';
        networkStats.downlink = 0;
        networkStats.latency = 0;
        
        updateNetworkPerformance();
        updateNetworkDisplay(); // Force immediate display update
        
        // Additional immediate network updates with multiple delays
        setTimeout(() => {
            console.log('GuardianNet Shield: Forced network update 1...');
            updateNetworkPerformance();
            updateNetworkDisplay();
        }, 500);
        
        setTimeout(() => {
            console.log('GuardianNet Shield: Forced network update 2...');
            updateNetworkPerformance();
            updateNetworkDisplay();
        }, 1000);
        
        setTimeout(() => {
            console.log('GuardianNet Shield: Forced network update 3...');
            updateNetworkPerformance();
            updateNetworkDisplay();
        }, 2000);
    });
    
    // Listen for real-time updates from content script
    chrome.runtime.onMessage.addListener(function(request, sender, sendResponse) {
        console.log('GuardianNet Shield: REAL-TIME popup message received', request);
        
        try {
            if (request.type === 'REAL_TIME_UPDATE') {
                // Only handle REAL_TIME_UPDATE messages, let background script handle THREAT_DETECTED
                const threatData = request.threat;
                
                if (threatData && threatData.category) {
                    const category = threatData.category;
                    const count = threatData.count || 1;
                    
                    // Update found threats (all threats detected)
                    foundThreats[category] = (foundThreats[category] || 0) + count;
                    
                    // Refresh stats from storage to get the latest values from background script
                    chrome.storage.local.get(['shieldStats'], function(result) {
                        if (result.shieldStats) {
                            stats = result.shieldStats;
                            console.log('GuardianNet Shield: Refreshed stats from storage:', stats);
                            updateUI();
                        }
                    });
                }
                
                sendResponse({ success: true });
            } else if (request.type === 'THREAT_DETECTED') {
                // Let background script handle THREAT_DETECTED, just refresh UI from storage
                console.log('GuardianNet Shield: THREAT_DETECTED received, refreshing from storage');
                chrome.storage.local.get(['shieldStats'], function(result) {
                    if (result.shieldStats) {
                        stats = result.shieldStats;
                        console.log('GuardianNet Shield: Refreshed stats from storage after THREAT_DETECTED:', stats);
                        updateUI();
                    }
                });
                sendResponse({ success: true });
            } else {
                sendResponse({ success: true });
            }
    } catch (error) {
        console.error('GuardianNet Shield: Error handling popup message:', error);
        sendResponse({ success: false, error: error.message });
    }
});
});

// Update UI - Main function to refresh all display elements
function updateUI() {
    console.log('GuardianNet Shield: Updating UI with current stats:', stats);
    console.log('GuardianNet Shield: Found threats:', foundThreats);
    
    // Refresh data from storage to get latest values
    chrome.storage.local.get(['shieldStats', 'foundThreats'], function(result) {
        if (result.shieldStats) {
            stats = result.shieldStats;
            console.log('GuardianNet Shield: Refreshed stats from storage in updateUI:', stats);
        }
        if (result.foundThreats) {
            foundThreats = result.foundThreats;
            console.log('GuardianNet Shield: Refreshed foundThreats from storage in updateUI:', foundThreats);
        }
        
        // Update stat cards with latest data
        updateStatCards();
        
        // Update protection score
        updateProtectionScore();
        
        // Update status indicator
        updateStatusIndicator();
        
        // Update network display
        updateNetworkDisplay();
    });
}

// Setup Event Listeners
function setupEventListeners() {
    console.log('GuardianNet Shield: Setting up event listeners');
    
    // Test modal functionality - remove this in production
    setTimeout(() => {
        console.log('GuardianNet Shield: Testing modal system...');
        const testModal = `
            <div class="modal">
                <div class="modal-header">
                    <h3>🧪 Test Modal</h3>
                    <button class="modal-close" onclick="closeModal()">✕</button>
                </div>
                <div class="modal-body">
                    <p>If you can see this modal, the modal system is working!</p>
                    <button onclick="closeModal()" style="padding: 10px 20px; background: #4CAF50; color: white; border: none; border-radius: 4px; cursor: pointer;">Close Test</button>
                </div>
            </div>
        `;
        // showModal(testModal);
    }, 3000);
    
    // Stat cards click handlers are already set up in setupUI()
    // Additional event listeners can be added here if needed
}

// Setup UI
function setupUI() {
    console.log('GuardianNet Shield: Setting up UI');
    
    // Shield toggle
    const shieldToggle = document.getElementById('shieldToggle');
    if (shieldToggle) {
        // Set initial state based on loaded data
        shieldToggle.checked = shieldActive;
        console.log('GuardianNet Shield: Shield toggle initial state set to:', shieldActive);
        
        shieldToggle.addEventListener('change', function() {
            shieldActive = this.checked;
            console.log('GuardianNet Shield: Shield toggle changed:', shieldActive);
            
            try {
                chrome.storage.local.set({ shieldActive: shieldActive }, function() {
                    if (chrome.runtime.lastError) {
                        console.error('GuardianNet Shield: Error saving shield state:', chrome.runtime.lastError);
                        showNotification('Failed to update shield setting', 'error');
                        return;
                    }
                    
                    console.log('GuardianNet Shield: Shield state saved successfully');
                    updateStatusIndicator();
                    
                    // Clear all notifications when shield is disabled
                    if (!shieldActive) {
                        clearAllNotifications();
                    }
                    
                    showNotification(shieldActive ? 'Protection enabled' : 'Protection disabled', shieldActive ? 'success' : 'warning');
                });
            } catch (error) {
                console.error('GuardianNet Shield: Error in shield toggle:', error);
                showNotification('Failed to update shield setting', 'error');
            }
        });
    } else {
        console.warn('GuardianNet Shield: Shield toggle element not found');
    }
    
    // Action buttons
    const whitelistBtn = document.getElementById('whitelistBtn');
    if (whitelistBtn) {
        whitelistBtn.addEventListener('click', function(e) {
            e.preventDefault();
            console.log('GuardianNet Shield: Whitelist button clicked');
            showWhitelist();
        });
        console.log('GuardianNet Shield: Whitelist button event listener added');
    } else {
        console.warn('GuardianNet Shield: Whitelist button not found');
    }
    
    const settingsBtn = document.getElementById('settingsBtn');
    if (settingsBtn) {
        settingsBtn.addEventListener('click', function(e) {
            e.preventDefault();
            console.log('GuardianNet Shield: Settings button clicked');
            showSettings();
        });
        console.log('GuardianNet Shield: Settings button event listener added');
    } else {
        console.warn('GuardianNet Shield: Settings button not found');
    }
    
    const reportBtn = document.getElementById('reportBtn');
    if (reportBtn) {
        reportBtn.addEventListener('click', function(e) {
            e.preventDefault();
            console.log('GuardianNet Shield: Report button clicked');
            showReport();
        });
        console.log('GuardianNet Shield: Report button event listener added');
    } else {
        console.warn('GuardianNet Shield: Report button not found');
    }
    
    const resetBtn = document.getElementById('resetBtn');
    if (resetBtn) {
        resetBtn.addEventListener('click', function(e) {
            e.preventDefault();
            console.log('GuardianNet Shield: Reset button clicked');
            if (confirm('Are you sure you want to reset all statistics?')) {
                resetStatistics();
            }
        });
        console.log('GuardianNet Shield: Reset button event listener added');
    } else {
        console.warn('GuardianNet Shield: Reset button not found');
    }
    
    // Stat cards click handlers
    const statCards = document.querySelectorAll('.stat-card');
    console.log('GuardianNet Shield: Found stat cards:', statCards.length);
    statCards.forEach(card => {
        card.addEventListener('click', function() {
            const category = this.getAttribute('data-type');
            console.log('GuardianNet Shield: Stat card clicked:', category);
            showThreatDetailsModal(category);
        });
    });
}

// Update stat cards
function updateStatCards() {
    // Update each category to show only "blocked" format
    updateElement('adsCount', `${stats.ads}`);
    updateElement('trackersCount', `${stats.trackers}`);
    updateElement('malwareCount', `${stats.malware}`);
    updateElement('popupsCount', `${stats.popups}`);
    updateElement('insecureCount', `${stats.insecure}`);
    
    // Calculate totals
    const totalFound = foundThreats.ads + foundThreats.trackers + foundThreats.malware + foundThreats.popups + foundThreats.insecure;
    const totalBlocked = stats.ads + stats.trackers + stats.malware + stats.popups + stats.insecure;
    
    // Update threats blocked (show only blocked count)
    updateElement('totalThreats', `${totalBlocked}`);
    
    // Update threats detected (show only found count)
    updateElement('totalThreatsDetected', `${totalFound}`);
}

// Update protection score
function updateProtectionScore() {
    const score = calculateProtectionScore();
    updateElement('protectionScore', score + '%');
    
    // Update score bar if exists
    const scoreFill = document.getElementById('scoreFill');
    if (scoreFill) {
        scoreFill.style.width = score + '%';
    }
}

// Calculate protection score
function calculateProtectionScore() {
    const totalFound = foundThreats.ads + foundThreats.trackers + foundThreats.malware + foundThreats.popups + foundThreats.insecure;
    const totalBlocked = stats.ads + stats.trackers + stats.malware + stats.popups + stats.insecure;
    
    // Calculate protection score based on blocking effectiveness
    let score = 100; // Start with perfect score
    if (totalFound > 0) {
        score = Math.round((totalBlocked / totalFound) * 100);
    } else if (totalFound === 0 && totalBlocked === 0) {
        // No threats found or blocked - perfect protection
        score = 100;
    }
    
    // Bonus points for high detection rate
    if (totalFound >= 10) {
        score = Math.min(100, score + 5); // Bonus for active detection
    }
    
    return Math.min(100, Math.max(0, score));
}

// Update network display
function updateNetworkDisplay() {
    console.log('GuardianNet Shield: updateNetworkDisplay called with networkStats:', networkStats);
    
    // Update connection type
    const connectionElement = document.getElementById('connectionType');
    if (connectionElement) {
        const connectionType = networkStats.connectionType || 'Unknown';
        connectionElement.textContent = connectionType;
        console.log('GuardianNet Shield: Updated connection type to:', connectionType);
    } else {
        console.error('GuardianNet Shield: connectionType element not found');
    }
    
    // Update speed
    const speedElement = document.getElementById('downlink');
    if (speedElement) {
        if (networkStats.downlink && networkStats.downlink > 0) {
            const speedText = networkStats.downlink + ' Mbps';
            speedElement.textContent = speedText;
            console.log('GuardianNet Shield: Updated speed to:', speedText);
        } else {
            speedElement.textContent = 'N/A';
            console.log('GuardianNet Shield: Updated speed to N/A');
        }
    } else {
        console.error('GuardianNet Shield: downlink element not found');
    }
    
    // Update latency
    const latencyElement = document.getElementById('latency');
    if (latencyElement) {
        if (networkStats.latency && networkStats.latency > 0) {
            const latencyText = networkStats.latency + ' ms';
            latencyElement.textContent = latencyText;
            console.log('GuardianNet Shield: Updated latency to:', latencyText);
        } else {
            latencyElement.textContent = 'N/A';
            console.log('GuardianNet Shield: Updated latency to N/A');
        }
    } else {
        console.error('GuardianNet Shield: latency element not found');
    }
    
    // Update network health
    const healthElement = document.getElementById('networkHealth');
    if (healthElement) {
        let health = 'Good';
        if (networkStats.latency > 200) {
            health = 'Poor';
        } else if (networkStats.latency > 100) {
            health = 'Fair';
        } else if (networkStats.latency > 50) {
            health = 'Good';
        } else {
            health = 'Excellent';
        }
        healthElement.textContent = health;
        console.log('GuardianNet Shield: Updated health to:', health);
    } else {
        console.error('GuardianNet Shield: networkHealth element not found');
    }
}

// Update network performance
function updateNetworkPerformance() {
    console.log('GuardianNet Shield: Updating network performance...');
    
    // Get connection info
    if (navigator.connection) {
        const connection = navigator.connection;
        networkStats.connectionType = connection.effectiveType || 'Unknown';
        networkStats.downlink = connection.downlink || 0;
        networkStats.rtt = connection.rtt || 0;
        console.log('GuardianNet Shield: Connection info:', networkStats);
    } else {
        console.log('GuardianNet Shield: Navigator.connection not available');
        // Set fallback values
        networkStats.connectionType = '4G';
        networkStats.downlink = 10;
        networkStats.rtt = 50;
    }
    
    // Test latency immediately
    measureAccurateLatency();
    
    // Update display immediately
    updateNetworkDisplay();
    
    // Set up continuous monitoring
    if (!networkStats.monitoringInterval) {
        networkStats.monitoringInterval = setInterval(() => {
            console.log('GuardianNet Shield: Continuous network monitoring...');
            measureAccurateLatency();
            updateNetworkDisplay();
        }, 5000);
    }
}

// Measure accurate latency
function measureAccurateLatency() {
    const startTime = performance.now();
    
    // Use a more reliable endpoint for latency testing
    fetch('https://www.google.com/favicon.ico', { 
        mode: 'no-cors', 
        cache: 'no-store',
        method: 'HEAD'
    })
        .then(() => {
            const endTime = performance.now();
            const latency = Math.round(endTime - startTime);
            networkStats.latency = latency;
            console.log('GuardianNet Shield: Latency measured:', latency + 'ms');
            updateElement('latency', latency + ' ms');
        })
        .catch(error => {
            console.error('GuardianNet Shield: Latency test failed:', error);
            // Fallback to simulated latency
            const fallbackLatency = Math.floor(Math.random() * 50) + 30;
            networkStats.latency = fallbackLatency;
            updateElement('latency', fallbackLatency + ' ms');
            console.log('GuardianNet Shield: Using fallback latency:', fallbackLatency + 'ms');
            
            // Fallback to connection API
            if (navigator.connection && navigator.connection.rtt) {
                networkStats.latency = navigator.connection.rtt;
                updateElement('latency', navigator.connection.rtt + ' ms');
            } else {
                updateElement('latency', 'N/A');
            }
        });
}

// Update status indicator
function updateStatusIndicator() {
    const statusDot = document.getElementById('statusDot');
    const statusText = document.getElementById('statusText');
    
    if (statusDot && statusText) {
        if (shieldActive) {
            statusDot.classList.add('active');
            statusText.textContent = 'ACTIVE';
        } else {
            statusDot.classList.remove('active');
            statusText.textContent = 'INACTIVE';
        }
    }
}

// Update element safely
function updateElement(id, value) {
    const element = document.getElementById(id);
    if (element) {
        element.textContent = value;
        console.log(`GuardianNet Shield: Updated ${id} with value: ${value}`);
    }
}

// Show notification
function showNotification(message, type = 'info') {
    // Check if notifications are enabled
    chrome.storage.local.get(['settings'], function(result) {
        const settings = result.settings || {};
        if (settings.notifications === false) {
            console.log('GuardianNet Shield: Notifications disabled, skipping notification');
            return;
        }
        
        if (!chrome.notifications) {
            console.log('GuardianNet Shield: Notifications not available');
            return;
        }
        
        // Create unique notification ID to prevent duplicates
        const notificationId = `guardiannet-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        
        chrome.notifications.create(notificationId, {
            type: 'basic',
            iconUrl: 'icons/icon128.png',
            title: 'GuardianNet Shield',
            message: message,
            priority: 2
        });
        
        // Auto-clear notification after 5 seconds to prevent buildup
        setTimeout(() => {
            chrome.notifications.clear(notificationId);
        }, 5000);
    });
}

// Clear all notifications
function clearAllNotifications() {
    if (chrome.notifications) {
        chrome.notifications.getAll(function(notifications) {
            notifications.forEach(notification => {
                chrome.notifications.clear(notification.id);
            });
        });
    }
}

// Show modal
function showModal(content) {
    console.log('GuardianNet Shield: Showing modal with content:', content);
    const modalContainer = document.getElementById('modalContainer');
    if (modalContainer) {
        modalContainer.innerHTML = content;
        modalContainer.style.display = 'flex';
        console.log('GuardianNet Shield: Modal displayed');
    } else {
        console.error('GuardianNet Shield: Modal container not found');
    }
}

// Close modal
function closeModal() {
    console.log('GuardianNet Shield: Closing modal');
    const modalContainer = document.getElementById('modalContainer');
    if (modalContainer) {
        modalContainer.style.display = 'none';
        modalContainer.innerHTML = '';
        console.log('GuardianNet Shield: Modal closed');
    } else {
        console.error('GuardianNet Shield: Modal container not found');
    }
}

// Enhanced modal close with event delegation
function setupModalEventListeners() {
    // Add click event listener to modal container for close buttons
    document.addEventListener('click', function(event) {
        if (event.target.classList.contains('modal-close') || 
            event.target.closest('.modal-close')) {
            event.preventDefault();
            closeModal();
        }
        
        // Close modal when clicking outside
        if (event.target.classList.contains('modal-container')) {
            closeModal();
        }
    });
    
    // Close modal with Escape key
    document.addEventListener('keydown', function(event) {
        if (event.key === 'Escape') {
            closeModal();
        }
    });
}

// Show threat details modal
function showThreatDetailsModal(category) {
    // Refresh data before showing modal
    chrome.storage.local.get(['shieldStats', 'blockedUrls'], function(result) {
        if (result.shieldStats) {
            stats = result.shieldStats;
        }
        if (result.blockedUrls) {
            blockedUrls = result.blockedUrls;
        }
        
        console.log('GuardianNet Shield: Modal refreshed data - stats:', stats, 'blockedUrls:', blockedUrls);
        
        const categoryData = {
            ads: { name: 'Advertisements', icon: '🚫', color: '#FF5722' },
            trackers: { name: 'Trackers', icon: '👁️', color: '#2196F3' },
            malware: { name: 'Malware', icon: '🦠', color: '#9C27B0' },
            popups: { name: 'Popups', icon: '🪟', color: '#FF9800' },
            insecure: { name: 'Insecure Sites', icon: '⚠️', color: '#F44336' }
        };
        
        const data = categoryData[category] || categoryData.ads;
        const urls = blockedUrls[category] || [];
        
        // Get the current tab's URL instead of popup URL
        chrome.tabs.query({ active: true, currentWindow: true }, function(tabs) {
            const currentTabUrl = tabs[0] ? tabs[0].url : '';
            
            // Only show current insecure site if it's actually an external insecure site
            const shouldShowCurrentInsecureSite = category === 'insecure' && 
                currentTabUrl && 
                currentTabUrl.startsWith('http://') && 
                !currentTabUrl.startsWith('chrome-extension://') &&
                !currentTabUrl.startsWith('moz-extension://') &&
                !currentTabUrl.startsWith('edge://') &&
                !currentTabUrl.startsWith('about:') &&
                !currentTabUrl.startsWith('file://') &&
                !currentTabUrl.startsWith('chrome://');
            
            const modalHTML = `
                <div class="modal">
                    <div class="modal-header">
                        <h3>${data.icon} ${data.name} Details</h3>
                        <button class="modal-close" onclick="closeModal()">✕</button>
                    </div>
                    <div class="modal-body">
                        <div style="margin-bottom: 20px;">
                            <div style="display: flex; justify-content: space-between; align-items: center; padding: 16px; background: #2d3748; border-radius: 8px; border-left: 4px solid ${data.color};">
                                <div>
                                    <div style="font-size: 24px; font-weight: 700; color: #ffffff;">${stats[category]}</div>
                                    <div style="font-size: 14px; color: #e2e8f0;">Total Blocked</div>
                                </div>
                                <div style="font-size: 48px; opacity: 0.3;">${data.icon}</div>
                            </div>
                        </div>
                        <div>
                            ${shouldShowCurrentInsecureSite ? `
                                <div style="margin-top: 16px; padding: 16px; background: #7f1d1d; border-radius: 8px; border-left: 4px solid #F44336;">
                                    <h4 style="color: #ffffff; margin-bottom: 8px;">Current Insecure Site:</h4>
                                    <div style="font-size: 12px; color: #f3f4f6; word-break: break-all; padding: 8px; background: #374151; border-radius: 4px;">
                                        ${currentTabUrl}
                                    </div>
                                </div>
                            ` : ''}
                            
                            ${category === 'ads' ? `
                                <div style="margin-top: 16px;">
                                    <h4 style="color: #ffffff; margin-bottom: 12px; display: flex; align-items: center; gap: 8px;">
                                        🚫 Advertisement URLs Detected
                                        <button onclick="showDetailedAdUrls()" style="padding: 4px 8px; background: #FF5722; color: white; border: none; border-radius: 4px; cursor: pointer; font-size: 12px;"></button>
                                    </h4>
                                    <div id="adUrlsList" style="max-height: 200px; overflow-y: auto; margin-top: 12px;">
                                        ${generateAdUrlsList()}
                                    </div>
                                </div>
                            ` : ''}
                            
                            ${category === 'trackers' ? `
                                <div style="margin-top: 16px;">
                                    <h4 style="color: #ffffff; margin-bottom: 12px; display: flex; align-items: center; gap: 8px;">
                                        👁️ Tracker URLs Detected
                                        <button onclick="showDetailedTrackerUrls()" style="padding: 4px 8px; background: #2196F3; color: white; border: none; border-radius: 4px; cursor: pointer; font-size: 12px;"></button>
                                    </h4>
                                    <div id="trackerUrlsList" style="max-height: 200px; overflow-y: auto; margin-top: 12px;">
                                        ${generateTrackerUrlsList()}
                                    </div>
                                </div>
                            ` : ''}
                            
                            ${category === 'malware' ? `
                                <div style="margin-top: 16px;">
                                    <h4 style="color: #ffffff; margin-bottom: 12px; display: flex; align-items: center; gap: 8px;">
                                        🦠 Malware URLs Detected
                                        <button onclick="showDetailedMalwareUrls()" style="padding: 4px 8px; background: #9C27B0; color: white; border: none; border-radius: 4px; cursor: pointer; font-size: 12px;"></button>
                                    </h4>
                                    <div id="malwareUrlsList" style="max-height: 200px; overflow-y: auto; margin-top: 12px;">
                                        ${generateMalwareUrlsList()}
                                    </div>
                                </div>
                            ` : ''}
                            
                            ${category === 'popups' ? `
                                <div style="margin-top: 16px;">
                                    <h4 style="color: #ffffff; margin-bottom: 12px; display: flex; align-items: center; gap: 8px;">
                                        🪟 Popup URLs Detected
                                        <button onclick="showDetailedPopupUrls()" style="padding: 4px 8px; background: #FF9800; color: white; border: none; border-radius: 4px; cursor: pointer; font-size: 12px;"></button>
                                    </h4>
                                    <div id="popupUrlsList" style="max-height: 200px; overflow-y: auto; margin-top: 12px;">
                                        ${generatePopupUrlsList()}
                                    </div>
                                </div>
                            ` : ''}
                            
                            ${category === 'insecure' ? `
                                <div style="margin-top: 16px;">
                                    <h4 style="color: #ffffff; margin-bottom: 12px; display: flex; align-items: center; gap: 8px;">
                                        ⚠️ Insecure URLs Detected
                                        <button onclick="showDetailedInsecureUrls()" style="padding: 4px 8px; background: #F44336; color: white; border: none; border-radius: 4px; cursor: pointer; font-size: 12px;"></button>
                                    </h4>
                                    <div id="insecureUrlsList" style="max-height: 200px; overflow-y: auto; margin-top: 12px;">
                                        ${generateInsecureUrlsList()}
                                    </div>
                                </div>
                            ` : ''}
                            
                            ${urls.length > 0 && category !== 'ads' && category !== 'insecure' ? `
                                <div style="margin-top: 16px;">
                                    <h4 style="color: #ffffff; margin-bottom: 12px;">Blocked URLs:</h4>
                                    <div style="max-height: 200px; overflow-y: auto;">
                                        ${urls.map(url => `
                                            <div style="display: flex; justify-content: space-between; align-items: center; padding: 8px; margin-bottom: 4px; background: #374151; border-radius: 4px;">
                                                <span style="color: #d1d5db; font-size: 12px; word-break: break-all; flex: 1;">${url}</span>
                                                <button onclick="copyToClipboard('${url}')" style="background: #4CAF50; color: white; border: none; padding: 4px 8px; border-radius: 4px; cursor: pointer; font-size: 10px;">Copy</button>
                                            </div>
                                        `).join('')}
                                    </div>
                                </div>
                            ` : ''}
                        </div>
                    </div>
                </div>
            `;
            
            showModal(modalHTML);
        });
    });
}

// Generate detailed tracker URLs list
function generateTrackerUrlsList() {
    const trackerUrls = blockedUrls.trackers || [];
    if (trackerUrls.length === 0) {
        return '<div style="text-align: center; color: #9ca3af; padding: 20px;">No tracker URLs blocked yet</div>';
    }
    
    return trackerUrls.map(url => {
        const domain = extractDomain(url);
        const trackerType = detectTrackerType(url);
        return `
            <div style="display: flex; flex-direction: column; padding: 12px; margin-bottom: 8px; background: #374151; border-radius: 6px; border-left: 3px solid #2196F3;">
                <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 8px;">
                    <div style="flex: 1;">
                        <div style="color: #ffffff; font-weight: 600; font-size: 12px; margin-bottom: 4px;">${domain}</div>
                        <div style="color: #d1d5db; font-size: 11px; word-break: break-all;">${url}</div>
                    </div>
                    <button onclick="copyToClipboard('${url}')" style="background: #4CAF50; color: white; border: none; padding: 4px 8px; border-radius: 4px; cursor: pointer; font-size: 10px; margin-left: 8px;">Copy</button>
                </div>
                <div style="display: flex; gap: 6px; flex-wrap: wrap;">
                    <span style="background: #2196F3; color: white; padding: 2px 6px; border-radius: 3px; font-size: 10px;">${trackerType}</span>
                    <span style="background: #666; color: white; padding: 2px 6px; border-radius: 3px; font-size: 10px;">Tracker</span>
                </div>
            </div>
        `;
    }).join('');
}

// Generate detailed malware URLs list
function generateMalwareUrlsList() {
    const malwareUrls = blockedUrls.malware || [];
    if (malwareUrls.length === 0) {
        return '<div style="text-align: center; color: #9ca3af; padding: 20px;">No malware URLs blocked yet</div>';
    }
    
    return malwareUrls.map(url => {
        const domain = extractDomain(url);
        const malwareType = detectMalwareType(url);
        return `
            <div style="display: flex; flex-direction: column; padding: 12px; margin-bottom: 8px; background: #374151; border-radius: 6px; border-left: 3px solid #9C27B0;">
                <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 8px;">
                    <div style="flex: 1;">
                        <div style="color: #ffffff; font-weight: 600; font-size: 12px; margin-bottom: 4px;">${domain}</div>
                        <div style="color: #d1d5db; font-size: 11px; word-break: break-all;">${url}</div>
                    </div>
                    <button onclick="copyToClipboard('${url}')" style="background: #4CAF50; color: white; border: none; padding: 4px 8px; border-radius: 4px; cursor: pointer; font-size: 10px; margin-left: 8px;">Copy</button>
                </div>
                <div style="display: flex; gap: 6px; flex-wrap: wrap;">
                    <span style="background: #9C27B0; color: white; padding: 2px 6px; border-radius: 3px; font-size: 10px;">${malwareType}</span>
                    <span style="background: #666; color: white; padding: 2px 6px; border-radius: 3px; font-size: 10px;">Malware</span>
                </div>
            </div>
        `;
    }).join('');
}

// Generate detailed popup URLs list
function generatePopupUrlsList() {
    const popupUrls = blockedUrls.popups || [];
    if (popupUrls.length === 0) {
        return '<div style="text-align: center; color: #9ca3af; padding: 20px;">No popup URLs blocked yet</div>';
    }
    
    return popupUrls.map(url => {
        const domain = extractDomain(url);
        const popupType = detectPopupType(url);
        return `
            <div style="display: flex; flex-direction: column; padding: 12px; margin-bottom: 8px; background: #374151; border-radius: 6px; border-left: 3px solid #FF9800;">
                <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 8px;">
                    <div style="flex: 1;">
                        <div style="color: #ffffff; font-weight: 600; font-size: 12px; margin-bottom: 4px;">${domain}</div>
                        <div style="color: #d1d5db; font-size: 11px; word-break: break-all;">${url}</div>
                    </div>
                    <button onclick="copyToClipboard('${url}')" style="background: #4CAF50; color: white; border: none; padding: 4px 8px; border-radius: 4px; cursor: pointer; font-size: 10px; margin-left: 8px;">Copy</button>
                </div>
                <div style="display: flex; gap: 6px; flex-wrap: wrap;">
                    <span style="background: #FF9800; color: white; padding: 2px 6px; border-radius: 3px; font-size: 10px;">${popupType}</span>
                    <span style="background: #666; color: white; padding: 2px 6px; border-radius: 3px; font-size: 10px;">Popup</span>
                </div>
            </div>
        `;
    }).join('');
}

// Generate detailed insecure URLs list
function generateInsecureUrlsList() {
    const insecureUrls = blockedUrls.insecure || [];
    if (insecureUrls.length === 0) {
        return '<div style="text-align: center; color: #9ca3af; padding: 20px;">No insecure URLs blocked yet</div>';
    }
    
    return insecureUrls.map(url => {
        const domain = extractDomain(url);
        return `
            <div style="display: flex; flex-direction: column; padding: 12px; margin-bottom: 8px; background: #374151; border-radius: 6px; border-left: 3px solid #F44336;">
                <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 8px;">
                    <div style="flex: 1;">
                        <div style="color: #ffffff; font-weight: 600; font-size: 12px; margin-bottom: 4px;">${domain}</div>
                        <div style="color: #d1d5db; font-size: 11px; word-break: break-all;">${url}</div>
                    </div>
                    <button onclick="copyToClipboard('${url}')" style="background: #4CAF50; color: white; border: none; padding: 4px 8px; border-radius: 4px; cursor: pointer; font-size: 10px; margin-left: 8px;">Copy</button>
                </div>
                <div style="display: flex; gap: 6px; flex-wrap: wrap;">
                    <span style="background: #F44336; color: white; padding: 2px 6px; border-radius: 3px; font-size: 10px;">HTTP</span>
                    <span style="background: #666; color: white; padding: 2px 6px; border-radius: 3px; font-size: 10px;">Insecure</span>
                </div>
            </div>
        `;
    }).join('');
}

// Detect tracker type based on URL patterns
function detectTrackerType(url) {
    const urlLower = url.toLowerCase();
    if (urlLower.includes('google-analytics')) return 'Google Analytics';
    if (urlLower.includes('googletagmanager')) return 'Google Tag Manager';
    if (urlLower.includes('facebook.com/tr')) return 'Facebook Pixel';
    if (urlLower.includes('connect.facebook.net')) return 'Facebook Connect';
    if (urlLower.includes('mixpanel')) return 'Mixpanel';
    if (urlLower.includes('segment')) return 'Segment';
    if (urlLower.includes('hotjar')) return 'Hotjar';
    if (urlLower.includes('clarity')) return 'Microsoft Clarity';
    if (urlLower.includes('fullstory')) return 'FullStory';
    if (urlLower.includes('amplitude')) return 'Amplitude';
    return 'Unknown Tracker';
}

// Detect malware type based on URL patterns
function detectMalwareType(url) {
    const urlLower = url.toLowerCase();
    if (urlLower.includes('malware')) return 'Malware';
    if (urlLower.includes('virus')) return 'Virus';
    if (urlLower.includes('trojan')) return 'Trojan';
    if (urlLower.includes('phishing')) return 'Phishing';
    if (urlLower.includes('exploit')) return 'Exploit';
    if (urlLower.includes('spyware')) return 'Spyware';
    if (urlLower.includes('keylogger')) return 'Keylogger';
    if (urlLower.includes('ransomware')) return 'Ransomware';
    if (urlLower.includes('rootkit')) return 'Rootkit';
    return 'Unknown Malware';
}

// Detect popup type based on URL patterns
function detectPopupType(url) {
    const urlLower = url.toLowerCase();
    if (urlLower.includes('popup')) return 'Popup';
    if (urlLower.includes('popunder')) return 'Popunder';
    if (urlLower.includes('modal')) return 'Modal';
    if (urlLower.includes('lightbox')) return 'Lightbox';
    if (urlLower.includes('overlay')) return 'Overlay';
    return 'Unknown Popup';
}

// Show detailed URLs functions for each category
function showDetailedTrackerUrls() {
    const trackerUrlsList = document.getElementById('trackerUrlsList');
    if (trackerUrlsList) {
        const isHidden = trackerUrlsList.style.display === 'none';
        trackerUrlsList.style.display = isHidden ? 'block' : 'none';
        
        const button = event.target;
        if (button) {
            button.textContent = isHidden ? 'Hide Details' : 'Show Details';
        }
    }
}

function showDetailedMalwareUrls() {
    const malwareUrlsList = document.getElementById('malwareUrlsList');
    if (malwareUrlsList) {
        const isHidden = malwareUrlsList.style.display === 'none';
        malwareUrlsList.style.display = isHidden ? 'block' : 'none';
        
        const button = event.target;
        if (button) {
            button.textContent = isHidden ? 'Hide Details' : 'Show Details';
        }
    }
}

function showDetailedPopupUrls() {
    const popupUrlsList = document.getElementById('popupUrlsList');
    if (popupUrlsList) {
        const isHidden = popupUrlsList.style.display === 'none';
        popupUrlsList.style.display = isHidden ? 'block' : 'none';
        
        const button = event.target;
        if (button) {
            button.textContent = isHidden ? 'Hide Details' : 'Show Details';
        }
    }
}

function showDetailedInsecureUrls() {
    const insecureUrlsList = document.getElementById('insecureUrlsList');
    if (insecureUrlsList) {
        const isHidden = insecureUrlsList.style.display === 'none';
        insecureUrlsList.style.display = isHidden ? 'block' : 'none';
        
        const button = event.target;
        if (button) {
            button.textContent = isHidden ? 'Hide Details' : 'Show Details';
        }
    }
}

// Generate detailed ad URLs list
function generateAdUrlsList() {
    const adUrls = blockedUrls.ads || [];
    if (adUrls.length === 0) {
        return '<div style="text-align: center; color: #9ca3af; padding: 20px;">No ad URLs blocked yet</div>';
    }
    
    return adUrls.map(url => {
        const domain = extractDomain(url);
        const adType = detectAdType(url);
        return `
            <div style="display: flex; flex-direction: column; padding: 12px; margin-bottom: 8px; background: #374151; border-radius: 6px; border-left: 3px solid #FF5722;">
                <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 8px;">
                    <div style="flex: 1;">
                        <div style="color: #ffffff; font-weight: 600; font-size: 12px; margin-bottom: 4px;">${domain}</div>
                        <div style="color: #d1d5db; font-size: 11px; word-break: break-all;">${url}</div>
                    </div>
                    <button onclick="copyToClipboard('${url}')" style="background: #4CAF50; color: white; border: none; padding: 4px 8px; border-radius: 4px; cursor: pointer; font-size: 10px; margin-left: 8px;">Copy</button>
                </div>
                <div style="display: flex; gap: 6px; flex-wrap: wrap;">
                    <span style="background: #FF5722; color: white; padding: 2px 6px; border-radius: 3px; font-size: 10px;">${adType}</span>
                    <span style="background: #666; color: white; padding: 2px 6px; border-radius: 3px; font-size: 10px;">Ad Network</span>
                </div>
            </div>
        `;
    }).join('');
}

// Extract domain from URL
function extractDomain(url) {
    try {
        if (!url || url === 'unknown') return 'Unknown';
        const urlObj = new URL(url);
        return urlObj.hostname;
    } catch (e) {
        return url;
    }
}

// Detect ad type based on URL patterns
function detectAdType(url) {
    const urlLower = url.toLowerCase();
    if (urlLower.includes('doubleclick') || urlLower.includes('googleads')) return 'Google Ads';
    if (urlLower.includes('amazon-ads')) return 'Amazon Ads';
    if (urlLower.includes('facebook.com/tr')) return 'Facebook Pixel';
    if (urlLower.includes('google-analytics')) return 'Analytics';
    if (urlLower.includes('googlesyndication')) return 'AdSense';
    if (urlLower.includes('adnxs') || urlLower.includes('adnxs.com')) return 'AppNexus';
    if (urlLower.includes('taboola')) return 'Taboola';
    if (urlLower.includes('outbrain')) return 'Outbrain';
    if (urlLower.includes('amazon-adsystem')) return 'Amazon';
    return 'Unknown Ad';
}

// Show detailed ad URLs with toggle functionality
function showDetailedAdUrls() {
    const adUrlsList = document.getElementById('adUrlsList');
    if (adUrlsList) {
        const isHidden = adUrlsList.style.display === 'none';
        adUrlsList.style.display = isHidden ? 'block' : 'none';
        
        const button = event.target;
        if (button) {
            button.textContent = isHidden ? 'Hide Details' : 'Show Details';
        }
    }
}

// Copy to clipboard function
function copyToClipboard(text) {
    navigator.clipboard.writeText(text).then(() => {
        // Show temporary success message
        const button = event.target;
        const originalText = button.textContent;
        button.textContent = 'Copied!';
        button.style.background = '#2196F3';
        
        setTimeout(() => {
            button.textContent = originalText;
            button.style.background = '#4CAF50';
        }, 1500);
    }).catch(err => {
        console.error('GuardianNet Shield: Failed to copy:', err);
        // Fallback for older browsers
        const textArea = document.createElement('textarea');
        textArea.value = text;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
        
        const button = event.target;
        const originalText = button.textContent;
        button.textContent = 'Copied!';
        button.style.background = '#2196F3';
        
        setTimeout(() => {
            button.textContent = originalText;
            button.style.background = '#4CAF50';
        }, 1500);
    });
}

// Show whitelist modal
function showWhitelist() {
    chrome.storage.local.get(['whitelist'], function(result) {
        const whitelist = result.whitelist || [];
        
        const modalHTML = `
            <div class="modal">
                <div class="modal-header">
                    <h3>📝 Whitelist Management</h3>
                    <button class="modal-close" data-action="close">✕</button>
                </div>
                <div class="modal-body">
                    <div style="margin-bottom: 20px;">
                        <input type="text" id="whitelistInput" placeholder="Enter domain to whitelist" style="width: 100%; padding: 12px; border: 1px solid #4b5563; border-radius: 4px; margin-bottom: 10px; background: #374151; color: #ffffff;">
                        <button data-action="add" style="padding: 12px 20px; background: #4CAF50; color: white; border: none; border-radius: 4px; cursor: pointer;">Add Domain</button>
                    </div>
                    <div>
                        <h4 style="color: #ffffff; margin-bottom: 12px;">Whitelisted Domains:</h4>
                        <div id="whitelistList" style="max-height: 200px; overflow-y: auto; margin-top: 12px;">
                            ${whitelist.length > 0 ? whitelist.map(domain => `
                                <div style="display: flex; justify-content: space-between; align-items: center; padding: 8px; margin-bottom: 4px; background: #374151; border-radius: 4px;">
                                    <span style="color: #d1d5db;">${domain}</span>
                                    <button data-domain="${domain}" data-action="remove" style="background: #f44336; color: white; border: none; padding: 4px 8px; border-radius: 4px; cursor: pointer;">Remove</button>
                                </div>
                            `).join('') : '<div style="text-align: center; color: #9ca3af; padding: 20px;">No domains whitelisted</div>'}
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        showModal(modalHTML);
        
        // Add event listeners for modal buttons
        setTimeout(() => {
            const closeBtn = document.querySelector('[data-action="close"]');
            const addBtn = document.querySelector('[data-action="add"]');
            const removeBtns = document.querySelectorAll('[data-action="remove"]');
            
            if (closeBtn) {
                closeBtn.addEventListener('click', closeModal);
            }
            if (addBtn) {
                addBtn.addEventListener('click', addToWhitelist);
            }
            removeBtns.forEach(btn => {
                btn.addEventListener('click', function() {
                    const domain = this.getAttribute('data-domain');
                    removeFromWhitelist(domain);
                });
            });
        }, 100);
    });
}

// Add to whitelist
function addToWhitelist() {
    const input = document.getElementById('whitelistInput');
    if (input && input.value) {
        const domain = input.value.trim();
        console.log('GuardianNet Shield: Adding to whitelist:', domain);
        
        try {
            chrome.storage.local.get(['whitelist'], function(result) {
                if (chrome.runtime.lastError) {
                    console.error('GuardianNet Shield: Error getting whitelist:', chrome.runtime.lastError);
                    showNotification('Failed to add to whitelist', 'error');
                    return;
                }
                
                const whitelist = result.whitelist || [];
                if (!whitelist.includes(domain)) {
                    whitelist.push(domain);
                    chrome.storage.local.set({ whitelist: whitelist }, function() {
                        if (chrome.runtime.lastError) {
                            console.error('GuardianNet Shield: Error saving whitelist:', chrome.runtime.lastError);
                            showNotification('Failed to add to whitelist', 'error');
                            return;
                        }
                        
                        console.log('GuardianNet Shield: Added to whitelist successfully:', domain);
                        updateWhitelistDisplay();
                        input.value = '';
                        showNotification(`Added ${domain} to whitelist`, 'success');
                    });
                } else {
                    showNotification(`${domain} is already in whitelist`, 'info');
                }
            });
        } catch (error) {
            console.error('GuardianNet Shield: Error in addToWhitelist:', error);
            showNotification('Failed to add to whitelist', 'error');
        }
    } else {
        showNotification('Please enter a domain to whitelist', 'warning');
    }
}

// Remove from whitelist
function removeFromWhitelist(domain) {
    console.log('GuardianNet Shield: Removing from whitelist:', domain);
    
    try {
        chrome.storage.local.get(['whitelist'], function(result) {
            if (chrome.runtime.lastError) {
                console.error('GuardianNet Shield: Error getting whitelist for removal:', chrome.runtime.lastError);
                showNotification('Failed to remove from whitelist', 'error');
                return;
            }
            
            const whitelist = result.whitelist || [];
            const index = whitelist.indexOf(domain);
            if (index > -1) {
                whitelist.splice(index, 1);
                chrome.storage.local.set({ whitelist: whitelist }, function() {
                    if (chrome.runtime.lastError) {
                        console.error('GuardianNet Shield: Error saving whitelist after removal:', chrome.runtime.lastError);
                        showNotification('Failed to remove from whitelist', 'error');
                        return;
                    }
                    
                    console.log('GuardianNet Shield: Removed from whitelist successfully:', domain);
                    updateWhitelistDisplay();
                    showNotification(`Removed ${domain} from whitelist`, 'success');
                });
            } else {
                showNotification(`${domain} not found in whitelist`, 'info');
            }
        });
    } catch (error) {
        console.error('GuardianNet Shield: Error in removeFromWhitelist:', error);
        showNotification('Failed to remove from whitelist', 'error');
    }
}

// Update whitelist display
function updateWhitelistDisplay() {
    chrome.storage.local.get(['whitelist'], function(result) {
        const whitelist = result.whitelist || [];
        const whitelistList = document.getElementById('whitelistList');
        if (whitelistList) {
            whitelistList.innerHTML = whitelist.length > 0 ? whitelist.map(domain => `
                <div style="display: flex; justify-content: space-between; align-items: center; padding: 8px; margin-bottom: 4px; background: #f8f9fa; border-radius: 4px;">
                    <span style="color: #333; flex: 1;">${domain}</span>
                    <button onclick="removeFromWhitelist('${domain}')" style="background: #f44336; color: white; border: none; padding: 4px 8px; border-radius: 4px; cursor: pointer;">Remove</button>
                </div>
            `).join('') : '<div style="text-align: center; color: #666; padding: 20px;">No domains whitelisted</div>';
        }
    });
}

// Show settings modal
function showSettings() {
    chrome.storage.local.get(['settings'], function(result) {
        const settings = result.settings || {};
        
        const modalHTML = `
            <div class="modal">
                <div class="modal-header">
                    <h3>⚙️ Settings</h3>
                    <button class="modal-close" data-action="close">✕</button>
                </div>
                <div class="modal-body">
                    <div style="margin-bottom: 20px;">
                        <label style="display: block; margin-bottom: 10px; color: #ffffff;">
                            <input type="checkbox" id="enableNotifications" ${settings.notifications !== false ? 'checked' : ''}>
                            <span style="margin-left: 8px;">Enable Notifications</span>
                        </label>
                        <label style="display: block; margin-bottom: 10px; color: #ffffff;">
                            <input type="checkbox" id="enableSounds" ${settings.sounds !== false ? 'checked' : ''}>
                            <span style="margin-left: 8px;">Enable Sounds</span>
                        </label>
                        <label style="display: block; margin-bottom: 10px; color: #ffffff;">
                            <input type="checkbox" id="enableAnimations" ${settings.animations !== false ? 'checked' : ''}>
                            <span style="margin-left: 8px;">Enable Animations</span>
                        </label>
                    </div>
                    <div style="margin-bottom: 20px;">
                        <label style="display: block; margin-bottom: 10px; color: #ffffff;">
                            <span>Protection Level:</span>
                            <select id="protectionLevel" style="width: 100%; padding: 8px; border: 1px solid #4b5563; border-radius: 4px; background: #374151; color: #ffffff;">
                                <option value="low" ${settings.protectionLevel === 'low' ? 'selected' : ''}>Low</option>
                                <option value="medium" ${settings.protectionLevel === 'medium' ? 'selected' : ''}>Medium</option>
                                <option value="high" ${settings.protectionLevel === 'high' ? 'selected' : ''}>High</option>
                            </select>
                        </label>
                    </div>
                    <button data-action="save" style="padding: 12px 20px; background: #4CAF50; color: white; border: none; border-radius: 4px; cursor: pointer; width: 100%;">Save Settings</button>
                </div>
            </div>
        `;
        
        showModal(modalHTML);
        
        // Add event listeners for modal buttons
        setTimeout(() => {
            const closeBtn = document.querySelector('[data-action="close"]');
            const saveBtn = document.querySelector('[data-action="save"]');
            
            if (closeBtn) {
                closeBtn.addEventListener('click', closeModal);
            }
            if (saveBtn) {
                saveBtn.addEventListener('click', saveSettings);
            }
        }, 100);
    });
}

// Save settings
function saveSettings() {
    console.log('GuardianNet Shield: Saving settings...');
    
    try {
        const notifications = document.getElementById('enableNotifications')?.checked ?? true;
        const sounds = document.getElementById('enableSounds')?.checked ?? true;
        const animations = document.getElementById('enableAnimations')?.checked ?? true;
        const protectionLevel = document.getElementById('protectionLevel')?.value ?? 'medium';
        
        const settings = {
            notifications,
            sounds,
            animations,
            protectionLevel,
        };
        
        console.log('GuardianNet Shield: Settings to save:', settings);
        
        chrome.storage.local.set({ settings: settings }, function() {
            if (chrome.runtime.lastError) {
                console.error('GuardianNet Shield: Error saving settings:', chrome.runtime.lastError);
                showNotification('Failed to save settings', 'error');
                return;
            }
            
            console.log('GuardianNet Shield: Settings saved successfully');
            showNotification('Settings saved successfully!', 'success');
            closeModal();
        });
    } catch (error) {
        console.error('GuardianNet Shield: Error in saveSettings:', error);
        showNotification('Failed to save settings', 'error');
    }
}

// Show report modal
function showReport() {
    const reportData = {
        timestamp: new Date().toISOString(),
        date: new Date().toLocaleDateString(),
        time: new Date().toLocaleTimeString(),
        statistics: stats,
        blockedUrls: blockedUrls,
        sessionDuration: Date.now() - sessionStartTime,
        sessionDurationFormatted: formatSessionTime(),
        protectionScore: calculateProtectionScore(),
        totalThreats: stats.ads + stats.trackers + stats.malware + stats.popups + stats.insecure,
        networkStats: networkStats,
        version: '10.0'
    };
    
    const modalHTML = `
        <div class="modal">
            <div class="modal-header">
                <h3>📊 Protection Report</h3>
                <button class="modal-close" data-action="close">✕</button>
            </div>
            <div class="modal-body">
                <div style="margin-bottom: 20px;">
                    <h4>Report Summary</h4>
                    <div style="background: #f8f9fa; color: #333; padding: 16px; border-radius: 8px; margin-bottom: 16px;">
                        <div><strong>Date:</strong> ${reportData.date}</div>
                        <div><strong>Time:</strong> ${reportData.time}</div>
                        <div><strong>Session Duration:</strong> ${reportData.sessionDurationFormatted}</div>
                        <div><strong>Protection Score:</strong> ${reportData.protectionScore}%</div>
                        <div><strong>Total Threats Blocked:</strong> ${reportData.totalThreats}</div>
                    </div>
                </div>
                
                <div style="margin-bottom: 20px;">
                    <h4>Statistics</h4>
                    <div style="background: #f8f9fa; color: #333; padding: 16px; border-radius: 8px;">
                        <div><strong>Ads Blocked:</strong> ${stats.ads}</div>
                        <div><strong>Trackers Blocked:</strong> ${stats.trackers}</div>
                        <div><strong>Malware Blocked:</strong> ${stats.malware}</div>
                        <div><strong>Popups Blocked:</strong> ${stats.popups}</div>
                        <div><strong>Insecure Sites Blocked:</strong> ${stats.insecure}</div>
                    </div>
                </div>
                
                <div style="margin-bottom: 20px;">
                    <h4>Export Options</h4>
                    <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px;">
                        <button data-export="json" style="padding: 12px; background: #4CAF50; color: white; border: none; border-radius: 4px; cursor: pointer;">📄 Export JSON</button>
                        <button data-export="text" style="padding: 12px; background: #2196F3; color: white; border: none; border-radius: 4px; cursor: pointer;">📝 Export Text</button>
                        <button data-export="csv" style="padding: 12px; background: #FF9800; color: white; border: none; border-radius: 4px; cursor: pointer;">📊 Export CSV</button>
                        <button data-export="pdf" style="padding: 12px; background: #F44336; color: white; border: none; border-radius: 4px; cursor: pointer;">📋 Export PDF</button>
                        <button data-export="html" style="padding: 12px; background: #607D8B; color: white; border: none; border-radius: 4px; cursor: pointer;">🌐 Export HTML</button>
                        <button data-export="xml" style="padding: 12px; background: #795548; color: white; border: none; border-radius: 4px; cursor: pointer;">📑 Export XML</button>
                        <button data-export="copy" style="padding: 12px; background: #9C27B0; color: white; border: none; border-radius: 4px; cursor: pointer;">📋 Copy Report</button>
                        <button data-export="image" style="padding: 12px; background: #00BCD4; color: white; border: none; border-radius: 4px; cursor: pointer;">📷 Export Image</button>
                        <button data-export="excel" style="padding: 12px; background: #4CAF50; color: white; border: none; border-radius: 4px; cursor: pointer;">📈 Export Excel</button>
                        <button data-export="jsonl" style="padding: 12px; background: #FF5722; color: white; border: none; border-radius: 4px; cursor: pointer;">📄 Export JSONL</button>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    showModal(modalHTML);
    
    // Add event listeners for export buttons
    setTimeout(() => {
        const closeBtn = document.querySelector('[data-action="close"]');
        const exportBtns = document.querySelectorAll('[data-export]');
        
        if (closeBtn) {
            closeBtn.addEventListener('click', closeModal);
        }
        
        exportBtns.forEach(btn => {
            btn.addEventListener('click', function() {
                const exportType = this.getAttribute('data-export');
                switch(exportType) {
                    case 'json': exportJsonReport(); break;
                    case 'text': exportTextReport(); break;
                    case 'csv': exportCsvReport(); break;
                    case 'pdf': exportPdfReport(); break;
                    case 'html': exportHtmlReport(); break;
                    case 'xml': exportXmlReport(); break;
                    case 'copy': copyReport(); break;
                    case 'image': exportImageReport(); break;
                    case 'excel': exportExcelReport(); break;
                    case 'jsonl': exportJsonlReport(); break;
                }
            });
        });
    }, 100);
}

// Export functions
function exportJsonReport() {
    const reportData = generateReportData();
    const blob = new Blob([JSON.stringify(reportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `guardiannet-report-${Date.now()}.json`;
    a.click();
    showNotification('Report exported as JSON', 'success');
}

function exportTextReport() {
    const reportData = generateReportData();
    const text = generateTextReport(reportData);
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `guardiannet-report-${Date.now()}.txt`;
    a.click();
    showNotification('Report exported as Text', 'success');
}

function exportCsvReport() {
    const reportData = generateReportData();
    const csv = generateCsvReport(reportData);
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `guardiannet-report-${Date.now()}.csv`;
    a.click();
    showNotification('Report exported as CSV', 'success');
}

function copyReport() {
    const reportData = generateReportData();
    const reportText = generateTextReport(reportData);
    
    navigator.clipboard.writeText(reportText).then(() => {
        showNotification('Report copied to clipboard!', 'success');
    }).catch(error => {
        console.error('GuardianNet Shield: Failed to copy report:', error);
        showNotification('Failed to copy report', 'error');
    });
}

// Export PDF Report
function exportPdfReport() {
    try {
        console.log('GuardianNet Shield: Generating PDF report...');
        const reportData = generateReportData();
        
        // Create HTML content for PDF
        const pdfContent = generateHtmlReport(reportData);
        
        // Create a new window with the content
        const printWindow = window.open('', '_blank');
        printWindow.document.write(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>GuardianNet Shield Report</title>
                <style>
                    body { font-family: Arial, sans-serif; margin: 20px; }
                    .header { text-align: center; border-bottom: 2px solid #333; padding-bottom: 20px; }
                    .section { margin: 20px 0; }
                    .stats { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; }
                    .stat-item { padding: 10px; background: #f5f5f5; border-radius: 5px; }
                    table { width: 100%; border-collapse: collapse; margin: 20px 0; }
                    th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
                    th { background-color: #f2f2f2; }
                    @media print { body { margin: 0; } }
                </style>
            </head>
            <body>
                ${pdfContent}
                <script>
                    window.onload = function() {
                        window.print();
                        window.close();
                    }
                </script>
            </body>
            </html>
        `);
        printWindow.document.close();
        
        showNotification('PDF report generated for printing', 'success');
    } catch (error) {
        console.error('GuardianNet Shield: Error generating PDF report:', error);
        showNotification('Failed to generate PDF report', 'error');
    }
}

// Export HTML Report
function exportHtmlReport() {
    try {
        console.log('GuardianNet Shield: Generating HTML report...');
        const reportData = generateReportData();
        const htmlContent = generateHtmlReport(reportData);
        
        const blob = new Blob([htmlContent], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `guardiannet-report-${Date.now()}.html`;
        a.click();
        URL.revokeObjectURL(url);
        
        showNotification('Report exported as HTML', 'success');
    } catch (error) {
        console.error('GuardianNet Shield: Error exporting HTML report:', error);
        showNotification('Failed to export HTML report', 'error');
    }
}

// Export XML Report
function exportXmlReport() {
    try {
        console.log('GuardianNet Shield: Generating XML report...');
        const reportData = generateReportData();
        const xmlContent = generateXmlReport(reportData);
        
        const blob = new Blob([xmlContent], { type: 'application/xml' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `guardiannet-report-${Date.now()}.xml`;
        a.click();
        URL.revokeObjectURL(url);
        
        showNotification('Report exported as XML', 'success');
    } catch (error) {
        console.error('GuardianNet Shield: Error exporting XML report:', error);
        showNotification('Failed to export XML report', 'error');
    }
}

// Export Image Report
function exportImageReport() {
    try {
        console.log('GuardianNet Shield: Generating image report...');
        
        // Create canvas for image generation
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        
        // Set canvas size
        canvas.width = 800;
        canvas.height = 600;
        
        // Background
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        // Header
        ctx.fillStyle = '#2196F3';
        ctx.fillRect(0, 0, canvas.width, 80);
        
        // Title
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 24px Arial';
        ctx.fillText('🛡️ GuardianNet Shield Report', 50, 50);
        
        // Report data
        const reportData = generateReportData();
        
        // Report summary section
        ctx.fillStyle = '#333333';
        ctx.font = 'bold 18px Arial';
        ctx.fillText('Report Summary', 50, 120);
        
        ctx.font = '14px Arial';
        ctx.fillStyle = '#666666';
        let y = 150;
        ctx.fillText(`📅 Date: ${reportData.date}`, 50, y);
        y += 25;
        ctx.fillText(`⏰ Time: ${reportData.time}`, 50, y);
        y += 25;
        ctx.fillText(`⏱️ Session Duration: ${reportData.sessionDurationFormatted}`, 50, y);
        y += 25;
        ctx.fillText(`🛡️ Protection Score: ${reportData.protectionScore}%`, 50, y);
        y += 25;
        ctx.fillText(`🚫 Total Threats Blocked: ${reportData.totalThreats}`, 50, y);
        
        // Statistics section
        y += 40;
        ctx.fillStyle = '#333333';
        ctx.font = 'bold 18px Arial';
        ctx.fillText('Statistics', 50, y);
        
        y += 30;
        ctx.font = '14px Arial';
        ctx.fillStyle = '#666666';
        ctx.fillText(`🚫 Ads Blocked: ${reportData.statistics.ads}`, 50, y);
        y += 25;
        ctx.fillText(`👁️ Trackers Blocked: ${reportData.statistics.trackers}`, 50, y);
        y += 25;
        ctx.fillText(`🦠 Malware Blocked: ${reportData.statistics.malware}`, 50, y);
        y += 25;
        ctx.fillText(`🪟 Popups Blocked: ${reportData.statistics.popups}`, 50, y);
        y += 25;
        ctx.fillText(`⚠️ Insecure Sites Blocked: ${reportData.statistics.insecure}`, 50, y);
        
        // Footer
        ctx.fillStyle = '#f0f0f0';
        ctx.fillRect(0, canvas.height - 60, canvas.width, 60);
        ctx.fillStyle = '#999999';
        ctx.font = '12px Arial';
        ctx.fillText(`Generated by GuardianNet Shield v${reportData.version} on ${reportData.date} at ${reportData.time}`, 50, canvas.height - 30);
        
        // Convert canvas to image and download
        canvas.toBlob(function(blob) {
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `guardiannet-report-${Date.now()}.png`;
            a.click();
            URL.revokeObjectURL(url);
            
            showNotification('Report exported as image', 'success');
        }, 'image/png');
        
    } catch (error) {
        console.error('GuardianNet Shield: Error generating image report:', error);
        showNotification('Failed to generate image report', 'error');
    }
}

// Export Excel Report
function exportExcelReport() {
    try {
        console.log('GuardianNet Shield: Generating Excel report...');
        const reportData = generateReportData();
        
        // Create Excel-compatible HTML table
        const excelContent = generateExcelContent(reportData);
        
        const blob = new Blob([excelContent], { type: 'application/vnd.ms-excel' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `guardiannet-report-${Date.now()}.xls`;
        a.click();
        URL.revokeObjectURL(url);
        
        showNotification('Report exported as Excel', 'success');
    } catch (error) {
        console.error('GuardianNet Shield: Error exporting Excel report:', error);
        showNotification('Failed to export Excel report', 'error');
    }
}

// Export JSONL Report
function exportJsonlReport() {
    try {
        console.log('GuardianNet Shield: Generating JSONL report...');
        const reportData = generateReportData();
        const jsonlContent = generateJsonlReport(reportData);
        
        const blob = new Blob([jsonlContent], { type: 'application/jsonl' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `guardiannet-report-${Date.now()}.jsonl`;
        a.click();
        URL.revokeObjectURL(url);
        
        showNotification('Report exported as JSONL', 'success');
    } catch (error) {
        console.error('GuardianNet Shield: Error exporting JSONL report:', error);
        showNotification('Failed to export JSONL report', 'error');
    }
}

// Helper functions
function generateReportData() {
    const totalFound = foundThreats.ads + foundThreats.trackers + foundThreats.malware + foundThreats.popups + foundThreats.insecure;
    const totalBlocked = stats.ads + stats.trackers + stats.malware + stats.popups + stats.insecure;
    
    return {
        timestamp: new Date().toISOString(),
        date: new Date().toLocaleDateString(),
        time: new Date().toLocaleTimeString(),
        statistics: stats,
        foundThreats: foundThreats, // NEW: Include found threats
        blockedUrls: blockedUrls,
        sessionDuration: Date.now() - sessionStartTime,
        sessionDurationFormatted: formatSessionTime(),
        protectionScore: calculateProtectionScore(),
        totalThreats: totalBlocked,
        totalFoundThreats: totalFound, // NEW: Include total found threats
        networkStats: networkStats,
        version: '10.0'
    };
}

function generateTextReport(data) {
    return `
GuardianNet Shield Protection Report
=====================================
Generated: ${data.date} at ${data.time}
Session Duration: ${data.sessionDurationFormatted}
Protection Score: ${data.protectionScore}%
Total Threats Found: ${data.totalFoundThreats}
Total Threats Blocked: ${data.totalThreats}

Statistics (Found/Blocked):
---------------------------
Ads: ${data.foundThreats.ads} found / ${data.statistics.ads} blocked
Trackers: ${data.foundThreats.trackers} found / ${data.statistics.trackers} blocked
Malware: ${data.foundThreats.malware} found / ${data.statistics.malware} blocked
Popups: ${data.foundThreats.popups} found / ${data.statistics.popups} blocked
Insecure Sites: ${data.foundThreats.insecure} found / ${data.statistics.insecure} blocked

Network Performance:
------------------
Connection Type: ${data.networkStats.connectionType}
Download Speed: ${data.networkStats.downlink} Mbps
Latency: ${data.networkStats.latency} ms

Blocked URLs:
-------------
${Object.entries(data.blockedUrls).map(([category, urls]) => `
${category.toUpperCase()}:
${urls.join('\n')}
`).join('\n')}

Version: ${data.version}
=====================================
    `;
}

function generateCsvReport(data) {
    const headers = ['Date', 'Time', 'Ads Blocked', 'Trackers Blocked', 'Malware Blocked', 'Popups Blocked', 'Insecure Sites', 'Total Threats', 'Protection Score'];
    const rows = [
        [
            data.date,
            data.time,
            data.statistics.ads,
            data.statistics.trackers,
            data.statistics.malware,
            data.statistics.popups,
            data.statistics.insecure,
            data.totalThreats,
            data.protectionScore + '%'
        ]
    ];
    
    return headers.join(',') + '\n' + rows.map(row => row.join(',')).join('\n');
}

// Generate HTML Report
function generateHtmlReport(data) {
    return `
        <div class="header">
            <h1>🛡️ GuardianNet Shield Protection Report</h1>
            <p>Generated on ${data.date} at ${data.time}</p>
        </div>
        
        <div class="section">
            <h2>📊 Report Summary</h2>
            <div class="stats">
                <div class="stat-item">
                    <strong>Session Duration:</strong> ${data.sessionDurationFormatted}
                </div>
                <div class="stat-item">
                    <strong>Protection Score:</strong> ${data.protectionScore}%
                </div>
                <div class="stat-item">
                    <strong>Total Threats Found:</strong> ${data.totalFoundThreats}
                </div>
                <div class="stat-item">
                    <strong>Total Threats Blocked:</strong> ${data.totalThreats}
                </div>
                <div class="stat-item">
                    <strong>Version:</strong> ${data.version}
                </div>
            </div>
        </div>
        
        <div class="section">
            <h2>📈 Statistics (Found/Blocked)</h2>
            <div class="stats">
                <div class="stat-item">
                    <strong>🚫 Ads:</strong> ${data.foundThreats.ads} found / ${data.statistics.ads} blocked
                </div>
                <div class="stat-item">
                    <strong>👁️ Trackers:</strong> ${data.foundThreats.trackers} found / ${data.statistics.trackers} blocked
                </div>
                <div class="stat-item">
                    <strong>🦠 Malware:</strong> ${data.foundThreats.malware} found / ${data.statistics.malware} blocked
                </div>
                <div class="stat-item">
                    <strong>🪟 Popups:</strong> ${data.foundThreats.popups} found / ${data.statistics.popups} blocked
                </div>
                <div class="stat-item">
                    <strong>⚠️ Insecure Sites:</strong> ${data.foundThreats.insecure} found / ${data.statistics.insecure} blocked
                </div>
            </div>
        </div>
        
        <div class="section">
            <h2>🌐 Network Performance</h2>
            <table>
                <tr>
                    <th>Metric</th>
                    <th>Value</th>
                </tr>
                <tr>
                    <td>Connection Type</td>
                    <td>${data.networkStats.connectionType}</td>
                </tr>
                <tr>
                    <td>Download Speed</td>
                    <td>${data.networkStats.downlink} Mbps</td>
                </tr>
                <tr>
                    <td>Latency</td>
                    <td>${data.networkStats.latency} ms</td>
                </tr>
            </table>
        </div>
        
        <div class="section">
            <h2>🚫 Blocked URLs</h2>
            ${Object.entries(data.blockedUrls).map(([category, urls]) => `
                <h3>${category.toUpperCase()} (${urls.length})</h3>
                ${urls.length > 0 ? `
                    <table>
                        <tr><th>URL</th></tr>
                        ${urls.map(url => `<tr><td>${url}</td></tr>`).join('')}
                    </table>
                ` : '<p>No URLs blocked in this category</p>'}
            `).join('')}
        </div>
        
        <div class="section">
            <p><small>Report generated by GuardianNet Shield v${data.version} on ${data.timestamp}</small></p>
        </div>
    `;
}

// Generate XML Report
function generateXmlReport(data) {
    const escapeXml = (str) => str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
    
    return `<?xml version="1.0" encoding="UTF-8"?>
<guardiannet-report>
    <metadata>
        <version>${data.version}</version>
        <timestamp>${data.timestamp}</timestamp>
        <date>${data.date}</date>
        <time>${data.time}</time>
        <session-duration>${data.sessionDuration}</session-duration>
        <session-duration-formatted>${data.sessionDurationFormatted}</session-duration-formatted>
    </metadata>
    
    <summary>
        <protection-score>${data.protectionScore}</protection-score>
        <total-threats-found>${data.totalFoundThreats}</total-threats-found>
        <total-threats-blocked>${data.totalThreats}</total-threats-blocked>
    </summary>
    
    <statistics>
        <ads-found>${data.foundThreats.ads}</ads-found>
        <ads-blocked>${data.statistics.ads}</ads-blocked>
        <trackers-found>${data.foundThreats.trackers}</trackers-found>
        <trackers-blocked>${data.statistics.trackers}</trackers-blocked>
        <malware-found>${data.foundThreats.malware}</malware-found>
        <malware-blocked>${data.statistics.malware}</malware-blocked>
        <popups-found>${data.foundThreats.popups}</popups-found>
        <popups-blocked>${data.statistics.popups}</popups-blocked>
        <insecure-sites-found>${data.foundThreats.insecure}</insecure-sites-found>
        <insecure-sites-blocked>${data.statistics.insecure}</insecure-sites-blocked>
    </statistics>
    
    <network-performance>
        <connection-type>${data.networkStats.connectionType}</connection-type>
        <download-speed>${data.networkStats.downlink}</download-speed>
        <latency>${data.networkStats.latency}</latency>
    </network-performance>
    
    <blocked-urls>
        ${Object.entries(data.blockedUrls).map(([category, urls]) => `
        <category name="${category}">
            ${urls.map(url => `<url>${escapeXml(url)}</url>`).join('\n            ')}
        </category>
        `).join('')}
    </blocked-urls>
</guardiannet-report>`;
}

// Generate Excel Content
function generateExcelContent(data) {
    return `
<html>
<head>
    <meta charset="utf-8">
    <style>
        table { border-collapse: collapse; }
        td, th { border: 1px solid #000; padding: 5px; }
        .header { font-weight: bold; background-color: #f0f0f0; }
        .number { text-align: right; }
    </style>
</head>
<body>
    <table>
        <tr><td class="header" colspan="2">GuardianNet Shield Report</td></tr>
        <tr><td>Date:</td><td>${data.date}</td></tr>
        <tr><td>Time:</td><td>${data.time}</td></tr>
        <tr><td>Session Duration:</td><td>${data.sessionDurationFormatted}</td></tr>
        <tr><td>Protection Score:</td><td class="number">${data.protectionScore}%</td></tr>
        <tr><td>Total Threats Found:</td><td class="number">${data.totalFoundThreats}</td></tr>
        <tr><td>Total Threats Blocked:</td><td class="number">${data.totalThreats}</td></tr>
        <tr><td>Version:</td><td>${data.version}</td></tr>
    </table>
    
    <table>
        <tr><td class="header" colspan="3">Statistics (Found/Blocked)</td></tr>
        <tr><td>Category</td><td class="number">Found</td><td class="number">Blocked</td></tr>
        <tr><td>Ads</td><td class="number">${data.foundThreats.ads}</td><td class="number">${data.statistics.ads}</td></tr>
        <tr><td>Trackers</td><td class="number">${data.foundThreats.trackers}</td><td class="number">${data.statistics.trackers}</td></tr>
        <tr><td>Malware</td><td class="number">${data.foundThreats.malware}</td><td class="number">${data.statistics.malware}</td></tr>
        <tr><td>Popups</td><td class="number">${data.foundThreats.popups}</td><td class="number">${data.statistics.popups}</td></tr>
        <tr><td>Insecure Sites</td><td class="number">${data.foundThreats.insecure}</td><td class="number">${data.statistics.insecure}</td></tr>
    </table>
    
    <table>
        <tr><td class="header" colspan="2">Network Performance</td></tr>
        <tr><td>Connection Type:</td><td>${data.networkStats.connectionType}</td></tr>
        <tr><td>Download Speed:</td><td>${data.networkStats.downlink} Mbps</td></tr>
        <tr><td>Latency:</td><td>${data.networkStats.latency} ms</td></tr>
    </table>
    
    ${Object.entries(data.blockedUrls).map(([category, urls]) => `
    <table>
        <tr><td class="header" colspan="2">${category.toUpperCase()} (${urls.length})</td></tr>
        ${urls.map(url => `<tr><td colspan="2">${url}</td></tr>`).join('')}
    </table>
    `).join('')}
</body>
</html>`;
}

// Generate JSONL Report
function generateJsonlReport(data) {
    const lines = [];
    
    // Add metadata line
    lines.push(JSON.stringify({
        type: "metadata",
        version: data.version,
        timestamp: data.timestamp,
        date: data.date,
        time: data.time,
        sessionDuration: data.sessionDuration,
        sessionDurationFormatted: data.sessionDurationFormatted
    }));
    
    // Add summary line
    lines.push(JSON.stringify({
        type: "summary",
        protectionScore: data.protectionScore,
        totalThreatsFound: data.totalFoundThreats,
        totalThreatsBlocked: data.totalThreats
    }));
    
    // Add statistics line
    lines.push(JSON.stringify({
        type: "statistics",
        adsFound: data.foundThreats.ads,
        adsBlocked: data.statistics.ads,
        trackersFound: data.foundThreats.trackers,
        trackersBlocked: data.statistics.trackers,
        malwareFound: data.foundThreats.malware,
        malwareBlocked: data.statistics.malware,
        popupsFound: data.foundThreats.popups,
        popupsBlocked: data.statistics.popups,
        insecureFound: data.foundThreats.insecure,
        insecureBlocked: data.statistics.insecure
    }));
    
    // Add network performance line
    lines.push(JSON.stringify({
        type: "network",
        connectionType: data.networkStats.connectionType,
        downlink: data.networkStats.downlink,
        latency: data.networkStats.latency
    }));
    
    // Add blocked URLs lines
    Object.entries(data.blockedUrls).forEach(([category, urls]) => {
        urls.forEach(url => {
            lines.push(JSON.stringify({
                type: "blocked_url",
                category: category,
                url: url,
                timestamp: data.timestamp
            }));
        });
    });
    
    return lines.join('\n');
}

function formatSessionTime() {
    const duration = Date.now() - sessionStartTime;
    const hours = Math.floor(duration / 3600000);
    const minutes = Math.floor((duration % 3600000) / 60000);
    return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
}

// Reset statistics
function resetStatistics() {
    console.log('GuardianNet Shield: Resetting statistics...');
    
    try {
        stats = { ads: 0, trackers: 0, malware: 0, popups: 0, insecure: 0 };
        foundThreats = { ads: 0, trackers: 0, malware: 0, popups: 0, insecure: 0 }; // NEW: Reset found threats
        blockedUrls = { ads: [], trackers: [], malware: [], popups: [], insecure: [] };
        processedUrls.clear(); // NEW: Clear processed URLs
        activityHistory = [];
        
        chrome.storage.local.set({ 
            shieldStats: stats, 
            foundThreats: foundThreats, // NEW: Reset found threats in storage
            blockedUrls: blockedUrls, 
            recentActivity: activityHistory 
        }, function() {
            if (chrome.runtime.lastError) {
                console.error('GuardianNet Shield: Error resetting statistics:', chrome.runtime.lastError);
                showNotification('Failed to reset statistics', 'error');
                return;
            }
            
            console.log('GuardianNet Shield: Statistics reset successfully');
            updateUI();
            showNotification('Statistics reset successfully!', 'success');
            
            // Update badge
            updateBadge();
        });
    } catch (error) {
        console.error('GuardianNet Shield: Error in resetStatistics:', error);
        showNotification('Failed to reset statistics', 'error');
    }
}

// FIX 5: Emergency bypass functionality
function setupEmergencyBypass() {
    const emergencyBypass = document.getElementById('emergencyBypass');
    
    if (!emergencyBypass) {
        console.warn('GuardianNet Shield: Emergency bypass element not found');
        return;
    }
    
    console.log('GuardianNet Shield: Setting up emergency bypass');
    
    // Load current state
    chrome.storage.local.get(['disableProtection'], function(result) {
        if (chrome.runtime.lastError) {
            console.error('GuardianNet Shield: Error loading emergency bypass state:', chrome.runtime.lastError);
            return;
        }
        
        emergencyBypass.checked = result.disableProtection || false;
        console.log('GuardianNet Shield: Emergency bypass state loaded:', result.disableProtection);
    });
    
    // Handle toggle changes
    emergencyBypass.addEventListener('change', function() {
        const isDisabled = emergencyBypass.checked;
        console.log('GuardianNet Shield: Emergency bypass toggled:', isDisabled);
        
        try {
            chrome.storage.local.set({ disableProtection: isDisabled }, function() {
                if (chrome.runtime.lastError) {
                    console.error('GuardianNet Shield: Error saving emergency bypass state:', chrome.runtime.lastError);
                    showNotification('Failed to update protection setting', 'error');
                    return;
                }
                
                if (isDisabled) {
                    showNotification('Protection disabled on this site', 'warning');
                    console.log('GuardianNet Shield: Emergency bypass activated');
                } else {
                    showNotification('Protection re-enabled', 'success');
                    console.log('GuardianNet Shield: Emergency bypass deactivated');
                }
            });
        } catch (error) {
            console.error('GuardianNet Shield: Error in emergency bypass toggle:', error);
            showNotification('Failed to update protection setting', 'error');
        }
    });
}

// Update badge
function updateBadge() {
    const totalFound = foundThreats.ads + foundThreats.trackers + foundThreats.malware + foundThreats.popups + foundThreats.insecure;
    
    chrome.runtime.sendMessage({
        type: 'UPDATE_BADGE',
        count: totalFound
    });
}
