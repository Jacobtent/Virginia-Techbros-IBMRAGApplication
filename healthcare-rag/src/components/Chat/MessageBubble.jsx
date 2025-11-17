import React from 'react';
import { Box, Typography, Paper, useTheme } from '@mui/material';

/**
 * Displays a single chat message, styling based on sender role.
 */
export default function MessageBubble({ msg }) {
  const theme = useTheme();
  const isUser = msg.role === "user";
  const time = new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    <Box 
      sx={{ 
        display: 'flex', 
        justifyContent: isUser ? 'flex-end' : 'flex-start',
        mb: 2,
      }}
    >
      <Paper 
        elevation={1}
        sx={{
          maxWidth: '80%',
          p: 2,
          borderRadius: '12px',
          backgroundColor: isUser ? theme.palette.primary.main : theme.palette.background.paper,
          color: isUser ? 'white' : theme.palette.text.primary,
          boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
          ml: isUser ? 4 : 0, // Margin to prevent user bubble from hitting the edge
        }}
      >
        <Typography 
          variant="caption" 
          fontWeight="medium" 
          sx={{ 
            mb: 0.5, 
            display: 'block', 
            opacity: 0.8 
          }}
        >
          {isUser ? "You" : "ResearchBot"}
        </Typography>
        
        <Typography 
          variant="body1" 
          component="div"
          sx={{ 
            whiteSpace: 'pre-wrap', 
            lineHeight: 1.5 
          }}
        >
          {msg.content}
        </Typography>
        
        <Typography 
          variant="caption" 
          sx={{ 
            mt: 1, 
            display: 'block', 
            textAlign: 'right', 
            opacity: isUser ? 0.7 : 1, 
            color: isUser ? 'white' : theme.palette.text.secondary 
          }}
        >
          {time}
        </Typography>
      </Paper>
    </Box>
  );
}