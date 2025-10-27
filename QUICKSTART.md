# Quick Start Guide

## 1. Get Your Early API Credentials

1. Go to https://product.early.app
2. Navigate to **Settings** → **Integrations** → **API**
3. Click **"Generate new API Key & API Secret"**
4. **IMPORTANT:** Copy both values immediately - the secret is shown only once!

## 2. Start the Server

```bash
# Install dependencies (first time only)
npm install

# Start the server
npm start / npm run dev
```

The server will start at `http://localhost:3000`

## 3. Export Data from Clockify

1. Log in to Clockify
2. Go to **Reports** → **Detailed Report**
3. Select your date range
4. Click **Export** → **CSV**
5. Save the file

## 4. Import to Early

1. Open `http://localhost:3000` in your browser
2. Enter your Early API Key & Secret
3. Click **Test Connection**
4. Upload your Clockify CSV file
5. Click **Parse CSV**
6. (Optional) Select a default activity
7. Review the preview
8. Click **Start Import**

## That's It!

Your time entries are now in Early! 🎉

## Tips

- Start with a small date range to test
- The tool adds notes with project names
- Import takes ~200ms per entry (to avoid rate limiting)
- All times are converted to UTC automatically

## Need Help?

- See **README.md** for detailed documentation
