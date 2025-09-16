// Background script for Instagram DM Tracker
chrome.runtime.onInstalled.addListener(() => {
  console.log('Instagram DM Tracker extension installed');
});

// Listen for messages from content script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'saveUser') {
    // Handle user save request
    saveUserToDashboard(request.userData)
      .then(result => sendResponse({ success: true, result }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true; // Keep message channel open for async response
  }
});

async function saveUserToDashboard(userData) {
  try {
    const response = await fetch('https://personaldash-l5kcgjs58-zack-athletebreats-projects.vercel.app/api/instagram-dms', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(userData),
    });

    if (!response.ok) {
      throw new Error('Failed to save user');
    }

    return await response.json();
  } catch (error) {
    console.error('Error saving user to dashboard:', error);
    throw error;
  }
}

// Handle extension icon click
chrome.action.onClicked.addListener((tab) => {
  if (tab.url && tab.url.includes('instagram.com')) {
    // Open dashboard in new tab
    chrome.tabs.create({
      url: 'https://personaldash-l5kcgjs58-zack-athletebreats-projects.vercel.app/instagram-dms'
    });
  }
});
