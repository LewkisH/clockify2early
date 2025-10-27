const fs = require('fs');
const { parse } = require('csv-parse/sync');

/**
 * Parse Clockify CSV export file
 * @param {string} filePath - Path to the CSV file
 * @returns {Promise<Array>} - Array of parsed time entries
 */
async function parseClockifyCSV(filePath) {
  try {
    // Read the CSV file
    const fileContent = fs.readFileSync(filePath, 'utf-8');
    
    // Parse CSV
    const records = parse(fileContent, {
      columns: true,
      skip_empty_lines: true,
      trim: true
    });

    // Transform Clockify entries to a standardized format
    const entries = records.map(record => {
      const startDateTime = combineDateTimeToISO(record['Start Date'], record['Start Time']);
      const endDateTime = combineDateTimeToISO(record['End Date'], record['End Time']);

      return {
        project: record['Project'] || 'Untitled',
        client: record['Client'] || '',
        description: record['Description'] || '',
        task: record['Task'] || '',
        user: record['User'] || '',
        email: record['Email'] || '',
        tags: record['Tags'] ? record['Tags'].split(',').map(t => t.trim()) : [],
        billable: record['Billable'] === 'Yes',
        startDate: record['Start Date'],
        startTime: record['Start Time'],
        endDate: record['End Date'],
        endTime: record['End Time'],
        duration: record['Duration (h)'],
        durationDecimal: parseFloat(record['Duration (decimal)']) || 0,
        startDateTime,
        endDateTime
      };
    });

    return entries;
  } catch (error) {
    throw new Error(`Failed to parse CSV: ${error.message}`);
  }
}

/**
 * Combine date and time strings to ISO format
 * @param {string} dateStr - Date in MM/DD/YYYY or DD/MM/YYYY format
 * @param {string} timeStr - Time in HH:MM:SS format
 * @returns {string} - ISO 8601 datetime string in UTC
 */
function combineDateTimeToISO(dateStr, timeStr) {
  try {
    // Parse date - could be MM/DD/YYYY or DD/MM/YYYY
    const parts = dateStr.split('/');
    const timeParts = timeStr.split(':');
    
    // Determine format by checking if first part is > 12 (must be day)
    let month, day, year;
    
    if (parseInt(parts[0]) > 12) {
      // First part is day (DD/MM/YYYY format)
      [day, month, year] = parts;
    } else if (parseInt(parts[1]) > 12) {
      // Second part is day (MM/DD/YYYY format)
      [month, day, year] = parts;
    } else {
      // Ambiguous - default to DD/MM/YYYY (European format - Clockify default)
      [day, month, year] = parts;
    }
    
    const [hours, minutes, seconds] = timeParts;
    
    // Create date string in ISO format without timezone indicator
    // Early API wants format: YYYY-MM-DDTHH:mm:ss.SSS (NO 'Z' at the end)
    // Example from API docs: "2016-12-31T23:59:58.987"
    // Note: Clockify doesn't provide milliseconds, so we'll use .000
    const isoString = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}T${hours.padStart(2, '0')}:${minutes.padStart(2, '0')}:${seconds.padStart(2, '0')}.000`;
    
    return isoString;
  } catch (error) {
    console.error('Error parsing date/time:', dateStr, timeStr, error);
    return new Date().toISOString();
  }
}

/**
 * Validate parsed entries
 * @param {Array} entries - Array of parsed entries
 * @returns {Object} - Validation result
 */
function validateEntries(entries) {
  const errors = [];
  const warnings = [];

  entries.forEach((entry, index) => {
    // Check for required fields
    if (!entry.startDateTime || !entry.endDateTime) {
      errors.push(`Entry ${index + 1}: Missing start or end time`);
    }

    // Check if end time is after start time
    if (new Date(entry.endDateTime) <= new Date(entry.startDateTime)) {
      errors.push(`Entry ${index + 1}: End time must be after start time`);
    }

    // Check if duration is reasonable (less than 24 hours)
    if (entry.durationDecimal > 24) {
      warnings.push(`Entry ${index + 1}: Duration exceeds 24 hours (${entry.durationDecimal}h)`);
    }

    // Warn if no project name
    if (!entry.project || entry.project === 'Untitled') {
      warnings.push(`Entry ${index + 1}: No project name specified`);
    }
  });

  return {
    valid: errors.length === 0,
    errors,
    warnings
  };
}

module.exports = {
  parse: parseClockifyCSV,
  validate: validateEntries
};
