from pymongo import MongoClient
from bson.objectid import ObjectId
import os
import time
import urllib.parse

class MongoDB:
    """A minimal wrapper for MongoDB interactions for Documents, Conversations, and Messages."""
    
    def __init__(self, uri=None, db_name="researchdb"):
        # self.uri = uri or os.environ.get("MONGO_URI", "mongodb://mongo:27017/researchdb")
        password = urllib.parse.quote_plus(os.environ.get('MONGODB_PASSWORD'))
        self.uri = f"mongodb+srv://jacobtent97:{password}@projects.2nzn8.mongodb.net/?appName=Projects"
        self.client = MongoClient(self.uri)
        self.db = self.client[db_name]
        self.documents = self.db.documents
        self.conversations = self.db.conversations
        self.messages = self.db.messages

    # --- Document CRUD ---
    
    def get_documents(self):
        """Retrieves all documents."""
        docs = list(self.documents.find({}).sort("uploadedAt", -1))
        for doc in docs:
            doc['docId'] = str(doc.pop('_id'))
        return docs

    def delete_document(self, doc_id):
        """Deletes a document by ID."""
        self.documents.delete_one({"_id": ObjectId(doc_id)})
        # Note: In a full RAG app, you'd also delete chunks from the vector store here.
        return True
    
    def get_documents_by_ids(self, doc_ids):
        """Retrieves documents only for a list of specific IDs."""
        # We need to query by the internal MongoDB _id (ObjectId).
        object_ids = [ObjectId(doc_id) for doc_id in doc_ids]
        docs = list(self.documents.find({"_id": {"$in": object_ids}}))
        
        # Format for frontend
        for doc in docs:
            doc['docId'] = str(doc.pop('_id'))
            
        return docs

    def add_doc_to_conversation(self, conversation_id, doc_id):
        """Adds a docId to the conversation's docIds list."""
        try:
            conversation_oid = ObjectId(conversation_id)
        except Exception as e:
            # If the ID is invalid, log the error and stop
            print(f"ERROR: Invalid conversation_id for ObjectId conversion: {conversation_id}. Error: {e}") 
            return False # Return false if conversion fails

        # Note: self.conversations is the collection
        result = self.conversations.update_one(
            {"_id": conversation_oid}, 
            {"$push": {"docIds": doc_id}}
        )
        # Check if any documents were matched and modified
        if result.matched_count == 0:
            print(f"WARNING: Conversation not found for ID: {conversation_id}")
        
        return True
    
    def remove_doc_from_conversation(self, conversation_id, doc_id):
        """Removes a docId from the conversation's docIds list."""
        try:
            conversation_oid = ObjectId(conversation_id)
        except Exception:
            print(f"ERROR: Invalid conversation_id for ObjectId conversion: {conversation_id}")
            return False

        # Use $pull to remove all instances of the doc_id string from the docIds array
        result = self.conversations.update_one(
            {"_id": conversation_oid},
            {"$pull": {"docIds": doc_id}}
        )
        return result.matched_count > 0 and result.modified_count > 0
    
    def save_document_metadata(self, filename, page_count, chunk_count, size_bytes):
        """Saves new document metadata to the DB, including size."""
        doc = {
            "name": filename,
            "uploadedAt": time.time() * 1000,
            "pageCount": page_count, 
            "chunkCount": chunk_count,
            "size": size_bytes,
        }
        result = self.documents.insert_one(doc)
        
        # 1. Store the string version of the ObjectId as 'docId'
        doc['docId'] = str(result.inserted_id)
        
        # Remove the original ObjectId field from the dictionary
        #    This is necessary because MongoDB's insert_one populates the original dict with _id
        if '_id' in doc:
            doc.pop('_id')
            
        return doc

    # --- Conversation CRUD ---

    def create_conversation(self, title="New Conversation", doc_ids=None):
        """Creates a new conversation and returns its ID and initial title."""
        conv = {
            "title": title,
            "createdAt": time.time() * 1000,
            "updatedAt": time.time() * 1000,
            "docIds": doc_ids or [], # <--- ADD THIS FIELD
        }
        result = self.conversations.insert_one(conv)
        return {"conversationId": str(result.inserted_id), "title": title, "docIds": conv["docIds"]}
    
    def get_conversations(self):
        """Retrieves all conversations sorted by last update time."""
        convs = list(self.conversations.find({}).sort("updatedAt", -1))
        for conv in convs:
            conv['conversationId'] = str(conv.pop('_id'))
            conv.setdefault('docIds', [])

        return convs
    
    def delete_conversation(self, conversation_id):
        """Deletes a conversation and all associated messages."""
        # Delete conversation
        self.conversations.delete_one({"_id": ObjectId(conversation_id)})
        # Delete all messages in that conversation
        self.messages.delete_many({"conversationId": conversation_id})
        return True

    def update_conversation_title(self, conversation_id, title):
        """Updates the title of a conversation."""
        self.conversations.update_one(
            {"_id": ObjectId(conversation_id)},
            {"$set": {"title": title, "updatedAt": time.time() * 1000}}
        )

    # --- Message CRUD ---

    def get_messages(self, conversation_id):
        """Retrieves all messages for a given conversation, sorted by timestamp."""
        msgs = list(self.messages.find({"conversationId": conversation_id}).sort("timestamp", 1))
        for msg in msgs:
            msg['_id'] = str(msg['_id']) # Keep _id for now as it's the message ID
            # Ensure conversationId is a string reference
            msg['conversationId'] = str(msg['conversationId'])
        return msgs

    def add_message(self, conversation_id, role, content, citations=None):
        """Adds a new message (user or assistant) to a conversation."""
        message = {
            "conversationId": conversation_id,
            "role": role,
            "content": content,
            "timestamp": time.time() * 1000, # Use milliseconds for JS compatibility
            "citations": citations or []
        }
        result = self.messages.insert_one(message)
        
        # Update conversation's updatedAt time
        self.conversations.update_one(
            {"_id": ObjectId(conversation_id)},
            {"$set": {"updatedAt": message["timestamp"]}}
        )
        
        message['_id'] = str(result.inserted_id)
        return message

# Initialize DB connection (this is done in server.py)
# db_client = MongoDB()