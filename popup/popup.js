document.addEventListener('DOMContentLoaded', () => {
  console.log("Popup loaded successfully.");
  
  const statusDisplay = document.getElementById('status-display');
  const startBtn = document.getElementById('start-btn');
  const endBtn = document.getElementById('end-btn');
  const permissionHelp = document.getElementById('permission-help');
  const permissionHelpText = document.getElementById('permission-help-text');
  const openMicSettingsBtn = document.getElementById('open-mic-settings-btn');
  const openExtensionsBtn = document.getElementById('open-extensions-btn');

  // CHECK: Does the recorder exist?
  if (typeof window.recorder === 'undefined') {
    console.error("❌ ERROR: window.recorder is not defined! Check script order in popup.html.");
    statusDisplay.textContent = "Error: Script Load Failed";
    startBtn.disabled = true;
    return; // Stop execution here
  }

  const recorder = window.recorder;
  let currentFileBlob = null;

  function showPermissionHelp(message) {
    permissionHelpText.textContent = message;
    permissionHelp.classList.remove('hidden');
  }

  function hidePermissionHelp() {
    permissionHelp.classList.add('hidden');
  }

  function updateUI(state) {
    let statusText = 'Idle';
    let statusClass = 'idle';

    if (state === 'recording') {
      statusText = 'Recording...';
      statusClass = 'recording';
    } else if (state === 'stopped') {
      statusText = 'Stopped';
      statusClass = 'stopped';
    } else if (state === 'blocked') {
      statusText = 'Mic Blocked';
      statusClass = 'blocked';
    }

    statusDisplay.textContent = statusText;
    statusDisplay.className = `status ${statusClass}`;

    if (state === 'idle') {
      startBtn.disabled = false;
      endBtn.disabled = true;
    } else if (state === 'recording') {
      startBtn.disabled = true;
      endBtn.disabled = false;
    } else if (state === 'stopped') {
      startBtn.disabled = false;
      endBtn.disabled = true;
    } else if (state === 'blocked') {
      startBtn.disabled = false;
      endBtn.disabled = true;
    }
  }

  async function loadState() {
    try {
      const result = await chrome.storage.local.get(['sessionState']);
      const currentState = result.sessionState || 'idle';
      updateUI(currentState);
      if (currentState === 'blocked') {
        showPermissionHelp('Microphone access is blocked. Open mic settings, allow access, then reload this extension.');
      } else {
        hidePermissionHelp();
      }
      console.log("Loaded state:", currentState);
    } catch (error) {
      console.error('Load state error:', error);
      updateUI('idle');
      hidePermissionHelp();
    }
  }

  async function setState(newState) {
    try {
      await chrome.storage.local.set({ sessionState: newState });
      updateUI(newState);
    } catch (error) {
      console.error('Save state error:', error);
    }
  }

  async function onStartSession() {
    console.log("👆 Start clicked");
    hidePermissionHelp();

    try {
      await recorder.startRecording();
      await setState('recording');
    } catch (error) {
      console.error("❌ Mic error:", error);
      const blocked = error.name === 'NotAllowedError';
      await setState(blocked ? 'blocked' : 'idle');
      if (error.name === 'NotAllowedError') {
        showPermissionHelp('Microphone access is blocked. Open mic settings, allow access, then reload this extension.');
      } else if (error.name === 'NotFoundError') {
        showPermissionHelp('No microphone detected. Connect a mic and try Start Session again.');
      } else {
        alert(`Could not start recording: ${error.message}`);
      }
    }
  }

  async function onStopSession() {
    console.log("👆 End button clicked!");
    try {
      const blob = await recorder.stopRecording();

      if (!blob || blob.size === 0) {
        alert('No audio recorded.');
        return;
      }

      currentFileBlob = blob;
      
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.download = 'recording.webm';
      
      document.body.appendChild(a);
      a.click();
      
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      alert('Download started: recording.webm');
      await setState('stopped');
    } catch (error) {
      console.error("Stop error:", error);
      alert('Error stopping recording.');
    }
  }

  // Attach listeners
  startBtn.addEventListener('click', onStartSession);
  endBtn.addEventListener('click', onStopSession);
  openMicSettingsBtn.addEventListener('click', () => {
    chrome.tabs.create({ url: 'chrome://settings/content/microphone' });
  });
  openExtensionsBtn.addEventListener('click', () => {
    chrome.tabs.create({ url: 'chrome://extensions/' });
  });

  console.log("Event listeners attached.");
  
  loadState();
});