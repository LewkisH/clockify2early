# NB!
- Time entries must have a minimum duration of 1 minute, they will be discarded if less.
- THIS IS FOR LOCAL USE ONLY, do not host or deploy this
- CHECK THE CSV, DESCRIPTIONS WILL BE TAKEN FROM CSV BUT CLOCKIFY MIGHT NOT EXPORT THEM PROPERLY




# Clockify to Early Migration Tool

A web-based tool to migrate your time tracking data from Clockify to Early (Timeular).

![Clockify to Early](https://img.shields.io/badge/Clockify-to-Early-blue)

## Features

- 📤 **CSV Upload** - Upload Clockify CSV exports through an intuitive web interface
- 🔄 **Automatic Parsing** - Automatically parses Clockify's time entry format
- 🔐 **Secure API Integration** - Securely connect to Early API with your credentials
- 🎯 **Activity Mapping** - Map Clockify projects to Early activities and spaces
- 📊 **Preview & Validation** - Preview entries before importing
- ⚡ **Batch Import** - Import all time entries with progress tracking
- 🎨 **Beautiful UI** - Clean, modern interface with visual feedback

## Prerequisites

- Node.js (v14 or higher)
- npm or yarn
- Early API credentials (API Key and Secret)

## Getting Your Early API Credentials

1. Log in to your Early/Timeular account at https://product.early.app
2. Go to Settings → Integrations → API
3. Click "Generate new API Key & API Secret"
4. Copy both values - you'll need them to configure the tool
5. **Important:** Save your API Secret immediately - it won't be shown again!

**Note:** The Early API documentation is available at https://developers.early.app/

The tool uses Early API v4 endpoints:
- `POST /api/v4/developer/sign-in` - Authentication
- `GET /api/v4/activities` - Get activities
- `POST /api/v4/time-entries` - Create time entries

## Installation

1. Clone or download this repository

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file in the root directory (copy from `.env.example`):
```bash
cp .env.example .env
```

4. (Optional) Edit `.env` to set your default configuration:
```env
EARLY_API_BASE_URL=https://api.early.app
PORT=3000
```

## Usage

### 1. Export Your Data from Clockify

1. Log in to Clockify
2. Go to Reports → Detailed Report
3. Select your date range
4. Click "Export" → "CSV"
5. Save the CSV file

### 2. Start the Migration Tool

```bash
npm start
```

For development with auto-reload:
```bash
npm run dev
```

### 3. Open the Web Interface

Navigate to: `http://localhost:3000`

### 4. Follow the Steps

#### Step 1: Configure Early API
- Enter your Early API Key
- Enter your Early API Secret
- Click "Test Connection" to verify your credentials

#### Step 2: Upload Clockify CSV
- Click to select or drag & drop your Clockify CSV export
- Click "Parse CSV" to process the file
- Review the parsed entries

#### Step 3: Configure Import Settings (Optional)
- Select a target Early Space (optional)
- Select a default Activity (optional)
- If not specified, the tool will use project names from Clockify

#### Step 4: Import to Early
- Review the preview of entries to be imported
- Click "Start Import"
- Monitor the progress bar
- Review the results

## CSV Format

The tool expects Clockify's "Detailed Report" CSV format with the following columns:

- Project
- Client
- Description
- Task
- User
- Group
- Email
- Tags
- Billable
- Start Date (MM/DD/YYYY)
- Start Time (HH:MM:SS)
- End Date (MM/DD/YYYY)
- End Time (HH:MM:SS)
- Duration (h)
- Duration (decimal)

## API Endpoints

The tool provides the following API endpoints:

- `GET /api/health` - Health check
- `POST /api/test-connection` - Test Early API connection
- `POST /api/parse-csv` - Parse uploaded CSV file
- `POST /api/folders` - Get Early folders (currently not used)
- `POST /api/activities` - Get Early activities
- `POST /api/import` - Import time entries to Early

## Troubleshooting

### Connection Issues

If you're having trouble connecting to the Early API:

1. Verify your API credentials are correct
2. Check that you have an active internet connection
3. Ensure the Early API base URL is correct
4. Check if there are any firewall restrictions

### Import Failures

If some entries fail to import:

- Check that the time entries don't overlap with existing entries
- Verify that all required fields are present in the CSV
- Ensure the date/time formats are correct
- Check the Early API rate limits

### CSV Parsing Errors

If the CSV fails to parse:

- Ensure you're using the "Detailed Report" export from Clockify
- Check that the CSV file is not corrupted
- Verify the file encoding is UTF-8
- Make sure all required columns are present

## Technical Details

### Project Structure

```
clockify2early/
├── lib/
│   ├── clockifyParser.js    # Clockify CSV parser
│   └── earlyClient.js        # Early API client
├── public/
│   ├── index.html            # Frontend UI
│   └── app.js                # Frontend JavaScript
├── uploads/                  # Temporary upload directory
├── server.js                 # Express server
├── package.json              # Dependencies
├── .env.example              # Environment variables template
└── README.md                 # This file
```

### Dependencies

- **express** - Web server framework
- **csv-parse** - CSV parsing library
- **axios** - HTTP client for API requests
- **multer** - File upload handling
- **cors** - Cross-origin resource sharing
- **dotenv** - Environment variable management

## Security Notes

- API credentials are never stored on the server
- Uploaded CSV files are deleted immediately after parsing
- All API requests use HTTPS
- Credentials are only transmitted over secure connections

## Limitations

- The tool processes entries sequentially to avoid API rate limits (100ms delay between requests)
- Large CSV files with thousands of entries may take several minutes to import
- The Early API endpoints may vary - adjust `lib/earlyClient.js` if needed based on actual API documentation

## API Documentation Notes

This tool is built based on the **Early API v4** documentation. The implementation uses:

- **Authentication:** Bearer token obtained via `/api/v4/developer/sign-in` with API Key & Secret
- **Activities:** Retrieved via `/api/v4/activities` 
- **Time Entries:** Created via `POST /api/v4/time-entries` with:
  - `activityId` (optional)
  - `startedAt` (ISO 8601 timestamp)
  - `stoppedAt` (ISO 8601 timestamp)
  - `note` object with `text` field (optional)

Key features:
- Time entries must have a minimum duration of 1 minute
- Timestamps are in UTC format: `YYYY-MM-DDTHH:mm:ss.SSS`
- Overlapping entries are handled automatically by the API
- Notes can include tags and mentions using special syntax

If you encounter API issues, verify:
1. Your API credentials are valid and up-to-date
2. The base URL is correct: `https://api.early.app`
3. You have the necessary permissions to create time entries
4. Your time entries don't have invalid timestamps

## Contributing

Feel free to submit issues or pull requests if you find bugs or want to add features.

## License

MIT

## Disclaimer

This tool is not officially affiliated with Clockify or Early (Timeular). Use at your own risk and always backup your data before migration.
