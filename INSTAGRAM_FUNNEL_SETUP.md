# Instagram Funnel Tracking System Setup

This system allows you to track Instagram DMs by funnel, helping you measure the effectiveness of your Instagram ad campaigns and follow-up strategies.

## 🚀 Quick Start

### 1. Set Up Notion Database

You only need your existing Notion database with one additional column:

#### Add Funnel Column to Your Existing Database
Add this property to your current Instagram users database:
- **Funnel** (Select) - The funnel name (e.g., "Q1 2024 Instagram Campaign")

Your complete database should have these properties:
- **Username** (Title) - The Instagram username
- **Full Name** (Rich Text) - The person's full name
- **Profile Pic** (URL) - Profile picture URL
- **Last Message** (Rich Text) - Content of the last message
- **Last Message Time** (Date) - When the last message was sent
- **Message Count** (Number) - Total messages in conversation
- **Status** (Select) - active, inactive, pending
- **Tags** (Multi-select) - Any tags you want to assign
- **Notes** (Rich Text) - Additional notes
- **Funnel** (Select) - The funnel this user belongs to

### 2. Environment Variables

Your existing `.env.local` file should already have:
```bash
NOTION_API_KEY=your_notion_api_key
NOTION_DATABASE_ID=your_instagram_users_database_id
```

### 3. Install Chrome Extension

1. Load the `chrome-extension` folder as an unpacked extension in Chrome
2. Navigate to Instagram DMs
3. The extension will automatically detect conversations and show the active funnel

## 📊 How It Works

### Setting Active Funnel
1. Go to your Instagram DMs dashboard
2. Use the "Active Funnel" dropdown in the header
3. Select an existing funnel or click "+" to add a new one
4. The selected funnel becomes active for new DMs

### Tracking DMs
1. When you send a DM on Instagram, the Chrome extension automatically saves the user
2. Users are automatically assigned to your active funnel
3. Track metrics per funnel in your dashboard

### Funnel Metrics
- **Users per funnel** - How many people you've engaged with
- **Active conversations** - Ongoing conversations
- **Conversion tracking** - Monitor your progress toward goals

## 🎯 Best Practices

### Funnel Naming
- Use descriptive names: "Q1 2024 - Small Business Owners"
- Include campaign details: "Instagram Story Ads - Web Design Services"

### Target Audience
- Be specific: "Small business owners, 25-45, interested in web design"
- Include demographics and interests

### Conversion Goals
- Set clear objectives: "Book 10 sales calls this month"
- Track progress regularly

## 🔧 Troubleshooting

### Chrome Extension Not Working
- Make sure you're on Instagram DMs page
- Check browser console for errors
- Verify the extension is loaded

### Data Not Syncing
- Check your Notion API key
- Verify database IDs are correct
- Check network tab for API errors

### Funnel Not Showing
- Ensure at least one funnel is marked as "Active"
- Refresh the page after making changes

## 📈 Advanced Features

### Multiple Funnels
- Create different funnels for different campaigns
- Only one funnel can be active at a time
- Switch between funnels as campaigns change

### User Management
- Assign users to specific funnels
- Track conversation status
- Add notes and tags for follow-up

### Analytics
- Monitor DM volume per funnel
- Track conversion rates
- Measure campaign effectiveness

## 🚀 Next Steps

1. **Set up your first funnel** with your current Instagram campaign
2. **Start tracking DMs** as you engage with new followers
3. **Analyze results** to optimize your funnel strategy
4. **Scale successful funnels** and iterate on what works

## 💡 Tips for Success

- **Consistency**: Use the same funnel for related campaigns
- **Tracking**: Regularly review your funnel metrics
- **Optimization**: Adjust your approach based on data
- **Integration**: Combine with other marketing tools for full funnel visibility

---

Need help? Check the console logs or review the API responses for debugging information.
