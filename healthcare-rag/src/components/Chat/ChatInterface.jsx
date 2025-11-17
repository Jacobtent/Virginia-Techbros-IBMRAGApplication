import React from 'react';
import { Box, Typography, Icon, useTheme } from '@mui/material';
import MessageBubble from './MessageBubble.jsx';
import ScienceIcon from '@mui/icons-material/Science';

/**
 * Main chat area displaying all messages or a welcome screen.
 */
export default function ChatInterface({ messages, uploadedDocs, responseEndRef }) {
  const theme = useTheme();

  if (messages.length === 0) {
    return (
      <Box sx={{ textAlign: 'center', py: 8, maxWidth: 'md', mx: 'auto' }}>
        <Box 
          sx={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: 80,
            height: 80,
            borderRadius: '50%',
            bgcolor: theme.palette.primary.main,
            opacity: 0.1,
            mb: 3,
          }}
        >
          <ScienceIcon sx={{ fontSize: 40, color: theme.palette.primary.main, opacity: 0.8 }} />
        </Box>
        <Typography variant="h5" fontWeight={600} gutterBottom>
          Ready to help with your research
        </Typography>
        <Typography variant="body1" color="text.secondary">
          {uploadedDocs.length === 0 
            ? "Ask me anything! Upload documents for citation-backed analysis, or ask general research questions."
            : "Ask questions about your uploaded documents to receive synthesized answers with accurate citations."}
        </Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ maxWidth: 'md', mx: 'auto', p: 0 }}>
      {messages.map((msg) => (
        <MessageBubble key={msg._id} msg={msg} />
      ))}
      <div ref={responseEndRef} />
    </Box>
  );
}