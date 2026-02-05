import React, { useRef, useState } from 'react';
import {
  Card,
  CardContent,
  Button,
  Typography,
  Box,
  Alert,
  CircularProgress,
} from '@mui/material';
import { recognizeFace } from '../services/api';
import CameraAltIcon from '@mui/icons-material/CameraAlt';

function AttendanceScanner() {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [result, setResult] = useState(null);
  const fileInputRef = useRef(null);
  const videoRef = useRef(null);
  const [stream, setStream] = useState(null);

  const handleFileSelect = async (e) => {
    const file = e.target.files[0];
    if (file) {
      await processImage(file);
    }
  };

  const startCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 640 },
          height: { ideal: 480 },
        },
        audio: false,
      });

      setStream(mediaStream);

      // Set stream to video element after state update
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
          videoRef.current.play().catch((err) => {
            console.error('Play error:', err);
          });
        }
      }, 0);

      setMessage({
        type: 'success',
        text: 'Camera started. Click "Capture & Recognize" when ready.',
      });
    } catch (error) {
      console.error('Camera error:', error);
      let errorMsg = 'Could not access camera';
      if (error.name === 'NotAllowedError') {
        errorMsg = 'Camera permission denied. Please allow camera access.';
      } else if (error.name === 'NotFoundError') {
        errorMsg = 'No camera found on this device.';
      }
      setMessage({ type: 'error', text: errorMsg });
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      setStream(null);
      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }
    }
  };

  const capturePhoto = async () => {
    if (!videoRef.current) {
      setMessage({ type: 'error', text: 'Video not available' });
      return;
    }

    const video = videoRef.current;
    if (video.videoWidth === 0 || video.videoHeight === 0) {
      setMessage({
        type: 'error',
        text: 'Camera not ready. Please wait a moment and try again.',
      });
      return;
    }

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0);

    canvas.toBlob(async (blob) => {
      if (blob) {
        const file = new File([blob], 'capture.jpg', { type: 'image/jpeg' });
        await processImage(file);
        stopCamera();
      } else {
        setMessage({ type: 'error', text: 'Failed to capture photo' });
      }
    }, 'image/jpeg', 0.9);
  };

  const playAlarmSound = () => {
    // Create a simple beep sound using Web Audio API
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    oscillator.frequency.value = 800; // Hz
    oscillator.type = 'sine';
    
    gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
    
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.5);
  };

  const processImage = async (imageFile) => {
    setLoading(true);
    setMessage({ type: '', text: '' });
    setResult(null);

    try {
      console.log('Processing image:', imageFile.name, 'Size:', imageFile.size);
      const response = await recognizeFace(imageFile);
      console.log('Recognition response:', response);
      setMessage({ type: 'success', text: response.message });
      setResult(response);
    } catch (error) {
      console.error('Recognition error:', error);
      const errorMsg =
        error.response?.data?.error ||
        error.message ||
        'Failed to recognize face';
      
      // Play alarm if no face detected
      if (errorMsg.includes('No face detected') || errorMsg.includes('no face')) {
        playAlarmSound();
      }
      
      setMessage({
        type: 'error',
        text: errorMsg,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card
      sx={{
        background: 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)',
        borderRadius: '12px',
        boxShadow: '0 8px 32px rgba(31, 38, 135, 0.2)',
        border: 'none',
      }}
    >
      <CardContent sx={{ p: 4 }}>
        <Typography
          variant="h4"
          gutterBottom
          sx={{
            fontWeight: 'bold',
            color: '#1e3c72',
            mb: 3,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 1,
          }}
        >
          ✓ Mark Attendance
        </Typography>

        {message.text && (
          <Alert severity={message.type} sx={{ mb: 2 }}>
            {message.text}
          </Alert>
        )}

        {result && (
          <Alert severity="success" sx={{ mb: 2 }}>
            <Typography variant="body1">
              <strong>Employee:</strong> {result.employee.name}
            </Typography>
            <Typography variant="body2">
              <strong>Employee ID:</strong> {result.employee.employee_id}
            </Typography>
            <Typography variant="body2">
              <strong>Time:</strong>{' '}
              {new Date(result.attendance.check_in_time).toLocaleString()}
            </Typography>
          </Alert>
        )}

        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {!stream ? (
            <>
              <Button
                variant="contained"
                startIcon={<CameraAltIcon />}
                onClick={startCamera}
                fullWidth
                sx={{
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  py: 1.5,
                  fontWeight: 'bold',
                  borderRadius: '8px',
                  '&:hover': {
                    background: 'linear-gradient(135deg, #764ba2 0%, #667eea 100%)',
                    boxShadow: '0 8px 16px rgba(102, 126, 234, 0.4)',
                  },
                }}
              >
                📷 Use Camera
              </Button>
            </>
          ) : (
            <>
              <Box sx={{ textAlign: 'center', mb: 2 }}>
                <Typography variant="body2" color="textSecondary" sx={{ mb: 2, fontWeight: 'bold' }}>
                  Position your face in the center of the camera
                </Typography>
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  style={{
                    width: '100%',
                    maxWidth: '500px',
                    height: '400px',
                    borderRadius: '12px',
                    border: '3px solid #667eea',
                    backgroundColor: '#000',
                    display: 'block',
                    objectFit: 'cover',
                    transform: 'scaleX(-1)',
                    margin: '0 auto',
                    boxShadow: '0 8px 16px rgba(102, 126, 234, 0.3)',
                  }}
                />
              </Box>
              <Box sx={{ display: 'flex', gap: 1 }}>
                <Button
                  variant="contained"
                  onClick={capturePhoto}
                  disabled={loading}
                  fullWidth
                  sx={{
                    background: 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)',
                    py: 1.2,
                    fontWeight: 'bold',
                    borderRadius: '8px',
                    '&:hover': {
                      background: 'linear-gradient(135deg, #38ef7d 0%, #11998e 100%)',
                      boxShadow: '0 8px 16px rgba(17, 153, 142, 0.4)',
                    },
                  }}
                >
                  {loading ? <CircularProgress size={24} /> : '✓ Capture & Recognize'}
                </Button>
                <Button
                  variant="outlined"
                  onClick={stopCamera}
                  fullWidth
                  sx={{
                    borderColor: '#ff6b6b',
                    color: '#ff6b6b',
                    py: 1.2,
                    fontWeight: 'bold',
                    borderRadius: '8px',
                    '&:hover': {
                      borderColor: '#ff5252',
                      backgroundColor: 'rgba(255, 107, 107, 0.05)',
                    },
                  }}
                >
                  ✕ Cancel
                </Button>
              </Box>
            </>
          )}
        </Box>
      </CardContent>
    </Card>
  );
}

export default AttendanceScanner;
