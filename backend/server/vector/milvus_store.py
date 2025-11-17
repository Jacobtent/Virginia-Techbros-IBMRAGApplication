from pymilvus import MilvusClient, DataType
from typing import List, Dict, Any
from pathlib import Path
# from .wx_adapter import WatsonEmbedder
from .open_source_embedder import OpenSourceEmbedder
import os
# from backend.server.core.config import cfg



# --- Milvus Configuration ---
# Old path
'''
MILVUS_DB_PATH = "backend/data/index/medical_rag.db"
COLLECTION_NAME = "medical_papers"
'''
COLLECTION_NAME = "medical_papers"
# --- CHANGE ---
# We REMOVED the hardcoded `MILVUS_DB_PATH = "..."` line.
# The path will now be GIVEN to this file by config.py.



class MilvusStore:
    
     # --- CHANGE 4 ---
    # The __init__ function now takes TWO arguments:
    # 1. The embedder (so it knows the vector dimension)
    # 2. The db_path (which config.py will provide)
    def __init__(self, embedder: OpenSourceEmbedder, db_path: str):
        
        # This is the path to the directory: /app/backend/data/index
        self.db_dir = Path(db_path)
        # This is the full path to the file: /app/backend/data/index/medical_rag.db
        self.milvus_db_uri = str(self.db_dir / "medical_rag.db")

        # --- THIS IS THE FIX ---
        # Create the directory /app/backend/data/index if it doesn't exist
        print(f"Ensuring database directory exists: {self.db_dir}")
        self.db_dir.mkdir(parents=True, exist_ok=True)
        # --- END OF FIX ---

        print(f"Initializing MilvusStore. Connecting to: {self.milvus_db_uri}")
        self.dimension = embedder.dimension
        self.client = MilvusClient(uri=self.milvus_db_uri)
        
        if not self.client.has_collection(COLLECTION_NAME):
            print(f"Collection '{COLLECTION_NAME}' not found. Creating it.")
            self._create_collection()
        else:
            print(f"Connected to Milvus collection: '{COLLECTION_NAME}'")

    def _create_collection(self):
        schema = MilvusClient.create_schema(auto_id=True, enable_dynamic_field=False)
        # self.dimension will be 384, matching the new model
        schema.add_field("id", DataType.INT64, is_primary=True)
        schema.add_field("vector", DataType.FLOAT_VECTOR, dim=self.dimension)
        schema.add_field("doc_id", DataType.VARCHAR, max_length=1000)
        schema.add_field("page", DataType.INT64)
        schema.add_field("chunk_id", DataType.VARCHAR, max_length=1000)
        schema.add_field("title", DataType.VARCHAR, max_length=1000)
        schema.add_field("text", DataType.VARCHAR, max_length=65535)

        self.client.create_collection(collection_name=COLLECTION_NAME,schema=schema)
        
        index_params = self.client.prepare_index_params(
            field_name="vector", metric_type="COSINE", index_type="AUTOINDEX"
        )
        self.client.create_index(COLLECTION_NAME, index_params)
        print("Created new Milvus collection and index.")

    def upsert(self, chunks: List[Dict[str, Any]]) -> None:
        """
        Inserts chunks into Milvus.
        NOTE: This expects the 'vector' key to already be in the chunks.
        """
        if not chunks:
            return
        
        print(f"Upserting {len(chunks)} chunks into Milvus...")
        res = self.client.insert(collection_name=COLLECTION_NAME, data=chunks)
        print(f"Successfully inserted {res['insert_count']} chunks.")

    def search(self, query_vec: List[float], top_k: int = 20) -> List[Dict[str, Any]]:
        search_res = self.client.search(
            collection_name=COLLECTION_NAME,
            data=[query_vec],
            limit=top_k,
            output_fields=["doc_id", "page", "title", "text", "chunk_id"]
        )
        
        hits:  List[Dict[str, Any]] = []
        for result in search_res[0]:
            hit_data = result['entity']
            hit_data["score"] = result['distance']
            # --- THIS IS THE FIX ---
            # The word 'section' was here and has been removed.
            hits.append(hit_data)
            
        return hits