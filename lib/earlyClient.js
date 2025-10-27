const axios = require('axios');

const EARLY_API_BASE_URL = process.env.EARLY_API_BASE_URL || 'https://api.early.app';

/**
 * Early API Client
 * 
 * Based on Early API v4 documentation
 * Authentication: First get access token via /api/v4/developer/sign-in
 * Then use Bearer token for all subsequent requests
 */

/**
 * Get access token from Early API
 */
async function getAccessToken(apiKey, apiSecret) {
  try {
    const response = await axios.post(`${EARLY_API_BASE_URL}/api/v4/developer/sign-in`, {
      apiKey,
      apiSecret
    }, {
      headers: {
        'Content-Type': 'application/json'
      },
      timeout: 30000
    });
    
    return response.data.token;
  } catch (error) {
    throw new Error(handleApiError(error));
  }
}

/**
 * Create axios instance with authentication
 */
async function createClient(apiKey, apiSecret) {
  const token = await getAccessToken(apiKey, apiSecret);
  
  return axios.create({
    baseURL: EARLY_API_BASE_URL,
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    timeout: 30000
  });
}

/**
 * Test API connection
 */
async function testConnection(apiKey, apiSecret) {
  try {
    // Test by getting access token and then fetching activities
    const client = await createClient(apiKey, apiSecret);
    const response = await client.get('/api/v4/activities');
    
    return {
      success: true,
      message: 'Connection successful',
      activitiesCount: response.data.activities?.length || 0
    };
  } catch (error) {
    throw new Error(handleApiError(error));
  }
}

/**
 * Get activities from Early (no longer returns spaces/folders)
 */
async function getActivities(apiKey, apiSecret, folderId = null) {
  try {
    const client = await createClient(apiKey, apiSecret);
    const response = await client.get('/api/v4/activities');
    
    // Early API returns activities, inactiveActivities, and archivedActivities
    const allActivities = [
      ...(response.data.activities || []),
      ...(response.data.inactiveActivities || [])
    ];
    
    // Filter by folder if specified
    if (folderId) {
      return allActivities.filter(a => a.folderId === folderId);
    }
    
    return allActivities;
  } catch (error) {
    console.error('Get activities error:', error.message);
    return [];
  }
}

/**
 * Get folders from Early (spaces are now called folders)
 */
async function getFolders(apiKey, apiSecret) {
  try {
    const client = await createClient(apiKey, apiSecret);
    // Note: The API docs don't show a folders endpoint
    // Folders are referenced in activities via folderId
    // For now, return empty array
    return [];
  } catch (error) {
    console.error('Get folders error:', error.message);
    return [];
  }
}

/**
 * Create a single time entry in Early
 */
async function createTimeEntry(client, entry, options = {}) {
  try {
    // ActivityId is REQUIRED by Early API
    if (!options.activityId) {
      return {
        success: false,
        error: 'Activity ID is required - please map all projects to activities'
      };
    }

    // Transform Clockify entry to Early API v4 format
    const earlyEntry = {
      activityId: options.activityId,
      startedAt: entry.startDateTime,
      stoppedAt: entry.endDateTime,
      note: null
    };

    // Build note text with project and description
    let noteText = '';
    if (entry.description) {
      noteText = entry.description;
    } else if (entry.project) {
      noteText = entry.project;
      if (entry.task) {
        noteText += ` - ${entry.task}`;
      }
    }

    if (noteText) {
      earlyEntry.note = {
        text: noteText
      };
    }

    // Log the entry being sent for debugging
    console.log('Creating time entry:', JSON.stringify(earlyEntry, null, 2));

    const response = await client.post('/api/v4/time-entries', earlyEntry);
    
    return {
      success: true,
      entry: response.data
    };
  } catch (error) {
    console.error('Time entry creation failed:', error.response?.data || error.message);
    return {
      success: false,
      error: handleApiError(error)
    };
  }
}

/**
 * Import multiple time entries to Early
 */
async function importEntries(apiKey, apiSecret, entries, options = {}) {
  const client = await createClient(apiKey, apiSecret);
  const results = {
    successful: [],
    failed: []
  };

  const projectMappings = options.projectMappings || {};

  // Import entries sequentially to avoid rate limiting
  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i];
    
    try {
      // Get activity ID from project mapping
      const activityId = entry.project ? projectMappings[entry.project] : null;
      
      const result = await createTimeEntry(client, entry, { activityId });
      
      if (result.success) {
        results.successful.push({
          index: i,
          entry: entry,
          activityId: activityId,
          response: result.entry
        });
      } else {
        results.failed.push({
          index: i,
          entry: entry,
          activityId: activityId,
          error: result.error
        });
      }

      // Add small delay to avoid rate limiting (200ms between requests)
      if (i < entries.length - 1) {
        await new Promise(resolve => setTimeout(resolve, 200));
      }
    } catch (error) {
      results.failed.push({
        index: i,
        entry: entry,
        error: error.message
      });
    }
  }

  return results;
}

/**
 * Handle API errors
 */
function handleApiError(error) {
  if (error.response) {
    // Server responded with error
    const status = error.response.status;
    const data = error.response.data;
    
    // Try to extract meaningful error message
    let message = '';
    if (typeof data === 'string') {
      message = data;
    } else if (data?.message) {
      message = data.message;
    } else if (data?.error) {
      message = typeof data.error === 'string' ? data.error : JSON.stringify(data.error);
    } else if (data?.errors && Array.isArray(data.errors)) {
      message = data.errors.join(', ');
    } else {
      message = JSON.stringify(data);
    }
    
    if (status === 401) {
      return 'Authentication failed. Please check your API key and secret.';
    } else if (status === 403) {
      return 'Access forbidden. Check your API permissions.';
    } else if (status === 429) {
      return 'Rate limit exceeded. Please wait and try again.';
    } else if (status === 404) {
      return 'API endpoint not found. The API may have changed.';
    }
    
    return `API Error (${status}): ${message}`;
  } else if (error.request) {
    // Request made but no response
    return 'No response from Early API. Check your internet connection.';
  } else {
    // Error in request setup
    return error.message;
  }
}

/**
 * Get or create activity by name
 */
async function getOrCreateActivity(apiKey, apiSecret, name, folderId = null) {
  try {
    const client = await createClient(apiKey, apiSecret);
    
    // Get existing activities
    const activities = await getActivities(apiKey, apiSecret, folderId);
    
    // Find matching activity
    const existing = activities.find(a => 
      a.name.toLowerCase() === name.toLowerCase()
    );
    
    if (existing) {
      return existing.id;
    }

    // Create new activity if it doesn't exist
    // Note: We need a folderId to create an activity
    if (!folderId) {
      console.error('Cannot create activity without folderId');
      return null;
    }

    const response = await client.post('/api/v4/activities', {
      name: name,
      folderId: folderId,
      color: '#' + Math.floor(Math.random()*16777215).toString(16).padStart(6, '0')
    });

    return response.data.id;
  } catch (error) {
    console.error('Get or create activity error:', error.message);
    return null;
  }
}

module.exports = {
  testConnection,
  getActivities,
  getFolders,
  createTimeEntry,
  importEntries,
  getOrCreateActivity,
  getAccessToken
};
