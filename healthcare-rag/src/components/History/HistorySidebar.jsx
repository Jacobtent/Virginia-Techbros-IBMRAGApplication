import React from 'react';
import { Box, Typography } from '@mui/material';
import HistoryItem from './HistoryItem.jsx';
import { GRAY_TEXT } from '../../utils/constants.jsx';

/**
 * Displays the list of all past conversations.
 */
export default function HistorySidebar({ conversations, activeConversationId, loadConversation, deleteConversation }) {
  return (
    <Box sx={{ maxWidth: 'md', mx: 'auto', p: 2, display: 'flex', flexDirection: 'column', gap: 2 }}>
      {conversations.length === 0 && (
        <Typography variant="body1" align="center" sx={{ py: 6, color: GRAY_TEXT }}>
          No conversations yet
        </Typography>
      )}
      {conversations.map(conv => (
        <HistoryItem 
          key={conv.conversationId}
          conv={conv}
          activeConversationId={activeConversationId}
          loadConversation={loadConversation}
          deleteConversation={deleteConversation}
        />
      ))}
    </Box>
  );
}