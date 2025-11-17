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

/**
 * Displays a single conversation entry with load and delete actions.
 */
export default function HistoryItem({ conv, activeConversationId, loadConversation, deleteConversation }) {
  const isActive = activeConversationId === conv.conversationId;

  return (
    <Box
      onClick={() => loadConversation(conv.conversationId)}
      sx={{
        bgcolor: 'white',
        borderRadius: '12px',
        boxShadow: 1, // shadow-sm equivalent
        p: 2,
        cursor: 'pointer',
        transition: 'all 300ms cubic-bezier(0.4, 0, 0.2, 1) 0ms',
        '&:hover': {
          boxShadow: 3, // hover:shadow-md equivalent
        },
        border: isActive ? `2px solid ${ACCENT_COLOR}` : '1px solid transparent', // ring-2 ring-[ACCENT_COLOR] equivalent
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Box sx={{ flex: '1 1 0', minWidth: 0 }}>
          <Typography 
            variant="body1" 
            fontWeight="medium" 
            sx={{ color: TEXT_COLOR, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
          >
            {conv.title}
          </Typography>
          <Typography variant="body2" sx={{ fontSize: 12, color: GRAY_TEXT, mt: 0.5 }}>
            {new Date(conv.createdAt).toLocaleDateString()} • {new Date(conv.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </Typography>
        </Box>
        <Button
          onClick={(e) => {
            e.stopPropagation(); // Prevent loading the conversation when deleting
            deleteConversation(conv);
          }}
          sx={{
            ml: 2,
            minWidth: 32, 
            height: 32, 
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
    </Box>
  );
}