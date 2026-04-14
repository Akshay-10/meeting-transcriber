// popup/recorder.js

class AudioRecorder {
  constructor() {
    this.mediaRecorder = null;
    this.audioChunks = [];
    this.isRecording = false;
    this.stream = null;
  }

  async startRecording() {
    console.log("🔴 Recorder: Attempting to start...");
    
    if (this.isRecording) {
      console.log('⚠️ Already recording.');
      return Promise.resolve(); 
    }

    try {
      // getUserMedia triggers the browser permission prompt when needed.
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      console.log('🟢 Mic access granted!');
      this.audioChunks = []; 
      
      this.mediaRecorder = new MediaRecorder(this.stream);

      this.mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          this.audioChunks.push(event.data);
        }
      };

      this.mediaRecorder.onstop = () => {
        console.log('🟢 Recording stopped, cleaning up.');
        if (this.stream) {
          this.stream.getTracks().forEach(track => track.stop());
          this.stream = null;
        }
        this.isRecording = false;
      };

      this.mediaRecorder.start();
      this.isRecording = true;
      
      console.log('🟢 Recording started.');
      return Promise.resolve();
    } catch (error) {
      let errorMessage = `Error: ${error.message}`;

      if (error.name === 'NotAllowedError') {
        errorMessage = 'Microphone permission denied or blocked by browser settings.';
      } else if (error.name === 'NotFoundError') {
        errorMessage = 'No microphone device found. Connect a microphone and try again.';
      } else if (error.name === 'NotReadableError') {
        errorMessage = 'Microphone is busy in another app. Close other apps using mic and retry.';
      }
      
      console.error("❌ Recorderr Error:", errorMessage, error);
      const wrappedError = new Error(errorMessage);
      wrappedError.name = error.name || 'RecorderError';
      wrappedError.cause = error;
      throw wrappedError;
    }
  }

  async stopRecording() {
    if (!this.isRecording) {
      return null; 
    }

    return new Promise((resolve, reject) => {
      this.mediaRecorder.onstop = () => {
        const blob = new Blob(this.audioChunks, { type: 'audio/webm' });
        resolve(blob);
      };

      try {
        this.mediaRecorder.stop();
      } catch (error) {
        reject(error);
      }
    });
  }
}

// Expose globally
window.recorder = new AudioRecorder();
console.log("🟢 Recorder module loaded and attached to window.recorder");