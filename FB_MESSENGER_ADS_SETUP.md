# Facebook Messenger Ads Tracker - Notion Setup

This guide will help you set up the Facebook Messenger Ads Tracker with Notion integration.

## Database Information

✅ **Database Created Successfully!**

- **Database Name**: FB Messenger Ads Tracker
- **Database ID**: `55e3d850259348909f2eb156ab30317f`
- **Location**: Under "Follower Funnel Dashboard" page (next to your IG Ad Tracker)
- **Database URL**: https://www.notion.so/55e3d850259348909f2eb156ab30317f

## Environment Variables Setup

Add the following environment variable to your `.env.local` file in the project root:

```env
NOTION_API_KEY=your_notion_integration_token_here
NOTION_MESSENGER_ADS_DB_ID=55e3d850259348909f2eb156ab30317f
```

### Required Environment Variables:
- `NOTION_API_KEY`: Your Notion integration token (same as used for IG Ad Tracker)
- `NOTION_MESSENGER_ADS_DB_ID`: The database ID for FB Messenger Ads (provided above)

## Database Schema

The Notion database has been created with the following properties:

### Input Fields:
- **Name** (Title) - Auto-generated from date
- **Date** (Date) - Date of the ad metrics
- **Ad Spend (USD)** (Number) - Daily ad spending
- **Impressions** (Number) - Total ad impressions
- **Link Clicks** (Number) - Number of link clicks
- **Messages** (Number) - Messages received
- **15 Calls Booked** (Number) - 15-minute calls booked
- **15 Calls Taken** (Number) - 15-minute calls taken
- **60 Calls Booked** (Number) - 60-minute calls booked
- **60 Calls Taken** (Number) - 60-minute calls taken
- **New Clients** (Number) - New clients acquired
- **Contracted Revenue** (Number) - Revenue contracted
- **Collected Revenue** (Number) - Revenue collected
- **Keywords** (Text) - Target keywords for the day
- **Notes** (Text) - Daily notes and observations

## How to Use

1. **Navigate to FB Messenger Ads**: Use the sidebar navigation
2. **Select Month**: Choose the month you want to track
3. **Enter Daily Data**: Fill in the metrics for each day
4. **View KPIs**: See real-time calculated KPIs with color-coded performance
5. **Dashboard**: Access monthly summaries via the dashboard

## KPI Calculations

The system automatically calculates these KPIs based on your Google Sheet formulas:

### Cost Metrics:
- Cost per Impression (Target: < $30)
- Cost per Click (Target: < $4)
- Cost per Message (Target: < $10, Max: $30)
- Cost per Call Booked/Taken (15min/60min)
- Cost per New Client (Target: < $750, Max: $1500)

### Performance Metrics:
- Click-Through Rate (CTR) (Target: > 1%)
- Show-Up Rates (15min: > 65%, 60min: > 75%)
- Call Closing Rate (Target: > 30%)
- Messages Conversion Rate
- Contracted ROI (Target: > 400%)
- Collected ROI (Target: > 200%)

## Color-Coded Performance:
- 🟢 **Green**: Meeting targets
- 🟡 **Yellow**: Warning range (between target and max)
- 🔴 **Red**: Needs attention (outside acceptable range)

## Troubleshooting

If you encounter issues:

1. **Check Environment Variables**: Ensure `NOTION_MESSENGER_ADS_DB_ID` is set correctly
2. **Verify Notion API Key**: Make sure your `NOTION_API_KEY` is valid
3. **Database Permissions**: Ensure your Notion integration has access to the database
4. **Local Fallback**: The system will use local JSON storage if Notion is not configured

## Data Storage

- **Primary**: Notion database (when configured)
- **Fallback**: Local JSON file at `data/messenger-ads.json`
- **Sync**: Data automatically syncs between web app and Notion

## Next Steps

1. Add the environment variable to your `.env.local` file
2. Restart your development server
3. Navigate to `/messenger-ads` to start tracking
4. Use `/messenger-ads/dashboard` for monthly summaries

The database is ready to use and located right next to your existing IG Ad Tracker for easy access!
