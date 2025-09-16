# Instagram DMs Tracking System Setup Guide

This guide will help you set up the complete Instagram DMs tracking system with your personal dashboard and Chrome extension.

## Overview

The system consists of:
1. **Next.js Dashboard** - Web interface to view and manage Instagram DM contacts
2. **Notion Database** - Backend storage for user data
3. **Chrome Extension** - Tool to automatically save Instagram users when you send DMs

## Step 1: Set Up Notion Integration

### 1.1 Create Notion Integration

1. Go to https://www.notion.so/my-integrations
2. Click "New integration"
3. Give it a name like "Instagram DM Tracker"
4. Select your workspace
5. Copy the "Internal Integration Token" (you'll need this later)

### 1.2 Create Notion Database

1. Create a new page in Notion
2. Add a database by typing `/database` and selecting "Table"
3. Set up the following properties:

| Property Name | Type | Description |
|---------------|------|-------------|
| Username | Title | Instagram username (primary field) |
| Full Name | Text | User's full name |
| Profile Pic | URL | Profile picture URL |
| Last Message | Text | Most recent message |
| Last Message Time | Date | When the last message was sent |
| Message Count | Number | Total number of messages |
| Status | Select | Active, Inactive, or Pending |
| Tags | Multi-select | Custom tags (e.g., friend, client, prospect) |
| Notes | Text | Additional notes about the user |

4. Add some sample options to the Status select field:
   - Active
   - Inactive
   - Pending

5. Add some sample tags to the Tags multi-select field:
   - friend
   - client
   - prospect
   - business
   - instagram

### 1.3 Share Database with Integration

1. Click the "Share" button in the top right of your database
2. Click "Invite" and search for your integration name
3. Select your integration and click "Invite"
4. Copy the database ID from the URL (it's the part after the last `/`)

## Step 2: Configure Dashboard Environment

### 2.1 Install Dependencies

```bash
npm install @notionhq/client
```

### 2.2 Set Environment Variables

Create a `.env.local` file in your project root:

```env
NOTION_API_KEY=your_notion_integration_token_here
NOTION_DATABASE_ID=your_database_id_here
```

Replace the values with:
- `NOTION_API_KEY`: The integration token you copied from step 1.1
- `NOTION_DATABASE_ID`: The database ID you copied from step 1.3

### 2.3 Test the API

1. Start your development server: `npm run dev`
2. Navigate to `http://localhost:3000/instagram-dms`
3. You should see the Instagram DMs page with mock data initially
4. Try adding a new user to test the Notion integration

## Step 3: Install Chrome Extension

### 3.1 Load Extension in Chrome

1. Open Chrome and go to `chrome://extensions/`
2. Enable "Developer mode" in the top right
3. Click "Load unpacked"
4. Select the `chrome-extension` folder from your project
5. The extension should appear in your extensions list

### 3.2 Test Extension

1. Go to Instagram.com
2. Open any DM conversation
3. **Auto-Save Test**: Type a message and press Enter or click Send - the user should be automatically saved
4. **Manual Save Test**: You should see a "💾 Save to Dashboard" button appear for manual saves
5. Check your dashboard to see the new user
6. **Duplicate Test**: Try sending another message - you should see "Already tracked" notification

## Step 4: Customize and Enhance

### 4.1 Customize Dashboard

You can customize the dashboard by:
- Modifying the UI in `app/instagram-dms/page.tsx`
- Adding new fields to the Notion database
- Creating additional API endpoints
- Adding filtering and sorting features

### 4.2 Enhance Chrome Extension

You can enhance the extension by:
- Adding more Instagram selectors for better detection
- Implementing message history tracking
- Adding user analytics
- Creating custom tags and categories

### 4.3 Add Additional Features

Consider adding:
- **Message History**: Track all messages in conversations
- **Analytics**: View engagement metrics and trends
- **Export**: Export data to CSV or other formats
- **Notifications**: Get notified about new messages
- **Auto-tagging**: Automatically categorize users based on behavior

## Troubleshooting

### Common Issues

#### Dashboard Not Loading Data
- Check that your Notion API key is correct
- Verify the database ID is correct
- Ensure the database is shared with your integration
- Check the browser console for errors

#### Chrome Extension Not Working
- Make sure the extension is enabled
- Check that you're on Instagram.com
- Refresh the page and try again
- Look at the extension's console for errors

#### Can't Save Users
- Ensure your dashboard is running on localhost:3000
- Check that the Notion integration has write permissions
- Verify your environment variables are set correctly

### Debug Mode

To enable debug mode:

1. **Dashboard**: Add `console.log` statements in the API routes
2. **Extension**: Open DevTools and check the Console tab
3. **Notion**: Check the integration's activity log

## Security Considerations

### Data Privacy
- The extension only runs on Instagram pages
- User data is stored in your private Notion database
- No data is shared with third parties

### API Security
- Keep your Notion API key secure
- Don't commit `.env.local` to version control
- Consider implementing rate limiting for production

### Extension Permissions
- The extension only requests necessary permissions
- It only runs on Instagram.com
- No data is stored locally by the extension

## Production Deployment

### Deploy Dashboard
1. Deploy your Next.js app to Vercel, Netlify, or similar
2. Set environment variables in your hosting platform
3. Update the Chrome extension to use your production URL

### Update Extension
1. Update the API URLs in the extension files
2. Package the extension for distribution
3. Consider publishing to the Chrome Web Store

## Support

If you need help:
1. Check the troubleshooting section above
2. Look at the browser console for error messages
3. Verify your Notion integration is working
4. Ensure all environment variables are set correctly

## Next Steps

Once you have the basic system working, consider:

1. **Adding Analytics**: Track engagement and response times
2. **Message History**: Store and display conversation history
3. **Smart Categorization**: Automatically tag users based on behavior
4. **Integration**: Connect with other tools like CRM systems
5. **Mobile App**: Create a mobile version of the dashboard

The system is designed to be extensible, so you can easily add new features as your needs grow!
