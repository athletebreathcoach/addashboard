// Instagram DM Tracker Content Script
class InstagramDMTracker {
  constructor() {
    console.log('🚀 Instagram DM Tracker: Extension loaded');
    this.currentUser = null;
    this.currentDMUser = null; // Store current DM user info
    this.currentFunnel = null; // Store current active funnel
    this.isTracking = false;
    this.savedUsers = new Set(); // Track saved users to prevent duplicates
    this.lastUserCheckTime = new Map(); // Track when we last checked each user
    this.init();
  }

  init() {
    console.log('🔧 Instagram DM Tracker: Initializing...');
    // Wait for page to load
    setTimeout(() => {
      console.log('🔧 Instagram DM Tracker: Setting up observer and buttons');
      this.setupObserver();
      this.detectCurrentUser();
      this.fetchActiveFunnel();
      this.addSaveButton();
      this.setupFunnelRefresh();
    }, 2000);
  }

  setupFunnelRefresh() {
    // Refresh funnel every 30 seconds in case it changes in the dashboard
    setInterval(() => {
      console.log('🔄 Periodic funnel refresh...');
      this.fetchActiveFunnel();
    }, 30000);

    // Also refresh when page becomes visible (user switches back to tab)
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) {
        console.log('🔄 Page visible, refreshing funnel...');
        setTimeout(() => this.fetchActiveFunnel(), 1000);
      }
    });

    // Note: Can't listen to localStorage changes across domains
    // The extension will rely on periodic refreshes and visibility changes
  }

  async fetchActiveFunnel() {
    try {
      console.log('🔄 Fetching active funnel...');
      
      // Chrome extensions can't access localStorage from other domains
      // So we'll fetch directly from the API
      console.log('🔄 Fetching funnel from API...');
      try {
        const response = await fetch('https://personaldash-l5kcgjs58-zack-athletebreats-projects.vercel.app/api/instagram-dms/active-funnel', {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
          },
          // Add credentials if needed
          credentials: 'omit'
        });
        
        console.log('🌐 API response status:', response.status);
        
        if (response.ok) {
          const data = await response.json();
          console.log('📡 API response data:', data);
          
          if (data.activeFunnel && data.activeFunnel.trim()) {
            this.currentFunnel = { name: data.activeFunnel.trim() };
            console.log('✅ Active funnel loaded from API:', data.activeFunnel);
            this.updateFunnelDisplay();
            return;
          } else {
            console.log('📭 API returned empty/null funnel');
          }
        } else {
          console.log('❌ API request failed with status:', response.status);
          const errorText = await response.text();
          console.log('❌ API error response:', errorText);
        }
      } catch (apiError) {
        console.error('❌ API funnel fetch failed:', apiError);
        console.error('❌ Error details:', apiError.message);
        
        // Check if it's a CORS issue
        if (apiError.message.includes('Failed to fetch')) {
          console.log('🚨 This might be a CORS issue or the dev server is not running');
          console.log('🔧 Make sure your dashboard is accessible at https://personaldash-l5kcgjs58-zack-athletebreats-projects.vercel.app/');
        }
      }
      
      console.log('⚠️ No active funnel found, using empty funnel');
      this.currentFunnel = null;
    } catch (error) {
      console.error('❌ Error fetching active funnel:', error);
      this.currentFunnel = null;
    }
  }

  updateFunnelDisplay() {
    // Remove existing funnel display if any
    const existingDisplay = document.querySelector('#dm-tracker-funnel-display');
    if (existingDisplay) {
      existingDisplay.remove();
    }

    if (!this.currentFunnel) {
      return;
    }

    // Create funnel display
    const funnelDisplay = document.createElement('div');
    funnelDisplay.id = 'dm-tracker-funnel-display';
    funnelDisplay.innerHTML = `
      <div style="margin-bottom: 8px; font-size: 12px; color: #fff; text-align: center;">
        🎯 Active Funnel: ${this.currentFunnel.name}
      </div>
    `;
    funnelDisplay.style.cssText = `
      position: fixed;
      top: 80px;
      right: 20px;
      z-index: 9999;
      background: linear-gradient(135deg, #10b981 0%, #059669 100%);
      color: white;
      padding: 8px 12px;
      border-radius: 16px;
      font-size: 11px;
      font-weight: 500;
      box-shadow: 0 4px 15px rgba(0,0,0,0.2);
      max-width: 200px;
      text-align: center;
    `;

    document.body.appendChild(funnelDisplay);

    // Auto-hide after 8 seconds
    setTimeout(() => {
      if (funnelDisplay.parentNode) {
        funnelDisplay.remove();
      }
    }, 8000);
  }

  setupObserver() {
    // Track the last time we checked for DM user to prevent spam
    let lastCheckTime = 0;
    let lastUrl = window.location.href;
    let hasInitialCheck = false;
    
    // Observe DOM changes to detect when user switches to DM
    let checkTimeout;
    const observer = new MutationObserver((mutations) => {
      const now = Date.now();
      
      // Only check if:
      // 1. We haven't done the initial check yet, OR
      // 2. It's been at least 5 seconds since last check, OR  
      // 3. The URL has changed (indicating navigation)
      const urlChanged = window.location.href !== lastUrl;
      const timeSinceLastCheck = now - lastCheckTime;
      
      if (!hasInitialCheck || urlChanged || timeSinceLastCheck > 5000) {
        // Throttle the checking to avoid spam
        clearTimeout(checkTimeout);
        checkTimeout = setTimeout(() => {
          console.log('🔍 DOM changed, checking for DM user (throttled)');
          this.checkForDMUser();
          lastCheckTime = Date.now();
          hasInitialCheck = true;
        }, 1000);
        
        if (urlChanged) {
          lastUrl = window.location.href;
        }
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });

    // Also listen for URL changes to reset saved users when switching conversations
    let currentUrl = window.location.href;
    setInterval(() => {
      if (window.location.href !== currentUrl) {
        const newUrl = window.location.href;
        
        // Only clear savedUsers if we're switching between different DM conversations
        // This prevents clearing when just navigating within the same conversation
        const isDirectMessage = (url) => url.includes('/direct/t/');
        const getCurrentConversationId = (url) => {
          const match = url.match(/\/direct\/t\/([^\/]+)/);
          return match ? match[1] : null;
        };
        
        const oldConversationId = getCurrentConversationId(currentUrl);
        const newConversationId = getCurrentConversationId(newUrl);
        
        if (oldConversationId !== newConversationId) {
          console.log('🔄 Switching conversations, clearing saved users cache');
          this.savedUsers.clear(); // Reset saved users when switching conversations
          this.currentDMUser = null; // Clear current DM user for new conversation
          this.lastUserCheckTime.clear(); // Clear user check times for new conversation
          lastCheckTime = 0; // Reset check time for new conversation
        }
        
        currentUrl = newUrl;
      }
    }, 1000);
  }

  detectCurrentUser() {
    // Try to get current user info from various selectors
    const usernameSelectors = [
      'a[href*="/accounts/activity/"]',
      'a[href*="/accounts/edit/"]',
      'a[href*="/accounts/"]'
    ];

    for (const selector of usernameSelectors) {
      const element = document.querySelector(selector);
      if (element) {
        const href = element.getAttribute('href');
        if (href && href.includes('/accounts/')) {
          this.currentUser = href.split('/')[2];
          break;
        }
      }
    }
  }

  checkForDMUser() {
    console.log('🔍 Instagram DM Tracker: Checking for DM conversation...');
    
    // Check if URL indicates we're in DMs
    const isInDMs = window.location.pathname.includes('/direct/');
    console.log('📍 Current URL path:', window.location.pathname);
    console.log('🔗 Is in DMs URL:', isInDMs);
    
    // Only proceed if we're actually in a DM conversation
    if (!isInDMs) {
      console.log('❌ Not in DMs, skipping user detection');
      return;
    }
    
    // Check if we're in a DM conversation
    const dmIndicators = [
      'div[role="dialog"]',
      'div[data-testid="dm-conversation"]', 
      'div[aria-label*="Direct message"]',
      'div[role="main"]', // More generic selector
      'section[role="main"]'
    ];

    console.log('🔍 Testing selectors...');
    let foundDMElement = false;
    for (const selector of dmIndicators) {
      const dmElement = document.querySelector(selector);
      console.log(`Selector "${selector}":`, dmElement ? 'FOUND' : 'not found');
      if (dmElement) {
        console.log('✅ Instagram DM Tracker: DM conversation detected with selector:', selector);
        foundDMElement = true;
        break; // Just confirm we're in a DM, don't extract user info yet
      }
    }
    
    // Only extract user info if we found a DM element or are definitely in DMs
    if (foundDMElement || isInDMs) {
      // Only extract user info if we haven't already for this conversation
      if (!this.currentDMUser) {
        console.log('🔧 Extracting user info for new conversation...');
        this.extractDMUserInfo();
        this.setupMessageListener();
      } else {
        console.log('ℹ️ User already detected for this conversation:', this.currentDMUser.username);
      }
    }
  }

  extractDMUserInfo() {
    console.log('👤 Instagram DM Tracker: Extracting user info...');
    
    // First, let's try to find any links that might contain usernames
    const allLinks = document.querySelectorAll('a[href*="/"]');
    console.log('🔗 Found', allLinks.length, 'links on page');
    
    // Look for links that match Instagram username pattern
    let foundUser = null;
    for (const link of allLinks) {
      const href = link.getAttribute('href');
      if (href && href.match(/^\/[a-zA-Z0-9._]+\/?$/) && !href.includes('/direct/')) {
        const username = href.replace(/\//g, '');
        const fullName = link.textContent?.trim();
        if (username && fullName && username !== 'explore' && username !== 'reels') {
          console.log('👤 Potential user found:', { username, fullName, href });
          foundUser = { username, fullName };
          break;
        }
      }
    }
    
    // Also try the original selectors
    const userInfoSelectors = [
      'div[role="dialog"] header a',
      'div[data-testid="dm-conversation"] header a', 
      'div[aria-label*="Direct message"] header a',
      'header a', // More generic
      'a[role="link"]' // Even more generic
    ];

    for (const selector of userInfoSelectors) {
      const userElement = document.querySelector(selector);
      if (userElement) {
        console.log('🔍 Trying selector:', selector, userElement);
        const username = userElement.getAttribute('href')?.split('/')[1];
        const fullName = userElement.textContent?.trim();
        
        if (username && fullName) {
          console.log('✅ User found via selector:', { username, fullName, selector });
          foundUser = { username, fullName };
          break;
        }
      }
    }
    
    // Store the found user for later when a message is sent
    if (foundUser) {
      console.log('👤 User detected in DM:', foundUser);
      this.currentDMUser = foundUser; // Store for later use
    } else {
      console.log('❌ No user found in DM conversation');
      this.currentDMUser = null;
    }
  }

  showSaveButton(username, fullName) {
    // Remove existing save button if any
    const existingButton = document.querySelector('#dm-tracker-save-btn');
    if (existingButton) {
      existingButton.remove();
    }

    // Create save button
    const saveButton = document.createElement('button');
    saveButton.id = 'dm-tracker-save-btn';
    saveButton.innerHTML = '💾 Save to Dashboard';
    saveButton.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      z-index: 9999;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      border: none;
      padding: 10px 20px;
      border-radius: 25px;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      box-shadow: 0 4px 15px rgba(0,0,0,0.2);
      transition: all 0.3s ease;
    `;

    saveButton.addEventListener('mouseenter', () => {
      saveButton.style.transform = 'scale(1.05)';
    });

    saveButton.addEventListener('mouseleave', () => {
      saveButton.style.transform = 'scale(1)';
    });

    saveButton.addEventListener('click', () => {
      // Always attempt to save - the saveUserToDashboard function will check for duplicates
      this.saveUserToDashboard(username, fullName);
    });

    document.body.appendChild(saveButton);

    // Auto-hide after 5 seconds
    setTimeout(() => {
      if (saveButton.parentNode) {
        saveButton.remove();
      }
    }, 5000);
  }

  async checkIfUserExists(username) {
    try {
      console.log('🔍 Checking if user exists:', username);
      const response = await fetch('https://personaldash-l5kcgjs58-zack-athletebreats-projects.vercel.app/api/instagram-dms');
      if (response.ok) {
        const users = await response.json();
        const existingUser = users.find(user => user.username === username);
        console.log('👤 User exists check:', existingUser ? 'EXISTS' : 'NOT FOUND');
        return existingUser;
      }
      return null;
    } catch (error) {
      console.error('❌ Error checking user existence:', error);
      return null;
    }
  }

  async saveUserToDashboard(username, fullName, isAutoSave = false) {
    console.log('🔄 Chrome Extension: Attempting to save user:', { username, fullName, isAutoSave });
    
    // Check if we recently checked this user (within last 30 seconds)
    const now = Date.now();
    const lastCheck = this.lastUserCheckTime.get(username) || 0;
    if (now - lastCheck < 30000) { // 30 seconds
      console.log('ℹ️ User was recently checked, skipping duplicate check');
      if (!isAutoSave) {
        this.showAlreadySavedMessage();
      }
      return;
    }
    
    // Update last check time
    this.lastUserCheckTime.set(username, now);
    
    // First check if user already exists in the database
    const existingUser = await this.checkIfUserExists(username);
    if (existingUser) {
      console.log('ℹ️ User already exists in database:', existingUser.id);
      if (!isAutoSave) {
        this.showAlreadySavedMessage();
      }
      // Don't add to savedUsers here - only add after successful new saves
      return;
    }
    
    try {

      // Get last message if available
      const messageSelectors = [
        'div[role="dialog"] div[data-testid="message-text"]',
        'div[data-testid="dm-conversation"] div[data-testid="message-text"]',
        'div[aria-label*="Direct message"] div[data-testid="message-text"]'
      ];

      let lastMessage = 'New conversation started';
      for (const selector of messageSelectors) {
        const messageElements = document.querySelectorAll(selector);
        if (messageElements.length > 0) {
          const lastMessageElement = messageElements[messageElements.length - 1];
          lastMessage = lastMessageElement.textContent?.trim() || 'New conversation started';
          break;
        }
      }

      // Get profile link
      const profileLink = `https://www.instagram.com/${username}/`;

      const userData = {
        username: username,
        fullName: fullName,
        lastMessage: lastMessage,
        messageCount: 1,
        status: 'active',
        tags: ['instagram'],
        notes: `Added via Chrome extension from ${window.location.href}. Profile: ${profileLink}`,
        funnel: this.currentFunnel?.name || ''
      };

      // Debug logging for funnel
      console.log('🎯 Chrome Extension: Current funnel object:', this.currentFunnel);
      console.log('🎯 Chrome Extension: Funnel name being sent:', userData.funnel);

      // Send to your dashboard API
      console.log('📡 Chrome Extension: Sending data to API:', userData);
      const response = await fetch('https://personaldash-l5kcgjs58-zack-athletebreats-projects.vercel.app/api/instagram-dms', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(userData),
      });

      console.log('📡 Chrome Extension: API response status:', response.status);
      if (response.ok) {
        const result = await response.json();
        console.log('✅ Chrome Extension: User saved successfully!', result);
        this.savedUsers.add(username); // Add to local tracking after successful save
        if (isAutoSave) {
          this.showAutoSaveMessage();
        } else {
          this.showSuccessMessage();
        }
      } else {
        const errorText = await response.text();
        console.log('❌ Chrome Extension: API request failed:', response.status, errorText);
        this.showErrorMessage(`Failed to save (${response.status})`);
      }
    } catch (error) {
      console.error('❌ Chrome Extension: Error saving user:', error);
      this.showErrorMessage();
    }
  }

  showAutoSaveMessage() {
    const message = document.createElement('div');
    message.innerHTML = '💬 Auto-saved to dashboard!';
    message.style.cssText = `
      position: fixed;
      top: 80px;
      right: 20px;
      z-index: 9999;
      background: #3b82f6;
      color: white;
      padding: 8px 16px;
      border-radius: 20px;
      font-size: 12px;
      font-weight: 500;
      box-shadow: 0 4px 15px rgba(0,0,0,0.2);
      animation: slideIn 0.3s ease;
    `;

    document.body.appendChild(message);

    setTimeout(() => {
      if (message.parentNode) {
        message.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => {
          if (message.parentNode) {
            message.remove();
          }
        }, 300);
      }
    }, 2000);
  }

  showAlreadySavedMessage() {
    const message = document.createElement('div');
    message.innerHTML = '👤 Already tracked';
    message.style.cssText = `
      position: fixed;
      top: 80px;
      right: 20px;
      z-index: 9999;
      background: #6b7280;
      color: white;
      padding: 6px 12px;
      border-radius: 16px;
      font-size: 11px;
      font-weight: 500;
      box-shadow: 0 4px 15px rgba(0,0,0,0.2);
      animation: slideIn 0.3s ease;
    `;

    document.body.appendChild(message);

    setTimeout(() => {
      if (message.parentNode) {
        message.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => {
          if (message.parentNode) {
            message.remove();
          }
        }, 300);
      }
    }, 1500);
  }

  showSuccessMessage() {
    const message = document.createElement('div');
    message.innerHTML = '✅ User saved to dashboard!';
    message.style.cssText = `
      position: fixed;
      top: 80px;
      right: 20px;
      z-index: 9999;
      background: #10b981;
      color: white;
      padding: 10px 20px;
      border-radius: 25px;
      font-size: 14px;
      font-weight: 600;
      box-shadow: 0 4px 15px rgba(0,0,0,0.2);
    `;

    document.body.appendChild(message);

    setTimeout(() => {
      if (message.parentNode) {
        message.remove();
      }
    }, 3000);
  }

  showErrorMessage(customMessage = 'Failed to save user') {
    const message = document.createElement('div');
    message.innerHTML = `❌ ${customMessage}`;
    message.style.cssText = `
      position: fixed;
      top: 80px;
      right: 20px;
      z-index: 9999;
      background: #ef4444;
      color: white;
      padding: 10px 20px;
      border-radius: 25px;
      font-size: 14px;
      font-weight: 600;
      box-shadow: 0 4px 15px rgba(0,0,0,0.2);
    `;

    document.body.appendChild(message);

    setTimeout(() => {
      if (message.parentNode) {
        message.remove();
      }
    }, 3000);
  }

  setupMessageListener() {
    console.log('📨 Instagram DM Tracker: Setting up message listener...');
    
    // Use a more robust approach - listen for all clicks and key presses
    // since Instagram's DOM structure changes frequently
    
    // Listen for clicks that are likely send buttons
    document.addEventListener('click', (event) => {
      const target = event.target;
      
      // Be much more specific about what constitutes a "send" action
      const ariaLabel = target.getAttribute('aria-label') || '';
      const buttonText = target.textContent || '';
      
      // Only trigger on elements that are likely to be send buttons
      const isSendButton = (
        ariaLabel.toLowerCase().includes('send') ||
        buttonText.toLowerCase().includes('send') ||
        // Look for common send button patterns
        (target.tagName === 'BUTTON' && target.closest('[role="textbox"]')) ||
        (target.tagName === 'SVG' && target.closest('button') && ariaLabel.toLowerCase().includes('send'))
      );
      
      if (isSendButton && window.location.pathname.includes('/direct/')) {
        console.log('🖱️ Send button clicked:', ariaLabel || buttonText);
        
        // Wait a bit and then try to auto-save
        setTimeout(() => {
          console.log('🤖 Triggering auto-save after send button click...');
          this.autoSaveCurrentUser();
        }, 1000);
      }
    });
    
    // Also listen for Enter key presses (common way to send messages)
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && !event.shiftKey && window.location.pathname.includes('/direct/')) {
        // Only trigger if Enter was pressed in a text input/textarea (likely message composition)
        const activeElement = document.activeElement;
        const isInMessageInput = (
          activeElement && (
            activeElement.tagName === 'TEXTAREA' ||
            activeElement.tagName === 'INPUT' ||
            activeElement.contentEditable === 'true' ||
            activeElement.getAttribute('role') === 'textbox'
          )
        );
        
        if (isInMessageInput) {
          console.log('⌨️ Enter pressed in message input, triggering auto-save...');
          setTimeout(() => {
            this.autoSaveCurrentUser();
          }, 1000);
        } else {
          console.log('⌨️ Enter pressed but not in message input');
        }
      }
    });
  }

  autoSaveCurrentUser() {
    console.log('🤖 Chrome Extension: Auto-save triggered after message sent');
    
    // Only save if we have detected a DM user and are in a DM conversation
    if (this.currentDMUser && window.location.pathname.includes('/direct/')) {
      const { username, fullName } = this.currentDMUser;
      console.log('💾 Saving user after message sent:', { username, fullName });
      
      // Check if user was already saved in this session (quick local check to avoid unnecessary API calls)
      if (!this.savedUsers.has(username)) {
        this.saveUserToDashboard(username, fullName, true); // true = auto-save
        // Note: savedUsers.add() is now called inside saveUserToDashboard after successful save
      } else {
        console.log('ℹ️ User already saved in this session, skipping auto-save');
        // Don't show "already tracked" message for auto-saves to prevent spam
      }
    } else {
      console.log('⚠️ No current DM user detected for auto-save');
    }
  }

  addSaveButton() {
    console.log('🔘 Instagram DM Tracker: Adding floating dashboard button');
    // Add CSS animations for notifications
    if (!document.getElementById('dm-tracker-styles')) {
      const style = document.createElement('style');
      style.id = 'dm-tracker-styles';
      style.textContent = `
        @keyframes slideIn {
          from {
            opacity: 0;
            transform: translateY(-20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        @keyframes slideOut {
          from {
            opacity: 1;
            transform: translateY(0);
          }
          to {
            opacity: 0;
            transform: translateY(-20px);
          }
        }
      `;
      document.head.appendChild(style);
    }

    // Add a floating logo button for manual dashboard access
    const manualSaveButton = document.createElement('button');
    manualSaveButton.id = 'dm-tracker-manual-save';
    
    // Create the logo image (no text, just the logo)
    const logoImg = document.createElement('img');
    logoImg.src = 'https://personaldash-l5kcgjs58-zack-athletebreats-projects.vercel.app/IGDMLOGO.png';
    logoImg.alt = 'Open Instagram DM Dashboard';
    logoImg.style.cssText = `
      width: 32px;
      height: 32px;
      object-fit: contain;
    `;
    
    manualSaveButton.appendChild(logoImg);
    manualSaveButton.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      z-index: 9999;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      border: none;
      padding: 8px;
      border-radius: 50%;
      cursor: pointer;
      box-shadow: 0 4px 15px rgba(0,0,0,0.2);
      transition: all 0.3s ease;
      width: 50px;
      height: 50px;
      display: flex;
      align-items: center;
      justify-content: center;
    `;

    manualSaveButton.addEventListener('mouseenter', () => {
      manualSaveButton.style.transform = 'scale(1.1)';
    });

    manualSaveButton.addEventListener('mouseleave', () => {
      manualSaveButton.style.transform = 'scale(1)';
    });

    manualSaveButton.addEventListener('click', () => {
      window.open('https://personaldash-l5kcgjs58-zack-athletebreats-projects.vercel.app/instagram-dms', '_blank');
    });

    document.body.appendChild(manualSaveButton);
  }
}

// Initialize the tracker
new InstagramDMTracker();
