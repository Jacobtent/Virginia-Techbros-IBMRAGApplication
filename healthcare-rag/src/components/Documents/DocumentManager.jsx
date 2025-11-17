import React from 'react';
import { Box, Typography, Button } from '@mui/material';
import DocumentItem from './DocumentItem.jsx';
import { MAX_DOCUMENTS, ACCENT_COLOR, TEXT_COLOR, GRAY_TEXT } from '../../utils/constants.jsx';

/**
 * Manages the document upload interface and displays the list of uploaded documents.
 */
export default function DocumentManager({ uploadedDocs, handleFileUpload, deleteDocument }) {
  const maxReached = uploadedDocs.length >= MAX_DOCUMENTS;
  const buttonText = maxReached ? "Maximum documents reached" : "Choose Files";

  return (
    <Box sx={{ maxWidth: 'md', mx: 'auto', p: 2 }}>
      <Box sx={{ bgcolor: 'white', borderRadius: '16px', boxShadow: 1, p: 3, mb: 3 }}>
        <Typography variant="h6" sx={{ color: TEXT_COLOR, fontWeight: 600, mb: 1 }}>
          Upload Documents
        </Typography>
        <Typography variant="body2" sx={{ color: GRAY_TEXT, mb: 2 }}>
          Upload research papers, articles, or literature (text/PDF format). Max {MAX_DOCUMENTS} documents. Documents enable citation-backed RAG analysis.
        </Typography>
        <label>
          <Button
            component="span" // Important: makes the Button act as a label
            variant="contained"
            disabled={maxReached}
            sx={{
              bgcolor: ACCENT_COLOR,
              color: 'white',
              px: 3,
              py: 1.5,
              borderRadius: '8px',
              fontWeight: 500,
              textTransform: 'none',
              width: '100%',
              opacity: maxReached ? 0.5 : 1,
              '&:hover': {
                bgcolor: '#0353e9', // Assuming this is the hover color for ACCENT_COLOR
              },
              // Disable default button-like styles for disabled state if necessary
              ...(maxReached && {
                cursor: 'not-allowed',
                pointerEvents: 'none', // Prevent label's default behavior
              })
            }}
          >
            {buttonText}
          </Button>
          <input
            type="file"
            multiple
            accept=".txt,.pdf"
            onChange={handleFileUpload}
            style={{ display: 'none' }} // Hidden input
            disabled={maxReached}
          />
        </label>
      </Box>

      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {uploadedDocs.length === 0 && (
          <Typography variant="body1" align="center" sx={{ py: 6, color: GRAY_TEXT }}>
            No documents uploaded yet
          </Typography>
        )}
        {uploadedDocs.map(doc => (
          <DocumentItem key={doc.docId} doc={doc} deleteDocument={deleteDocument} />
        ))}
      </Box>
    </Box>
  );
}