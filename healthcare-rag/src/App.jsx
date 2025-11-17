import React, { useState, useEffect, useRef, useCallback } from "react"
import { 
    Box, Container, Paper, GlobalStyles, 
    Tabs, Tab, TextField, Button, Typography, CircularProgress 
} from '@mui/material';
import ChatBubbleOutlineIcon from '@mui/icons-material/ChatBubbleOutline';
import FilePresentIcon from '@mui/icons-material/FilePresent';
import HistoryIcon from '@mui/icons-material/History';
import SendIcon from '@mui/icons-material/Send';

// Import API Services
import { 
  getDocuments, getConversations, getMessages, 
  startNewConversationApi, deleteConversationApi, deleteDocumentApi,
  postUserMessage, sendRAGQuery, uploadDocument, getDocumentsByIds, addDocumentToConversationApi,
  removeDocumentFromConversationApi
} from './utils/api.js';

// Import Components and Constants
import Header from './components/Header.jsx';
import ChatInterface from './components/Chat/ChatInterface.jsx';
import DocumentManager from './components/Documents/DocumentManager.jsx';
import HistorySidebar from './components/History/HistorySidebar.jsx';
import { MAX_DOCUMENTS } from './utils/constants.jsx';

// --- Data Fetching Logic (Centralized) ---

// Custom hook to manage fetching and state for all primary data sources
const useDataFetcher = (activeConversationId) => {
    const [uploadedDocs, setUploadedDocs] = useState([]);
    const [conversations, setConversations] = useState([]);
    const [messages, setMessages] = useState([]);
    const [isLoading, setIsLoading] = useState(false);

const fetchData = useCallback(async (newConvId = null) => {
        setIsLoading(true);
        try {
            // ONLY fetch conversations globally
            const convs = await getConversations(); // <--- Change: Removed getDocuments() from Promise.all
            
            setConversations(convs || []);
            
            const targetConvId = newConvId || activeConversationId || (convs.length > 0 ? convs[0].conversationId : null);
            
            if (targetConvId) {
                // Find the new active conversation object
                const activeConv = (convs || []).find(c => c.conversationId === targetConvId) || {};
                const docIds = activeConv.docIds || [];
                
                // Fetch messages
                const msgs = await getMessages(targetConvId);
                setMessages(msgs || []);
                
                // Fetch documents for the active conversation
                const docs = await getDocumentsByIds(docIds); // <--- NEW API call (Need to create getDocumentsByIds in api.js)
                setUploadedDocs(docs || []); // <--- Set conversation-specific docs
                
            } else {
                setMessages([]);
                setUploadedDocs([]);
            }
            
            // Return the ID of the conversation whose messages were fetched
            return targetConvId; 

        } catch (error) {
            console.error("Error fetching initial data:", error);
            // In a real app, show a notification to the user
        } finally {
            setIsLoading(false);
        }
    }, [activeConversationId]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    return { uploadedDocs, conversations, messages, fetchData, setMessages, setConversations, setUploadedDocs, isLoading };
};


// --- Main App Component ---

export default function App() {
  // Frontend State Management
  const [isProcessing, setIsProcessing] = useState(false);
  const [activeConversationId, setActiveConversationId] = useState(null);
  const [activeTab, setActiveTab] = useState("chat");
  const [promptInput, setPromptInput] = useState("");
  const responseEndRef = useRef(null);
  
  // Custom hook for all backend data access
  const { uploadedDocs, conversations, messages, fetchData, setConversations, setMessages, setUploadedDocs } = useDataFetcher(activeConversationId);

  // Handles initial conversation creation/loading
  useEffect(() => {
    // Only run once data has loaded and conversations array is populated
    if (conversations.length > 0 && !activeConversationId) {
      setActiveConversationId(conversations[0].conversationId);
    } else if (conversations.length === 0) {
      // If no conversations exist, create the first one immediately
      startNewConversation();
    }
  }, [conversations, activeConversationId]);

  // Scrolls to bottom on new message
  useEffect(() => {
    responseEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);


  // --- Database/API Handlers ---

  const startNewConversation = async () => {
    try {
        const newConv = await startNewConversationApi("New Conversation");
        
        // When starting a new conversation, we fetch the data and update the active ID
        // The custom hook will handle fetching messages for the new ID
        const fetchedId = await fetchData(newConv.conversationId);
        
        setActiveConversationId(fetchedId);
        setActiveTab("chat");
    } catch (error) {
        console.error("Failed to start new conversation:", error);
    }
  }

  const loadConversation = async (conversationId) => {
    setActiveConversationId(conversationId);
    setActiveTab("chat");
    // Messages will be refreshed by the useDataFetcher hook due to activeConversationId dependency change
    await fetchData(conversationId);
  }

  const deleteConversation = async (conv) => {
try {
        await deleteConversationApi(conv.conversationId);
        
        // Determine the next active conversation ID after deletion
        let newActiveId = null;
        const remaining = conversations.filter(c => c.conversationId !== conv.conversationId);
        
        if (remaining.length > 0) {
            // Load the next conversation in the list
            newActiveId = remaining[0].conversationId;
        }
        
        // Update state and refetch data for the new active ID
        setActiveConversationId(newActiveId);
        
        // We only call fetchData here. If newActiveId is null (last one deleted), 
        // fetchData will set conversations to [].
        // The useEffect will then take over and call startNewConversation() ONCE.
        await fetchData(newActiveId);


    } catch (error) {
        console.error("Failed to delete conversation:", error);
    }
  }

  const handleFileUpload = async (e) => {
    const files = Array.from(e.target.files);
    
    if (uploadedDocs.length + files.length > MAX_DOCUMENTS) {
      // We are forbidden from using alert(), need custom modal here
      console.error(`Maximum ${MAX_DOCUMENTS} documents allowed. You currently have ${uploadedDocs.length} documents.`);
      e.target.value = "";
      return;
    }

setIsProcessing(true);
    let successCount = 0;

    for (const file of files) {
      try {
        // 1. Upload the document and get its metadata (which includes docId)
        const newDoc = await uploadDocument(file);
        
        // 2. ASSOCIATE THE NEW DOCUMENT WITH THE ACTIVE CONVERSATION
        if (activeConversationId) {
          await addDocumentToConversationApi(activeConversationId, newDoc.docId);

          // Optimistically update local states
          
          // Update conversations state (to keep the docIds correct)
          setConversations(prevConvs => prevConvs.map(conv => {
              if (conv.conversationId === activeConversationId) {
                  return {
                      ...conv,
                      docIds: [...(conv.docIds || []), newDoc.docId]
                  };
              }
              return conv;
          }));

          // Update uploadedDocs state (for immediate UI display)
          // The newDoc object already contains the document metadata.
          setUploadedDocs(prevDocs => [...prevDocs, newDoc]); 
          
        }

        successCount++;
      } catch (error) {
        console.error(`Failed to upload file ${file.name}:`, error);
      }
    }
    
    if (successCount > 0) {
        // No longer need a full await fetchData() here, as state is updated optimistically.
        // We call fetchData without await to update timestamps/titles in the background.
        fetchData(); 
        setActiveTab("documents");
    }
    
    e.target.value = "";
    setIsProcessing(false);
  }

const deleteDocument = async (docId) => {
    try {
        // Ensure we have an active conversation to unlink from
        if (activeConversationId) {
            // 1. Unlink the document ID from the active conversation
            await removeDocumentFromConversationApi(activeConversationId, docId);
            
            // 2. Perform optimistic UI update
            // a. Remove doc from uploadedDocs state
            setUploadedDocs(prevDocs => prevDocs.filter(doc => doc.docId !== docId));
            
            // b. Remove docId from the active conversation in the conversations list
            setConversations(prevConvs => prevConvs.map(conv => {
                if (conv.conversationId === activeConversationId) {
                    return {
                        ...conv,
                        docIds: (conv.docIds || []).filter(id => id !== docId)
                    };
                }
                return conv;
            }));
        }

        // 3. Delete the document metadata from the global documents collection
        await deleteDocumentApi(docId);
        
        // 4. Trigger a background refresh to ensure all state (like doc count) is accurate
        fetchData(); 
        
    } catch (error) {
        console.error("Failed to delete document:", error);
        // If unlinking fails, the document may disappear from the UI but remain linked 
        // until a full fetchData() occurs. Error handling should be more robust here.
    }
  }

  // --- CORE RAG HANDLER (handleSubmitQuery) ---

  const handleSubmitQuery = async (e) => {
    e.preventDefault();
    
    if (!promptInput.trim() || isProcessing || !activeConversationId) return;
    
    setIsProcessing(true);
    setActiveTab("chat");
    
    const userMessage = promptInput;
    setPromptInput(""); // Clear input immediately

    // 1. Post user message to backend and update local state (optimistic update)
    let userMsg = null;
    try {
      userMsg = await postUserMessage(activeConversationId, userMessage);
      setMessages(prev => [...prev, userMsg].sort((a, b) => a.timestamp - b.timestamp));
    } catch (error) {
      console.error("Failed to post user message:", error);
      setIsProcessing(false);
      return;
    }


    try {
        // 2. Call the RAG endpoint on the Flask API
        const documentIds = uploadedDocs.map(doc => doc.docId);
        
        // The backend performs RAG, saves the assistant message, and returns the saved object.
        const assistantMsg = await sendRAGQuery(activeConversationId, userMessage, documentIds);
        
        // 3. Update local state with the actual, saved assistant message
        setMessages(prev => {
            // Find and remove the optimistic user message to prevent duplicates (if a refresh occurs)
            const filteredMsgs = prev.filter(msg => msg._id !== userMsg._id); 
            // Append the assistant message
            return [...filteredMsgs, assistantMsg].sort((a, b) => a.timestamp - b.timestamp);
        });

        // 4. Trigger a full data refresh to update conversation titles/timestamps
        fetchData(); 

    } catch (error) {
        console.error("Error processing RAG query:", error);
        // Fallback: Manually insert an error message into the local state
        const errorMsg = {
            _id: `error-${Date.now()}`,
            type: "message",
            role: "assistant",
            content: `Sorry, there was an error processing your request: ${error.message || 'Unknown error'}. Please check the server logs.`,
            conversationId: activeConversationId,
            timestamp: Date.now() + 1,
        };
        setMessages(prev => [...prev, errorMsg].sort((a, b) => a.timestamp - b.timestamp));
    } finally {
        setIsProcessing(false);
    }
  }

  // --- Render logic for activeTab ---
  let content = null;
  if (activeTab === "chat") {
    content = <ChatInterface messages={messages} uploadedDocs={uploadedDocs} responseEndRef={responseEndRef} />;
  } else if (activeTab === "documents") {
    content = (
      <DocumentManager 
        uploadedDocs={uploadedDocs} 
        handleFileUpload={handleFileUpload} 
        deleteDocument={deleteDocument} 
      />
    );
  } else if (activeTab === "conversations") {
    content = (
      <HistorySidebar 
        conversations={conversations} 
        activeConversationId={activeConversationId} 
        loadConversation={loadConversation}
        deleteConversation={deleteConversation}
      />
    );
  }

  const globalStyles = (
    <GlobalStyles styles={{
      body: {
        margin: 0,
        padding: 0,
        fontFamily: "'IBM Plex Sans', -apple-system, BlinkMacSystemFont, sans-serif",
      }
    }} />
  );

  // --- TabNavigation and QueryInput logic (Inlined) ---

  // Component logic for TabNavigation
  const tabData = [
    { id: "chat", label: "Chat", icon: <ChatBubbleOutlineIcon />, count: null },
    { id: "documents", label: `Documents (${uploadedDocs.length})`, icon: <FilePresentIcon />, count: uploadedDocs.length },
    { id: "conversations", label: `History (${conversations.length})`, icon: <HistoryIcon />, count: conversations.length },
  ];
  const handleTabChange = (event, newValue) => {
    setActiveTab(newValue);
  };
  
  // Component logic for QueryInput
  const placeholderText = uploadedDocs.length > 0 
    ? "Ask a question about your research documents..." 
    : "Ask me anything about research or general topics...";
    
  return (
  <>
    {globalStyles}
    {/* Main Container - equivalent to the outermost div */}
    <Box
      sx={{
        minHeight: '100vh',
        fontFamily: "'IBM Plex Sans', -apple-system, BlinkMacSystemFont, sans-serif",
        display: 'flex',
        flexDirection: 'column',
        background: 'linear-gradient(to bottom right, #f5f7fa, #e8eef5)',
      }}
    >

      {/* Header */}
      <Header uploadedCount={uploadedDocs.length} startNewConversation={startNewConversation} />

      {/* Main Content Area */}
      <Container
        maxWidth="lg" // Max-w-6xl
        sx={{
          flexGrow: 1, // flex-1
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          paddingTop: 0, 
          paddingBottom: 0,
        }}
      >
        {/* Messages or Tab Content */}
        <Box
          sx={{
            flexGrow: 1, // flex-1
            overflowY: 'auto',
            padding: 3, 
          }}
        >
          {content}
        </Box>
      </Container>

      {/* Bottom Input Area with Tabs and Query Input */}
      <Paper
        elevation={6}
        sx={{
          borderTop: '1px solid #e0e0e0',
          backgroundColor: 'background.paper',
        }}
      >
        <Container
          maxWidth="lg"
          sx={{
            padding: 0,
          }}
        >
          {/* TabNavigation (Inlined) */}
          <Tabs 
            value={activeTab} 
            onChange={handleTabChange} 
            centered
            variant="fullWidth"
          >
            {tabData.map(tab => (
              <Tab 
                key={tab.id} 
                value={tab.id} 
                label={tab.label} 
                icon={tab.icon} 
                iconPosition="start"
                sx={{ textTransform: 'none', fontWeight: 600 }}
              />
            ))}
          </Tabs>
          {/* End of TabNavigation (Inlined) */}

          {/* QueryInput (Inlined) */}
          <Box component="form" onSubmit={handleSubmitQuery} sx={{ p: 2, maxWidth: 'md', mx: 'auto' }}>
            <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
              <TextField
                fullWidth
                multiline
                minRows={2}
                maxRows={4}
                value={promptInput}
                onChange={(e) => setPromptInput(e.target.value)}
                placeholder={placeholderText}
                variant="outlined"
                disabled={isProcessing}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSubmitQuery(e);
                  }
                }}
                sx={{
                  bgcolor: '#f4f4f4',
                  borderRadius: 2,
                  '& fieldset': { border: 'none' },
                  '& .MuiOutlinedInput-root': { padding: '8px 14px' }
                }}
              />
              <Button
                type="submit"
                variant="contained"
                color="primary"
                disabled={isProcessing || !promptInput.trim()}
                startIcon={isProcessing ? <CircularProgress color="inherit" size={20} /> : <SendIcon />}
                sx={{ height: 56, width: 120, textTransform: 'none', fontWeight: 600, py: 1 }}
              >
                {isProcessing ? "Thinking" : "Send"}
              </Button>
            </Box>
            {uploadedDocs.length === 0 && (
              <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block', fontStyle: 'italic' }}>
                💡 Upload documents for citation-backed analysis, or ask general questions now.
              </Typography>
            )}
          </Box>
          {/* End of QueryInput (Inlined) */}
        </Container>
      </Paper>
    </Box>
  </>
  );
}