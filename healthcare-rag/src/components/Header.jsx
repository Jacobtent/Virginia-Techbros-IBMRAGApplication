import React from 'react';
import { Box, Container, Typography, Button } from '@mui/material';
import { MAX_DOCUMENTS, ACCENT_COLOR, GRAY_TEXT } from '../utils/constants.jsx';

/**
 * Global application header, displays branding and document count summary.
 */
export default function Header({ uploadedCount, startNewConversation }) {
  return (
    // Replaces: <div className="bg-white shadow-sm border-b border-[#e0e0e0">
    <Box 
      sx={{ 
        bgcolor: 'white', 
        boxShadow: 1, // MUI shadow-sm equivalent
        borderBottom: 1, 
        borderColor: '#e0e0e0',
      }}
    >
      {/* Replaces: <div className="max-w-6xl mx-auto px-6 py-4"> */}
      <Container 
        maxWidth="lg" // Handles max-w-6xl and mx-auto
        sx={{ px: 3, py: 2 }} // px-6 py-4 equivalent
      >
        {/* Replaces: <div className="flex items-center justify-between"> */}
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Box>
            {/* Replaces: <h1 className={`text-2xl font-semibold text-[${ACCENT_COLOR}]`}> */}
            <Typography 
              variant="h6" 
              fontWeight={600} 
              component="h1"
              sx={{ color: ACCENT_COLOR }}
            >
              ResearchBot
            </Typography>
            {/* Replaces: <p className={`text-sm text-[${GRAY_TEXT}] mt-0.5`}> */}
            <Typography variant="caption" sx={{ color: GRAY_TEXT, mt: 0.5 }}>
              AI Literature Analysis Assistant
            </Typography>
          </Box>
          {/* Replaces: <div className="flex items-center gap-3"> */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            {/* Document Count */}
            <Typography variant="body2" sx={{ color: GRAY_TEXT, display: 'flex', alignItems: 'center' }}>
              <Typography component="span" fontWeight={500} sx={{ mr: 0.5 }}>
                {uploadedCount}
              </Typography>
              /{MAX_DOCUMENTS} documents
            </Typography>
            <Button
              onClick={startNewConversation}
              variant="contained"
              size="small"
              sx={{
                bgcolor: ACCENT_COLOR,
                '&:hover': { bgcolor: '#0353e9' }, // Custom hover color
                textTransform: 'none', 
                fontWeight: 500,
              }}
            >
              + New Chat
            </Button>
          </Box>
        </Box>
      </Container>
    </Box>
  );
}