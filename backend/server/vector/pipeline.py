import pypdf
import uuid
from pathlib import Path
from typing import List, Dict, Any
from werkzeug.datastructures import FileStorage
from werkzeug.utils import secure_filename

# Import the main config and your "engine" instances
from backend.server.core.config import cfg, get_embedder, get_store

# --- Logic copied from run_chunker.py ---
CHUNK_SIZE = 500  # Number of words per chunk
OVERLAP = 50      # Number of words to overlap

def _chunk_text(doc_id: str, title: str, full_text: str) -> List[Dict[str, Any]]:
    """Splits a single document's text into overlapping chunks."""
    words = full_text.split()
    chunks = []
    chunk_num = 0
    
    for i in range(0, len(words), CHUNK_SIZE - OVERLAP):
        chunk_text = " ".join(words[i:i + CHUNK_SIZE])
        
        # Don't save very short/empty chunks
        if len(chunk_text.strip()) < 20:
            continue

        chunks.append({
            "doc_id": doc_id,
            "page": 0, # Note: pypdf splitting by page is complex, 0 is a placeholder
            "chunk_id": f"{doc_id}:{chunk_num:03d}",
            "title": title,
            "text": chunk_text,
        })
        chunk_num += 1
    return chunks

def process_pdf(file: FileStorage) -> Dict[str, Any]:
    """
    This is the main function. It replaces save_only.py AND the scripts.
    It performs the entire chunk, embed, and upsert process.
    """
    
    # 1. Save the PDF (logic from save_only.py)
    target_dir = Path(cfg.DOC_STORE)
    target_dir.mkdir(parents=True, exist_ok=True)
    
    doc_id = uuid.uuid4().hex[:8]
    title = secure_filename(file.filename or "upload.pdf")
    save_path = target_dir / f"{doc_id}.pdf"
    file.save(str(save_path))
    
    # 2. Read and Chunk the PDF (logic from run_chunker.py)
    '''
    print(f"  -> Processing: {title} (doc_id: {doc_id})")
    with open(save_path, 'rb') as f:
        reader = pypdf.PdfReader(f)
        full_text = ""
        page_count = len(reader.pages)
        for page in reader.pages:
            full_text += page.extract_text() + "\n"
    
    chunks = _chunk_text(doc_id, title, full_text)
    '''
    # 2. Read and Chunk the PDF (Page by Page)
    print(f"  -> Processing: {title} (doc_id: {doc_id})")
    all_chunks = []
    page_count = 0
    
    try:
        with open(save_path, 'rb') as f:
            reader = pypdf.PdfReader(f)
            page_count = len(reader.pages)
            
            # Loop through each page, get text, and chunk it
            for i, page in enumerate(reader.pages):
                page_num = i + 1  # Page numbers are 1-indexed
                page_text = page.extract_text()
                
                if not page_text: # Skip empty pages
                    continue
                    
                page_chunks = _chunk_text(doc_id, title, page_text)
                all_chunks.extend(page_chunks)
    
    except Exception as e:
        print(f"Error reading PDF {doc_id}: {e}")
        # Depending on requirements, you might want to re-raise here
        pass # Continue to return info, even if chunking failed

    if not all_chunks:
        print(f"  -> No text could be extracted from {title}.")
        return {
            "id": doc_id,
            "title": title,
            "page_count": page_count,
            "chunk_count": 0
        }
    
    # 3. Embed the Chunks
    print(f"  -> Embedding {len(all_chunks)} chunks with IBM watsonx.ai...")
    embedder = get_embedder() # Get the pre-initialized instance
    texts_to_embed = [c["text"] for c in all_chunks]
    vecs = embedder.embed_texts(texts_to_embed)
    
    # 4. Upsert into Milvus
    data_to_insert = []
    for c, v in zip(all_chunks, vecs):
        if not v: # Don't insert if embedding failed
            print(f"Warning: Skipping chunk {c['chunk_id']} due to empty vector.")
            continue
        c["vector"] = v  # Add the 'vector' key
        data_to_insert.append(c)
        
    print(f"  -> Inserting {len(data_to_insert)} vectors into Milvus...")
    store = get_store() # Get the pre-initialized instance
    store.upsert(data_to_insert)
    
    print(f"  -> Successfully ingested document: {doc_id}")
    
    # 5. Return the results to the server
    return {
        "id": doc_id,
        "title": title,
        "page_count": page_count,
        "chunk_count": len(data_to_insert) # Report on what was actually inserted
    }