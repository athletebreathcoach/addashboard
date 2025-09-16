// Popup script for Instagram DM Tracker
document.addEventListener('DOMContentLoaded', function() {
  const statusIndicator = document.getElementById('status-indicator');
  const statusText = document.getElementById('status-text');
  const statusDescription = document.getElementById('status-description');
  const totalUsers = document.getElementById('total-users');
  const activeChats = document.getElementById('active-chats');
  const openDashboardBtn = document.getElementById('open-dashboard');
  const saveCurrentBtn = document.getElementById('save-current');
  const refreshStatsBtn = document.getElementById('refresh-stats');

  // Check if we're on Instagram
  chrome.tabs.query({ active: true, currentWindow: true }, function(tabs) {
    const currentTab = tabs[0];
    const isInstagram = currentTab.url && currentTab.url.includes('instagram.com');
    
    if (isInstagram) {
      statusIndicator.classList.remove('inactive');
      statusText.textContent = 'Active';
      statusDescription.textContent = 'Instagram detected - ready to track DMs';
    } else {
      statusIndicator.classList.add('inactive');
      statusText.textContent = 'Inactive';
      statusDescription.textContent = 'Please navigate to Instagram to use this extension';
    }
  });

  // Load stats from dashboard
  async function loadStats() {
    try {
      const response = await fetch('https://personaldash-l5kcgjs58-zack-athletebreats-projects.vercel.app/api/instagram-dms');
      if (response.ok) {
        const users = await response.json();
        totalUsers.textContent = users.length;
        const activeCount = users.filter(user => user.status === 'active').length;
        activeChats.textContent = activeCount;
      } else {
        totalUsers.textContent = '?';
        activeChats.textContent = '?';
      }
    } catch (error) {
      console.error('Error loading stats:', error);
      totalUsers.textContent = '?';
      activeChats.textContent = '?';
    }
  }

  // Open dashboard
  openDashboardBtn.addEventListener('click', function() {
    chrome.tabs.create({
      url: 'https://personaldash-l5kcgjs58-zack-athletebreats-projects.vercel.app/instagram-dms'
    });
  });

  // Save current user
  saveCurrentBtn.addEventListener('click', function() {
    chrome.tabs.query({ active: true, currentWindow: true }, function(tabs) {
      const currentTab = tabs[0];
      if (currentTab.url && currentTab.url.includes('instagram.com')) {
        chrome.tabs.sendMessage(currentTab.id, { action: 'saveCurrentUser' }, function(response) {
          if (response && response.success) {
            showNotification('User saved successfully!', 'success');
            loadStats(); // Refresh stats
          } else {
            showNotification('Failed to save user', 'error');
          }
        });
      } else {
        showNotification('Please navigate to Instagram first', 'warning');
      }
    });
  });

  // Refresh stats
  refreshStatsBtn.addEventListener('click', function() {
    loadStats();
    showNotification('Stats refreshed!', 'success');
  });

  // Show notification
  function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.textContent = message;
    notification.style.cssText = `
      position: fixed;
      top: 10px;
      left: 50%;
      transform: translateX(-50%);
      background: ${type === 'success' ? '#10b981' : type === 'error' ? '#ef4444' : '#3b82f6'};
      color: white;
      padding: 8px 16px;
      border-radius: 20px;
      font-size: 12px;
      font-weight: 500;
      z-index: 1000;
      animation: slideIn 0.3s ease;
    `;

    document.body.appendChild(notification);

    setTimeout(() => {
      notification.style.animation = 'slideOut 0.3s ease';
      setTimeout(() => {
        if (notification.parentNode) {
          notification.remove();
        }
      }, 300);
    }, 2000);
  }

  // Add CSS animations
  const style = document.createElement('style');
  style.textContent = `
    @keyframes slideIn {
      from {
        opacity: 0;
        transform: translateX(-50%) translateY(-20px);
      }
      to {
        opacity: 1;
        transform: translateX(-50%) translateY(0);
      }
    }
    
    @keyframes slideOut {
      from {
        opacity: 1;
        transform: translateX(-50%) translateY(0);
      }
      to {
        opacity: 0;
        transform: translateX(-50%) translateY(-20px);
      }
    }
  `;
  document.head.appendChild(style);

  // Load initial stats
  loadStats();
});
