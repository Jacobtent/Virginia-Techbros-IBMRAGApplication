// src/utils/api.js
// This module encapsulates all interactions with the Flask Backend API.
import { API_BASE_URL } from './constants.jsx';


// --- Helper Functions ---
async function handleResponse(response) {
    if (!response.ok) {
        const errorText = await response.text();
        // Log status and response text for debugging the backend integration
        console.error(`API Error: ${response.status} ${response.statusText}`, errorText);
        throw new Error(`Request failed (${response.status}): ${errorText.substring(0, 100)}...`);
    }
    // Handle empty 204 No Content responses for DELETE operations
    if (response.status === 204 || response.headers.get('content-length') === '0') {
        return {};
    }
    return response.json();
}

// --- Document Handlers ---

export async function getDocumentsByIds(docIds) {
    // Fetches documents for a list of IDs associated with the current conversation.
    if (!docIds || docIds.length === 0) return [];
    
    const response = await fetch(`${API_BASE_URL}/documents/list`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ docIds }),
    });
    
    return handleResponse(response);
}

export async function getDocuments() {
    // Fetches the user's document list.
    const response = await fetch(`${API_BASE_URL}/documents`);
    return handleResponse(response);
}

export async function uploadDocument(file) {
    // file is the raw File object from the browser
    const formData = new FormData();
    formData.append('file', file);

    const response = await fetch(`${API_BASE_URL}/documents`, {
        method: 'POST',
        // Note: No 'Content-Type': 'application/json' when using FormData
        body: formData,
    });
    // Response returns the new document metadata (including the backend-assigned docId)
    return handleResponse(response);
}

export async function deleteDocumentApi(docId) {
    const response = await fetch(`${API_BASE_URL}/documents/${docId}`, {
        method: 'DELETE',
    });
    
    return handleResponse(response);
}

export async function addDocumentToConversationApi(conversationId, docId) {
    const response = await fetch(`${API_BASE_URL}/conversations/${conversationId}/documents`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ docId }),
    });
    
    return handleResponse(response);
}

export async function removeDocumentFromConversationApi(conversationId, docId) {
    const response = await fetch(`${API_BASE_URL}/conversations/${conversationId}/documents`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ docId }),
    });
    
    return handleResponse(response);
}






// --- Conversation Handlers ---

export async function getConversations() {
    // Fetches list of conversations for the History Sidebar.
    const response = await fetch(`${API_BASE_URL}/conversations`);
    return handleResponse(response);
}

export async function startNewConversationApi(title) {
    const response = await fetch(`${API_BASE_URL}/conversations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title }),
    });
    
    return handleResponse(response);
}

export async function deleteConversationApi(conversationId) {
    const response = await fetch(`${API_BASE_URL}/conversations/${conversationId}`, {
        method: 'DELETE',
    });
    
    return handleResponse(response);
}

// --- Message Handlers ---

export async function getMessages(conversationId) {
    // Fetches all messages for the active conversation.
    const response = await fetch(`${API_BASE_URL}/conversations/${conversationId}/messages`);
    
    return handleResponse(response);
}

export async function postUserMessage(conversationId, content) {
    // Sends and saves the user's message.
    const response = await fetch(`${API_BASE_URL}/conversations/${conversationId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: 'user', content }),
    });
    
    // Response returns the new user message object (with _id)
    return handleResponse(response);
}

// --- CORE AI/RAG QUERY HANDLER (UPDATED) ---

// The backend will save the assistant message, so this returns the *saved* assistant message object.
export async function sendRAGQuery(conversationId, userQuery, docIds) {
const queryData = {
        conversation_id: conversationId, // Changed to snake_case for consistency
        prompt: userQuery,           // Changed from userQuery to prompt
        // Pass the docIds list as a filter for RAG retrieval
        filters: docIds.length > 0 ? { doc_ids: docIds } : null,
    };
    
    const response = await fetch(`${API_BASE_URL}/ingest_user_query`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(queryData),
    });

    // The backend returns the final, saved assistant message object
    return handleResponse(response);
}