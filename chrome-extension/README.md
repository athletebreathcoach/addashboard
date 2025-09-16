# Instagram DM Tracker Chrome Extension

A Chrome extension that helps you track Instagram DMs and save user profiles to your personal dashboard.

## Features

- 🔍 **Automatic Detection**: Automatically detects when you're in an Instagram DM conversation
- 💬 **Auto-Save on Send**: Automatically saves users when you send a message
- 💾 **One-Click Save**: Save user profiles with a single click
- 📊 **Dashboard Integration**: Seamlessly integrates with your personal dashboard
- 📈 **Real-time Stats**: View statistics about your tracked conversations
- 🎯 **Smart UI**: Beautiful floating buttons that appear when needed
- 🔄 **Duplicate Prevention**: Prevents saving the same user multiple times

## Installation

### 1. Load the Extension in Chrome

1. Open Chrome and navigate to `chrome://extensions/`
2. Enable "Developer mode" in the top right corner
3. Click "Load unpacked" and select the `chrome-extension` folder
4. The extension should now appear in your extensions list

### 2. Set Up Your Dashboard

1. Make sure your Next.js dashboard is running on `http://localhost:3000`
2. Set up your Notion integration (see dashboard setup below)
3. The extension will automatically connect to your dashboard

## Usage

### Automatic Tracking

1. Navigate to Instagram and open any DM conversation
2. The extension will automatically detect the conversation
3. **Auto-Save**: When you send a message (press Enter or click Send), the user is automatically saved to your dashboard
4. **Manual Save**: A "💾 Save to Dashboard" button will appear in the top-right corner for manual saves
5. **Duplicate Prevention**: The extension prevents saving the same user multiple times in one session

### Manual Tracking

1. Click the extension icon in your Chrome toolbar
2. Use the popup to:
   - View current stats
   - Manually save the current user
   - Open your dashboard
   - Refresh statistics

### Floating Dashboard Button

- A floating "📊 Dashboard" button will appear in the bottom-right corner on Instagram
- Click it to quickly open your dashboard in a new tab

## Dashboard Setup

### Notion Integration

1. Create a new Notion integration at https://www.notion.so/my-integrations
2. Create a new database in Notion with the following properties:
   - **Username** (Title)
   - **Full Name** (Text)
   - **Profile Pic** (URL)
   - **Last Message** (Text)
   - **Last Message Time** (Date)
   - **Message Count** (Number)
   - **Status** (Select: Active, Inactive, Pending)
   - **Tags** (Multi-select)
   - **Notes** (Text)

3. Share the database with your integration
4. Copy the database ID from the URL
5. Set up environment variables in your dashboard:

```env
NOTION_API_KEY=your_notion_integration_token
NOTION_DATABASE_ID=your_database_id
```

## Configuration

### API Endpoint

The extension is configured to connect to `http://localhost:3000/api/instagram-dms`. If your dashboard is running on a different URL, update the following files:

- `content.js` - Line with `fetch('http://localhost:3000/api/instagram-dms'`
- `background.js` - Line with `fetch('http://localhost:3000/api/instagram-dms'`
- `popup.js` - Line with `fetch('http://localhost:3000/api/instagram-dms'`

### Permissions

The extension requires the following permissions:
- `activeTab`: To access the current Instagram tab
- `storage`: To store extension settings
- `scripting`: To inject content scripts
- `https://www.instagram.com/*`: To run on Instagram
- `http://localhost:3000/*`: To connect to your dashboard

## Troubleshooting

### Extension Not Working

1. Make sure the extension is enabled in Chrome
2. Check that you're on an Instagram page
3. Refresh the page and try again
4. Check the browser console for any errors

### Can't Save Users

1. Ensure your dashboard is running on `http://localhost:3000`
2. Check that your Notion integration is properly configured
3. Verify your environment variables are set correctly
4. Check the browser console for API errors

### Stats Not Loading

1. Make sure your dashboard API is working
2. Check that the Notion database is accessible
3. Verify your API key has the correct permissions

## Development

### File Structure

```
chrome-extension/
├── manifest.json      # Extension configuration
├── content.js         # Content script (runs on Instagram)
├── background.js      # Background script
├── popup.html         # Extension popup UI
├── popup.js           # Popup functionality
└── README.md          # This file
```

### Making Changes

1. Edit the relevant files
2. Go to `chrome://extensions/`
3. Click the refresh icon on your extension
4. Test your changes

### Debugging

1. Open Chrome DevTools
2. Go to the Extensions tab
3. Click "inspect views" for background or popup
4. Check the console for any errors

## Privacy & Security

- The extension only runs on Instagram pages
- User data is sent directly to your dashboard
- No data is stored by the extension itself
- All communication is done over HTTPS/localhost

## Support

If you encounter any issues:

1. Check the troubleshooting section above
2. Look at the browser console for error messages
3. Verify your Notion integration is working
4. Ensure your dashboard is running and accessible

## License

This extension is part of your personal dashboard project. Feel free to modify and use as needed.
