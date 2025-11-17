import os
from dotenv import load_dotenv
# from backend.server.vector.wx_adapter import WatsonEmbedder
from backend.server.vector.open_source_embedder import OpenSourceEmbedder
from backend.server.vector.milvus_store import MilvusStore
from pathlib import Path


# --
# - 1. Load Environment Variables ---
# This file is in 'backend/server/core/'
# The .env file is in 'backend/server/'
# Path(__file__).parent gets us to 'core/'.
# .parent goes up one level to 'server/'.
# Then we just add '.env'. This is the correct path.
dotenv_path = Path(__file__).parent.parent / '.env'
load_dotenv(dotenv_path=dotenv_path)



# --- 2. Static Configuration Class ---

class Cfg:
    PORT = os.getenv("PORT", "8000")
    FLASK_ENV = os.getenv("FLASK_ENV", "production")
    _backend_dir = Path(__file__).parent.parent.parent.resolve()
    # Path to your Milvus database file
    INDEX_PATH = os.getenv("INDEX_PATH", str(_backend_dir / "data" / "index"))
    # Path to where your PDFs are stored
    DOC_STORE  = os.getenv("DOC_STORE", str(_backend_dir / "data" / "medical_papers"))
    # This is not used by the new embedder, but is good to keep
    EMBED_MODEL = os.getenv("EMBED_MODEL", "all-MiniLM-L6-v2")

cfg = Cfg()



# --- 3. Singleton "Engine" Instances ---
# These are created ONCE when the server starts.
print("Initializing application-wide OpenSourceEmbedder...")
_embedder_instance = OpenSourceEmbedder()
print("Initializing application-wide MilvusStore...")
# _store_instance = MilvusStore(embedder=_embedder_instance)
_store_instance = MilvusStore(
    embedder=_embedder_instance, 
    db_path=cfg.INDEX_PATH
)


# --- 4. Factory Functions ---
def get_embedder():
    """Returns the shared, pre-initialized instance of the WatsonEmbedder."""
    return _embedder_instance
def get_store():
    """Returns the shared, pre-initialized instance of the MilvusStore."""
    return _store_instance