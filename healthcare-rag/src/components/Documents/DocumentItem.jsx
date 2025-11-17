import React from 'react';
import { Box, Typography, Button, SvgIcon } from '@mui/material';
import { ACCENT_COLOR, TEXT_COLOR, GRAY_TEXT } from '../../utils/constants.jsx';

/**
 * Custom Trash Icon SVG Component
 */
const TrashIcon = (props) => (
  <SvgIcon {...props} viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
  </SvgIcon>
);

const formatFileSize = (bytes) => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

/**
 * Displays an individual uploaded document with a delete button.
 */
export default function DocumentItem({ doc, deleteDocument }) {
  return (
    <Box 
      sx={{
        bgcolor: 'white',
        borderRadius: '12px',
        boxShadow: 1, // shadow-sm equivalent
        p: 2,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        transition: 'box-shadow 300ms cubic-bezier(0.4, 0, 0.2, 1) 0ms',
        '&:hover': {
          boxShadow: 3, // hover:shadow-md equivalent
        }
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flex: '1 1 auto', minWidth: 0 }}>
        <Box 
          sx={{
            flexShrink: 0,
            width: 40,
            height: 40,
            borderRadius: '8px',
            bgcolor: `${ACCENT_COLOR}`, // Use ACCENT_COLOR for background
            opacity: 0.1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {/* Document Icon SVG */}
          <SvgIcon sx={{ width: 20, height: 20, color: ACCENT_COLOR }}>
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </SvgIcon>
        </Box>
        <Box sx={{ flex: '1 1 0', minWidth: 0 }}>
          <Typography 
            variant="body1" 
            fontWeight="medium" 
            sx={{ color: TEXT_COLOR, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
          >
            {doc.name}
          </Typography>
          <Typography variant="body2" sx={{ color: GRAY_TEXT }}>
            {/* Display size next to the upload date */}
            {new Date(doc.uploadedAt).toLocaleDateString()} • {formatFileSize(doc.size)} 
          </Typography>
        </Box>
      </Box>
      <Button
        onClick={() => deleteDocument(doc.docId)}
        sx={{
          ml: 2,
          minWidth: 40, 
          height: 40, 
          borderRadius: '8px',
          bgcolor: 'transparent',
          color: '#da1e28',
          '&:hover': {
            bgcolor: '#fef0f0',
          },
          p: 0,
          flexShrink: 0
        }}
      >
        <TrashIcon sx={{ width: 20, height: 20 }} />
      </Button>
    </Box>
  );
}