import React, { useRef, useState } from 'react';
import {
  Card,
  CardContent,
  TextField,
  Button,
  Typography,
  Box,
  Alert,
  CircularProgress,
} from '@mui/material';
import { registerEmployee } from '../services/api';
import CameraAltIcon from '@mui/icons-material/CameraAlt';

function RegisterEmployee() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    employee_id: '',
  });
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [stream, setStream] = useState(null);
  const videoRef = useRef(null);
  const fileInputRef = useRef(null);

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImage(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreview(reader.result);
      };
      reader.readAsDataURL(file);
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
        text: 'Camera started. Click "Capture" when ready.',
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
    // Flip the image horizontally to match camera view
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0);

    canvas.toBlob((blob) => {
      if (blob) {
        const file = new File([blob], 'camera_capture.jpg', { type: 'image/jpeg' });
        setImage(file);
        
        // Create preview
        const reader = new FileReader();
        reader.onloadend = () => {
          setPreview(reader.result);
        };
        reader.readAsDataURL(blob);

        stopCamera();
        setMessage({
          type: 'success',
          text: 'Photo captured successfully. Click "Register Employee" to complete.',
        });
      } else {
        playAlarmSound();
        setMessage({ type: 'error', text: 'Failed to capture photo' });
      }
    }, 'image/jpeg', 0.9);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ type: '', text: '' });

    try {
      const formDataToSend = new FormData();
      formDataToSend.append('name', formData.name);
      formDataToSend.append('email', formData.email);
      formDataToSend.append('employee_id', formData.employee_id);
      formDataToSend.append('image', image);

      const response = await registerEmployee(formDataToSend);
      setMessage({ type: 'success', text: response.message });
      setFormData({ name: '', email: '', employee_id: '' });
      setImage(null);
      setPreview(null);
    } catch (error) {
      setMessage({
        type: 'error',
        text: error.response?.data?.error || 'Failed to register employee',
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
          📋 Register New Employee
        </Typography>

        {message.text && (
          <Alert severity={message.type} sx={{ mb: 2 }}>
            {message.text}
          </Alert>
        )}

        <form onSubmit={handleSubmit}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <TextField
              label="Full Name"
              name="name"
              value={formData.name}
              onChange={handleInputChange}
              required
              fullWidth
              variant="outlined"
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderRadius: '8px',
                  backgroundColor: '#fff',
                  '&:hover fieldset': {
                    borderColor: '#667eea',
                  },
                },
              }}
            />

            <TextField
              label="Email"
              name="email"
              type="email"
              value={formData.email}
              onChange={handleInputChange}
              required
              fullWidth
              variant="outlined"
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderRadius: '8px',
                  backgroundColor: '#fff',
                  '&:hover fieldset': {
                    borderColor: '#667eea',
                  },
                },
              }}
            />

            <TextField
              label="Employee ID"
              name="employee_id"
              value={formData.employee_id}
              onChange={handleInputChange}
              required
              fullWidth
              variant="outlined"
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderRadius: '8px',
                  backgroundColor: '#fff',
                  '&:hover fieldset': {
                    borderColor: '#667eea',
                  },
                },
              }}
            />

            {!stream ? (
              <Box sx={{ display: 'flex', gap: 1, flexDirection: 'column' }}>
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
              </Box>
            ) : (
              <Box sx={{ textAlign: 'center' }}>
                <Typography variant="body2" color="textSecondary" sx={{ mb: 2, fontWeight: 'bold' }}>
                  Position your face in the center
                </Typography>
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  style={{
                    width: '100%',
                    maxWidth: '400px',
                    height: '300px',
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
                <Box sx={{ display: 'flex', gap: 1, mt: 2 }}>
                  <Button
                    variant="contained"
                    onClick={capturePhoto}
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
                    ✓ Capture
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
              </Box>
            )}

            {preview && (
              <Box sx={{ mt: 2, textAlign: 'center' }}>
                <Typography variant="body2" color="textSecondary" sx={{ mb: 1 }}>
                  Photo Preview
                </Typography>
                <img
                  src={preview}
                  alt="Preview"
                  style={{
                    maxWidth: '100%',
                    maxHeight: '300px',
                    borderRadius: '8px',
                    border: '2px solid #ddd',
                  }}
                />
                <Typography variant="caption" display="block" sx={{ mt: 1 }}>
                  Ready to register with this photo
                </Typography>
              </Box>
            )}

            <Button
              type="submit"
              variant="contained"
              color="primary"
              disabled={loading || !image}
              fullWidth
              sx={{
                mt: 2,
                background: loading ? '#ccc' : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                py: 1.5,
                fontWeight: 'bold',
                borderRadius: '8px',
                fontSize: '1rem',
                '&:hover': {
                  background: 'linear-gradient(135deg, #764ba2 0%, #667eea 100%)',
                  boxShadow: '0 8px 16px rgba(102, 126, 234, 0.4)',
                },
                '&:disabled': {
                  background: '#ccc',
                },
              }}
            >
              {loading ? <CircularProgress size={24} /> : '✓ Register Employee'}
            </Button>
          </Box>
        </form>
      </CardContent>
    </Card>
  );
}

export default RegisterEmployee;