from sentence_transformers import SentenceTransformer
from typing import List
import os

# This will download the model into the Docker container the first time it's run.
# We are using a small, fast, and very popular model.
MODEL_NAME = "all-MiniLM-L6-v2"

class OpenSourceEmbedder:
    """
    This is a drop-in replacement for the WatsonEmbedder.
    It uses a free, open-source model that runs locally.
    """
    
    def __init__(self):
        # Suppress a harmless warning from this library
        os.environ["TOKENIZERS_PARALLELISM"] = "false"
        
        print(f"Initializing OpenSourceEmbedder with model: {MODEL_NAME}")
        # This line creates the model instance.
        # The model will be downloaded from the internet and cached inside
        # the Docker container if it's not already there.
        self.model = SentenceTransformer(MODEL_NAME)
        
        # This dimension MUST match the model's output.
        # 'all-MiniLM-L6-v2' outputs 384-dimensional vectors.
        self.dimension = 384 
        print(f"Open-source embedder initialized. Vector dimension: {self.dimension}")

    def embed_texts(self, texts: List[str]) -> List[List[float]]:
        """
        This is the main function. It takes a list of text strings
        and returns a list of 384-dimensional vectors.
        """
        if not texts:
            return []
        
        print(f"Embedding {len(texts)} chunks locally...")
        
        # The .encode() method runs the text through the model
        # and returns the vectors (as numpy arrays).
        # We convert them to standard Python lists.
        try:
            embeddings = self.model.encode(texts, show_progress_bar=False)
            print("Embedding complete.")
            return [emb.tolist() for emb in embeddings]
        except Exception as e:
            print(f"Error during local embedding: {e}")
            return [[] for _ in texts] # Return empty lists on failure