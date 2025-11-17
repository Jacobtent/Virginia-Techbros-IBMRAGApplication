import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { theme } from './config/theme.js'; // Import the custom theme

const container = document.getElementById('root');
if (container) {
    const root = createRoot(container);
    root.render(
        <React.StrictMode>
            {/* 1. ThemeProvider: Applies the custom palette and typography */}
            <ThemeProvider theme={theme}>
                {/* 2. CssBaseline: Applies the global CSS reset (required by MUI) */}
                <CssBaseline />
                <App />
            </ThemeProvider>
        </React.StrictMode>
    );
} else {
    console.error("Failed to find the root element with id 'root'.");
}