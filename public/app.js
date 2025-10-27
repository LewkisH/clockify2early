let parsedEntries = [];
let apiKey = '';
let apiSecret = '';
let earlyActivities = [];
let projectMappings = {};

// Step 1: Test Connection
document.getElementById('testConnectionBtn').addEventListener('click', async () => {
  apiKey = document.getElementById('apiKey').value.trim();
  apiSecret = document.getElementById('apiSecret').value.trim();

  if (!apiKey || !apiSecret) {
    showStatus('connectionStatus', 'Please enter both API key and secret', 'error');
    return;
  }

  const btn = document.getElementById('testConnectionBtn');
  btn.disabled = true;
  btn.innerHTML = '<span class="loading"></span> Testing connection...';

  try {
    const response = await fetch('/api/test-connection', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ apiKey, apiSecret })
    });

    const data = await response.json();

    if (data.success) {
      showStatus('connectionStatus', '✓ Connection successful! You can now upload your CSV.', 'success');
      document.getElementById('step2').classList.remove('hidden');
      
      // Load activities
      loadActivities();
    } else {
      showStatus('connectionStatus', `✗ Connection failed: ${data.error}`, 'error');
    }
  } catch (error) {
    showStatus('connectionStatus', `✗ Error: ${error.message}`, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Test Connection';
  }
});

// Step 2: File Upload
const fileUpload = document.getElementById('fileUpload');
const csvFile = document.getElementById('csvFile');
const fileName = document.getElementById('fileName');
const parseBtn = document.getElementById('parseBtn');

fileUpload.addEventListener('click', () => csvFile.click());

fileUpload.addEventListener('dragover', (e) => {
  e.preventDefault();
  fileUpload.style.backgroundColor = '#f0f0ff';
});

fileUpload.addEventListener('dragleave', () => {
  fileUpload.style.backgroundColor = '';
});

fileUpload.addEventListener('drop', (e) => {
  e.preventDefault();
  fileUpload.style.backgroundColor = '';
  
  const files = e.dataTransfer.files;
  if (files.length > 0 && files[0].name.endsWith('.csv')) {
    csvFile.files = files;
    handleFileSelect();
  }
});

csvFile.addEventListener('change', handleFileSelect);

function handleFileSelect() {
  const file = csvFile.files[0];
  if (file) {
    fileName.textContent = `Selected: ${file.name}`;
    parseBtn.classList.remove('hidden');
  }
}

parseBtn.addEventListener('click', async () => {
  const file = csvFile.files[0];
  if (!file) return;

  const formData = new FormData();
  formData.append('file', file);

  parseBtn.disabled = true;
  parseBtn.innerHTML = '<span class="loading"></span> Parsing CSV...';

  try {
    const response = await fetch('/api/parse-csv', {
      method: 'POST',
      body: formData
    });

    const data = await response.json();

    if (data.success) {
      parsedEntries = data.entries;
      showStatus('parseStatus', `✓ Successfully parsed ${data.count} time entries!`, 'success');
      
      // Extract unique projects and show mapping interface
      const uniqueProjects = getUniqueProjects(parsedEntries);
      displayProjectMapping(uniqueProjects);
      
      document.getElementById('step3').classList.remove('hidden');
      document.getElementById('step4').classList.remove('hidden');
    } else {
      showStatus('parseStatus', `✗ Parse failed: ${data.error}`, 'error');
    }
  } catch (error) {
    showStatus('parseStatus', `✗ Error: ${error.message}`, 'error');
  } finally {
    parseBtn.disabled = false;
    parseBtn.textContent = 'Parse CSV';
  }
});

// Load Early Activities
async function loadActivities() {
  try {
    const response = await fetch('/api/activities', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ apiKey, apiSecret })
    });

    const data = await response.json();

    if (data.success && data.activities) {
      earlyActivities = data.activities;
      
      const select = document.getElementById('activitySelect');
      select.innerHTML = '<option value="">Select an activity...</option>';
      
      data.activities.forEach(activity => {
        const option = document.createElement('option');
        option.value = activity.id;
        option.textContent = activity.name;
        select.appendChild(option);
      });
    }
  } catch (error) {
    console.error('Failed to load activities:', error);
  }
}

// Get unique project names from parsed entries
function getUniqueProjects(entries) {
  const projects = new Set();
  entries.forEach(entry => {
    if (entry.project) {
      projects.add(entry.project);
    }
  });
  return Array.from(projects).sort();
}

// Fuzzy match to suggest activity for a project
function suggestActivity(projectName, activities) {
  const lowerProject = projectName.toLowerCase();
  
  // Try exact match first
  let match = activities.find(a => a.name.toLowerCase() === lowerProject);
  if (match) return match.id;
  
  // Try partial match
  match = activities.find(a => {
    const lowerActivity = a.name.toLowerCase();
    return lowerActivity.includes(lowerProject) || lowerProject.includes(lowerActivity);
  });
  if (match) return match.id;
  
  // Try keyword matching
  const projectKeywords = lowerProject.split(/[\s:,.-]+/).filter(w => w.length > 2);
  match = activities.find(a => {
    const activityName = a.name.toLowerCase();
    return projectKeywords.some(keyword => activityName.includes(keyword));
  });
  if (match) return match.id;
  
  return '';
}

// Display project mapping interface
function displayProjectMapping(projects) {
  const container = document.getElementById('projectMappingContainer');
  container.innerHTML = '<h3 style="margin-bottom: 15px;">Map Clockify Projects to Early Activities</h3>';
  
  if (projects.length === 0) {
    container.innerHTML += '<p style="color: #666;">No projects found in CSV</p>';
    return;
  }
  
  const table = document.createElement('div');
  table.style.cssText = 'display: grid; gap: 10px;';
  
  projects.forEach(project => {
    const row = document.createElement('div');
    row.style.cssText = 'display: grid; grid-template-columns: 1fr 1fr; gap: 15px; align-items: center; padding: 10px; background: #f9f9f9; border-radius: 6px;';
    
    const projectLabel = document.createElement('div');
    projectLabel.style.cssText = 'font-weight: 600; color: #333;';
    projectLabel.textContent = project;
    
    const activitySelect = document.createElement('select');
    activitySelect.style.cssText = 'padding: 8px; border: 2px solid #e0e0e0; border-radius: 6px; font-size: 0.95rem;';
    activitySelect.dataset.project = project;
    
    // Add options
    const defaultOption = document.createElement('option');
    defaultOption.value = '';
    defaultOption.textContent = '-- Select Activity --';
    activitySelect.appendChild(defaultOption);
    
    earlyActivities.forEach(activity => {
      const option = document.createElement('option');
      option.value = activity.id;
      option.textContent = `${activity.name} (${activity.color})`;
      activitySelect.appendChild(option);
    });
    
    // Auto-suggest
    const suggested = suggestActivity(project, earlyActivities);
    if (suggested) {
      activitySelect.value = suggested;
      projectMappings[project] = suggested;
    }
    
    // Update mapping on change
    activitySelect.addEventListener('change', (e) => {
      if (e.target.value) {
        projectMappings[project] = e.target.value;
      } else {
        delete projectMappings[project];
      }
      updateMappingStats();
      displayEntriesPreview(parsedEntries); // Refresh preview
    });
    
    row.appendChild(projectLabel);
    row.appendChild(activitySelect);
    table.appendChild(row);
  });
  
  container.appendChild(table);
  
  // Add mapping stats
  const stats = document.createElement('div');
  stats.id = 'mappingStats';
  stats.style.cssText = 'margin-top: 15px; padding: 10px; background: #e8f4f8; border-radius: 6px; font-size: 0.9rem;';
  container.appendChild(stats);
  
  updateMappingStats();
  
  // Also display the entries preview
  displayEntriesPreview(parsedEntries);
}

// Update mapping statistics
function updateMappingStats() {
  const stats = document.getElementById('mappingStats');
  if (!stats) return;
  
  const uniqueProjects = getUniqueProjects(parsedEntries);
  const mapped = Object.keys(projectMappings).length;
  const unmapped = uniqueProjects.length - mapped;
  
  let html = `<strong>Mapping Status:</strong> ${mapped} of ${uniqueProjects.length} projects mapped`;
  
  if (unmapped > 0) {
    html += ` <span style="color: #dc2626; font-weight: 600;">(${unmapped} unmapped - import will fail!)</span>`;
  } else {
    html += ` <span style="color: #059669; font-weight: 600;">✓ All projects mapped - ready to import!</span>`;
  }
  
  stats.innerHTML = html;
}

// Display entries preview
function displayEntriesPreview(entries) {
  const preview = document.getElementById('entriesPreview');
  preview.innerHTML = `<h3 style="margin-bottom: 15px;">Preview (${entries.length} entries)</h3>`;
  
  entries.slice(0, 10).forEach(entry => {
    const div = document.createElement('div');
    div.className = 'entry-item';
    
    // Find mapped activity for this project
    const activityId = entry.project ? projectMappings[entry.project] : null;
    const activity = activityId ? earlyActivities.find(a => a.id === activityId) : null;
    
    div.innerHTML = `
      <div><strong>${entry.project}</strong> ${entry.description ? `- ${entry.description}` : ''}</div>
      <div class="entry-time">${entry.startDate} ${entry.startTime} → ${entry.endTime} (${entry.duration})</div>
      ${activity ? `<div style="font-size: 0.85rem; color: #667eea; margin-top: 5px;">→ ${activity.name}</div>` : 
                    `<div style="font-size: 0.85rem; color: #d97706; margin-top: 5px;">⚠ No activity mapped</div>`}
    `;
    preview.appendChild(div);
  });

  if (entries.length > 10) {
    const more = document.createElement('div');
    more.className = 'entry-item';
    more.style.fontStyle = 'italic';
    more.textContent = `... and ${entries.length - 10} more entries`;
    preview.appendChild(more);
  }
}

// Step 4: Import
document.getElementById('importBtn').addEventListener('click', async () => {
  if (parsedEntries.length === 0) {
    showStatus('importStatus', 'No entries to import', 'error');
    return;
  }

  // Check if all projects are mapped
  const uniqueProjects = getUniqueProjects(parsedEntries);
  const unmappedProjects = uniqueProjects.filter(p => !projectMappings[p]);
  
  if (unmappedProjects.length > 0) {
    showStatus('importStatus', 
      `⚠️ Please map all projects to activities. Unmapped: ${unmappedProjects.join(', ')}`, 
      'error'
    );
    return;
  }

  const btn = document.getElementById('importBtn');
  btn.disabled = true;
  btn.innerHTML = '<span class="loading"></span> Importing...';

  document.getElementById('importProgress').classList.remove('hidden');
  updateProgress(0);

  // Simulate progress based on expected time (200ms per entry + overhead)
  const totalEntries = parsedEntries.length;
  const estimatedTimeMs = totalEntries * 220; // 200ms per entry + 20ms overhead
  const progressInterval = 100; // Update every 100ms
  let elapsed = 0;
  
  const progressTimer = setInterval(() => {
    elapsed += progressInterval;
    const percentage = Math.min(95, (elapsed / estimatedTimeMs) * 100);
    updateProgress(Math.round(percentage));
  }, progressInterval);

  try {
    const response = await fetch('/api/import', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        apiKey,
        apiSecret,
        entries: parsedEntries,
        projectMappings: projectMappings
      })
    });

    const data = await response.json();

    clearInterval(progressTimer);

    if (data.success) {
      updateProgress(100);
      showStatus('importStatus', 
        `✓ Import complete! Successfully imported ${data.imported} entries. ${data.failed > 0 ? `Failed: ${data.failed}` : ''}`, 
        'success'
      );
      
      // Show detailed results
      if (data.results.failed.length > 0) {
        const details = document.createElement('div');
        details.style.cssText = 'margin-top: 10px; padding: 10px; background: #fff3cd; border-radius: 6px; font-size: 0.9rem; max-height: 200px; overflow-y: auto;';
        details.innerHTML = '<strong>Failed entries:</strong><br>' + 
          data.results.failed.slice(0, 10).map(f => 
            `${f.entry.project} (${f.entry.startDate} ${f.entry.startTime}): ${f.error}`
          ).join('<br>');
        if (data.results.failed.length > 10) {
          details.innerHTML += `<br>... and ${data.results.failed.length - 10} more`;
        }
        document.getElementById('importStatus').appendChild(details);
      }
    } else {
      showStatus('importStatus', `✗ Import failed: ${data.error}`, 'error');
    }
  } catch (error) {
    clearInterval(progressTimer);
    showStatus('importStatus', `✗ Error: ${error.message}`, 'error');
  } finally {
    clearInterval(progressTimer);
    btn.disabled = false;
    btn.textContent = 'Start Import';
  }
});

// Helper functions
function showStatus(elementId, message, type) {
  const element = document.getElementById(elementId);
  element.className = `alert alert-${type}`;
  element.textContent = message;
  element.classList.remove('hidden');
}

function updateProgress(percent) {
  const fill = document.getElementById('progressFill');
  fill.style.width = `${percent}%`;
  fill.textContent = `${percent}%`;
}
